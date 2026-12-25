-- Guard exact sealed maintenance relationship; no evidence-carrier substitution.
DO $$ BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper)
 OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='c3_registry_operator_disposition_writer_v2' AND NOT rolcanlogin AND NOT rolbypassrls AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb)
 OR (SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY pg_get_userbyid(grantor)) FROM pg_auth_members WHERE roleid='c3_registry_operator_disposition_writer_v2'::regrole AND member='postgres'::regrole) IS DISTINCT FROM '[{"grantor":"supabase_admin","admin":true,"inherit":false,"set":false}]'::jsonb
 OR pg_has_role('postgres','c3_registry_operator_disposition_writer_v2','SET') OR pg_has_role('postgres','c3_registry_operator_disposition_writer_v2','USAGE')
 OR NOT EXISTS(SELECT FROM pg_namespace WHERE nspname='c3_registry_pac_internal' AND pg_get_userbyid(nspowner)='postgres' AND encode(sha256(convert_to(nspacl::text,'UTF8')),'hex')='de0bd6e4b4ed48d256096616894d4484e85520a1b27fa31505f138e830b1a660')
 OR NOT has_schema_privilege('c3_registry_operator_disposition_writer_v2','c3_registry_pac_internal','USAGE')
 OR has_schema_privilege('c3_registry_operator_disposition_writer_v2','c3_registry_pac_internal','CREATE')
 THEN RAISE EXCEPTION 'sealed_owner_maintenance_preimage_mismatch'; END IF;
END $$;
-- Existing ADMIN option permits a transaction-local, separately granted SET hop.
GRANT c3_registry_operator_disposition_writer_v2 TO postgres WITH SET TRUE, INHERIT FALSE, ADMIN FALSE GRANTED BY postgres;
GRANT CREATE ON SCHEMA c3_registry_pac_internal TO c3_registry_operator_disposition_writer_v2;
DO $$ BEGIN
 IF NOT pg_has_role('postgres','c3_registry_operator_disposition_writer_v2','SET')
 OR pg_has_role('postgres','c3_registry_operator_disposition_writer_v2','USAGE')
 OR NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='c3_registry_operator_disposition_writer_v2'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole AND set_option AND NOT admin_option AND NOT inherit_option)
 OR NOT has_schema_privilege('c3_registry_operator_disposition_writer_v2','c3_registry_pac_internal','CREATE') THEN RAISE EXCEPTION 'sealed_owner_maintenance_hop_unresolved'; END IF;
END $$;
SET LOCAL ROLE c3_registry_operator_disposition_writer_v2;
