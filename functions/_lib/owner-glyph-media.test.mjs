import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deliverRegisteredOwnerGlyph,serveOwnerFreeMedia} from './owner-glyph-media.mjs';
const bytes=new Uint8Array([82,73,70,70,8,0,0,0,87,69,66,80,0,0,0,0]);
const hash=createHash('sha256').update(bytes).digest('hex');
const owner={subjectKey:'synthetic_owner',subjectType:'individual',envKey:'synthetic_env',envpacKey:'synthetic_envpac',contextRef:'synthetic_context',expiresAt:Date.now()+60_000};
const member={assetKey:'synthetic_asset',standing:'ACT',pacKey:'synthetic_web',surface:'current_state',bindingKey:'synthetic_binding',srcKey:'synthetic_source',srcReceipt:'synthetic_source_receipt',sha256:hash,hashAlgorithm:'sha256',runtimeUri:'/api/free-media?asset=synthetic_asset',provider:'supabase',bucket:'synthetic_private',objectPath:'synthetic.webp',mime:'image/webp',bytes:bytes.length};
const snapshot={standing:'ACT',authority_effect:'none',subjectKey:owner.subjectKey,envKey:owner.envKey,envpacKey:owner.envpacKey,contextRef:owner.contextRef,canonicalHost:'my.c3field.online',releaseEffective:true,withdrawn:false,webpacKey:'synthetic_web',designpacKey:'synthetic_design',designRegistrationSha256:'a'.repeat(64),registrationReceipt:'synthetic_receipt',manifestKey:'synthetic_manifest',manifestSha256:'b'.repeat(64),releaseRef:'synthetic_release',projectionSha:'c'.repeat(64),members:[member]};
const request=(url='https://my.c3field.online/api/my-environment-media?asset=synthetic_asset',headers={authorization:'Bearer synthetic.proof.only'})=>new Request(url,{headers});
const ports=()=>({now:()=>Date.now(),recognize:async()=>({...owner}),freeOwnerPresentation:async()=>structuredClone(snapshot),readCustody:async()=>bytes});
test('recovered delivery returns exact private bytes without a provider redirect',async()=>{
 const r=await deliverRegisteredOwnerGlyph(request(),ports());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('location'),null);assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes);
});
test('anonymous, foreign origin and duplicate selectors refuse before custody access',async()=>{
 for(const req of [request(undefined,{}),request('https://foreign.invalid/api/my-environment-media?asset=synthetic_asset'),request('https://my.c3field.online/api/my-environment-media?asset=synthetic_asset&asset=synthetic_asset')]){
  let reads=0;const p=ports();p.readCustody=async()=>{reads++;return bytes};const r=await deliverRegisteredOwnerGlyph(req,p);assert.notEqual(r.status,200);assert.equal(reads,0);
 }
});
test('wrong owner, withdrawn release and wrong asset hash refuse',async()=>{
 for(const patch of [{envpacKey:'another_owner'},{withdrawn:true},{members:[{...member,sha256:'d'.repeat(64)}]}]){
  const p=ports();p.freeOwnerPresentation=async()=>({...structuredClone(snapshot),...patch});assert.notEqual((await deliverRegisteredOwnerGlyph(request(),p)).status,200);
 }
});
test('withdrawal, owner substitution and release substitution during byte retrieval refuse',async()=>{
 for(const mode of ['withdrawal','owner','release']){
  let retrieved=false;const p=ports();p.readCustody=async()=>{retrieved=true;return bytes};
  p.recognize=async()=>({...owner,...(retrieved&&mode==='owner'?{subjectKey:'another_owner'}:{})});
  p.freeOwnerPresentation=async()=>({...structuredClone(snapshot),...(retrieved&&mode==='withdrawal'?{withdrawn:true}:{}),...(retrieved&&mode==='release'?{releaseRef:'another_release'}:{})});
  assert.notEqual((await deliverRegisteredOwnerGlyph(request(),p)).status,200);
 }
});
test('truncated bytes, wrong file signature, expired context and ambiguous membership refuse',async()=>{
 for(const mode of ['short','signature','expired','duplicate']){
  const p=ports();if(mode==='short')p.readCustody=async()=>bytes.subarray(0,12);
  if(mode==='signature')p.readCustody=async()=>new Uint8Array(bytes.length);
  if(mode==='expired')p.recognize=async()=>({...owner,expiresAt:Date.now()-1});
  if(mode==='duplicate')p.freeOwnerPresentation=async()=>({...structuredClone(snapshot),members:[member,member]});
  assert.notEqual((await deliverRegisteredOwnerGlyph(request(),p)).status,200);
 }
});


test('shared registered artwork uses Source/System provenance without a participant SRC receipt',async()=>{
 const sharedMember={...member,sourceClass:'registered_shared_system',sourceKey:member.srcKey,sourceSha256:hash};
 delete sharedMember.srcKey;delete sharedMember.srcReceipt;
 const p=ports();p.freeOwnerPresentation=async()=>({...structuredClone(snapshot),presentationClass:'shared_system',members:[sharedMember]});
 assert.equal((await deliverRegisteredOwnerGlyph(request(),p)).status,200);
 for(const bad of [{...sharedMember,sourceSha256:'d'.repeat(64)},{...sharedMember,sourceKey:''},{...sharedMember,sourceClass:'caller_claim'}]){
  p.freeOwnerPresentation=async()=>({...structuredClone(snapshot),presentationClass:'shared_system',members:[bad]});
  assert.notEqual((await deliverRegisteredOwnerGlyph(request(),p)).status,200);
 }
 p.freeOwnerPresentation=async()=>({...structuredClone(snapshot),members:[sharedMember]});
 assert.notEqual((await deliverRegisteredOwnerGlyph(request(),p)).status,200);
});

test('protected shared artwork reuses exact public custody without a private-bucket prerequisite',async t=>{
 const project='https://zfihrspxvennjzazxcbj.supabase.co',env={SUPABASE_URL:project,SUPABASE_ANON_KEY:'synthetic-publishable',SUPABASE_SERVICE_ROLE_KEY:'synthetic-server-only',C3_CURRENT_STATE_AUTH_MODE:'supabase_auth_registry_v1'};
 const ref={asset_key:member.assetKey,sha256:hash,runtime_uri:member.runtimeUri,width:1,height:1};
 const composition={schema:'environmental_glyph_composition_v1',surface:'current_state',environment_key:'synthetic_source_env',webpac_key:snapshot.webpacKey,designpac_key:snapshot.designpacKey,registration_sha256:snapshot.designRegistrationSha256,backdrop:ref,glyphs:[{key:'current',media:ref}]};
 let custodyReads=0,bucketReads=0;const manifest={host:'my.c3field.online',runtime_surface:'/my-environment',environmental_glyph_composition:composition};
 t.mock.method(globalThis,'fetch',async input=>{
  const u=new URL(String(input));assert.equal(u.origin,project);
  if(u.pathname==='/rest/v1/rpc/c3_current_state_auth_recognize_v1')return Response.json({standing:'ACT',contract:'current_state_provider_recognition_v1',subject_type:'individual',subject_key:owner.subjectKey,env_key:owner.envKey,envpac_key:owner.envpacKey,authorization_context_ref:owner.contextRef,expires_at:new Date(owner.expiresAt).toISOString(),effect_authority:false,authority_created:false,bearer_issued:false});
  if(u.pathname==='/rest/v1/rpc/c3_current_state_auth_free_v1')return Response.json({standing:'ACT',presentation_class:'shared_system',authority_effect:'none',env_key:owner.envKey,subject_key:owner.subjectKey,envpac_key:owner.envpacKey,web_projection_sha256:snapshot.manifestSha256,web_projection:manifest,source_env_key:'synthetic_source_env',receiver_confirmation:'authenticated_owner_shared_system',free_snapshot_key:'synthetic_snapshot',projection_sha256:snapshot.projectionSha,design_registration_sha256:snapshot.designRegistrationSha256,designpac_key:snapshot.designpacKey,webpac_key:snapshot.webpacKey,projection:{environmental_glyph_composition:composition}});
  if(u.pathname==='/rest/v1/c3_pac_member')return Response.json([u.searchParams.get('member_role')==='eq.presentation_manifest'
   ?{member_key:snapshot.manifestKey,integrity_algorithm:'sha256',integrity_value:snapshot.manifestSha256,metadata:manifest}
   :{member_key:member.bindingKey,custody_provider:'supabase',custody_identifier:'c3-field-media',custody_location:'synthetic.webp',runtime_uri:member.runtimeUri,integrity_algorithm:'sha256',integrity_value:hash,metadata:{mime:'image/webp',bytes:bytes.length,width:1,height:1}}]);
  if(u.pathname==='/rest/v1/c3_pac_registration_receipt')return Response.json([{registration_key:snapshot.registrationReceipt}]);
  if(u.pathname.startsWith('/storage/v1/bucket/')){bucketReads++;return Response.json({id:'c3-field-media',public:true});}
  if(u.pathname==='/storage/v1/object/authenticated/c3-field-media/synthetic.webp'){custodyReads++;return new Response(bytes);}
  throw Error('unexpected receiving path '+u.pathname);
 });
 const result=await serveOwnerFreeMedia(new Request('https://my.c3field.online/api/free-media?asset=synthetic_asset&scope=owner_current_state',{headers:{authorization:'Bearer synthetic.proof.only'}}),env);
 assert.equal(result.status,200);assert.equal(bucketReads,0);assert.equal(custodyReads,1);assert.equal(result.headers.get('location'),null);assert.equal(result.headers.get('cache-control'),'private, no-store');assert.deepEqual(new Uint8Array(await result.arrayBuffer()),bytes);
});
