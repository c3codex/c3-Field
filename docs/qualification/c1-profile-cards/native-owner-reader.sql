CREATE OR REPLACE FUNCTION c3_registry_pac_internal.read_owner_profile_v3(p_bearer text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE o jsonb;p public.c3_pac%ROWTYPE;pr public.c3_profile_pac%ROWTYPE;r jsonb;t jsonb;predecessor_sha text;
BEGIN
 IF current_user IS DISTINCT FROM 'c3_registry_native_profile_reader_v3'
 OR (session_user IS DISTINCT FROM 'c3_registry_personal_pac_ingress_v1'
 AND NOT(session_user='authenticator' AND current_setting('role')='authenticated'))
 OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=session_user AND rolcanlogin AND NOT rolsuper AND NOT rolbypassrls)
 THEN RAISE EXCEPTION 'owner_profile_read_ingress_required' USING ERRCODE='42501'; END IF;
 o:=c3_registry_pac_internal.resolve_personal_owner_v2(p_bearer);
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('personal_profile|'||(o->>'envpac_key'),0));
 SELECT * INTO p FROM public.c3_pac WHERE envpac_key=o->>'envpac_key' AND pac_type='ProfilePAC' AND is_effective;
 IF NOT FOUND THEN RETURN jsonb_build_object('standing','HLD','reason','profile_not_formed','authority_created',false,'FREE_resolved',false); END IF;
 IF (SELECT count(*) FROM public.c3_pac WHERE envpac_key=o->>'envpac_key' AND pac_type='ProfilePAC' AND is_effective)<>1
 OR p.superseded_at IS NOT NULL THEN RAISE EXCEPTION 'owner_profile_read_ambiguous' USING ERRCODE='42501'; END IF;
 SELECT * INTO STRICT pr FROM public.c3_profile_pac WHERE pac_key=p.pac_key;
 IF pr.profile_class IS DISTINCT FROM 'individual' OR pr.subject_type IS DISTINCT FROM 'individual' OR pr.subject_key IS DISTINCT FROM o->>'subject_key'
 OR p.custodian_subject_type IS DISTINCT FROM 'individual' OR p.custodian_subject_key IS DISTINCT FROM o->>'subject_key'
 THEN RAISE EXCEPTION 'owner_profile_read_custody_unresolved' USING ERRCODE='42501'; END IF;
 IF p.registration_protocol='src_native_v1' THEN
  IF p.owner_subject_type IS DISTINCT FROM 'individual' OR p.owner_subject_key IS DISTINCT FROM o->>'subject_key'
   OR p.owner_environment_key IS DISTINCT FROM o->>'env_key'
   OR NOT EXISTS(SELECT 1 FROM public.c3_pac_schema WHERE schema_key=p.schema_key AND pac_type='ProfilePAC' AND is_active AND standing='active')
  THEN RAISE EXCEPTION 'owner_profile_read_native_unresolved' USING ERRCODE='42501'; END IF;
  r:=c3_registry_pac_internal.native_profile_postread_v1(p.pac_key);
  IF r->>'standing' IS DISTINCT FROM 'ACT' OR r->'effective' IS DISTINCT FROM 'true'::jsonb
   OR r->'private_only' IS DISTINCT FROM 'true'::jsonb OR r->'FREE_resolved' IS DISTINCT FROM 'false'::jsonb
  THEN RAISE EXCEPTION 'owner_profile_read_native_unresolved' USING ERRCODE='42501'; END IF;
  predecessor_sha:=encode(sha256(convert_to(jsonb_build_array(to_jsonb(p),to_jsonb(pr),public.c3_pac_review_sha256_v1(p.pac_key))::text,'UTF8')),'hex');
  t:=jsonb_build_object('standing','ACT','pac_key',p.pac_key,'expected_pac_key',p.pac_key,'expected_sha256',predecessor_sha,'predecessor_state_sha256',predecessor_sha,'registration_sha256',r->>'registration_sha256',
   'evaluation_key',r->>'evaluation_key','profile',jsonb_build_object('profile_key',pr.profile_key,'display_label',pr.display_label,
    'visibility_scope',pr.visibility_scope,'personalization',coalesce(pr.metadata->'personalization','{}'::jsonb)),
   'private_only',true,'FREE_resolved',false,'authority_created',false,'effect_authorized',false);
 ELSIF p.registration_protocol='legacy_pre_hardening' THEN
  IF p.metadata#>>'{ownership_model,owner_subject_type}' IS DISTINCT FROM 'individual'
   OR p.metadata#>>'{ownership_model,owner_subject_key}' IS DISTINCT FROM o->>'subject_key'
   OR p.metadata#>>'{custody_model,custody_class}' IS DISTINCT FROM 'personal_pac_custody'
  THEN RAISE EXCEPTION 'owner_profile_read_custody_unresolved' USING ERRCODE='42501'; END IF;
  -- Preserve existing release and owner visibility; report the actual legacy evaluation,
  -- never substitute it for native SRC or public FREE qualification.
  predecessor_sha:=encode(sha256(convert_to(jsonb_build_array(to_jsonb(p),to_jsonb(pr),public.c3_pac_review_sha256_v1(p.pac_key))::text,'UTF8')),'hex');
  t:=jsonb_build_object('standing','ACT','pac_key',p.pac_key,'expected_pac_key',p.pac_key,'expected_sha256',predecessor_sha,'predecessor_state_sha256',predecessor_sha,
   'registration_protocol','legacy_pre_hardening','source_release_state',p.release_state,
   'profile',jsonb_build_object('profile_key',pr.profile_key,'display_label',pr.display_label,
     'visibility_scope',pr.visibility_scope,'personalization',coalesce(pr.metadata->'personalization','{}'::jsonb)),
   'owner_private_read',true,'read_only',true,'predecessor_token_scope','owner_private_native_successor_only','source_qualification_created',false,
   'release_preserved',true,'FREE_resolved',false,'authority_created',false,'effect_authorized',false);
 ELSE
  t:=jsonb_build_object('standing','HLD','reason','operational_profile_separate_resolution_required',
   'pac_key',p.pac_key,'FREE_resolved',false,'authority_created',false);
 END IF;
 IF (o->>'expires_at')::timestamptz<=clock_timestamp() THEN RAISE EXCEPTION 'personal_owner_expired' USING ERRCODE='42501'; END IF;
 RETURN t;
EXCEPTION WHEN no_data_found OR too_many_rows THEN
 RAISE EXCEPTION 'owner_profile_read_unresolved' USING ERRCODE='42501';
END$function$
