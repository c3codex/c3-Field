// No new storage writer, role, or signing key. Existing observer signs an explicit
// provider HEAD state after protected, exact recovery scope resolution.
const hex=/^[a-f0-9]{64}$/;
const eventRe=/^welcome:public-media:[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const encode=x=>Array.from(x,b=>b.toString(16).padStart(2,'0')).join('');
const decode=(s,n)=>{if(typeof s!=='string'||!s||s.length>n*2||!/^(?:[a-f0-9]{2})+$/.test(s))throw Error('exact bytes');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));};
const json=o=>Response.json(o,{headers:{'cache-control':'no-store','cdn-cache-control':'no-store'}});
const stages=new Set(['request','framing','binding','registry_scope','provider_head','provider_result','registry_recheck']);
const held=(stage)=>Response.json({standing:'HLD',reason:'provider_state_unresolved',...(stages.has(stage)?{stage}:{})},{status:409,headers:{'cache-control':'no-store',...(stages.has(stage)?{'x-c3-observation-stage':stage}:{})}});
const FRAME='c3-welcome-recovery-head-v1';
const utf8=new TextDecoder('utf-8',{fatal:true});
const te=new TextEncoder();
const ORIGIN='https://zfihrspxvennjzazxcbj.supabase.co';
const BRIDGE='https://welcome.c3field.online/api/welcome-media-observe';
// A provider may represent an empty POST as null or an empty stream, with or
// without Content-Length. Never accept any nonzero byte or unbounded input.
async function empty(req){
 const length=req.headers.get('content-length');if(length!==null&&length!=='0')return false;
 if(req.body===null)return true;
 const r=req.body.getReader();let timer;
 const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1000);});
 try{for(let i=0;i<4;i++){const x=await Promise.race([r.read(),deadline]);if(x===null)return false;if(x.done===true)return true;if(!(x.value instanceof Uint8Array)||x.value.byteLength!==0)return false;}return false;}
 finally{clearTimeout(timer);void r.cancel().catch(()=>{});}
}
async function framed(req){
 const expected=te.encode(FRAME), length=req.headers.get('content-length');
 if(req.headers.get('content-type')!=='text/plain' || (length!==null&&length!==String(expected.length))||req.body===null)return false;
 const reader=req.body.getReader();let timer,at=0;
 const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2000);});
 try{for(let i=0;i<64;i++){const part=await Promise.race([reader.read(),deadline]);if(part===null)return false;if(part.done)return at===expected.length;if(!(part.value instanceof Uint8Array)||at+part.value.length>expected.length)return false;for(const byte of part.value)if(byte!==expected[at++])return false;}return false;}
 finally{clearTimeout(timer);void reader.cancel().catch(()=>{});}
}
async function exact(req,marker){
 if(req.method!=='POST'||req.headers.get('x-c3-recovery-observation')!==marker)throw Error('request');
 if(!(marker==='head-framed-v1'?await framed(req):await empty(req)))throw Error('framing');
 const authorization=req.headers.get('authorization'),event=req.headers.get('x-c3-event'),asset=req.headers.get('x-c3-asset'),sha=req.headers.get('x-c3-disposition-sha256');
 if(!/^Bearer [A-Za-z0-9_.-]+$/.test(authorization??'')||authorization.length>8192||!eventRe.test(event??'')||!/^[a-zA-Z0-9_-]{1,256}$/.test(asset??'')||!hex.test(sha??'')||req.headers.has('x-c3-copy-token'))throw Error('scope');
 const source=decode(req.headers.get('x-c3-source-bytes'),32768),disposition=decode(req.headers.get('x-c3-disposition-bytes'),8192);
 if(encode(new Uint8Array(await crypto.subtle.digest('SHA-256',disposition)))!==sha)throw Error('disposition');
 const d=JSON.parse(utf8.decode(disposition));
 if(event!=='welcome:public-media:'+d.occurrence||asset!==d.asset||d.mode!=='create'||d.recovery?.decision!=='recover_expired_unreturned_create_only'||!eventRe.test(d.recovery?.prior_event??'')||!hex.test(d.recovery?.prior_event_sha256??''))throw Error('scope');
 const headers=new Headers({authorization,'x-c3-event':event,'x-c3-asset':asset,'x-c3-source-bytes':encode(source),'x-c3-disposition-bytes':encode(disposition),'x-c3-disposition-sha256':sha});
 return {event,asset,sha,d,source,disposition,headers,authorization};
}
async function scope(ev,anonKey,fetchImpl){
 const p={p_source:ev.d.source_ref,p_asset:ev.asset,p_occurrence:ev.d.occurrence,p_source_bytes:'\\x'+encode(ev.source),p_disposition:'\\x'+encode(ev.disposition),p_expected_sha:ev.sha};
 const r=await fetchImpl(ORIGIN+'/rest/v1/rpc/welcome_r2_recovery_observation_scope_v1',{method:'POST',headers:{apikey:anonKey,authorization:ev.authorization,'content-type':'application/json'},body:JSON.stringify(p),redirect:'error',cache:'no-store'});
 if(!r.ok||r.redirected)throw Error('scope refused');
 const a=await r.json();
 if(a.standing!=='ACT'||a.event!==ev.event||a.asset!==ev.asset||a.prior_event!==ev.d.recovery.prior_event||a.prior_event_sha256!==ev.d.recovery.prior_event_sha256||a.disposition_sha256!==ev.sha||a.source_sha256!==ev.d.source_sha256||a.provider!=='cloudflare_r2'||a.bucket!=='c3-field-media'||a.sha256!==ev.d.sha256||a.path!=='welcome/'+a.sha256+'_intro.mp4'||!hex.test(a.sha256??'')||!hex.test(a.scope_sha256??''))throw Error('scope mismatch');
 return {event:a.event,asset:a.asset,provider:a.provider,bucket:a.bucket,path:a.path,sha256:a.sha256,prior_event:a.prior_event,prior_event_sha256:a.prior_event_sha256,disposition_sha256:a.disposition_sha256,source_sha256:a.source_sha256,scope_sha256:a.scope_sha256};
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Existing Pages observe route, no put/get/list/delete; null is explicit only
// if the actual configured R2 HEAD resolved successfully.
export function makeRecoveryStateBridge({bucket,anonKey,fetchImpl=fetch}){
 return async req=>{let step='request';try{
  const marker=req.headers.get('x-c3-recovery-observation');
  if(!['head','head-framed-v1'].includes(marker))return held('request');
  let ev;try{ev=await exact(req,marker);}catch(err){return held(err?.message==='framing'?'framing':'request');}
  if(!anonKey||typeof bucket?.head!=='function')return held('binding');
  step='registry_scope';const a=await scope(ev,anonKey,fetchImpl);step='provider_head';const o=await bucket.head(a.path);
  let state,version=null;
  if(o===null)state='absent';
  else if(o&&o.key===a.path&&typeof o.version==='string'&&o.version.length>0&&o.version.length<=256){state='exists';version=o.version;}
  else return held('provider_result');
  step='registry_recheck';if(!same(a,await scope(ev,anonKey,fetchImpl)))return held(step);
  return json({standing:'ACT',scope:a,state,version});
 }catch{console.warn('welcome_recovery_bridge_held',step);return held(step);}};
}
// Existing independent observer runtime, same HMAC key. Pins bridge and registry.
export function makeRecoveryStateSigner({anonKey,observerKey,fetchImpl=fetch,now=Date.now}){
 return async req=>{let step='request';try{
  const ev=await exact(req,'state');
  if(!observerKey||!anonKey)return held();
  step='registry_scope';const a=await scope(ev,anonKey,fetchImpl);
  async function head(){
   step='bridge_http';
   const headers=new Headers(ev.headers);headers.set('x-c3-recovery-observation','head-framed-v1');headers.set('content-type','text/plain');headers.set('User-Agent','c3-Welcome-Observer/1.0 (+https://welcome.c3field.online/)');
   const r=await fetchImpl(BRIDGE,{method:'POST',headers,body:FRAME,redirect:'error',cache:'no-store'});
   if(r.status!==200||r.redirected){
     const claimed=r.status===409&&!r.redirected?r.headers.get('x-c3-observation-stage'):null;const diagnostic=stages.has(claimed)?claimed:'unknown';
     console.warn('welcome_recovery_bridge_status',r.status,diagnostic);throw Error('head unresolved');}
   step='bridge_response';
   const z=await r.json();
   if(z.standing!=='ACT'||!same(z.scope,a)||!['absent','exists'].includes(z.state)||(z.state==='absent'?z.version!==null:typeof z.version!=='string'||!z.version))throw Error('head mismatch');
   return {state:z.state,version:z.version};
  }
  const first=await head(),second=await head();
  step='registry_recheck';if(!same(first,second)||!same(a,await scope(ev,anonKey,fetchImpl)))return held();
  step='sign';
  const observation={purpose:'welcome_r2_recovery_state_observation_v1',state:first.state,...a,observer_id:'welcome_media_observer_hmac_v1',observed_ms:now()};
  // The exact raw signed bytes are returned, not reserialised by the caller.
  const bytes=te.encode(JSON.stringify(observation));
  const signature=encode(new Uint8Array(await crypto.subtle.sign('HMAC',observerKey,bytes)));
  return json({standing:'ACT',state:first.state,observation_hex:encode(bytes),signature,admission_effect:false});
 }catch{console.warn('welcome_recovery_signer_held',step);return held();}};
}
