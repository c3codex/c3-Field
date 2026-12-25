from pathlib import Path
from hashlib import sha256
import json
old=Path('owner-hop-correction')
out=Path('native-default-acl-correction')
# Pin the observed native function-default ACL without altering it.
guard="""-- Verify existing native default EXECUTE grants; never alter provider defaults.
DO $$ BEGIN
 IF (SELECT jsonb_agg(jsonb_build_object('schema',coalesce(n.nspname,'global'),'acl',d.defaclacl::text) ORDER BY coalesce(n.nspname,'global'))
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclrole='postgres'::regrole AND d.defaclobjtype='f'
 AND (d.defaclnamespace=0 OR n.nspname IN ('public','c3_registry_pac_internal')))
 IS DISTINCT FROM '[{"schema":"public","acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}"}]'::jsonb
 THEN RAISE EXCEPTION 'pavilion_native_default_acl_mismatch'; END IF;
END $$;
"""
oldrevoke='REVOKE ALL ON FUNCTION public.read_registered_profile_cards_v1(text,text,text,text,integer) FROM PUBLIC;'
newrevoke='REVOKE ALL ON FUNCTION public.read_registered_profile_cards_v1(text,text,text,text,integer) FROM PUBLIC, authenticated, service_role;'
for stage in ('FORWARD','RECOVERY'):
    orig=(old/(stage+'.owner-hop.review.sql')).read_text()
    header="SELECT pg_advisory_xact_lock(hashtextextended('notchazz_formation_dependencies_v2',0));\n"
    assert orig.count(header)==1 and orig.count('COMMIT;\n')==1
    new=orig.replace(header,header+guard,1).replace('COMMIT;\n',guard+'COMMIT;\n',1)
    if stage=='FORWARD':
        assert new.count(oldrevoke)==1
        new=new.replace(oldrevoke,newrevoke,1)
    assert new.replace(guard,'').replace(newrevoke,oldrevoke)==orig
    (out/(stage+'.native-acl.review.sql')).write_text(new)
orig=(old/'READBACK.owner-hop.sql').read_text()
(out/'READBACK.native-acl.sql').write_text(guard+orig)
(out/'default-acl.guard.sql').write_text(guard)
for f in sorted(out.glob('*.sql')):print(f.name,len(f.read_bytes()),sha256(f.read_bytes()).hexdigest())
