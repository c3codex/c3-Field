import test from 'node:test'
import assert from 'node:assert/strict'
import {onRequestGet} from './c3-field-profile-cards'
const env={SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-only-not-a-credential'}
const invoke=(url:string)=>onRequestGet({request:new Request(url),env} as any)
test('public read uses registered FREE locator, bounded cursor and no-store',async()=>{
 const original=globalThis.fetch;let seen:any
 globalThis.fetch=async(input,init)=>{seen={input,init};return Response.json({standing:'ACT',contract:'universal_profile_card_v1',authority_created:false,C2_authorized:false,cards:[],next_cursor:null})}
 try{const response=await invoke('https://c3field.online/api/c3-field-profile-cards?after=profile_1111111111111111111111111111111111111111111111111111111111111111');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(JSON.parse(seen.init.body),{p_free_call:'c3_public_webpac_encounter',p_selector_type:'encounter',p_selector_value:'c1_profile_card_directory',p_after:'profile_'+'1'.repeat(64),p_limit:25});assert.equal((await response.json() as any).C2_authorized,false)}finally{globalThis.fetch=original}
})
test('caller cannot choose participant, selector or page size',async()=>{for(const query of ['?owner=other','?p_selector_value=other','?limit=1000','?after=a&after=b','?after=private_pac_key'])assert.equal((await invoke('https://c3field.online/api/c3-field-profile-cards'+query)).status,400);assert.equal((await invoke('https://other.invalid/api/c3-field-profile-cards')).status,404)})
test('unqualified read fails held without leaking upstream payload or configuration',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({standing:'DNR',private_source:'hidden'})
 try{const response=await invoke('https://c3field.online/api/c3-field-profile-cards');assert.equal(response.status,409);const text=await response.text();assert.ok(!text.includes('hidden'));assert.ok(!text.includes(env.SUPABASE_SERVICE_ROLE_KEY))}finally{globalThis.fetch=original}
})
