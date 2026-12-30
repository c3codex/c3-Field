// Candidate read-only extension. No token issuance, R2 writer or caller-chosen endpoint.
import {observeR2Committed,validateR2Authority} from './R2-create-only.work.mjs';
import {makeRemoteObservationBucket} from './R2-observer-bridge.work.mjs';
const ORIGIN='https://zfihrspxvennjzazxcbj.supabase.co';
const BRIDGE='https://welcome.c3field.online/api/welcome-media-observe';
export const RECONCILIATION_FRAME='c3-welcome-existing-object-receipt-v1';
const te=new TextEncoder(),td=new TextDecoder('utf-8',{fatal:true});
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(await crypto.subtle.digest('SHA-256',b));
const digest=/^[a-f0-9]{64}$/;
const eventRe=/^welcome:public-media:[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const decode=(s,max)=>{if(typeof s!=='string'||s.length<2||s.length>max*2||!/^(?:[a-f0-9]{2})+$/.test(s))throw Error('bytes');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));};
const deny=()=>Response.json({standing:'HLD',reason:'existing_object_receipt_unresolved'},{status:409,headers:{'cache-control':'no-store'}});
const response=o=>Response.json(o,{headers:{'cache-control':'no-store'}});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function frame(req){
 if(req.method!=='POST'||req.headers.get('x-c3-reconciliation-observation')!=='framed-v1'
 ||req.headers.has('x-c3-copy-token')||req.headers.get('content-type')!=='text/plain'||!req.body)return false;
 const bytes=te.encode(RECONCILIATION_FRAME),len=req.headers.get('content-length');
 if(len!==null&&len!==String(bytes.length))return false;
 const reader=req.body.getReader();let at=0,timer;
 const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2000)});
 try{for(let i=0;i<64;i++){const x=await Promise.race([reader.read(),deadline]);if(!x)return false;if(x.done)return at===bytes.length;
 if(!(x.value instanceof Uint8Array))return false;for(const b of x.value){if(at>=bytes.length||bytes[at++]!==b)return false;}}return false;}
 finally{clearTimeout(timer);void reader.cancel().catch(()=>{});}
}
async function evidence(req){
 if(!await frame(req))throw Error('frame');
 const authorization=req.headers.get('authorization'),event=req.headers.get('x-c3-event'),asset=req.headers.get('x-c3-asset');
 const expected=req.headers.get('x-c3-disposition-sha256'),reconSha=req.headers.get('x-c3-reconciliation-sha256');
 if(!/^Bearer [A-Za-z0-9_.-]+$/.test(authorization??'')||authorization.length>8192||!eventRe.test(event??'')
 ||!/^[a-zA-Z0-9_-]{1,256}$/.test(asset??'')||!digest.test(expected??'')||!digest.test(reconSha??''))throw Error('scope');
 const source=decode(req.headers.get('x-c3-source-bytes'),32768),disposition=decode(req.headers.get('x-c3-disposition-bytes'),8192);
 const reconciliation=decode(req.headers.get('x-c3-reconciliation-bytes'),4096);
 if(await hash(disposition)!==expected||await hash(reconciliation)!==reconSha)throw Error('digest');
 const d=JSON.parse(td.decode(disposition)),q=JSON.parse(td.decode(reconciliation));
 if(event!=='welcome:public-media:'+d.occurrence||asset!==d.asset||d.mode!=='create'
 ||q.event!==event||q.purpose!=='welcome_existing_object_receipt_reconciliation_v1'||q.decision!=='observe_existing_object_only')throw Error('scope');
 const headers=new Headers();
 for(const key of ['authorization','x-c3-event','x-c3-asset','x-c3-source-bytes','x-c3-disposition-bytes',
 'x-c3-disposition-sha256','x-c3-reconciliation-bytes','x-c3-reconciliation-sha256'])headers.set(key,req.headers.get(key));
 headers.set('x-c3-reconciliation-observation','framed-v1');headers.set('content-type','text/plain');
 return {event,asset,authorization,headers,source,disposition,reconciliation,q,expected,reconSha};
}
export function makeReceiptReconciliationRpc({anonKey,fetchImpl=fetch}){
 if(!anonKey)throw Error('publishable configuration required');
 return ev=>{
  const params={p_event:ev.event,p_source_bytes:'\\x'+hex(ev.source),p_disposition:'\\x'+hex(ev.disposition),
   p_expected_sha:ev.expected,p_reconciliation:'\\x'+hex(ev.reconciliation),p_reconciliation_sha:ev.reconSha};
  async function rpc(extra){
   const r=await fetchImpl(ORIGIN+'/rest/v1/rpc/welcome_reconcile_r2_media_v1',{method:'POST',headers:{apikey:anonKey,
    authorization:ev.authorization,'content-type':'application/json'},body:JSON.stringify({...params,...extra}),redirect:'error',cache:'no-store'});
   if(r.status!==200||r.redirected)throw Error('native refusal');const a=await r.json();if(a?.standing!=='ACT')throw Error('native refusal');return a;
  }
  return {resolve:async()=>{
   const a=await rpc({p_action:'inspect_existing_object'});
   if(a.event!==ev.event||a.asset!==ev.asset||a.mode!=='reconcile'||a.reconciliation_sha256!==ev.reconSha
    ||a.reconciliation?.occurrence!==ev.q.occurrence||!digest.test(a.scope_sha256??''))throw Error('native scope mismatch');
   return a;
  },finish:out=>rpc({p_action:'finish_existing_object_receipt',p_observation:'\\x'+out.observation_hex,p_signature:out.signature})};
 };
}
const safeMeta=o=>({key:o.key,version:o.version,size:o.size,etag:o.etag,
 httpMetadata:{contentType:o.httpMetadata?.contentType},customMetadata:{sha256:o.customMetadata?.sha256,authority_ref:o.customMetadata?.authority_ref}});
// Fixed existing private R2 binding; only HEAD and conditional GET are reachable.
export function makeReceiptReconciliationBridge({bucket,rpc,maxBytes=48*1024*1024,now=Date.now}){
 return async req=>{try{
  const ev=await evidence(req),action=req.headers.get('x-c3-observe-action'),etag=req.headers.get('x-c3-etag-match');
  if(!['head','get'].includes(action)||(action==='head'&&etag)||(action==='get'&&(!etag||etag.length>256)))return deny();
  if(typeof bucket?.head!=='function'||typeof bucket?.get!=='function')return deny();
  const native=rpc(ev),a=validateR2Authority(await native.resolve(),{event:ev.event,asset:ev.asset,bucketName:'c3-field-media',maxBytes,now});
  const o=action==='head'?await bucket.head(a.path):await bucket.get(a.path,{onlyIf:{etagMatches:etag}});
  if(!o||o.key!==a.path||o.size!==a.length||typeof o.version!=='string'||!o.version||o.version.length>256
   ||typeof o.etag!=='string'||!o.etag||o.etag.length>256||o.httpMetadata?.contentType!==a.mime_type
   ||o.customMetadata?.sha256!==a.sha256||o.customMetadata?.authority_ref!==ev.event
   ||(action==='get'&&(o.etag!==etag||!o.body)))return deny();
  if(!same(a,await native.resolve()))return deny();
  return new Response(action==='get'?o.body:null,{headers:{'cache-control':'no-store',
   'content-type':action==='get'?'application/octet-stream':'application/json','x-c3-r2-metadata':JSON.stringify(safeMeta(o))}});
 }catch{return deny();}};
}
// Existing independent signer key, no bucket binding and no caller-controlled signing payload.
export function makeReceiptReconciliationSigner({rpc,observerKey,maxBytes=48*1024*1024,fetchImpl=fetch,now=Date.now}){
 return async req=>{try{
  const ev=await evidence(req);if(!observerKey||req.headers.has('x-c3-observe-action'))return deny();
  const native=rpc(ev),a=await native.resolve();
  const remoteFetch=(url,init)=>{
   const headers=new Headers(init.headers);headers.delete('x-c3-copy-observation');
   for(const name of ['x-c3-reconciliation-bytes','x-c3-reconciliation-sha256'])headers.set(name,ev.headers.get(name));
   headers.set('x-c3-reconciliation-observation','framed-v1');headers.set('content-type','text/plain');
   return fetchImpl(url,{...init,headers,body:RECONCILIATION_FRAME});
  };
  const bucket=makeRemoteObservationBucket({endpoint:BRIDGE,expectedOrigin:new URL(BRIDGE).origin,
   authority:a,credentialHeaders:ev.headers,fetchImpl:remoteFetch});
  const first=await bucket.head(a.path);if(!first?.version)return deny();
  const authority={...a,object_version:first.version};
  const resolveAuthority=async()=>{const next=await native.resolve();if(!same(a,next))throw Error('authority drift');return {...next,object_version:first.version};};
  const verified=await observeR2Committed({event:ev.event,asset:ev.asset,version:first.version,resolveAuthority,bucket,
   bucketName:'c3-field-media',maxBytes,observerKey,observerId:'welcome_media_observer_hmac_v1',now});
  if(!same(a,await native.resolve()))return deny();
  const observation={purpose:'welcome_r2_existing_object_reconciliation_observation_v1',scope_sha256:a.scope_sha256,
   reconciliation_sha256:ev.reconSha,occurrence:ev.q.occurrence,observed_ms:now(),observed:verified.observation};
  const bytes=te.encode(JSON.stringify(observation)),signature=hex(await crypto.subtle.sign('HMAC',observerKey,bytes));
  return response({standing:'ACT',observation_hex:hex(bytes),signature,admission_effect:false});
 }catch{return deny();}};
}
// Existing authenticated Operator invokes finish explicitly using exact signed bytes.
export async function finishReceiptReconciliation({request,rpc,signed}){
 const ev=await evidence(request);
 if(signed?.standing!=='ACT'||!digest.test(signed.signature??''))throw Error('signed evidence required');
 decode(signed.observation_hex,8192);
 return rpc(ev).finish(signed);
}
