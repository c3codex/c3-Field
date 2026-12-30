// Review-only transport. Existing user JWT and capability, never service-role substitution.
import {createOnlyR2,observeR2Committed,validateR2Authority} from './R2-create-only.work.mjs';
import {makeProviderObservationHandler,makeRemoteObservationBucket,acceptCopyObservationFrame,COPY_OBSERVATION_FRAME} from './R2-observer-bridge.work.mjs';
const hex=/^[a-f0-9]{64}$/;
const encode=x=>Array.from(x,b=>b.toString(16).padStart(2,'0')).join('');
const decode=(s,n)=>{if(typeof s!=='string'||s.length===0||s.length>n*2||!/^(?:[0-9a-f]{2})+$/.test(s))throw Error('invalid exact bytes');return Uint8Array.from(s.match(/../g),v=>parseInt(v,16));};
const utf8=new TextDecoder('utf-8',{fatal:true});
const h=n=>new TextEncoder().encode(n);
const deny=()=>new Response(JSON.stringify({standing:'DNR',reason:'protected_media_origin_unresolved'}),{status:403,headers:{'content-type':'application/json','cache-control':'no-store'}});
const ok=o=>new Response(JSON.stringify(o),{headers:{'content-type':'application/json','cache-control':'no-store'}});
const eventPattern=/^welcome:public-media:[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const assetPattern=/^[a-zA-Z0-9_-]+$/;
const safeUrl=(uri,origin)=>{const u=new URL(uri);if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password||u.search||u.hash)throw Error('unqualified endpoint');return u;};
function originEvidence(req){
 const authorization=req.headers.get('authorization'),token=req.headers.get('x-c3-copy-token'),
 event=req.headers.get('x-c3-event'),asset=req.headers.get('x-c3-asset'),source=req.headers.get('x-c3-source-bytes'),
 disposition=req.headers.get('x-c3-disposition-bytes'),sha=req.headers.get('x-c3-disposition-sha256');
 if(!authorization?.startsWith('Bearer ')||authorization.length>8192||!hex.test(token??'')||!eventPattern.test(event??'')||
 !assetPattern.test(asset??'')||asset.length>256||!hex.test(sha??''))throw Error('unresolved invocation');
 const s=decode(source,32768),d=decode(disposition,8192);
 const parsed=JSON.parse(utf8.decode(d));
 if(parsed.occurrence!==event.split(':')[2]||parsed.asset!==asset||parsed.mode!=='create')throw Error('occurrence mismatch');
 return {authorization,token,event,asset,source:s,disposition:d,sha,headers:new Headers({
 'authorization':authorization,'x-c3-copy-token':token,'x-c3-event':event,'x-c3-asset':asset,
 'x-c3-source-bytes':source,'x-c3-disposition-bytes':disposition,'x-c3-disposition-sha256':sha})};
}
export function makeR2NativeRpc({origin,expectedOrigin,anonKey,fetchImpl=fetch}){
 const u=safeUrl(origin,expectedOrigin);
 if(u.pathname!=='/'||!anonKey)throw Error('unqualified Registry transport');
 return ev=>{
  const params={p_event:ev.event,p_token:ev.token,p_source_bytes:'\\x'+encode(ev.source),p_disposition:'\\x'+encode(ev.disposition),p_expected_sha:ev.sha};
  async function rpc(name,args){
   const r=await fetchImpl(new URL('/rest/v1/rpc/'+name,u),{method:'POST',headers:{apikey:anonKey,authorization:ev.authorization,'content-type':'application/json'},body:JSON.stringify(args),redirect:'error',cache:'no-store'});
   if(!r.ok||r.redirected)throw Error('Registry origin refused');
   const a=await r.json();if(a?.standing!=='ACT')throw Error('Registry origin unresolved');return a;
  }
  return {resolve:async()=>{if(encode(new Uint8Array(await crypto.subtle.digest('SHA-256',ev.disposition)))!==ev.sha)throw Error('disposition digest mismatch');
   const a=await rpc('welcome_resolve_r2_media_v1',params);
   if(a.event!==ev.event||a.asset!==ev.asset||a.spent!==false)throw Error('resolved occurrence mismatch');return a;},
   finish:out=>rpc('welcome_finish_r2_media_v1',{...params,p_observation:'\\x'+encode(h(JSON.stringify(out.observation))),p_signature:out.signature})};
 };
}
// Mount only at the reviewed protected POST pathname. Runtime's R2 binding already
// defined in deployed reader source. The handler itself cannot write or sign.
export function makeR2NativeObservationRoute({env,rpc,maxBytes}){
 return makeProviderObservationHandler({env,maxBytes,resolveAuthority:async(req,event,asset)=>{
  const ev=originEvidence(req);if(ev.event!==event||ev.asset!==asset)throw Error('scope mismatch');return rpc(ev).resolve();
 }});
}
// On the trusted existing observer runtime only; retains existing HMAC key.
// Separate endpoint pins reviewed Cloudflare deployment. No R2 writer binding here.
export function makeR2NativeSignerRoute({rpc,bridgeEndpoint,bridgeOrigin,observerKey,maxBytes,fetchImpl=fetch}){
 return async req=>{try{
  if(req.method!=='POST'||!observerKey||!await acceptCopyObservationFrame(req))return deny();
  const ev=originEvidence(req),version=req.headers.get('x-c3-object-version');
  if(!version||version.length>256)return deny();
  const a=validateR2Authority(await rpc(ev).resolve(),{event:ev.event,asset:ev.asset,bucketName:'c3-field-media',maxBytes});
  const bucket=makeRemoteObservationBucket({endpoint:bridgeEndpoint,expectedOrigin:bridgeOrigin,authority:a,credentialHeaders:ev.headers,fetchImpl});
  return ok(await observeR2Committed({event:ev.event,asset:ev.asset,version,resolveAuthority:()=>rpc(ev).resolve(),bucket,bucketName:'c3-field-media',maxBytes,observerKey,observerId:'welcome_media_observer_hmac_v1'}));
 }catch{return deny();}};
}
// Private authenticated binary-body entry point; authorize before reading input.
// No mutation on a nonmatching body; no signer key in the uploader.
export function makeR2NativeUploadRoute({env,rpc,signerEndpoint,signerOrigin,maxBytes,fetchImpl=fetch}){
 const endpoint=safeUrl(signerEndpoint,signerOrigin);
 return async req=>{try{
  if(req.method!=='POST'||req.headers.get('content-type')!=='video/mp4'||!req.body)return deny();
  const ev=originEvidence(req),binding=env.C3_FIELD_MEDIA;if(!binding)return deny();
  const a=validateR2Authority(await rpc(ev).resolve(),{event:ev.event,asset:ev.asset,bucketName:'c3-field-media',maxBytes});
  if(a.mode!=='create'||req.headers.get('content-length')!==String(a.length))return deny();
  const bytes=new Uint8Array(a.length);let pos=0;const reader=req.body.getReader();
  try{for(;;){const {done,value}=await reader.read();if(done)break;if(pos+value.length>a.length)return deny();bytes.set(value,pos);pos+=value.length;}}
  finally{await reader.cancel().catch(()=>{});}
  if(pos!==a.length)return deny();
  const observe=async({version})=>{const headers=new Headers(ev.headers);headers.set('x-c3-object-version',version);
   headers.set('x-c3-copy-observation','framed-v1');headers.set('content-type','text/plain');
   const r=await fetchImpl(endpoint,{method:'POST',headers,body:COPY_OBSERVATION_FRAME,redirect:'error',cache:'no-store'});if(!r.ok||r.redirected)throw Error('observation refused');return r.json();};
  return ok(await createOnlyR2({event:ev.event,asset:ev.asset,data:bytes,resolveAuthority:()=>rpc(ev).resolve(),bucket:binding,bucketName:'c3-field-media',maxBytes,observe,finishAtomic:out=>rpc(ev).finish(out)}));
 }catch{return deny();}};
}
