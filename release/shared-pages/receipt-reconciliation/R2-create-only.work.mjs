// Review-only provider adapter; no public route, no credentials and no authority creation.
// Real gateway must resolve the protected source-bound origin immediately before each step.
// Cloudflare R2 Workers API: https://developers.cloudflare.com/r2/api/workers/workers-api-reference/
const digest=/^[a-f0-9]{64}$/;
const eventKey=/^welcome:public-media:[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(await crypto.subtle.digest('SHA-256',b));
const text=new TextEncoder();
function fail(s){throw Error('welcome_r2_'+s)}
const exactTuple=a=>JSON.stringify([a.event,a.asset,a.mode,a.provider,a.bucket,a.path,a.length,a.sha256,a.mime_type,a.source_ref,a.public_rights_ref,a.public_rights_sha256,a.release_sha256,a.authority_ref,a.authority_sha256,a.expires_at,a.object_version??null]);
export function validateR2Authority(a,{event,asset,bucketName,maxBytes,now=Date.now}){
 if(!eventKey.test(event)||typeof asset!=='string'||!/^[a-zA-Z0-9_-]+$/.test(asset)||a?.standing!=='ACT'
 ||a.event!==event||a.asset!==asset||a.provider!=='cloudflare_r2'||a.bucket!==bucketName
 ||!digest.test(a.sha256??'')||a.path!=='welcome/'+a.sha256+'_intro.mp4'
 ||a.mime_type!=='video/mp4'||!Number.isSafeInteger(a.length)||!Number.isSafeInteger(maxBytes)||a.length<=0||a.length>maxBytes
 ||typeof a.source_ref!=='string'||!a.source_ref||typeof a.public_rights_ref!=='string'||!a.public_rights_ref
 ||!digest.test(a.public_rights_sha256??'')||!digest.test(a.release_sha256??'')||!digest.test(a.authority_sha256??'')
 ||a.authority_ref!==event||a.public_placement_authorized!==true||a.replace!==false||a.delete!==false||a.publish_pac!==false
 ||!['create','reconcile'].includes(a.mode)||!Number.isFinite(Date.parse(a.expires_at))||Date.parse(a.expires_at)<=now())
 fail('exact_authority_unresolved');
 return a;
}
async function stable(resolveAuthority,ctx,expected){
 const a=validateR2Authority(await resolveAuthority(ctx.event),ctx);
 if(exactTuple(a)!==exactTuple(expected))fail('authority_changed');
 return a;
}
function metadataMatches(o,a,version){
 return o&&o.key===a.path&&o.version===version&&typeof version==='string'&&version.length>0
 &&o.size===a.length&&o.httpMetadata?.contentType===a.mime_type&&o.customMetadata?.sha256===a.sha256
 &&o.customMetadata?.authority_ref===a.event;
}
async function exactBytes(o,len){
 if(!o.body||typeof o.body.getReader!=='function')fail('body_unavailable');
 const reader=o.body.getReader();const bytes=new Uint8Array(len);let at=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(at+value.length>len)fail('length_conflict');bytes.set(value,at);at+=value.length;}}
 finally{await reader.cancel().catch(()=>{});}
 if(at!==len)fail('length_conflict');return bytes;
}
// Separate read-only observer receives the provider version and independently resolves
// authority, reads exact bytes, rechecks version, and signs the observed envelope.
// key must come from the existing trusted observer mechanism, not the caller or uploader.
export async function observeR2Committed({event,asset,version,resolveAuthority,bucket,bucketName,maxBytes,observerKey,observerId,now=Date.now}){
 const ctx={event,asset,bucketName,maxBytes,now},a=validateR2Authority(await resolveAuthority(event),ctx);
 if(a.mode==='reconcile'&&a.object_version!==version)fail('reconcile_version_unresolved');
 if(!observerKey||observerId!=='welcome_media_observer_hmac_v1')fail('observer_unresolved');
 const h=await bucket.head(a.path);
 if(!metadataMatches(h,a,version)||!h.etag)fail('provider_version_mismatch');
 const obj=await bucket.get(a.path,{onlyIf:{etagMatches:h.etag}});
 if(!metadataMatches(obj,a,version))fail('provider_version_mismatch');
 const providerDigest=await hash(await exactBytes(obj,a.length));if(providerDigest!==a.sha256)fail('provider_hash_mismatch');
 const again=await bucket.head(a.path);if(!metadataMatches(again,a,version)||again.etag!==h.etag)fail('provider_version_changed');
 await stable(resolveAuthority,ctx,a);
 // R2 has a key and opaque version, not Supabase's object UUID. object_id is the
 // exact provider locator, not an invented UUID; paired version identifies object occurrence.
 const observation={purpose:'welcome_public_placement_observation_v1',event,mode:'create',asset,provider:'cloudflare_r2',bucket:a.bucket,
 path:a.path,object_id:a.bucket+'/'+a.path,version,length:a.length,sha256:a.sha256,mime_type:a.mime_type,
 release_sha256:a.release_sha256,authority_ref:a.authority_ref,authority_sha256:a.authority_sha256,observer_id:observerId};
 const signature=hex(await crypto.subtle.sign('HMAC',observerKey,text.encode(JSON.stringify(observation))));
 return {observation,signature};
}
// Private provider execution routine; caller cannot choose bucket, path, rights or signer.
export async function createOnlyR2({event,asset,data,resolveAuthority,bucket,bucketName,maxBytes,observe,finishAtomic,now=Date.now}){
 let attempted=false,staged=false;
 try{
 const ctx={event,asset,bucketName,maxBytes,now},a=validateR2Authority(await resolveAuthority(event),ctx);
 let version;
 if(a.mode==='create'){
  if(a.object_version!=null)fail('create_version_present');
  if(!(data instanceof Uint8Array)||data.byteLength!==a.length||await hash(data)!==a.sha256)fail('source_bytes_mismatch');
  if(await bucket.head(a.path)!==null){staged=true;fail('existing_object_requires_reconciliation');}
  await stable(resolveAuthority,ctx,a);
  attempted=true;
  const obj=await bucket.put(a.path,data,{onlyIf:new Headers({'if-none-match':'*'}),sha256:a.sha256,
     httpMetadata:{contentType:a.mime_type,cacheControl:'no-store'},customMetadata:{sha256:a.sha256,authority_ref:a.event}});
  if(!obj)fail('create_condition_refused'); // atomic no overwrite under concurrency
  if(!metadataMatches(obj,a,obj.version))fail('put_receipt_mismatch');
  staged=true;version=obj.version;
 }else{
  if(data!=null||typeof a.object_version!=='string'||!a.object_version)fail('read_only_reconciliation_required');
  staged=true;version=a.object_version;
 }
 await stable(resolveAuthority,ctx,a);
 // independent configured observer; never sign using user-supplied bytes/metadata
 const out=await observe({event,asset,version});
 const o=out?.observation;
 if(!o||o.event!==event||o.asset!==asset||o.provider!=='cloudflare_r2'||o.bucket!==a.bucket||o.path!==a.path
 ||o.object_id!==a.bucket+'/'+a.path||o.version!==version||o.sha256!==a.sha256||o.length!==a.length
 ||o.mime_type!==a.mime_type||o.authority_sha256!==a.authority_sha256||o.release_sha256!==a.release_sha256
 ||!digest.test(out.signature??''))fail('observation_mismatch');
 await stable(resolveAuthority,ctx,a);
 // Protected receiver verifies signature, withdrawal, current scope, exact origin and replay atomically.
 const receipt=await finishAtomic(out);
 if(receipt?.standing!=='ACT'||receipt.event!==event||receipt.version!==version||receipt.verified_hash!==a.sha256
 ||!digest.test(receipt.receipt_sha256??'')||receipt.admission_effect!==false)fail('protected_receipt_unconfirmed');
 return receipt;
 }catch(e){
 return {standing:'DNR',event,reason:typeof e?.message==='string'&&e.message.startsWith('welcome_r2_')?e.message:'welcome_r2_operation_unconfirmed',
 staged_bytes_may_exist:attempted||staged,admission_effect:false};}
}
