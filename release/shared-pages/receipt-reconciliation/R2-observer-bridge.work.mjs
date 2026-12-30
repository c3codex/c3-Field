// Review-only bridge: the R2 binding remains in Cloudflare, signing remains in the
// existing independently attributable Supabase observer. No secret transfer.
// All credentials are invocation-scoped inputs, never embedded or logged.
import {validateR2Authority} from './R2-create-only.work.mjs';
const BINDING='C3_FIELD_MEDIA';
// Explicit, bounded request bytes across provider boundaries. Legacy exact empty
// requests remain supported. The frame conveys no authorization.
export const COPY_OBSERVATION_FRAME='c3-welcome-copy-observation-v1';
export async function acceptCopyObservationFrame(req){
 const marker=req.headers.get('x-c3-copy-observation');
 const framed=marker==='framed-v1';
 if(marker!==null&&!framed)return false;
 const expected=framed?new TextEncoder().encode(COPY_OBSERVATION_FRAME):new Uint8Array();
 const length=req.headers.get('content-length');
 if((length!==null&&length!==String(expected.length))||(framed&&req.headers.get('content-type')!=='text/plain'))return false;
 if(req.body===null)return !framed;
 const reader=req.body.getReader();let timer,at=0;
 const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2000)});
 try{for(let i=0;i<64;i++){const part=await Promise.race([reader.read(),deadline]);if(part===null)return false;if(part.done)return at===expected.length;if(!(part.value instanceof Uint8Array))return false;for(const byte of part.value){if(at>=expected.length||byte!==expected[at++])return false;}}return false;}
 finally{clearTimeout(timer);void reader.cancel().catch(()=>{});}
}

const fail=()=>new Response('',{status:403,headers:{'cache-control':'no-store'}});
const bounded=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n;
const safeMeta=o=>({key:o.key,version:o.version,size:o.size,etag:o.etag,
 httpMetadata:{contentType:o.httpMetadata?.contentType},
 customMetadata:{sha256:o.customMetadata?.sha256,authority_ref:o.customMetadata?.authority_ref}});
const stable=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Cloudflare private read route. The deployment must supply a genuine protected
// origin resolver (JWT, occurrence capability, exact source, withdrawal).
// No arbitrary key, bucket, signing, list, put, or delete handler.
export function makeProviderObservationHandler({env,resolveAuthority,maxBytes,now=Date.now}){
 return async req=>{
  try{
   if(req.method!=='POST'||!bounded(req.headers.get('authorization'),8192)
       ||!bounded(req.headers.get('x-c3-copy-token'),64)||!req.headers.get('authorization').startsWith('Bearer ')
       ||!/^[a-f0-9]{64}$/.test(req.headers.get('x-c3-copy-token')))return fail();
   const event=req.headers.get('x-c3-event'),asset=req.headers.get('x-c3-asset');
   const action=req.headers.get('x-c3-observe-action'),etag=req.headers.get('x-c3-etag-match');
   if(!['head','get'].includes(action)||(action==='head'&&etag)||(action==='get'&&!bounded(etag,256)))return fail();
   if(!await acceptCopyObservationFrame(req))return fail();
   const bucket=env[BINDING];
   if(!bucket||typeof bucket.head!=='function'||typeof bucket.get!=='function')return fail();
   const ctx={event,asset,bucketName:'c3-field-media',maxBytes,now};
   const a=validateR2Authority(await resolveAuthority(req,event,asset),ctx);
   const obj=action==='head'?await bucket.head(a.path):await bucket.get(a.path,{onlyIf:{etagMatches:etag}});
   if(!obj||obj.key!==a.path||obj.size!==a.length||!bounded(obj.version,256)||!bounded(obj.etag,256)
   ||obj.httpMetadata?.contentType!==a.mime_type||obj.customMetadata?.sha256!==a.sha256||obj.customMetadata?.authority_ref!==a.event
   ||(action==='get'&&(obj.etag!==etag||!obj.body)))return fail();
   const current=validateR2Authority(await resolveAuthority(req,event,asset),ctx);
   if(!stable(a,current))return fail();
   const headers=new Headers({'cache-control':'no-store','content-type':action==='get'?'application/octet-stream':'application/json',
   'x-c3-r2-metadata':JSON.stringify(safeMeta(obj))});
   return new Response(action==='get'?obj.body:null,{status:200,headers});
  }catch{return fail();}
 };
}
// Observer's read-only R2 facade. Fixed deployment-qualified endpoint comes
// from trusted server configuration, not from request. Redirects never followed.
// Origin resolver and independently supplied version still have to be checked by
// observeR2Committed, which signs only after HEAD/GET/HEAD and exact full hashing.
export function makeRemoteObservationBucket({endpoint,expectedOrigin,authority,credentialHeaders,fetchImpl=fetch}){
 const url=new URL(endpoint);
 if(url.protocol!=='https:'||url.origin!==expectedOrigin||url.username||url.password||url.search||url.hash)throw Error('observer_endpoint_unresolved');
 if(!authority?.event||!authority.asset||!authority.path)throw Error('observer_authority_unresolved');
 async function read(action,path,etag){
  if(path!==authority.path)throw Error('observer_path_mismatch');
  const supplied=new Headers(credentialHeaders),headers=new Headers();
  for(const name of ['authorization','x-c3-copy-token','x-c3-source-bytes','x-c3-disposition-bytes','x-c3-disposition-sha256']){
   const value=supplied.get(name);if(value)headers.set(name,value);
  }
  headers.set('x-c3-event',authority.event);headers.set('x-c3-asset',authority.asset);
  headers.set('x-c3-observe-action',action);headers.delete('x-c3-etag-match');
  if(etag)headers.set('x-c3-etag-match',etag);
  headers.set('x-c3-copy-observation','framed-v1');headers.set('content-type','text/plain');
  const r=await fetchImpl(url,{method:'POST',headers,body:COPY_OBSERVATION_FRAME,redirect:'error',cache:'no-store'});
  if(r.status!==200||r.redirected)return null;
  const meta=r.headers.get('x-c3-r2-metadata');
  if(!bounded(meta,4096))return null;
  let o;try{o=JSON.parse(meta);}catch{return null;}
  if(o.key!==path||!bounded(o.version,256)||!bounded(o.etag,256)||o.size!==authority.length
    ||o.customMetadata?.authority_ref!==authority.event||o.customMetadata?.sha256!==authority.sha256
    ||o.httpMetadata?.contentType!==authority.mime_type||(action==='get'&&(o.etag!==etag||!r.body)))return null;
  return {...o,...(action==='get'?{body:r.body}:{})};
 }
 return Object.freeze({head:path=>read('head',path),get:(path,options)=>{
  const etag=options?.onlyIf?.etagMatches;
  if(!bounded(etag,256))throw Error('observer_etag_required');
  return read('get',path,etag);
 }});
}
