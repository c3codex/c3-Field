import test from 'node:test'
import assert from 'node:assert/strict'
import {publicListingIntent,publicListingDecision} from './profile-card-consent-protocol.mjs'
const prepared={scope:{contract_sha256:'a'.repeat(64)},scope_sha256:'scope',recorded_scope_sha256:'recorded',expected_head:'head'}
test('new public prepare wire explicitly names public listed continuing intent',()=>{const intent=publicListingIntent();assert.equal(intent.access_scope,'public');assert.equal(intent.discoverability,'listed');assert.equal(intent.authorization_lifetime,'continuing_while_qualified');assert.equal(intent.protocol,'public_profile_card_listing_v1')})
test('review approval authorization bind the exact registered consent contract',()=>{for(const action of ['review','approve','authorize']){const p=publicListingDecision({fields:['display_label']},prepared,action);assert.equal(p.public_listing_intent.contract_sha256,'a'.repeat(64));assert.equal(p.scope_sha256,'scope');assert.equal(p.action,action)}})
test('withdrawal preserves safe legacy wire and never requires public re-consent',()=>{const p=publicListingDecision({public_listing_intent:publicListingIntent()},prepared,'withdraw');assert.equal(p.public_listing_intent,undefined);assert.equal(p.scope_sha256,'recorded');assert.equal(p.expected_head,'head')})
test('invalid contract identity cannot form a public decision',()=>{assert.throws(()=>publicListingIntent('wrong'))})

test('a prepared private scope cannot form a public decision',()=>{assert.throws(()=>publicListingDecision({}, {...prepared,scope:{}},'authorize'))})
