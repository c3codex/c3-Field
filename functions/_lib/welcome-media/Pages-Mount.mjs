// Candidate mount for existing Pages production project; no generic upload API.
// All authority remains in the authenticated existing protected Registry RPC.
import {makeRecoveryStateBridge} from './R2-Recovery-Observation.work.mjs';
import {makeR2NativeRpc,makeR2NativeObservationRoute,makeR2NativeUploadRoute} from './R2-Native-Transport.work.mjs';
export const EXPECTED_REGISTRY='https://zfihrspxvennjzazxcbj.supabase.co';
export const WELCOME_ORIGIN='https://welcome.c3field.online';
export const SIGNER=EXPECTED_REGISTRY+'/functions/v1/welcome-media-create-only';
export const MAX_MEDIA_BYTES=48*1024*1024;
const deny=(status=403)=>Response.json({standing:'DNR',reason:'welcome_media_mount_unqualified'},{status,headers:{'cache-control':'no-store','cdn-cache-control':'no-store'}});
function resolvedConfig(env){
 const key=env.SUPABASE_ANON_KEY||env.VITE_SUPABASE_ANON_KEY;
 if(!key||env.SUPABASE_URL!==EXPECTED_REGISTRY||(env.SUPABASE_ANON_KEY&&env.VITE_SUPABASE_ANON_KEY&&env.SUPABASE_ANON_KEY!==env.VITE_SUPABASE_ANON_KEY))throw Error('registry config refused');
 // Deliberately do not use the pre-existing public FREE reader's C3_FIELD_MEDIA
 // binding: preserve its read/fallback behavior. This is a new binding name to
 // the same bucket, not another bucket or a prefix-scoped provider permission.
 if(!env.WELCOME_MEDIA_R2)throw Error('reviewed R2 binding absent');
 return {key,r2:{C3_FIELD_MEDIA:env.WELCOME_MEDIA_R2}};
}
// Cloudflare compatibility dates need not enable RequestInitializerDict.cache
// or fetch_redirect_error. Every protected request here is a non-cacheable POST.
// Manual redirects are NEVER followed; refuse any redirected or redirect response.
function makeProviderPost(fetchImpl){
 return async (input,init)=>{
  if(init?.method!=='POST'||init.redirect!=='error'||init.cache!=='no-store')throw Error('unqualified native POST');
  const {cache,redirect,...rest}=init;
  const headers=new Headers(rest.headers);
  headers.set('cache-control','no-store, no-cache, max-age=0');
  headers.set('pragma','no-cache');
  const response=await fetchImpl(input,{...rest,headers,redirect:'manual'});
  if(response.redirected||response.type==='opaqueredirect'||response.status<200||response.status>=300)throw Error('native POST refused');
  return response;
 };
}
export function makePagesMount(kind,{fetchImpl=fetch}={}){
 const providerPost=makeProviderPost(fetchImpl);
 if(!['upload','observe'].includes(kind))throw Error('invalid mount');
 const route='/api/welcome-media-'+kind;
 return async ctx=>{
  let result;try{
   const req=ctx.request,url=new URL(req.url);
   if(url.origin!==WELCOME_ORIGIN||url.pathname!==route||url.search||url.hash)return deny(404);
   if(req.method!=='POST')return deny(405);
   // Refuse ambient cookie credentials, foreign browser origins and unbounded headers.
   const origin=req.headers.get('origin');
   if(origin&&origin!==WELCOME_ORIGIN)return deny();
   if(!/^Bearer [A-Za-z0-9_.-]+$/.test(req.headers.get('authorization')??''))return deny();
   let size=0;for(const [k,v] of req.headers)size+=k.length+v.length+4;
   if(size>65536)return deny(431);
   const {key,r2}=resolvedConfig(ctx.env);
   if(req.headers.has('x-c3-recovery-observation')){
     if(kind!=='observe'||req.headers.get('x-c3-recovery-observation')!=='head')return deny();
     return makeRecoveryStateBridge({bucket:r2.C3_FIELD_MEDIA,anonKey:key,fetchImpl:providerPost})(req);
   }
   const rpc=makeR2NativeRpc({origin:EXPECTED_REGISTRY,expectedOrigin:EXPECTED_REGISTRY,anonKey:key,fetchImpl:providerPost});
   const routeHandle=kind==='observe'?makeR2NativeObservationRoute({env:r2,rpc,maxBytes:MAX_MEDIA_BYTES}):
     makeR2NativeUploadRoute({env:r2,rpc,signerEndpoint:SIGNER,signerOrigin:EXPECTED_REGISTRY,maxBytes:MAX_MEDIA_BYTES,
       fetchImpl:(url,init)=>{if(new URL(url).href!==SIGNER)throw Error('signer origin refused');
       const headers=new Headers(init.headers);headers.set('apikey',key);return providerPost(url,{...init,headers});}});
   result=await routeHandle(req);
   // A staged but unverified copy is not success. Preserve exact DNR envelope,
   // never automatically retry or delete a possibly committed object.
   if(kind==='upload'&&result.ok){const body=await result.json();return Response.json(body,{status:body.standing==='ACT'?200:409,headers:{'cache-control':'no-store','cdn-cache-control':'no-store'}});}
   return result;
  }catch{return deny();}
 };
}
