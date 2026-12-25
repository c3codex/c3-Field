import{PGlite}from'@electric-sql/pglite';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';import assert from'node:assert/strict';
import{publicListingIntent,publicListingDecision}from'../src/c3_field_connect/profile-card-consent-protocol.mjs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');const prefix='docs/qualification/c1-profile-cards/';
const providers=JSON.parse(read(prefix+'provider-functions.json')),shape=JSON.parse(read(prefix+'catalog-shape.json'));
const db=new PGlite(),checks=[];const report={scope:'Actual prior FREE, native owner/source, SRC1 candidate, native CURRENT qualify/persist/verify and actual accrual insert and deferred commit guards; role call RLS and exact attribution fixture; two synthetic providers; stable persistent SRC from PAC-held identity, exact lineage, continuing scoped authorization and public anon boundary; no production evidence or hosted acceptance',passed:false,checks};
try{
await db.exec("CREATE ROLE fixture_super SUPERUSER LOGIN; SET SESSION AUTHORIZATION fixture_super; ALTER ROLE postgres RENAME TO supabase_admin; CREATE ROLE postgres SUPERUSER LOGIN; SET SESSION AUTHORIZATION supabase_admin; CREATE ROLE c3_registry_operator_disposition_writer_v2; GRANT c3_registry_operator_disposition_writer_v2 TO postgres WITH ADMIN TRUE, INHERIT FALSE, SET FALSE; GRANT CREATE ON SCHEMA public TO postgres; SET SESSION AUTHORIZATION postgres;");
await db.exec(`CREATE SCHEMA c3_registry_pac_internal;CREATE SCHEMA extensions;
CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE ROLE authenticator LOGIN NOSUPERUSER NOBYPASSRLS;
GRANT authenticated TO authenticator;
CREATE ROLE c3_registry_native_profile_reader_v3;CREATE ROLE c3_registry_notchazz_native_writer_v2;
CREATE FUNCTION extensions.digest(bytea,text) RETURNS bytea LANGUAGE sql IMMUTABLE AS $$SELECT CASE WHEN $2='sha256' THEN pg_catalog.sha256($1) ELSE NULL END$$;`);
for(const [name,cols]of Object.entries(shape.tables)){assert.ok(cols,name);await db.exec('CREATE TABLE public.'+name+'('+cols.map(c=>'"'+c.name+'" '+(c.type.startsWith('_')?c.type.slice(1)+'[]':c.type)).join(',')+')')}
const extra=JSON.parse(read('accrual-extra-columns.json'));
for(const [table,cols] of Object.entries(Object.groupBy(extra,x=>x.table_name)))await db.exec('CREATE TABLE public.'+table+'('+cols.map(x=>'"'+x.name+'" '+x.type).join(',')+')');
await db.exec(`ALTER TABLE measures_persistence_state ADD UNIQUE(persistence_key);ALTER TABLE measures_persistence_state ALTER COLUMN persisted_at SET DEFAULT clock_timestamp();
ALTER TABLE c3_current_accrual ADD UNIQUE(idempotency_key);ALTER TABLE c3_ci_role_call ADD UNIQUE(role_call_key);CREATE TABLE c3_env_runtime_session(session_key uuid);
CREATE TABLE fixture_provider(ctx jsonb);
CREATE FUNCTION c3_registry_pac_internal.provider_owner_context_v1() RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$SELECT ctx FROM public.fixture_provider$$;
-- Unused WebPAC-review branch required by SQL function binding, never called.
CREATE FUNCTION public.c3_pac_public_payload_v1(text) RETURNS jsonb LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'unrelated_review_branch_not_in_scope';END$$;`);
await db.exec(read(prefix+'native-review-payload.sql'));await db.exec(shape.review);
for(const name of ['free_resolve_pac_encounter_v1','encounter_head_v1','native_profile_postread_v1'])await db.exec(providers.find(x=>x.name===name).definition);
await db.exec(read(prefix+'native-owner-context.sql'));await db.exec(read(prefix+'native-owner-reader.sql'));
await db.exec('ALTER FUNCTION c3_registry_pac_internal.read_owner_profile_v3(text) OWNER TO c3_registry_native_profile_reader_v3;');
for(const t of ['c3_profile_pac','c3_pac','c3_envpac_access_grant','measures_persistence_state','c3_envpac','c3_current_state','c3_current_accrual','c3_pac_boundary_evaluation']){
 await db.exec('ALTER TABLE public.'+t+' ENABLE ROW LEVEL SECURITY; CREATE POLICY fixture_protected_read ON public.'+t+' FOR SELECT TO c3_registry_operator_disposition_writer_v2,c3_registry_native_profile_reader_v3,c3_registry_notchazz_native_writer_v2 USING(true);');
}
await db.exec("CREATE POLICY fixture_protected_append ON measures_persistence_state FOR INSERT TO c3_registry_operator_disposition_writer_v2 WITH CHECK(true); CREATE POLICY fixture_lock_grant ON c3_envpac_access_grant FOR UPDATE TO c3_registry_operator_disposition_writer_v2 USING(true) WITH CHECK(true);");
await db.exec(read('supabase/proposals/c1-profile-cards/current-validator.pre.sql'));
await db.exec('REVOKE ALL ON FUNCTION public.c3_validate_current_accrual_v1(text,text,text,text,text,text,text,text,text,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.c3_validate_current_accrual_v1(text,text,text,text,text,text,text,text,text,text) TO c3_registry_notchazz_native_writer_v2;');
const restored=JSON.parse(read('accrual-preimages.json'));
for(const n of ['qualify_native_current_accrual_v1','verify_native_current_accrual_return_v1','persist_native_current_accrual_v1','native_current_accrual_guard_v1','c3_current_accrual_provenance_guard_v1'])await db.exec(restored.find(x=>x.proname===n).definition);
await db.exec("ALTER FUNCTION c3_registry_pac_internal.qualify_native_current_accrual_v1(text,text,text,text,text,uuid) OWNER TO c3_registry_notchazz_native_writer_v2; GRANT USAGE ON SCHEMA public,c3_registry_pac_internal TO c3_registry_notchazz_native_writer_v2; GRANT SELECT ON c3_ci_role_call_rule,c3_ci_role_call TO c3_registry_notchazz_native_writer_v2; GRANT INSERT ON c3_ci_role_call TO c3_registry_notchazz_native_writer_v2;");
await db.exec(read('supabase/proposals/c1-profile-cards/owner-decision.live.pre.sql'));
await db.exec('ALTER FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid) OWNER TO c3_registry_operator_disposition_writer_v2;REVOKE ALL ON FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid) FROM PUBLIC;');
await db.exec(read('native-provider-gateway.pre.sql'));
await db.exec("ALTER FUNCTION public.c3_current_state_auth_operation_v1(text,jsonb) OWNER TO c3_registry_operator_disposition_writer_v2; REVOKE ALL ON FUNCTION public.c3_current_state_auth_operation_v1(text,jsonb) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.c3_current_state_auth_operation_v1(text,jsonb) TO authenticated;");

const role='c3_registry_operator_disposition_writer_v2';
await db.exec("GRANT USAGE ON SCHEMA c3_registry_pac_internal TO "+role+"; ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO postgres,anon,authenticated,service_role; SET SESSION AUTHORIZATION supabase_admin; ALTER ROLE postgres NOSUPERUSER; SET SESSION AUTHORIZATION postgres;");
const one=async q=>(await db.query(q)).rows[0];
const before=await one("SELECT current_user::text AS usr,session_user::text AS sess,(SELECT rolsuper FROM pg_roles WHERE rolname='postgres') super,pg_has_role('postgres','"+role+"','SET') can_set,pg_has_role('postgres','"+role+"','USAGE') can_inherit,has_schema_privilege('"+role+"','c3_registry_pac_internal','CREATE') can_create,(SELECT encode(sha256(convert_to(nspacl::text,'UTF8')),'hex') FROM pg_namespace WHERE nspname='c3_registry_pac_internal') acl_sha");
assert.deepEqual([before.usr,before.sess,before.super,before.can_set,before.can_inherit,before.can_create],['postgres','postgres',false,false,false,false]);
const memberQuery="SELECT pg_get_userbyid(grantor) AS grantor,admin_option,inherit_option,set_option FROM pg_auth_members WHERE roleid='"+role+"'::regrole AND member='postgres'::regrole ORDER BY pg_get_userbyid(grantor)";
const members=(await db.query(memberQuery)).rows;
assert.deepEqual(members,[{grantor:'supabase_admin',admin_option:true,inherit_option:false,set_option:false}]);
const fixtureSha=before.acl_sha;
const replaceSeal=t=>t.replaceAll('de0bd6e4b4ed48d256096616894d4484e85520a1b27fa31505f138e830b1a660',fixtureSha);
const loadOld=p=>replaceSeal(read('owner-hop-correction/'+p));
const loadFix=p=>replaceSeal(read('native-default-acl-correction/'+p));
const defaults=await one("select defaclacl::text as acl from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace where d.defaclrole='postgres'::regrole and n.nspname='public' and d.defaclobjtype='f'");
assert.equal(defaults.acl,'{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}');
const forward=loadFix('FORWARD.native-acl.review.sql'),recovery=loadFix('RECOVERY.native-acl.review.sql'),readback=loadFix('READBACK.native-acl.sql');
const sealed=async()=>{
  assert.deepEqual((await db.query(memberQuery)).rows,members);
  const after=await one("SELECT pg_has_role('postgres','"+role+"','SET') can_set,pg_has_role('postgres','"+role+"','USAGE') can_inherit,has_schema_privilege('"+role+"','c3_registry_pac_internal','CREATE') can_create,(SELECT encode(sha256(convert_to(nspacl::text,'UTF8')),'hex') FROM pg_namespace WHERE nspname='c3_registry_pac_internal') acl_sha");
  assert.deepEqual(after,{can_set:false,can_inherit:false,can_create:false,acl_sha:fixtureSha});
};
await assert.rejects(()=>db.exec(read('native-default-acl-correction/FORWARD.native-acl.review.sql')),e=>e.message==='sealed_owner_maintenance_preimage_mismatch');await db.exec('ROLLBACK');await sealed();checks.push('Original production schema ACL digest refuses synthetic fixture; rollback restores seals');

const prev=loadOld('FORWARD.owner-hop.review.sql');
await assert.rejects(()=>db.exec(prev),e=>e.message==='pavilion_catalog_mismatch');
await db.exec('ROLLBACK');await sealed();assert.equal((await one("SELECT to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') AS fn")).fn,null);checks.push('Prior owner-hop candidate reproduces native catalog mismatch with exact provider default execute grants; rollback clean');
const aclOld='{postgres=X/postgres,anon=X/postgres}',aclObserved='{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}';
assert.equal(prev.split(aclOld).length,2);
const diagnostic=prev.replace(aclOld,aclObserved).replace(/COMMIT;\n$/,'');
await db.exec(diagnostic);
const rpcAcl=await one("SELECT proacl::text acl FROM pg_proc WHERE oid='public.read_registered_profile_cards_v1(text,text,text,text,integer)'::regprocedure");
assert.equal(rpcAcl.acl,aclObserved);
await db.exec('ROLLBACK');await sealed();checks.push('Synthetic diagnostic alters only expected public RPC ACL in final guard: every other exact postimage matches; rollback only');
await db.exec(forward);await db.exec(readback);await sealed();checks.push('Complete corrected Forward and readback pass with production-matching default privileges and sealed owner');
const rpc=await one("SELECT proacl::text acl,has_function_privilege('anon',oid,'EXECUTE') anon,has_function_privilege('authenticated',oid,'EXECUTE') authenticated,has_function_privilege('service_role',oid,'EXECUTE') service_role FROM pg_proc WHERE oid='public.read_registered_profile_cards_v1(text,text,text,text,integer)'::regprocedure");
assert.deepEqual(rpc,{acl:aclOld,anon:true,authenticated:false,service_role:false});checks.push('Public reader execute is exactly anon plus owner; other managed default grant recipients refused');
assert.deepEqual(await one("select defaclacl::text as acl from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace where d.defaclrole='postgres'::regrole and n.nspname='public' and d.defaclobjtype='f'"),defaults);checks.push('Native provider default ACL is unchanged');

await db.exec(recovery);await sealed();assert.equal((await one("SELECT to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') AS fn")).fn,null);checks.push('Complete pre-effect Recovery restores both reviewed predecessor definitions and role seal');
await db.exec(forward);await db.exec(readback);await sealed();checks.push('Forward reapplication after Recovery succeeds with no retained privilege');
await db.exec("INSERT INTO system_process_registry(process_key,status,authority_state) VALUES('c1_profile_card_encounter_v1','active','operator_confirmed_registered')");
await assert.rejects(()=>db.exec(recovery),e=>e.message.includes('pavilion_'));await db.exec('ROLLBACK');await db.exec(readback);await sealed();checks.push('Recovery refuses intervening consequential contract admission and preserves installed catalog');
await db.exec("DELETE FROM system_process_registry WHERE process_key='c1_profile_card_encounter_v1'");await db.exec(recovery);await sealed();
const close=loadOld('owner-hop.close.sql');let fail=forward.replace(close,()=>"DO $$ BEGIN RAISE EXCEPTION 'forced_mid_hop_failure'; END $$;\n"+close);
await assert.rejects(()=>db.exec(fail),e=>e.message==='forced_mid_hop_failure');await db.exec('ROLLBACK');await sealed();assert.equal((await one("SELECT to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') AS fn")).fn,null);checks.push('Forced failure while owner hop is active rolls back exact privilege and function changes');
const report2={status:'PASS',checks,fixtureAclSha256:fixtureSha,originalProductionAclSha256:'de0bd6e4b4ed48d256096616894d4484e85520a1b27fa31505f138e830b1a660',substitution:'fixture-specific schema ACL digest in rehearsal copies only',environment:'PGlite PostgreSQL 17.5 synthetic catalog; maintenance postgres NOSUPERUSER, original supabase_admin-granted ADMIN true, INHERIT and SET false, role seal verified at every stage',prior49Retained:true,prior13Retained:true,observedUncorrectedRpcAcl:aclObserved,correctedRpcAcl:aclOld,providerDefaultAcl:defaults.acl,productionMutated:false};
writeFileSync(new URL('../native-default-acl-correction/Structural-Qualification.json',import.meta.url),JSON.stringify(report2,null,2)+'\n');console.log(JSON.stringify(report2,null,2));
}finally{await db.close()}
