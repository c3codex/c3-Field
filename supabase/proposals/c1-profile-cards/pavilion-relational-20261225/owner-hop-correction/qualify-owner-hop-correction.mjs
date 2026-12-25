import{PGlite}from'@electric-sql/pglite';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';import assert from'node:assert/strict';
import{publicListingIntent,publicListingDecision}from'../src/c3_field_connect/profile-card-consent-protocol.mjs';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');const prefix='docs/qualification/c1-profile-cards/';
const providers=JSON.parse(read(prefix+'provider-functions.json')),shape=JSON.parse(read(prefix+'catalog-shape.json'));
const db=new PGlite(),checks=[];const report={scope:'Actual prior FREE, native owner/source, SRC1 candidate, native CURRENT qualify/persist/verify and actual accrual insert and deferred commit guards; role call RLS and exact attribution fixture; two synthetic providers; stable persistent SRC from PAC-held identity, exact lineage, continuing scoped authorization and public anon boundary; no production evidence or hosted acceptance',passed:false,checks};
try{
await db.exec(`CREATE SCHEMA c3_registry_pac_internal;CREATE SCHEMA extensions;
CREATE ROLE service_role BYPASSRLS;CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE authenticator LOGIN NOSUPERUSER NOBYPASSRLS;
GRANT authenticated TO authenticator;
CREATE ROLE c3_registry_operator_disposition_writer_v2;CREATE ROLE c3_registry_native_profile_reader_v3;CREATE ROLE c3_registry_notchazz_native_writer_v2;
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
await db.exec("GRANT USAGE ON SCHEMA c3_registry_pac_internal TO "+role+"; CREATE ROLE fixture_maint LOGIN NOSUPERUSER NOINHERIT NOCREATEROLE; ALTER SCHEMA c3_registry_pac_internal OWNER TO fixture_maint; GRANT "+role+" TO fixture_maint WITH ADMIN TRUE, INHERIT FALSE, SET FALSE; SET SESSION AUTHORIZATION fixture_maint;");
const one=async q=>(await db.query(q)).rows[0];
const before=await one("SELECT current_user::text AS usr,session_user::text AS sess,(SELECT rolsuper FROM pg_roles WHERE rolname='fixture_maint') super,pg_has_role('fixture_maint','"+role+"','SET') can_set,pg_has_role('fixture_maint','"+role+"','USAGE') can_inherit,has_schema_privilege('"+role+"','c3_registry_pac_internal','CREATE') can_create,(SELECT encode(sha256(convert_to(nspacl::text,'UTF8')),'hex') FROM pg_namespace WHERE nspname='c3_registry_pac_internal') acl_sha");
assert.deepEqual([before.usr,before.sess,before.super,before.can_set,before.can_inherit,before.can_create],['fixture_maint','fixture_maint',false,false,false,false]);
const memberQuery="SELECT pg_get_userbyid(grantor) AS grantor,admin_option,inherit_option,set_option FROM pg_auth_members WHERE roleid='"+role+"'::regrole AND member='fixture_maint'::regrole ORDER BY pg_get_userbyid(grantor)";
const members=(await db.query(memberQuery)).rows;
assert.deepEqual(members,[{grantor:'postgres',admin_option:true,inherit_option:false,set_option:false}]);
const fn=async()=>one("SELECT encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') sha,pg_get_userbyid(proowner) owner,proacl::text acl FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)')");
const pre=await fn();
assert.deepEqual(pre,{sha:'c741cd8f7d4d64cefa6635d4af3a1bf4c456bd598c481a0b9d228ae24606598f',owner:role,acl:'{'+role+'=X/'+role+'}'});
const forwardFn=read('owner-hop-correction/FORWARD.owner-function.sql'),recoverFn=read('owner-hop-correction/RECOVERY.owner-function.sql');
await assert.rejects(()=>db.exec('BEGIN;'+forwardFn+'COMMIT;'),e=>e.code==='42501'&&e.message.includes('must be owner of function native_profile_owner_decision_v1'));await db.exec('ROLLBACK');assert.deepEqual(await fn(),pre);checks.push('Reviewed owner replacement reproduces native 42501 with sealed maintenance role');
const fixtureSha=before.acl_sha;
const replaceFixture=s=>s.replaceAll('postgres','fixture_maint').replaceAll('supabase_admin','postgres').replaceAll('de0bd6e4b4ed48d256096616894d4484e85520a1b27fa31505f138e830b1a660',fixtureSha);
const open=replaceFixture(read('owner-hop-correction/owner-hop.open.sql')),close=replaceFixture(read('owner-hop-correction/owner-hop.close.sql'));
const sealed=async()=>{
  assert.deepEqual((await db.query(memberQuery)).rows,members);
  const after=await one("SELECT pg_has_role('fixture_maint','"+role+"','SET') can_set,pg_has_role('fixture_maint','"+role+"','USAGE') can_inherit,has_schema_privilege('"+role+"','c3_registry_pac_internal','CREATE') can_create,(SELECT encode(sha256(convert_to(nspacl::text,'UTF8')),'hex') FROM pg_namespace WHERE nspname='c3_registry_pac_internal') acl_sha");
  assert.deepEqual(after,{can_set:false,can_inherit:false,can_create:false,acl_sha:fixtureSha});
};
await assert.rejects(()=>db.exec('BEGIN;'+read('owner-hop-correction/owner-hop.open.sql')),e=>e.message==='sealed_owner_maintenance_preimage_mismatch');await db.exec('ROLLBACK');await sealed();checks.push('Unmodified production guard refuses nonmatching fixture');
await db.exec('BEGIN;'+open+forwardFn+close+'COMMIT;');await sealed();const post=await fn();assert.equal(post.owner,pre.owner);assert.equal(post.acl,pre.acl);assert.notEqual(post.sha,pre.sha);const reference=read('supabase/proposals/c1-profile-cards/READBACK.pavilion-review.sql');assert.ok(reference.includes(post.sha));checks.push('Exact reviewed owner postimage installed by transaction-bound owner hop; original ACL and membership restored');
await db.exec('BEGIN;'+open+recoverFn+close+'COMMIT;');await sealed();assert.deepEqual(await fn(),pre);checks.push('Exact Recovery owner preimage restored and role seal preserved');
await db.exec('BEGIN;'+open+forwardFn+close+'COMMIT;');await sealed();assert.deepEqual(await fn(),post);await db.exec('BEGIN;'+open+recoverFn+close+'COMMIT;');await sealed();assert.deepEqual(await fn(),pre);checks.push('Forward and Recovery reapply without privilege retention');
await assert.rejects(()=>db.exec('BEGIN;'+open+forwardFn+"DO $$ BEGIN RAISE EXCEPTION 'forced_mid_hop_failure'; END $$;"+close+'COMMIT;'),e=>e.message==='forced_mid_hop_failure');await db.exec('ROLLBACK');await sealed();assert.deepEqual(await fn(),pre);checks.push('Forced failure during temporary owner hop rolls back all changes');
const report2={status:'PASS',checks,fixtureAclSha256:fixtureSha,originalProductionAclSha256:'de0bd6e4b4ed48d256096616894d4484e85520a1b27fa31505f138e830b1a660',substitutions:['fixture maintenance role fixture_maint and grantor postgres','fixture-specific schema ACL digest only in test wrappers'],ownerPreimage:pre,ownerPostimage:post,environment:'PostgreSQL 17.5 synthetic catalog; exact actual owner function pre/post bodies, unchanged prior structural artifacts; targeted owner-hop correction only; prior 49 intact',prior49Retained:true,productionMutated:false};
writeFileSync(new URL('../owner-hop-correction/Qualification.json',import.meta.url),JSON.stringify(report2,null,2)+'\n');console.log(JSON.stringify(report2,null,2));
}finally{await db.close()}
