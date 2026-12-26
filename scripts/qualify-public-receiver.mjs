import assert from 'node:assert/strict'
import {readPublicCardPage,publicCredential} from '../src/c3_field_connect/public-card-receiver.mjs'
const key=role=>'header.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.signature'
const conf={VITE_SUPABASE_URL:'https://fixture.invalid',VITE_SUPABASE_ANON_KEY:key('anon')}
let seen
const f=async(u,o)=>{seen={u:String(u),...o};return {ok:true}}
await readPublicCardPage(null,new AbortController().signal,conf,f)
assert.equal(seen.u,'https://fixture.invalid/rest/v1/rpc/read_registered_profile_cards_v1')
assert.equal(seen.credentials,'omit');assert.equal(seen.cache,'no-store')
assert.deepEqual(Object.keys(JSON.parse(seen.body)).sort(),['p_after','p_free_call','p_limit','p_selector_type','p_selector_value'].sort())
assert.equal(publicCredential(key('service_role')),false)
await assert.rejects(()=>readPublicCardPage(null,null,{...conf,VITE_SUPABASE_ANON_KEY:key('service_role')},f))
await assert.rejects(()=>readPublicCardPage(null,null,{...conf,VITE_SUPABASE_ANON_KEY:'sb_secret_dont_send'},f))
await assert.rejects(()=>readPublicCardPage('private-pac-key',null,conf,f))
await assert.rejects(()=>readPublicCardPage(null,null,{...conf,VITE_SUPABASE_URL:'http://fixture.invalid'},f))
await readPublicCardPage(null,null,{...conf,VITE_SUPABASE_ANON_KEY:'sb_publishable_fixture'},f);assert.ok(!('authorization'in seen.headers))
console.log('PASS: bounded direct public receiver, no browser owner/session credential, public-only key, no-store, no arbitrary target or cursor; transport fixture, not hosted acceptance')
