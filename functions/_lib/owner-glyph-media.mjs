// Recovered Dec. 7 protected media implementation; shared system presentation is distinct from owner state.
import {providerPresentationRpc,readProviderEnvironmentSession} from './provider-current-state.mjs';
const project='https://zfihrspxvennjzazxcbj.supabase.co';
const deliverRegisteredOwnerGlyph=(()=>{
// Candidate: wire these ports only to the existing provider-recognized, owner-scoped native FREE readers.
// Transport and bytes do not create Registry standing or release.
const origin="https://my.c3field.online";
const path="/api/my-environment-media";
const imageLimit=2_000_000;
const key=v=>typeof v==="string"&&/^[a-zA-Z0-9_:-]{1,200}$/.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const fail=(status)=>new Response(null,{status,headers:{"cache-control":"private, no-store","x-content-type-options":"nosniff"}});
function ownerValid(o,now){
 return !!o&&key(o.subjectKey)&&key(o.envKey)&&key(o.envpacKey)&&key(o.contextRef)&&Number.isFinite(o.expiresAt)&&o.expiresAt>now&&o.subjectType==="individual";
}
function snapshot(o,r,assetKey){
 if(!r||r.standing!=="ACT"||r.authority_effect!=="none"||r.subjectKey!==o.subjectKey||r.envKey!==o.envKey||
  r.envpacKey!==o.envpacKey||r.contextRef!==o.contextRef||r.canonicalHost!=="my.c3field.online"||
  !r.releaseEffective||r.withdrawn!==false||!key(r.webpacKey)||!key(r.designpacKey)||!sha(r.designRegistrationSha256)||
  !key(r.registrationReceipt)||!key(r.manifestKey)||!sha(r.manifestSha256)||!Array.isArray(r.members))return null;
 const hits=r.members.filter(m=>m?.assetKey===assetKey);
 if(hits.length!==1)return null;
 const m=hits[0];
 const shared=r.presentationClass==='shared_system';
 const provenance=shared
  ?m.sourceClass==='registered_shared_system'&&key(m.sourceKey)&&m.sourceSha256===m.sha256
  :key(m.srcKey)&&key(m.srcReceipt);
 if(m.standing!=="ACT"||m.pacKey!==r.webpacKey||m.surface!=="current_state"||!key(m.bindingKey)||
  !provenance||!key(m.assetKey)||!sha(m.sha256)||m.hashAlgorithm!=="sha256"||
  m.runtimeUri!=="/api/free-media?asset="+m.assetKey||m.provider!=="supabase"||!key(m.bucket)||
  typeof m.objectPath!=="string"||m.objectPath.length>240||!/^[-A-Za-z0-9_(). /]+\.webp$/.test(m.objectPath)||
  m.objectPath.split("/").some(x=>!x||x==="."||x==="..")||m.mime!=="image/webp"||
  !Number.isSafeInteger(m.bytes)||m.bytes<=12||m.bytes>imageLimit)return null;
 const fingerprint=JSON.stringify([o.subjectKey,o.envKey,o.envpacKey,o.contextRef,o.expiresAt,r.webpacKey,r.designpacKey,
  r.registrationReceipt,r.designRegistrationSha256,r.manifestKey,r.manifestSha256,m.assetKey,m.bindingKey,m.srcKey,m.srcReceipt,r.releaseRef,r.projectionSha,
  m.runtimeUri,m.provider,m.bucket,m.objectPath,m.sha256,m.bytes,r.presentationClass,m.sourceClass,m.sourceKey,m.sourceSha256]);
 return {m,fingerprint};
}
function webp(b){
 return b.length>=12&&String.fromCharCode(...b.subarray(0,4))==="RIFF"&&String.fromCharCode(...b.subarray(8,12))==="WEBP";
}
async function digest(b){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
}
async function deliverRegisteredOwnerGlyph(request,ports){
 try{
  const url=new URL(request.url);
  if(url.origin!==origin||url.pathname!==path)return fail(404);
  if(request.method!=="GET")return fail(405);
  const assetKey=url.searchParams.get("asset");
  if(url.searchParams.size!==1||!key(assetKey))return fail(400);
  // Not a replacement auth service. Use existing same-origin provider recognition, not cookies or caller JSON context.
  if(!/^Bearer [^\s]+$/.test(request.headers.get("authorization")||""))return fail(401);
  const before=await ports.recognize(request);
  if(!ownerValid(before,ports.now()))return fail(401);
  const resolved=snapshot(before,await ports.freeOwnerPresentation(before,assetKey),assetKey);
  if(!resolved)return fail(404);
  const m=resolved.m;
  // Return bounded bytes only from existing custody provider resolver; no redirect or public URL returned.
  const b=await ports.readCustody({provider:m.provider,bucket:m.bucket,objectPath:m.objectPath,maxBytes:m.bytes});
  if(!(b instanceof Uint8Array)||b.byteLength!==m.bytes||!webp(b)||await digest(b)!==m.sha256)return fail(409);
  const after=await ports.recognize(request);
  if(!ownerValid(after,ports.now()))return fail(401);
  const current=snapshot(after,await ports.freeOwnerPresentation(after,assetKey),assetKey);
  if(!current||current.fingerprint!==resolved.fingerprint||after.expiresAt<=ports.now())return fail(409);
  return new Response(b,{status:200,headers:{"content-type":"image/webp","content-length":String(m.bytes),
  "cache-control":"private, no-store","x-content-type-options":"nosniff","cross-origin-resource-policy":"same-origin"}});
 }catch{return fail(503);}
}


return deliverRegisteredOwnerGlyph;
})();

// This code is inserted into the retained protected Current State Worker.
// It uses the existing provider-recognition and owner-private FREE RPCs.
// The limited asset/manifest lookup uses the same server-only Registry read binding as /api/free-media.
// No writer is present. No response row supplies a provider URL or changes standing.
const ownGlyphObject = v => v&&typeof v==='object'&&!Array.isArray(v)?v:null;
const ownGlyphKey = v => typeof v==='string'&&/^[a-zA-Z0-9_:-]{1,200}$/.test(v);
const ownGlyphHash = v => typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const ownGlyphJSON = v => Array.isArray(v)?v.map(ownGlyphJSON):ownGlyphObject(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ownGlyphJSON(v[k])])):v;
async function ownGlyphRegistry(env2,table,columns,where){
 const credential=env2.SUPABASE_SERVICE_ROLE_KEY;
 if(!credential||(env2.SUPABASE_URL||'').replace(/\/$/,'')!==project)throw Error('registered_media_read_unavailable');
 const url=new URL(project+'/rest/v1/'+table);
 url.searchParams.set('select',columns);url.searchParams.set('limit','2');
 for(const [k,v] of Object.entries(where))url.searchParams.set(k,'eq.'+v);
 const res=await fetch(url,{headers:{apikey:credential,Authorization:'Bearer '+credential},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4000)});
 if(!res.ok)throw Error('registered_media_read_refused');
 const body=await res.text();
 if(body.length>131072)throw Error('registered_media_read_oversize');
 const rows=JSON.parse(body);
 if(!Array.isArray(rows))throw Error('invalid_registry_read');
 return rows.length===1?ownGlyphObject(rows[0]):null;
}
async function readOwnGlyphPresentation(session4,env2){
 const release=await providerPresentationRpc(session4,env2);
 const native=release?.presentation_class==='shared_system'?release:release?.current_state_owner_glyph_free;
 const shared=native?.presentation_class==='shared_system';
 if(native?.standing!=='ACT'||native.authority_effect!=='none'||native.envpac_key!==session4.envpacKey||
    (shared&&(native.env_key!==session4.envKey||native.subject_key!==session4.subjectKey))||
    (shared?native.receiver_confirmation!=='authenticated_owner_shared_system':native.receiver_confirmation!=='authenticated_owner_private_release')||!ownGlyphKey(shared?native.free_snapshot_key:native.owner_release_ref)||
    !ownGlyphKey(native.free_snapshot_key)||!ownGlyphHash(native.projection_sha256)||!ownGlyphHash(native.design_registration_sha256)||
    !ownGlyphKey(native.designpac_key)||!ownGlyphKey(native.webpac_key))return null;
 const composition=ownGlyphObject(native.projection?.environmental_glyph_composition);
 if(!composition||composition.surface!=='current_state'||composition.schema!=='environmental_glyph_composition_v1'||
    composition.environment_key!==(shared?native.source_env_key:session4.envKey)||composition.webpac_key!==native.webpac_key||
    composition.designpac_key!==native.designpac_key||composition.registration_sha256!==native.design_registration_sha256||
    !Array.isArray(composition.glyphs)||composition.glyphs.length<1||composition.glyphs.length>64)return null;
 if(shared){
  const [m,receipt]=await Promise.all([
   ownGlyphRegistry(env2,'c3_pac_member','member_key,pac_key,member_kind,member_role,standing,integrity_algorithm,integrity_value,metadata',
    {pac_key:native.webpac_key,member_kind:'record',member_role:'presentation_manifest',standing:'active'}),
   ownGlyphRegistry(env2,'c3_pac_registration_receipt','registration_key,pac_key,registration_sha256,standing',
    {pac_key:native.designpac_key,registration_sha256:native.design_registration_sha256,standing:'registered'})
  ]);
  if(!m||!receipt||!ownGlyphKey(m.member_key)||!ownGlyphKey(receipt.registration_key)||
     !ownGlyphHash(native.web_projection_sha256)||m.integrity_algorithm!=='sha256'||m.integrity_value!==native.web_projection_sha256||
     m.metadata?.host!=='my.c3field.online'||m.metadata?.runtime_surface!=='/my-environment'||
     JSON.stringify(ownGlyphJSON(m.metadata))!==JSON.stringify(ownGlyphJSON(native.web_projection))||
     JSON.stringify(ownGlyphJSON(m.metadata?.environmental_glyph_composition))!==JSON.stringify(ownGlyphJSON(composition)))return null;
  return {native,composition,receipt,manifest:{manifest_key:m.member_key,integrity_value:m.integrity_value,composition}};
 }
 const [manifest,receipt]=await Promise.all([
  ownGlyphRegistry(env2,'c3_webpac_presentation_manifest','manifest_key,canonical_host,canonical_path,pac_key,integrity_algorithm,integrity_value,composition',
  {canonical_host:'my.c3field.online',canonical_path:'/my-environment',pac_key:native.webpac_key}),
  ownGlyphRegistry(env2,'c3_pac_registration_receipt','registration_key,pac_key,registration_sha256,standing',
  {pac_key:native.designpac_key,registration_sha256:native.design_registration_sha256,standing:'registered'})
 ]);
 if(!manifest||!receipt||!ownGlyphKey(manifest.manifest_key)||!ownGlyphKey(receipt.registration_key)||
    manifest.integrity_algorithm!=='sha256'||!ownGlyphHash(manifest.integrity_value)||
    JSON.stringify(ownGlyphJSON(manifest.composition))!==JSON.stringify(ownGlyphJSON(composition)))return null;
 // Content authority comes from the preverified native snapshot and exact matching receipt, not a manifest label.
 return {native,manifest,receipt,composition};
}
async function readOwnGlyphMember(session4,env2,assetKey){
 if(!ownGlyphKey(assetKey))return null;
 const v=await readOwnGlyphPresentation(session4,env2);
 if(!v)return null;
 const refs=[v.composition.backdrop,...v.composition.glyphs.map(x=>x?.media),...(Array.isArray(v.composition.backdrop_choices)?v.composition.backdrop_choices:[])].filter(m=>m?.asset_key===assetKey);
 if(!refs.length||refs.some(m=>m.sha256!==refs[0].sha256||m.runtime_uri!=='/api/free-media?asset='+assetKey))return null;
 const ref=refs[0];
 if(!ownGlyphHash(ref.sha256))return null;
 if(v.native.presentation_class==='shared_system'){
  // PAC Base member custody is the existing authoritative runtime mapping.
  // Shared artwork needs no duplicate c3Ops asset or participant SRC admission.
  const m=await ownGlyphRegistry(env2,'c3_pac_member','member_key,pac_key,member_kind,member_role,source_object_key,standing,custody_provider,custody_identifier,custody_location,runtime_uri,integrity_algorithm,integrity_value,metadata',
   {pac_key:v.native.webpac_key,member_kind:'asset',member_role:'presentation_media',source_object_key:assetKey,standing:'active'});
  if(!m||!ownGlyphKey(m.member_key)||m.custody_provider!=='supabase'||!ownGlyphKey(m.custody_identifier)||
     typeof m.custody_location!=='string'||m.runtime_uri!==ref.runtime_uri||m.integrity_algorithm!=='sha256'||m.integrity_value!==ref.sha256||
     m.metadata?.mime!=='image/webp'||!Number.isSafeInteger(m.metadata?.bytes)||m.metadata.bytes<=12||m.metadata.bytes>2_000_000||
     m.metadata.width!==ref.width||m.metadata.height!==ref.height)return null;
  return {standing:'ACT',authority_effect:'none',presentationClass:'shared_system',subjectKey:session4.subjectKey,envKey:session4.envKey,envpacKey:session4.envpacKey,
   contextRef:session4.authorizationContextRef,canonicalHost:'my.c3field.online',releaseEffective:true,withdrawn:false,
   webpacKey:v.native.webpac_key,designpacKey:v.native.designpac_key,designRegistrationSha256:v.native.design_registration_sha256,
   registrationReceipt:v.receipt.registration_key,manifestKey:v.manifest.manifest_key,manifestSha256:v.manifest.integrity_value,
   releaseRef:v.native.free_snapshot_key,projectionSha:v.native.projection_sha256,
   members:[{standing:'ACT',pacKey:v.native.webpac_key,surface:'current_state',bindingKey:m.member_key,sourceClass:'registered_shared_system',
    sourceKey:m.member_key,sourceSha256:m.integrity_value,assetKey,sha256:ref.sha256,hashAlgorithm:'sha256',runtimeUri:ref.runtime_uri,
    provider:'supabase',bucket:m.custody_identifier,objectPath:m.custody_location,mime:m.metadata.mime,bytes:m.metadata.bytes}]};
 }
 const [a,b]=await Promise.all([
  ownGlyphRegistry(env2,'c3ops_asset_record','asset_key,src_key,standing,public_retrieval_standing,content_hash,hash_algorithm,byte_size,mime_type,authoritative_custody_provider,authoritative_custody_identifier,authoritative_custody_location,free_eligibility,current_free_binding',
   {asset_key:assetKey,owning_system_key:'c3_field'}),
  ownGlyphRegistry(env2,'c3_pac_runtime_binding','binding_key,provider,bucket_name,object_path,runtime_uri,metadata',
   {pac_key:v.native.webpac_key,standing:'active',runtime_uri:ref.runtime_uri})
 ]);
 if(!a||!b||!['operator_approved_webpac_reference','operator_approved_default_environment_visual'].includes(a.standing)||a.free_eligibility!==true||a.hash_algorithm!=='sha256'||a.content_hash!==ref.sha256||a.current_free_binding!==ref.runtime_uri||
    String(a.authoritative_custody_provider).toLowerCase()!=='supabase'||String(b.provider).toLowerCase()!=='supabase'||
    a.public_retrieval_standing!=='held_for_bounded_runtime_binding'||!ownGlyphKey(a.authoritative_custody_identifier)||b.bucket_name!==a.authoritative_custody_identifier||
    b.object_path!==a.authoritative_custody_location||b.metadata?.source_asset_key!==assetKey||!ownGlyphKey(a.src_key))return null;
 const src=await ownGlyphRegistry(env2,'codex_source_reference','source_key,source_hash,readonly,source_status',{source_key:a.src_key});
 if(!src||src.readonly!==true||src.source_status!=='committed'||src.source_hash!==ref.sha256)return null;
 // Shared artwork keeps its exact established custody. An authenticated reader
 // does not make a shared Source/System asset owner-private. Private owner media
 // retains the private-bucket protection; neither branch returns a provider URL.
 const shared=v.native.presentation_class==='shared_system';
 if(!shared&&!await ownGlyphPrivateBucket(env2,b.bucket_name))return null;
 return {standing:'ACT',authority_effect:'none',presentationClass:shared?'shared_system':'owner_private',subjectKey:session4.subjectKey,envKey:session4.envKey,envpacKey:session4.envpacKey,
  contextRef:session4.authorizationContextRef,canonicalHost:'my.c3field.online',releaseEffective:true,withdrawn:false,
  webpacKey:v.native.webpac_key,designpacKey:v.native.designpac_key,designRegistrationSha256:v.native.design_registration_sha256,
  registrationReceipt:v.receipt.registration_key,manifestKey:v.manifest.manifest_key,manifestSha256:v.manifest.integrity_value,
  releaseRef:v.native.presentation_class==='shared_system'?v.native.free_snapshot_key:v.native.owner_release_ref,projectionSha:v.native.projection_sha256,
  members:[{standing:'ACT',pacKey:v.native.webpac_key,surface:'current_state',bindingKey:b.binding_key,...(shared?{sourceClass:'registered_shared_system',sourceKey:src.source_key,sourceSha256:src.source_hash}:{srcKey:src.source_key,srcReceipt:src.source_key}),
   assetKey,sha256:ref.sha256,hashAlgorithm:a.hash_algorithm,runtimeUri:ref.runtime_uri,provider:'supabase',bucket:b.bucket_name,objectPath:b.object_path,mime:a.mime_type,bytes:a.byte_size}]};
}
async function ownGlyphPrivateBucket(env2,bucket){
 if(!ownGlyphKey(bucket)||!env2.SUPABASE_SERVICE_ROLE_KEY)return false;
 const credential=env2.SUPABASE_SERVICE_ROLE_KEY;
 const res=await fetch(project+'/storage/v1/bucket/'+encodeURIComponent(bucket),{
  headers:{apikey:credential,authorization:'Bearer '+credential},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4000)});
 if(!res.ok)return false;
 const raw=await res.text();if(raw.length>16384)return false;
 const b=JSON.parse(raw);return b?.id===bucket&&b.public===false;
}
async function ownGlyphCustody(env2,{bucket,objectPath,maxBytes}){
 // Caller has already checked exact registered bucket and path. The provider is pinned, no redirect.
 const credential=env2.SUPABASE_SERVICE_ROLE_KEY;
 if(!credential)throw Error('private_custody_unavailable');
 const res=await fetch(project+'/storage/v1/object/authenticated/'+encodeURIComponent(bucket)+'/'+objectPath.split('/').map(encodeURIComponent).join('/'),
  {method:'GET',headers:{apikey:credential,authorization:'Bearer '+credential},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(7000)});
 if(!res.ok||!res.body)throw Error('registered_media_custody_unavailable');
 const out=new Uint8Array(maxBytes),reader=res.body.getReader();
 let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(n+value.length>maxBytes)throw Error('registered_media_size_mismatch');out.set(value,n);n+=value.length;}}
 finally{await reader.cancel().catch(()=>{});}
 return out.subarray(0,n);
}
async function serveOwnerFreeMedia(request,env2){
 const proof=(request.headers.get('authorization')||'').slice(7);
 const url=new URL(request.url);
 // Preserve the existing protected owner-media handler, accounting for only this explicit FREE selector.
 if(url.searchParams.size!==2||url.searchParams.getAll('scope').length!==1||url.searchParams.getAll('asset').length!==1)
  return new Response(null,{status:400,headers:{'cache-control':'private, no-store'}});
 url.pathname='/api/my-environment-media';url.searchParams.delete('scope');
 const req=new Request(url,{method:request.method,headers:request.headers});
 return deliverRegisteredOwnerGlyph(req,{
  now:()=>Date.now(),
  recognize:async()=>{const s=await readProviderEnvironmentSession(proof,env2);return Object.assign(s,{contextRef:s.authorizationContextRef,expiresAt:Date.parse(s.expiresAt)});},
  freeOwnerPresentation:(verifiedSession,asset)=>readOwnGlyphMember(verifiedSession,env2,asset),
  readCustody:input=>ownGlyphCustody(env2,input)
 });
}

export {readOwnGlyphPresentation,serveOwnerFreeMedia,deliverRegisteredOwnerGlyph};
