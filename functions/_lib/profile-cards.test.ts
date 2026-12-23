import test from 'node:test'
import assert from 'node:assert/strict'
import {profileCardPage} from './profile-cards'
const make=()=>({standing:'ACT',contract:'universal_profile_card_v1',authority_created:false,C2_authorized:false,next_cursor:null,cards:[{public_handle:'profile_'+'1'.repeat(64),card_sha256:'a'.repeat(64),card:{display_label:'Participant',about:'<script>text</script>',private_note:'never return',original:{bytes:'private'}},qualification:'C1_source_verified_C2_passage_held',C2_authorized:false}]})
test('only authorized display fields leave the HTTP adapter',()=>{const page=profileCardPage(make());assert.deepEqual(Object.keys(page!.cards[0].card),['display_label','about']);assert.equal(page!.cards[0].card.about,'<script>text</script>')})
test('C2 access or authority claims refuse the whole page',()=>{for(const field of ['C2_authorized','authority_created']){const input=make();input[field]=true;assert.equal(profileCardPage(input),null)}})
test('duplicate identities and malformed cursors refuse',()=>{const input=make();input.cards.push(input.cards[0]);assert.equal(profileCardPage(input),null);assert.equal(profileCardPage({...make(),next_cursor:23}),null)})
test('unsafe picture source is never emitted',()=>{const input=make();Object.assign(input.cards[0].card,{picture:{mime:'image/svg+xml',bytes_base64:'AAAA',width:1,height:1}});assert.equal(profileCardPage(input),null)})
test('empty qualified directory is distinct from unavailable FREE',()=>{assert.deepEqual(profileCardPage({...make(),cards:[]}),{cards:[],next_cursor:null});assert.equal(profileCardPage({...make(),standing:'DNR'}),null)})

test('private PAC identity and authorization references never leave the public adapter',()=>{const input=make();Object.assign(input.cards[0],{pac_key:'private_subject_identifier',authorization_ref:'private_receipt',registration_sha256:'private_source_hash'});const output=JSON.stringify(profileCardPage(input));assert.ok(!output.includes('private_subject_identifier'));assert.ok(!output.includes('private_receipt'));assert.ok(!output.includes('private_source_hash'))})
