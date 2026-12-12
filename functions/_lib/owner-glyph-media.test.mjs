import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deliverRegisteredOwnerGlyph} from './owner-glyph-media.mjs';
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
