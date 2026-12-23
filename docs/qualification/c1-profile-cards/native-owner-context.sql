CREATE OR REPLACE FUNCTION c3_registry_pac_internal.resolve_personal_owner_v2(p_bearer text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE s public.c3_env_runtime_session%ROWTYPE;
 g public.c3_envpac_access_grant%ROWTYPE;
 v record; t timestamptz; digest text; expires timestamptz;
 provider_context jsonb;
BEGIN
 IF session_user='authenticator' AND current_setting('role')='authenticated' THEN
 provider_context:=c3_registry_pac_internal.provider_owner_context_v1();
 IF p_bearer IS DISTINCT FROM provider_context->>'context_digest' THEN RAISE EXCEPTION 'native_context_reference_mismatch' USING ERRCODE='42501';END IF;
 RETURN provider_context-'context_digest';END IF;
 IF p_bearer IS NULL OR p_bearer !~ '^[0-9a-f]{64}$' THEN
   RAISE EXCEPTION 'personal_owner_unresolved' USING ERRCODE='42501';
 END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('notchazz_formation_dependencies_v2',0));
 digest:=encode(sha256(convert_to(p_bearer,'UTF8')),'hex');
 SELECT * INTO STRICT s FROM public.c3_env_runtime_session WHERE token_sha256=digest;
 SELECT * INTO STRICT g FROM public.c3_envpac_access_grant WHERE grant_key=s.evidence_ref FOR SHARE;
 SELECT * INTO STRICT s FROM public.c3_env_runtime_session WHERE session_key=s.session_key FOR SHARE;
 t:=clock_timestamp();
 IF s.token_sha256 IS DISTINCT FROM digest OR s.standing IS DISTINCT FROM 'active'
 OR s.subject_type IS DISTINCT FROM 'individual' OR s.revoked_at IS NOT NULL
 OR NOT isfinite(s.expires_at) OR s.expires_at<=t OR s.created_at>t
 OR s.metadata->>'session_class' IS DISTINCT FROM 'owner_claim_v2'
 OR s.evidence_ref IS DISTINCT FROM g.grant_key
 OR g.envpac_key IS DISTINCT FROM s.envpac_key OR g.subject_type IS DISTINCT FROM 'individual'
 OR g.subject_key IS DISTINCT FROM s.subject_key OR g.relation_role IS DISTINCT FROM 'owner'
 OR g.standing IS DISTINCT FROM 'active' OR g.revoked_at IS NOT NULL OR g.granted_at>s.created_at
 OR g.metadata->>'owner_generation_protocol' IS DISTINCT FROM 'owner_grant_v2'
 OR coalesce(g.expires_at,'infinity'::timestamptz)<=t
 OR s.metadata->>'source_event_key' IS DISTINCT FROM g.evidence_ref
 OR s.metadata->>'source_grant_fingerprint' IS DISTINCT FROM encode(sha256(convert_to(to_jsonb(g)::text,'UTF8')),'hex')
 THEN RAISE EXCEPTION 'personal_owner_unresolved' USING ERRCODE='42501'; END IF;
 SELECT ep.envpac_key,e.env_key,r.relationship_key,c.current_state_key,ev.event_key
 INTO STRICT v
 FROM public.crs_relationship r
 JOIN public.crs_relationship_event ev ON ev.relationship_key=r.relationship_key AND ev.event_key=g.evidence_ref
 JOIN public.c3_environment e ON e.env_key=s.env_key
 JOIN public.c3_envpac ep ON ep.envpac_key=s.envpac_key AND ep.env_key=e.env_key
 JOIN public.c3_current_state c ON c.env_key=e.env_key
 WHERE r.relationship_key=s.subject_key AND r.is_active AND NOT r.is_test_relationship
 AND r.relationship_standing='c1_C1_persisted'
 AND ev.event_type='c1_relationship_persisted' AND ev.event_standing='c1_C1_persisted'
 AND ev.occurred_at<=s.created_at
 AND e.is_active AND e.environment_class='c3me_individual_environment' AND e.standing='c1_connected'
 AND ep.is_effective AND ep.standing='effective' AND ep.superseded_at IS NULL AND ep.effective_at<=t
 AND ep.owner_subject_type='individual' AND ep.owner_subject_key=r.relationship_key
 AND c.is_current AND c.superseded_at IS NULL AND c.standing='c1_personal_environment' AND c.effective_at<=t
 FOR SHARE OF r,ev,e,ep,c;
 expires:=least(s.expires_at,coalesce(g.expires_at,'infinity'::timestamptz));
 IF expires<=clock_timestamp() THEN RAISE EXCEPTION 'personal_owner_expired' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('standing','ACT','subject_type','individual','subject_key',v.relationship_key,
 'env_key',v.env_key,'envpac_key',v.envpac_key,'current_state_key',v.current_state_key,
 'session_key',s.session_key,'grant_key',g.grant_key,'event_key',v.event_key,'expires_at',expires,
 'authority_created',false,'effect_authorized',false);
EXCEPTION WHEN no_data_found OR too_many_rows OR data_exception THEN
 RAISE EXCEPTION 'personal_owner_unresolved' USING ERRCODE='42501';
END$function$
