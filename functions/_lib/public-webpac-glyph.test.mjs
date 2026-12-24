import test from 'node:test'
import assert from 'node:assert/strict'
import {readPublicWebpacGlyph} from './public-webpac-glyph.mjs'

const projection={standing:'ACT',pac_key:'public_webpac',snapshot:{release_state:'public',authority_effect:'none'}}
const glyph={asset_key:'shared_glyph',member_key:'public_glyph_member',runtime_uri:'/api/free-media?asset=shared_glyph',sha256:'a'.repeat(64),object_version:'11111111-1111-4111-8111-111111111111',width:256,height:256}
const member=()=>({member_key:glyph.member_key,member_kind:'asset',member_role:'presentation_media',source_object_key:glyph.asset_key,runtime_uri:glyph.runtime_uri,integrity_algorithm:'sha256',integrity_value:glyph.sha256,custody_provider:'supabase',custody_identifier:'c3-field-media',custody_location:'current-state-256.webp',release_scope:'registered',metadata:{bytes:100,mime:'image/webp',width:256,height:256,object_version:glyph.object_version}})
test('qualified public member reuses existing custody without a parallel asset record',async()=>{
  for(const [kind,role] of [['asset','presentation_media'],['media','media']]){
    const m={...member(),member_kind:kind,member_role:role},calls=[]
    const asset=await readPublicWebpacGlyph({},projection,glyph,async(...args)=>{calls.push(args);return [m]})
    assert.equal(asset.standing,'registered_public_webpac_member');assert.equal(asset.content_hash,glyph.sha256)
    assert.equal(asset.authoritative_custody_location,'current-state-256.webp')
    assert.deepEqual(calls.map(c=>c[1]),['c3_pac_member'])
    assert.equal(calls[0][3].release_scope,'eq.registered')
    assert.equal(calls[0][3].standing,'eq.active')
  }
})
for(const [name,mutate] of Object.entries({
  'wrong kind':m=>m.member_kind='record', 'wrong role':m=>m.member_role='presentation_manifest',
  'wrong member':m=>m.member_key='other', 'wrong asset':m=>m.source_object_key='other',
  'changed hash':m=>m.integrity_value='b'.repeat(64), 'private release':m=>m.release_scope='private',
  'wrong custody':m=>m.custody_provider='http', 'wrong bucket':m=>m.custody_identifier='private',
  'path traversal':m=>m.custody_location='../private.webp', 'wrong version':m=>m.metadata.object_version='22222222-2222-4222-8222-222222222222',
  'wrong type':m=>m.metadata.mime='text/html','oversized':m=>m.metadata.bytes=2_000_001,
  'wrong dimensions':m=>m.metadata.width=255
}))test(name+' refuses before custody transport',async()=>{
  const m=member();mutate(m)
  await assert.rejects(readPublicWebpacGlyph({},projection,glyph,async()=>[m]),/member_mismatch/)
})
test('missing or duplicate public member refuses',async()=>{
  for(const rows of [[],[member(),member()]])await assert.rejects(readPublicWebpacGlyph({},projection,glyph,async()=>rows),/member_mismatch/)
})
test('private or unresolved projection cannot become public glyph authority',async()=>{
  for(const p of [{...projection,standing:'DNR'},{...projection,snapshot:{release_state:'private',authority_effect:'none'}},{...projection,snapshot:{release_state:'public',authority_effect:'grant'}}]){
    await assert.rejects(readPublicWebpacGlyph({},p,glyph,async()=>{throw Error('should not read')}),/unresolved/)
  }
})
test('the exact Git-deployed approved WebP may use content-addressed Pages custody',async()=>{
  const g={...glyph,object_version:'sha256:'+glyph.sha256},m=member()
  Object.assign(m,{custody_provider:'cloudflare_pages',custody_identifier:'c3-field',custody_location:'welcome/glyphs/charter_of_coherence_v1-display-256.webp'})
  m.metadata.object_version=g.object_version
  assert.equal((await readPublicWebpacGlyph({},projection,g,async()=>[m])).authoritative_custody_provider,'cloudflare_pages')
  for(const change of [x=>x.custody_identifier='other-project',x=>x.custody_location='api/private',x=>x.metadata.object_version='sha256:'+'b'.repeat(64)]){
    const bad=structuredClone(m);change(bad);await assert.rejects(readPublicWebpacGlyph({},projection,g,async()=>[bad]),/member_mismatch/)
  }
})
