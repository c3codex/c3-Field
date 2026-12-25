from pathlib import Path
from hashlib import sha256
p=Path('supabase/proposals/c1-profile-cards')
out=Path('owner-hop-correction')
role='c3_registry_operator_disposition_writer_v2'
acl='de0bd6e4b4ed48d256096616894d4484e85520a1b27fa31505f138e830b1a660'
guard=f"""-- Guard exact sealed maintenance relationship; no evidence-carrier substitution.
DO $$ BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper)
 OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='{role}' AND NOT rolcanlogin AND NOT rolbypassrls AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb)
 OR (SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY pg_get_userbyid(grantor)) FROM pg_auth_members WHERE roleid='{role}'::regrole AND member='postgres'::regrole) IS DISTINCT FROM '[{{"grantor":"supabase_admin","admin":true,"inherit":false,"set":false}}]'::jsonb
 OR pg_has_role('postgres','{role}','SET') OR pg_has_role('postgres','{role}','USAGE')
 OR NOT EXISTS(SELECT FROM pg_namespace WHERE nspname='c3_registry_pac_internal' AND pg_get_userbyid(nspowner)='postgres' AND encode(sha256(convert_to(nspacl::text,'UTF8')),'hex')='{acl}')
 OR NOT has_schema_privilege('{role}','c3_registry_pac_internal','USAGE')
 OR has_schema_privilege('{role}','c3_registry_pac_internal','CREATE')
 THEN RAISE EXCEPTION 'sealed_owner_maintenance_preimage_mismatch'; END IF;
END $$;
"""
openhop=guard+f"""-- Existing ADMIN option permits a transaction-local, separately granted SET hop.
GRANT {role} TO postgres WITH SET TRUE, INHERIT FALSE, ADMIN FALSE GRANTED BY postgres;
GRANT CREATE ON SCHEMA c3_registry_pac_internal TO {role};
DO $$ BEGIN
 IF NOT pg_has_role('postgres','{role}','SET')
 OR pg_has_role('postgres','{role}','USAGE')
 OR NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='{role}'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole AND set_option AND NOT admin_option AND NOT inherit_option)
 OR NOT has_schema_privilege('{role}','c3_registry_pac_internal','CREATE') THEN RAISE EXCEPTION 'sealed_owner_maintenance_hop_unresolved'; END IF;
END $$;
SET LOCAL ROLE {role};
"""
closehop=f"""RESET ROLE;
REVOKE CREATE ON SCHEMA c3_registry_pac_internal FROM {role};
REVOKE {role} FROM postgres GRANTED BY postgres;
"""+guard
for stage in ['FORWARD','RECOVERY']:
    orig=(p/(stage+'.pavilion-review.sql')).read_text()
    a=orig.index('CREATE OR REPLACE FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(')
    b=orig.index('END $function$;',a)+len('END $function$;')
    new=orig[:a]+openhop+orig[a:b]+'\n'+closehop+orig[b:]
    assert new.replace(openhop,'',1).replace('\n'+closehop,'',1)==orig
    (out/(stage+'.owner-hop.review.sql')).write_text(new)
    (out/(stage+'.owner-function.sql')).write_text(orig[a:b]+'\n')
(out/'READBACK.owner-hop.sql').write_text(guard+(p/'READBACK.pavilion-review.sql').read_text())
(out/'owner-hop.open.sql').write_text(openhop)
(out/'owner-hop.close.sql').write_text(closehop)
for f in sorted(out.glob('*.sql')):print(f.name, len(f.read_bytes()),sha256(f.read_bytes()).hexdigest())
