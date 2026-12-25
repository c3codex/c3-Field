-- Verify existing native default EXECUTE grants; never alter provider defaults.
DO $$ BEGIN
 IF (SELECT jsonb_agg(jsonb_build_object('schema',coalesce(n.nspname,'global'),'acl',d.defaclacl::text) ORDER BY coalesce(n.nspname,'global'))
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclrole='postgres'::regrole AND d.defaclobjtype='f'
 AND (d.defaclnamespace=0 OR n.nspname IN ('public','c3_registry_pac_internal')))
 IS DISTINCT FROM '[{"schema":"public","acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}"}]'::jsonb
 THEN RAISE EXCEPTION 'pavilion_native_default_acl_mismatch'; END IF;
END $$;
