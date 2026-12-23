import{PGlite}from'@electric-sql/pglite';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';import assert from'node:assert/strict';
import{publicListingIntent,publicListingDecision}from'../src/c3_field_connect/profile-card-consent-protocol.mjs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');const prefix='docs/qualification/c1-profile-cards/';
const providers=JSON.parse(read(prefix+'provider-functions.json')),shape=JSON.parse(read(prefix+'catalog-shape.json'));
const db=new PGlite(),checks=[];const report={scope:'Actual recovered FREE, native ProfilePAC postread, owner reader, decision-head and changed owner-consent bodies in catalog-shaped isolation; provider authentication context remains synthetic; no hosted/native acceptance',passed:false,checks};
try{
await db.exec(`CREATE SCHEMA c3_registry_pac_internal;CREATE SCHEMA extensions;
CREATE ROLE service_role;CREATE ROLE authenticated;CREATE ROLE authenticator LOGIN NOSUPERUSER NOBYPASSRLS;
GRANT authenticated TO authenticator;
CREATE ROLE c3_registry_operator_disposition_writer_v2;CREATE ROLE c3_registry_native_profile_reader_v3;
CREATE FUNCTION extensions.digest(bytea,text) RETURNS bytea LANGUAGE sql IMMUTABLE AS $$SELECT CASE WHEN $2='sha256' THEN pg_catalog.sha256($1) ELSE NULL END$$;`);
for(const [name,cols]of Object.entries(shape.tables)){assert.ok(cols,name);await db.exec('CREATE TABLE public.'+name+'('+cols.map(c=>'"'+c.name+'" '+(c.type.startsWith('_')?c.type.slice(1)+'[]':c.type)).join(',')+')')}
await db.exec(`ALTER TABLE measures_persistence_state ADD UNIQUE(persistence_key);CREATE TABLE c3_env_runtime_session(session_key uuid);
CREATE TABLE fixture_provider(ctx jsonb);
CREATE FUNCTION c3_registry_pac_internal.provider_owner_context_v1() RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$SELECT ctx FROM public.fixture_provider$$;
-- Unused WebPAC-review branch required by SQL function binding, never called.
CREATE FUNCTION public.c3_pac_public_payload_v1(text) RETURNS jsonb LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'unrelated_review_branch_not_in_scope';END$$;`);
await db.exec(read(prefix+'native-review-payload.sql'));await db.exec(shape.review);
for(const name of ['free_resolve_pac_encounter_v1','encounter_head_v1','native_profile_postread_v1'])await db.exec(providers.find(x=>x.name===name).definition);
await db.exec(read(prefix+'native-owner-context.sql'));await db.exec(read(prefix+'native-owner-reader.sql'));
await db.exec('ALTER FUNCTION c3_registry_pac_internal.read_owner_profile_v3(text) OWNER TO c3_registry_native_profile_reader_v3;');
await db.exec(read('supabase/proposals/c1-profile-cards/contract-reader.sql'));
await db.exec(read('supabase/proposals/c1-profile-cards/owner-decision.post.sql'));
await db.exec('ALTER FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid) OWNER TO c3_registry_operator_disposition_writer_v2;REVOKE ALL ON FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid) TO authenticated;');
await db.exec(read('supabase/proposals/c1-profile-cards/reader.sql'));
await db.exec('GRANT USAGE ON SCHEMA public,c3_registry_pac_internal,extensions TO authenticated,c3_registry_operator_disposition_writer_v2,c3_registry_native_profile_reader_v3;GRANT SELECT ON ALL TABLES IN SCHEMA public TO c3_registry_operator_disposition_writer_v2,c3_registry_native_profile_reader_v3;GRANT INSERT ON measures_persistence_state TO c3_registry_operator_disposition_writer_v2;GRANT UPDATE(grant_key) ON c3_envpac_access_grant TO c3_registry_operator_disposition_writer_v2;REVOKE SELECT ON system_process_registry FROM c3_registry_operator_disposition_writer_v2;REVOKE ALL ON FUNCTION public.free_resolve_pac_encounter_v1(text,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.free_resolve_pac_encounter_v1(text,text,text) TO service_role;');
const insert=async(t,v)=>db.query('INSERT INTO public.'+t+' SELECT * FROM jsonb_populate_record(NULL::public.'+t+',$1::jsonb)',[JSON.stringify(v)]);
const one=async(q,p=[])=> (await db.query(q,p)).rows[0];
await insert('c3_environment',{env_key:'connect',is_active:true,is_canonical:true,environment_class:'c1_connect_environment',standing:'governed_environment'});
await insert('c3_envpac',{envpac_key:'connect_pac',env_key:'connect',is_effective:true,standing:'effective',owner_subject_type:'system',owner_subject_key:'field',effective_at:'2026-01-01'});
await insert('c3_current_state',{current_state_key:'connect_current',env_key:'connect',is_current:true,effective_at:'2026-01-01'});
const contract={contract:'universal_profile_card_v1',receiving_pac_key:'directory',receiving_envpac_key:'connect_pac',free_call_key:'c3_public_webpac_encounter',selector_type:'encounter',selector_value:'c1_profile_card_directory',audience:'c3field_connect_canopy',access_scope:'public',discoverability:'listed',qualification:'C1_source_verified_C2_passage_held',consent_protocol:'public_profile_card_listing_v1',authorization_lifetime:'continuing_while_qualified',public_identifiers:'scoped_opaque_handle_and_selected_card_digest'};
await insert('system_process_registry',{process_key:'c1_profile_card_encounter_v1',status:'active',authority_state:'operator_confirmed_registered',metadata:{contract}});
const contractSha=(await one("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') h",[JSON.stringify(contract)])).h;
const projection={profile_card_directory:{contract_key:'c1_profile_card_encounter_v1',contract_sha256:contractSha}};
const projectionSha=(await one("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') h",[JSON.stringify(projection)])).h;
await insert('c3_free_call',{free_call_key:contract.free_call_key,standing:'active',requires_pac_snapshot:true,surface_class:'c3_field'});
await insert('c3_pac',{pac_key:'directory',envpac_key:'connect_pac',pac_type:'c3WebPac',is_effective:true,registration_protocol:'registrar_v1',schema_key:'directory_schema',registration_sha256:'d'.repeat(64),owner_subject_type:'system',owner_subject_key:'field',owner_environment_key:'connect',release_state:'public_release_authorized'});
await insert('c3_pac_schema',{schema_key:'directory_schema',pac_type:'c3WebPac',standing:'active',is_active:true,requires_c3_model_binding:true});
await insert('c3_pac_model_binding',{pac_key:'directory',env_key:'connect',circuit_key:'c1',relation_role:'directory',standing:'active'});
await insert('c3_free_pac_snapshot',{free_snapshot_key:'directory_snapshot',pac_key:'directory',free_call_key:contract.free_call_key,selector_type:'encounter',selector_value:contract.selector_value,standing:'active',schema_key:'directory_schema',registration_sha256:'d'.repeat(64),projection,projection_sha256:projectionSha,encounter_key:'profile_cards',surface_type:'c3_field'});
await insert('c3_pac_encounter_scope',{pac_key:'directory',free_call_key:contract.free_call_key,selector_type:'encounter',selector_value:contract.selector_value,standing:'active',encounter_key:'profile_cards',surface_type:'c3_field'});
await insert('c3_pac_registration_receipt',{pac_key:'directory',standing:'registered',registration_sha256:'d'.repeat(64),registration_key:'directory_registration'});
await insert('c3_current_accrual',{subject_type:'system',subject_key:'field',env_key:'connect',envpac_key:'connect_pac',current_state_key:'connect_current',source_class:'pac',source_pac_key:'directory',source_key:'pac_registration:directory:c1',relation_standing:'registered',evidence_ref:'pac_registration:directory_registration'});
async function source(i){
 const owner='owner_'+i,env='env_'+i,ep='ep_'+i,pac='profile_'+i,ev='00000000-0000-0000-0000-'+String(i).padStart(12,'0');
 await insert('c3_environment',{env_key:env,is_active:true,environment_class:'c3me_individual_environment',standing:'c1_connected'});
 await insert('c3_envpac',{envpac_key:ep,env_key:env,owner_subject_type:'individual',owner_subject_key:owner,is_effective:true,standing:'effective',effective_at:'2026-01-01'});
 await insert('c3_current_state',{env_key:env,current_state_key:'current_'+i,standing:'c1_personal_environment',is_current:true,effective_at:'2026-01-01'});
 await insert('c3_envpac_access_grant',{grant_key:'grant_'+i,envpac_key:ep,subject_type:'individual',subject_key:owner,relation_role:'owner',standing:'active',granted_at:'2026-01-01',metadata:{owner_generation_protocol:'owner_grant_v2'},scope:{}});
 await insert('c3_pac_schema',{schema_key:'native_schema_'+i,pac_type:'ProfilePAC',standing:'active',is_active:true});
 await insert('c3_pac',{pac_key:pac,envpac_key:ep,pac_type:'ProfilePAC',version:'v1',is_effective:true,registration_protocol:'src_native_v1',schema_key:'native_schema_'+i,owner_subject_type:'individual',owner_subject_key:owner,owner_environment_key:env,custodian_subject_type:'individual',custodian_subject_key:owner,release_state:'private',boundary_evaluation_key:ev});
 await insert('c3_profile_pac',{pac_key:pac,profile_key:'source_'+i,profile_class:'individual',subject_type:'individual',subject_key:owner,display_label:'Participant '+i,visibility_scope:'private',metadata:{personalization:{about:'Approved about '+i,interests:'private unselected'}}});
 await insert('c3_pac_model_binding',{pac_key:pac,env_key:env,circuit_key:'c1',relation_role:'private_profile',standing:'active',boundary_evaluation_key:ev});
 const hash=(await one(`SELECT encode(sha256(convert_to(((to_jsonb(p)-ARRAY['created_at','updated_at','content_sha256','contract_key','effective_at','superseded_at','registration_protocol','registration_sha256','boundary_evaluation_key','registered_at','registrar_role_call_key'])||jsonb_build_object('is_effective',true,'profile',to_jsonb(pr)-ARRAY['pac_key','created_at','updated_at'],'model_bindings',jsonb_build_array(jsonb_build_object('env_key',$2::text,'circuit_key','c1','relation_role','private_profile')),'members','[]'::jsonb,'relations','[]'::jsonb,'encounter_scopes','[]'::jsonb))::text,'UTF8')),'hex') h FROM c3_pac p JOIN c3_profile_pac pr USING(pac_key) WHERE p.pac_key=$1`,[pac,env])).h;
 await db.query('UPDATE c3_pac SET registration_sha256=$2,content_sha256=$2 WHERE pac_key=$1',[pac,hash]);
 await insert('c3_pac_boundary_evaluation',{evaluation_key:ev,presented_pac_key:pac,presented_pac_type:'ProfilePAC',presented_registration_sha256:hash,notchazz_result:'PASS',expected_envpac_key:ep,owner_subject_type:'individual',owner_subject_key:owner,owner_environment_key:env,observed_evidence:{contract:'src_native_profile_v1'}});
 return {i,pac,owner,env,ep,ctx:{standing:'ACT',subject_type:'individual',subject_key:owner,env_key:env,envpac_key:ep,current_state_key:'current_'+i,context_digest:String(i).repeat(64),session_key:ev,grant_key:'grant_'+i,expires_at:'2099-01-01T00:00:00Z',authority_created:false,effect_authorized:false}};
}
const a=await source(1),b=await source(2);
const priv=await one("SELECT has_table_privilege('c3_registry_operator_disposition_writer_v2','public.system_process_registry','SELECT') registry_read,has_function_privilege('c3_registry_operator_disposition_writer_v2','public.free_resolve_pac_encounter_v1(text,text,text)','EXECUTE') free_execute");
assert.equal(priv.registry_read,false);assert.equal(priv.free_execute,false);checks.push('Consent integration works without broad Registry SELECT or generic FREE EXECUTE grants to the writer');

const root=async()=>{await db.exec('SET SESSION AUTHORIZATION postgres;RESET ROLE')};
async function asOwner(o,fn,inTransaction=false){
 await root();await db.exec('TRUNCATE fixture_provider');await insert('fixture_provider',{ctx:o.ctx});await db.exec('SET SESSION AUTHORIZATION authenticator;SET ROLE authenticated');
 // An expected protected refusal aborts its transaction. Restore the savepoint
 // under the same owner context before attempting session/role cleanup.
 if(inTransaction)await db.exec('SAVEPOINT owner_call');
 try{
  const result=await fn();
  if(inTransaction)await db.exec('RELEASE SAVEPOINT owner_call');
  return result;
 }catch(e){
  if(inTransaction)await db.exec('ROLLBACK TO SAVEPOINT owner_call; RELEASE SAVEPOINT owner_call');
  throw e;
 }finally{await root()}
}
async function call(o,payload,request=null,inTransaction=false){return asOwner(o,async()=>(await one('SELECT c3_registry_pac_internal.native_profile_owner_decision_v1($1,$2::jsonb,$3::uuid) r',[o.ctx.context_digest,JSON.stringify(payload),request])).r,inTransaction)}
async function prepare(o,listing=true){return asOwner(o,async()=>{const r=(await one('SELECT c3_registry_pac_internal.read_owner_profile_v3($1) r',[o.ctx.context_digest])).r;assert.equal(r.standing,'ACT');return (await one('SELECT c3_registry_pac_internal.native_profile_owner_decision_v1($1,$2::jsonb,NULL) r',[o.ctx.context_digest,JSON.stringify({action:'prepare',audience:contract.audience,fields:['display_label','about'],...(listing?{public_listing_intent:publicListingIntent()}:{}),expected_pac_key:r.expected_pac_key,expected_sha256:r.expected_sha256})])).r})}
const body=(p,action,listing=true)=>{const payload={action,audience:contract.audience,fields:['display_label','about'],expected_pac_key:p.scope.pac_key,expected_sha256:p.scope.profile_state_sha256};return listing?publicListingDecision(payload,p,action):{...payload,scope_sha256:p.scope_sha256,expected_head:p.expected_head}};
let sequence=100;const rid=()=> '00000000-0000-0000-0000-'+String(sequence++).padStart(12,'0');
const page=async()=>{await root();return (await one('SELECT public.read_registered_profile_cards_v1($1,$2,$3) r',[contract.free_call_key,contract.selector_type,contract.selector_value])).r};
const free=(await one('SELECT public.free_resolve_pac_encounter_v1($1,$2,$3) r',[contract.free_call_key,contract.selector_type,contract.selector_value])).r;assert.equal(free.standing,'ACT');checks.push('Actual recovered FREE resolves the registered directory fixture with model/current/accrual lineage');
assert.equal((await page()).cards.length,0);checks.push('Qualified native source without exact public-card consent remains undisclosed');
await asOwner(a,async()=>{await assert.rejects(()=>db.query('SELECT c3_registry_pac_internal.profile_card_contract_v1()'));await assert.rejects(()=>db.query('SELECT public.read_registered_profile_cards_v1($1,$2,$3)',[contract.free_call_key,contract.selector_type,contract.selector_value]))});checks.push('Authenticated callers cannot bypass the owner gateway or invoke the service-only directory adapter directly');
// Exact old client shape still records only its original private proposal.
let legacy=await prepare(a,false);assert.equal(legacy.scope.card_contract,'proposed_profile_card_v1');
for(const action of ['review','approve','authorize']){await call(a,body(legacy,action,false),rid());legacy=await prepare(a,false)}
assert.equal((await page()).cards.length,0);const privateRows=(await db.query("SELECT * FROM measures_persistence_state WHERE governed_state#>>'{scope,card_contract}'='proposed_profile_card_v1' ORDER BY persistence_key")).rows;assert.equal(privateRows.length,3);assert.ok(privateRows.every(x=>x.governed_state.expires_at==='2099-01-01T00:00:00Z'));
checks.push('Stale pre-review client protocol preserves bounded private decisions and cannot create a public listing');
let prepared=await prepare(a);assert.equal(prepared.scope.card_contract,'universal_profile_card_v1');assert.equal(prepared.scope.target_envpac_key,'connect_pac');assert.equal(prepared.scope.discoverability,'listed');assert.equal(prepared.scope.access_scope,'public');checks.push('Actual native owner reader and changed consent receiver prepare exact C1 public scope from the registered contract');
await assert.rejects(()=>call(a,body(prepared,'review',false),rid()));checks.push('Omitting explicit public intent cannot commit even a freshly prepared public scope');
for(const key of ['protocol','contract_key','access_scope','discoverability','authorization_lifetime','contract_sha256']){const request=body(prepared,'review');request.public_listing_intent={...request.public_listing_intent,[key]:'mismatch'};await assert.rejects(()=>call(a,request,rid()))}
const incomplete=body(prepared,'review');delete incomplete.public_listing_intent.contract_sha256;await assert.rejects(()=>call(a,incomplete,rid()));checks.push('Missing or mismatched public scope, lifetime, protocol and exact registered contract identity refuse protected consent');
await assert.rejects(()=>call(a,body(prepared,'approve'),rid()));checks.push('Actual consent receiver refuses approval without exact prior review');
for(const action of ['review','approve']){await call(a,body(prepared,action),rid());prepared=await prepare(a)}
const authBody=body(prepared,'authorize'),authId=rid();await call(a,authBody,authId);
assert.equal((await call(a,authBody,authId)).idempotent,true);checks.push('Review, approval, authorization and exact retry use the actual persistent decision/head functions');
let resolved=await page();assert.equal(resolved.cards.length,1);assert.deepEqual(resolved.cards[0].card,{display_label:'Participant 1',about:'Approved about 1'});assert.equal(resolved.cards[0].C2_authorized,false);assert.ok(!('pac_key' in resolved.cards[0]));assert.match(resolved.cards[0].public_handle,/^profile_[a-f0-9]{64}$/);checks.push('Actual FREE + native ProfilePAC postread + actual owner authorization resolve only selected fields');
const publicRows=(await db.query("SELECT * FROM measures_persistence_state WHERE governed_state#>>'{scope,consent_protocol}'='public_profile_card_listing_v1' AND governed_state->>'action'='authorize'")).rows;
assert.equal(publicRows.length,1);assert.equal(publicRows[0].governed_state.expires_at,null);assert.equal(publicRows[0].governed_state.authorization_lifetime,'continuing_while_qualified');
a.ctx.expires_at='2000-01-01T00:00:00Z';assert.equal((await page()).cards.length,1);await assert.rejects(()=>prepare(a));checks.push('Browser session expiry retains continuing qualified consent while refusing new decisions from expired invocation');
a.ctx.expires_at='2099-01-01T00:00:00Z';a.ctx.session_key='00000000-0000-0000-0000-000000009999';assert.equal((await prepare(a)).authorization_current,true);assert.equal((await page()).cards.length,1);checks.push('Renewed owner session recognizes persistent exact listing without new review or founding confirmation');
assert.deepEqual((await db.query("SELECT * FROM measures_persistence_state WHERE governed_state#>>'{scope,card_contract}'='proposed_profile_card_v1' ORDER BY persistence_key")).rows,privateRows);checks.push('Public protocol and renewal leave every old private receipt and bounded expiry byte-equivalent');
await assert.rejects(()=>call(b,authBody,rid()));checks.push('Separate owner cannot adopt another source/version authorization');
let bounded=await prepare(b,false);await call(b,body(bounded,'review',false),rid());
await db.exec("BEGIN;UPDATE measures_persistence_state SET governed_state=jsonb_set(governed_state,'{expires_at}','\"2000-01-01T00:00:00Z\"') WHERE environment_key='env_2' AND governed_state->>'action'='review'");
try{
 const expired=await one("SELECT count(*)::int n FROM measures_persistence_state WHERE environment_key='env_2' AND governed_state->>'action'='review' AND governed_state->>'expires_at'='2000-01-01T00:00:00Z'");
 assert.equal(expired.n,1,'exact expired private review fixture');
 bounded=await prepare(b,false);
 await assert.rejects(()=>call(b,body(bounded,'approve',false),rid(),true),e=>e.code==='42501'&&e.message==='profile_review_authority_expired_or_changed');
}finally{await db.exec('ROLLBACK');await root()}
checks.push('Legacy bounded private-review expiry still refuses approval after provider renewal');
prepared=await prepare(b);for(const action of ['review','approve','authorize']){await call(b,body(prepared,action),rid());prepared=await prepare(b)}
assert.equal((await page()).cards.length,2);checks.push('Two independently scoped owners use the same contract and registered reader');
prepared=await prepare(a);const withdraw=body(prepared,'withdraw');assert.ok(!('public_listing_intent' in withdraw));await db.query("UPDATE system_process_registry SET status='held'");await call(a,withdraw,rid());await db.query("UPDATE system_process_registry SET status='active'");resolved=await page();assert.deepEqual(resolved.cards.map(c=>c.card.display_label),['Participant 2']);checks.push('Fresh authenticated withdrawal needs no listing re-consent and remains available while public contract is held');checks.push('Actual withdrawal head removes only its owner card on subsequent FREE resolution');
await assert.rejects(()=>call(a,authBody,authId));checks.push('Old authorization retry cannot revive a withdrawn decision');
const deny=async(name,sql,all=false)=>{await db.exec('BEGIN;'+sql);try{const r=await page();assert.equal(all?r.standing:r.cards.length,all?'DNR':0);checks.push(name)}finally{await db.exec('ROLLBACK')}};
await deny('Actual native source-integrity verifier refuses tampered registered content',"UPDATE c3_profile_pac SET display_label='tampered' WHERE pac_key='profile_2'");
await deny('Actual FREE refuses tampered directory projection',"UPDATE c3_free_pac_snapshot SET projection='{}'",true);
await deny('Actual FREE refuses missing registered CURRENT/accrual lineage',"DELETE FROM c3_current_accrual",true);
await deny('Unqualified source grant is not replaced by public directory standing',"UPDATE c3_envpac_access_grant SET revoked_at=now() WHERE envpac_key='ep_2'");
assert.equal((await one('SELECT count(*) n FROM c3_current_accrual')).n,1);checks.push('All encounters retain source CURRENT; only the seeded directory registration accrual exists');
report.passed=true;
}catch(e){report.error={message:e.message,code:e.code};process.exitCode=1}finally{await db.close();writeFileSync(new URL('../docs/qualification/c1-profile-cards/actual-chain-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))}
