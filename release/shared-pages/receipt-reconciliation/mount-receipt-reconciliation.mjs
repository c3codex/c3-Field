import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
export function mountReceiptReconciliation(worker,root){
 assert.equal(sha(worker),'0fe7a33dd8ded9af4967f1ba23cf608d95b542880ffd22d33edff2b68d292340');
 const read=n=>fs.readFileSync(path.join(root,n),'utf8');
 const candidate=n=>read('release/shared-pages/receipt-reconciliation/'+n);
 const rewrite=(s,map)=>s.replace(/^import (\{[^\n]+\}) from '\.\/([^']+)';\s*$/gm,(_,binding,name)=>{assert.ok(map[name],name);return 'const '+binding+'='+map[name]+';';}).replace(/^export /gm,'');
 const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'exact unique predecessor');return s.replace(a,()=>b)};
 for(const name of ['R2-observer-bridge.work.mjs','R2-Native-Transport.work.mjs']){
  const map={'R2-create-only.work.mjs':'create','R2-observer-bridge.work.mjs':'observer'};
  const prior=rewrite(read('functions/_lib/welcome-media/'+name),map),next=rewrite(candidate(name),map);
  worker=once(worker,prior,next);
 }
 worker=once(worker,'return {makeProviderObservationHandler,makeRemoteObservationBucket};',
  'return {makeProviderObservationHandler,makeRemoteObservationBucket,acceptCopyObservationFrame,COPY_OBSERVATION_FRAME};');
 const mods=[['create','R2-create-only.work.mjs',{},['validateR2Authority','observeR2Committed']],
  ['observer','R2-observer-bridge.work.mjs',{'R2-create-only.work.mjs':'create'},['makeRemoteObservationBucket']],
  ['reconciliation','R2-Receipt-Reconciliation.work.mjs',{'R2-create-only.work.mjs':'create','R2-observer-bridge.work.mjs':'observer'},['makeReceiptReconciliationRpc','makeReceiptReconciliationBridge']]];
 const code=mods.map(([id,file,map,exports])=>'const '+id+'=(()=>{\n'+rewrite(candidate(file),map)+'\nreturn {'+exports.join(',')+'};})();').join('\n');
 const append=`
;{const reconciliation=(()=>{${code}\nreturn reconciliation;})();
const prior=worker_entry_default.fetch;
worker_entry_default.fetch=async function(request,env,ctx){
 if(!request.headers.has('x-c3-reconciliation-observation'))return Reflect.apply(prior,this,[request,env,ctx]);
 const deny=()=>Response.json({standing:'HLD',reason:'existing_object_receipt_unresolved'},{status:409,headers:{'cache-control':'no-store'}});
 try{
  const u=new URL(request.url);if(u.origin!=='https://welcome.c3field.online'||u.pathname!=='/api/welcome-media-observe'||u.search||u.hash||request.method!=='POST')return deny();
  const origin=request.headers.get('origin');if(origin&&origin!==u.origin)return deny();
  let bytes=0;for(const[k,v]of request.headers)bytes+=k.length+v.length+4;if(bytes>65536)return deny();
  const key=env.SUPABASE_ANON_KEY||env.VITE_SUPABASE_ANON_KEY;
  if(!key||env.SUPABASE_URL!=='https://zfihrspxvennjzazxcbj.supabase.co'||!env.WELCOME_MEDIA_R2||(env.SUPABASE_ANON_KEY&&env.VITE_SUPABASE_ANON_KEY&&env.SUPABASE_ANON_KEY!==env.VITE_SUPABASE_ANON_KEY))return deny();
  const providerPost=async(input,init)=>{if(init?.method!=='POST'||init.redirect!=='error'||init.cache!=='no-store')throw Error('unqualified post');const{cache,redirect,...rest}=init;const headers=new Headers(rest.headers);headers.set('cache-control','no-store, no-cache, max-age=0');headers.set('pragma','no-cache');const r=await fetch(input,{...rest,headers,redirect:'manual'});if(r.redirected||r.type==='opaqueredirect'||r.status<200||r.status>=300)throw Error('native refusal');return r;};
  return reconciliation.makeReceiptReconciliationBridge({bucket:env.WELCOME_MEDIA_R2,rpc:reconciliation.makeReceiptReconciliationRpc({anonKey:key,fetchImpl:providerPost})})(request);
 }catch{return deny();}
};}
`;
 return worker+append;
}
