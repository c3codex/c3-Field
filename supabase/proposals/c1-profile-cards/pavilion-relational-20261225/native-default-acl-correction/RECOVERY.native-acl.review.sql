-- Candidate only; separately authorized maintenance after independent review.
BEGIN;
SET LOCAL lock_timeout='5s';
SELECT pg_advisory_xact_lock(hashtextextended('notchazz_formation_dependencies_v2',0));
-- Verify existing native default EXECUTE grants; never alter provider defaults.
DO $$ BEGIN
 IF (SELECT jsonb_agg(jsonb_build_object('schema',coalesce(n.nspname,'global'),'acl',d.defaclacl::text) ORDER BY coalesce(n.nspname,'global'))
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclrole='postgres'::regrole AND d.defaclobjtype='f'
 AND (d.defaclnamespace=0 OR n.nspname IN ('public','c3_registry_pac_internal')))
 IS DISTINCT FROM '[{"schema":"public","acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}"}]'::jsonb
 THEN RAISE EXCEPTION 'pavilion_native_default_acl_mismatch'; END IF;
END $$;
DO $$ BEGIN IF current_user<>'postgres' OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('public.c3_validate_current_accrual_v1(text,text,text,text,text,text,text,text,text,text)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='0d8f086955a31212346dda060f420b19efa050ca6566d19d8178ad424d7680a4' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres,c3_registry_notchazz_native_writer_v2=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='979407422cb5f361e7b2f6726dd6e3c46ed4c826bcdfb95ce789b33d1b89d5c1' AND pg_get_userbyid(proowner)='c3_registry_operator_disposition_writer_v2' AND proacl::text='{c3_registry_operator_disposition_writer_v2=X/c3_registry_operator_disposition_writer_v2}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.profile_card_authorization_current_v1(text,text,text,text,text,text)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='b7aa4f9ea39db45eb6c52f560dd476381bb49470342a6836780da79449209ed3' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.profile_card_continuing_projection_v1(text,text,text,text,text)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='e22e773d84c9d6c77271b41e98aa7c7d62c86db0af570ba0e8d726a4b627e2f0' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres,c3_registry_operator_disposition_writer_v2=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.profile_card_contract_v1()') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='cabce5fb1fb10317645ef4742a5a978b63447704a5c0809297896b094c419eeb' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres,c3_registry_operator_disposition_writer_v2=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.profile_card_src1_witness_v1(text,text,jsonb,text)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='a8ce6a3ccc551aefa79652fbf4159a80ca63f6b623a65e20556a09e8bd534ec8' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres,c3_registry_operator_disposition_writer_v2=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='a7a9bb5497108bbcc3570eebbc13b007b9ad5b2cd4b6c73f0288e3bc1782972d' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='b029c35cc36326c51ae218501ea11d6a47e6ba2db6d5728f2ba3dad670ed1187' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres,anon=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon' AND NOT rolbypassrls AND NOT rolsuper) OR has_schema_privilege('anon','c3_registry_pac_internal','USAGE') OR (SELECT count(*) FROM pg_class x JOIN pg_namespace n ON n.oid=x.relnamespace WHERE n.nspname='public' AND x.relname IN ('c3_profile_pac','c3_pac','c3_envpac_access_grant','measures_persistence_state','c3_envpac','c3_current_state','c3_current_accrual','c3_pac_boundary_evaluation') AND x.relrowsecurity AND NOT EXISTS(SELECT FROM pg_policy p WHERE p.polrelid=x.oid AND (0=ANY(p.polroles) OR (SELECT oid FROM pg_roles WHERE rolname='anon')=ANY(p.polroles))))<>8
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('public.c3_current_state_auth_operation_v1(text,jsonb)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='e1910a9f6092d9a072e7ee13a1068befbc56bf58d4bd3efbca753a125a8d7555') THEN RAISE EXCEPTION 'pavilion_catalog_mismatch'; END IF; END $$;
DO $$ BEGIN IF EXISTS(SELECT FROM public.c3_pac_registration_receipt WHERE pac_key='c1me_universal_profile_card_directory_webpac_v1')
 OR EXISTS(SELECT FROM public.system_process_registry WHERE process_key='c1_profile_card_encounter_v1' AND status='active')
 OR EXISTS(SELECT FROM public.measures_persistence_state WHERE process_key='native_personal_pac_decision_v1' AND governed_state#>'{scope,src1}' IS NOT NULL)
 OR EXISTS(SELECT FROM public.c3_current_accrual WHERE source_class='pac' AND source_key LIKE 'profile_projection_authorization:%')
 THEN RAISE EXCEPTION 'pavilion_pre_effect_boundary_changed';END IF; END $$;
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
CREATE OR REPLACE FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(p_reference text, p jsonb, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE o jsonb;r jsonb;profile jsonb;personal jsonb;card jsonb:='{}';scope_v jsonb;h jsonb;
 fields_v jsonb;field_v text;hash_v text;key_v text;request_hash text;prior public.measures_persistence_state%ROWTYPE;
 action_v text;grant_hash text;old_action text;old_hash text;
BEGIN
 IF current_user<>'c3_registry_operator_disposition_writer_v2' OR session_user<>'authenticator'
 OR current_setting('role')<>'authenticated' OR jsonb_typeof(p) IS DISTINCT FROM 'object'
 OR octet_length(p::text)>16384 OR p-ARRAY['action','fields','audience','expected_pac_key','expected_sha256','scope_sha256','expected_head']<>'{}'::jsonb
 OR p->>'action' IS NULL OR p->>'action' NOT IN ('prepare','review','approve','authorize','withdraw')
 THEN RAISE EXCEPTION 'native_profile_owner_decision_scope_required' USING ERRCODE='42501';END IF;
 o:=c3_registry_pac_internal.provider_owner_context_v1();
 IF o->>'context_digest' IS DISTINCT FROM p_reference THEN RAISE EXCEPTION 'native_profile_owner_context_required' USING ERRCODE='42501';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('personal_profile|'||(o->>'envpac_key'),0));
 PERFORM pg_advisory_xact_lock(hashtextextended('native_profile_decision|'||(o->>'envpac_key'),0));
 r:=c3_registry_pac_internal.read_owner_profile_v3(p_reference);
 IF r->>'standing' IS DISTINCT FROM 'ACT' OR r->'private_only' IS DISTINCT FROM 'true'::jsonb
 THEN RAISE EXCEPTION 'native_private_profile_required' USING ERRCODE='42501';END IF;
 action_v:=p->>'action';
 h:=c3_registry_pac_internal.encounter_head_v1('profile_projection',o->>'env_key');
 IF action_v='withdraw' THEN
  IF h->>'head' IS NULL OR h->>'scope_sha256' IS DISTINCT FROM p->>'scope_sha256'
  THEN RAISE EXCEPTION 'profile_decision_withdrawal_head_required' USING ERRCODE='42501';END IF;
  scope_v:=h->'scope';hash_v:=h->>'scope_sha256';
 ELSE
  IF p->>'expected_pac_key' IS DISTINCT FROM r->>'expected_pac_key' OR p->>'expected_sha256' IS DISTINCT FROM r->>'expected_sha256'
  OR p->>'audience' IS DISTINCT FROM 'c3field_connect_canopy'
  OR jsonb_typeof(p->'fields') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'fields') NOT BETWEEN 1 AND 6
  THEN RAISE EXCEPTION 'exact_profile_audience_and_version_required' USING ERRCODE='42501';END IF;
  IF EXISTS(SELECT FROM jsonb_array_elements(p->'fields') f WHERE jsonb_typeof(f) IS DISTINCT FROM 'string'
   OR f#>>'{}' NOT IN ('display_label','about','interests','location_region','open_to','picture'))
  OR (SELECT count(DISTINCT f) FROM jsonb_array_elements(p->'fields') f)<>jsonb_array_length(p->'fields')
  OR NOT (p->'fields' ? 'display_label')
  THEN RAISE EXCEPTION 'explicit_profile_card_fields_required' USING ERRCODE='42501';END IF;
  SELECT jsonb_agg(f ORDER BY f) INTO fields_v FROM jsonb_array_elements_text(p->'fields') f;
  profile:=r->'profile';personal:=profile->'personalization';
  FOR field_v IN SELECT jsonb_array_elements_text(fields_v) LOOP
   IF field_v='display_label' THEN card:=card||jsonb_build_object(field_v,profile->field_v);
   ELSIF field_v='picture' THEN
    -- Only the exact verified derivative enters the proposed card; private
    -- original bytes, provenance and all other private metadata stay out.
    IF personal->'picture' IS NOT NULL AND personal->'picture'<>'null'::jsonb THEN
     card:=card||jsonb_build_object('picture',(personal#>'{picture,derivative}')-ARRAY['original_sha256','metadata_removed']);
    END IF;
   ELSE card:=card||jsonb_build_object(field_v,personal->field_v);END IF;
  END LOOP;
  scope_v:=jsonb_build_object('scope_key','profile_projection','pac_key',r->>'expected_pac_key',
   'profile_state_sha256',r->>'expected_sha256','audience','c3field_connect_canopy','target_envpac_key','c3envpac_c2me_v0_1',
   'fields',fields_v,'card_contract','proposed_profile_card_v1','card',card,
   'card_sha256',encode(sha256(convert_to(card::text,'UTF8')),'hex'),
   'receiver_parity','OPEN_until_C2','projection_executed',false,'authority_effect','none');
  hash_v:=encode(sha256(convert_to(scope_v::text,'UTF8')),'hex');
 END IF;
 SELECT encode(sha256(convert_to(to_jsonb(g)::text,'UTF8')),'hex') INTO STRICT grant_hash
 FROM public.c3_envpac_access_grant g WHERE grant_key=o->>'grant_key' FOR SHARE;
 IF action_v='prepare' THEN
  RETURN jsonb_build_object('standing','ACT','prepared',true,'scope',scope_v,'scope_sha256',hash_v,
   'expected_head',h->>'head','recorded_action',h->>'action','recorded_scope_sha256',h->>'scope_sha256',
   'authorization_current',coalesce(h->>'action'='authorize' AND h->>'scope_sha256'=hash_v
    AND h->>'grant_fingerprint'=grant_hash AND (h->>'expires_at')::timestamptz>clock_timestamp(),false),
   'projection_executed',false,'authority_created',false);
 END IF;
 IF p_request IS NULL OR p->>'scope_sha256' IS DISTINCT FROM hash_v
 THEN RAISE EXCEPTION 'exact_reviewed_profile_scope_required' USING ERRCODE='42501';END IF;
 key_v:=(o->>'env_key')||':current_state_provider_encounter:'||p_request::text;
 request_hash:=encode(sha256(convert_to(jsonb_build_array(p,hash_v)::text,'UTF8')),'hex');
 SELECT * INTO prior FROM public.measures_persistence_state WHERE persistence_key=key_v;
 IF FOUND THEN
  IF prior.governed_state->>'request_sha256' IS DISTINCT FROM request_hash OR h->>'head' IS DISTINCT FROM key_v
  THEN RAISE EXCEPTION 'profile_decision_replay_conflict' USING ERRCODE='42501';END IF;
  RETURN jsonb_build_object('standing','ACT','recorded',true,'decision_ref',key_v,'action',action_v,
   'idempotent',true,'scope_sha256',hash_v,'projection_executed',false,'authority_created',false);
 END IF;
 IF h->>'head' IS DISTINCT FROM p->>'expected_head' THEN RAISE EXCEPTION 'profile_decision_head_changed' USING ERRCODE='42501';END IF;
 old_action:=h->>'action';old_hash:=h->>'scope_sha256';
 IF action_v IN ('approve','authorize') AND (h->>'grant_fingerprint' IS DISTINCT FROM grant_hash
 OR coalesce((h->>'expires_at')::timestamptz,'-infinity'::timestamptz)<=clock_timestamp())
 THEN RAISE EXCEPTION 'profile_review_authority_expired_or_changed' USING ERRCODE='42501';END IF;
 IF (action_v='approve' AND (old_action IS DISTINCT FROM 'review' OR old_hash IS DISTINCT FROM hash_v))
 OR (action_v='authorize' AND (old_action IS DISTINCT FROM 'approve' OR old_hash IS DISTINCT FROM hash_v))
 THEN RAISE EXCEPTION 'exact_profile_review_approval_sequence_required' USING ERRCODE='42501';END IF;
 INSERT INTO public.measures_persistence_state(persistence_key,process_key,environment_key,object_key,object_type,governed_state,
 source_sha256,evidence,custody,lineage,standing,persisted_by)
 VALUES(key_v,'native_personal_pac_decision_v1',o->>'env_key','current_state_provider_encounter:'||p_request::text,
 'native_current_state_decision',jsonb_build_object('scope_key','profile_projection','scope',scope_v,'scope_sha256',hash_v,
 'action',action_v,'owner_subject_key',o->>'subject_key','envpac_key',o->>'envpac_key','grant_fingerprint',grant_hash,
 'expires_at',o->>'expires_at','request_sha256',request_hash),hash_v,
 jsonb_build_object('session_key',o->>'session_key','grant_key',o->>'grant_key','current_state_key',o->>'current_state_key'),
 jsonb_build_object('owner_subject_key',o->>'subject_key'),jsonb_build_object('predecessor',h->>'head'),'recorded',current_user);
 PERFORM c3_registry_pac_internal.provider_owner_context_v1();
 RETURN jsonb_build_object('standing','ACT','recorded',true,'decision_ref',key_v,'action',action_v,
 'scope_sha256',hash_v,'idempotent',false,'projection_executed',false,'authority_created',false);
END $function$;
RESET ROLE;
REVOKE CREATE ON SCHEMA c3_registry_pac_internal FROM c3_registry_operator_disposition_writer_v2;
REVOKE c3_registry_operator_disposition_writer_v2 FROM postgres GRANTED BY postgres;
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

CREATE OR REPLACE FUNCTION public.c3_validate_current_accrual_v1(p_subject_type text, p_subject_key text, p_env_key text, p_envpac_key text, p_current_state_key text, p_source_class text, p_source_key text, p_source_pac_key text, p_relation_standing text, p_evidence_ref text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_state public.c3_current_state%rowtype;
  v_current_count integer;
  v_pac public.c3_pac%rowtype;
  v_receipt public.c3_pac_registration_receipt%rowtype;
  v_binding_count integer;
  v_envpac_count integer;
  v_bound_envpac text;
  v_relation_key text;
  v_event_key text;
  v_conn public.c3_env_native_connection%rowtype;
  v_vis public.c3_env_initiative_visibility%rowtype;
  v_expected_standing text;
  v_native jsonb;
begin
  if nullif(btrim(coalesce(p_current_state_key,'')),'') is null then
    return jsonb_build_object('standing','HLD','reason','current_state_required');
  end if;
  if nullif(btrim(coalesce(p_evidence_ref,'')),'') is null then
    return jsonb_build_object('standing','HLD','reason','current_evidence_ref_required');
  end if;
  if nullif(btrim(coalesce(p_env_key,'')),'') is null
     or nullif(btrim(coalesce(p_subject_key,'')),'') is null
     or nullif(btrim(coalesce(p_source_key,'')),'') is null then
    return jsonb_build_object('standing','HLD','reason','current_accrual_input_incomplete');
  end if;

  if not exists(
    select 1 from public.c3_environment
    where env_key=p_env_key and is_active=true
  ) then
    return jsonb_build_object('standing','HLD','reason','current_environment_unresolved');
  end if;

  select * into v_state
  from public.c3_current_state
  where current_state_key=p_current_state_key
    and env_key=p_env_key;

  if not found then
    return jsonb_build_object('standing','HLD','reason','current_state_lineage_unresolved');
  end if;

  if not v_state.is_current or v_state.superseded_at is not null then
    return jsonb_build_object('standing','HLD','reason','current_state_not_current');
  end if;

  if v_state.effective_at>now() then
    return jsonb_build_object('standing','HLD','reason','current_state_not_effective');
  end if;

  select count(*) into v_current_count
  from public.c3_current_state
  where env_key=p_env_key
    and is_current=true
    and superseded_at is null
    and effective_at<=now();

  if v_current_count<>1 then
    return jsonb_build_object(
      'standing','HLD','reason','current_state_current_ambiguous','count',v_current_count
    );
  end if;

  if p_envpac_key is not null and not exists(
    select 1 from public.c3_envpac
    where envpac_key=p_envpac_key
      and env_key=p_env_key
      and is_effective=true
  ) then
    return jsonb_build_object('standing','HLD','reason','current_envpac_unresolved');
  end if;

  if p_subject_type='individual' and not exists(
    select 1 from public.crs_relationship
    where relationship_key=p_subject_key
      and is_active=true
      and coalesce(is_test_relationship,false)=false
  ) then
    return jsonb_build_object('standing','HLD','reason','current_individual_relation_unresolved');
  end if;

  if p_source_class='state' then
    if p_subject_type<>'environment'
       or p_subject_key<>p_env_key
       or p_source_pac_key is not null
       or p_relation_standing<>'current' then
      return jsonb_build_object('standing','HLD','reason','current_state_source_mismatch');
    end if;

    if v_state.state_version=1 then
      if p_source_key is distinct from 'bind:'||v_state.current_state_key
         or p_evidence_ref is distinct from v_state.formation_authority_ref then
        return jsonb_build_object('standing','HLD','reason','current_state_source_mismatch');
      end if;
    else
      if p_source_key is distinct from 'advance:'||v_state.current_state_key
         or p_evidence_ref is distinct from v_state.advance_disposition_ref then
        return jsonb_build_object('standing','HLD','reason','current_state_source_mismatch');
      end if;
    end if;

    return jsonb_build_object(
      'standing','PASS','source_class','state',
      'current_state_key',v_state.current_state_key
    );
  end if;

  if p_source_class='pac' then
    if p_source_pac_key is null then
      return jsonb_build_object('standing','HLD','reason','current_source_pac_required');
    end if;

    select * into v_pac
    from public.c3_pac
    where pac_key=p_source_pac_key
      and is_effective=true
      and registration_protocol in ('registrar_v1','src_native_v1');

    if not found then
      return jsonb_build_object('standing','HLD','reason','current_source_pac_unresolved');
    end if;

    if v_pac.owner_subject_type is distinct from p_subject_type
       or v_pac.owner_subject_key is distinct from p_subject_key then
      return jsonb_build_object('standing','HLD','reason','current_source_pac_owner_mismatch');
    end if;

    select count(*) into v_binding_count
    from public.c3_pac_model_binding b
    where b.pac_key=v_pac.pac_key
      and b.env_key=p_env_key
      and b.standing='active'
      and p_source_key='pac_registration:'||v_pac.pac_key||':'||b.circuit_key;

    if v_binding_count<>1 then
      return jsonb_build_object(
        'standing','HLD','reason','current_source_pac_binding_unresolved','count',v_binding_count
      );
    end if;

    -- Ordinary SRC-native ProfilePAC evidence is its protected SI evaluation,
    -- not a Registrar receipt (which its native completeness contract forbids).
    if v_pac.registration_protocol='src_native_v1' then
      if v_pac.pac_type<>'ProfilePAC' or v_pac.schema_key<>'pac_schema_profilepac_v1_2'
         or p_envpac_key is null or v_pac.envpac_key is distinct from p_envpac_key
         or v_pac.owner_environment_key is distinct from p_env_key
         or p_relation_standing<>'registered'
         or not exists(select 1 from public.c3_pac_schema where schema_key=v_pac.schema_key
             and pac_type='ProfilePAC' and is_active and standing='active') then
        return jsonb_build_object('standing','HLD','reason','native_profile_current_scope_unresolved');
      end if;
      begin
        v_native:=c3_registry_pac_internal.native_profile_postread_v1(v_pac.pac_key);
      exception when no_data_found or too_many_rows or insufficient_privilege then
        return jsonb_build_object('standing','HLD','reason','native_profile_current_evidence_unresolved');
      end;
      if v_native->>'standing' is distinct from 'ACT'
         or v_native->'effective' is distinct from 'true'::jsonb
         or v_native->'private_only' is distinct from 'true'::jsonb
         or p_evidence_ref is distinct from 'pac_boundary_evaluation:'||(v_native->>'evaluation_key') then
        return jsonb_build_object('standing','HLD','reason','native_profile_current_evidence_unresolved');
      end if;
      return jsonb_build_object('standing','PASS','source_class','pac',
        'source_pac_key',v_pac.pac_key,'bound_envpac_key',p_envpac_key,
        'current_state_key',v_state.current_state_key,'native_profile_qualified',true,
        'registration_sha256',v_native->>'registration_sha256','evaluation_key',v_native->>'evaluation_key');
    end if;

    select * into v_receipt
    from public.c3_pac_registration_receipt
    where pac_key=v_pac.pac_key
      and standing='registered';

    if not found
       or v_receipt.registration_sha256 is distinct from v_pac.registration_sha256
       or p_evidence_ref is distinct from 'pac_registration:'||v_receipt.registration_key then
      return jsonb_build_object('standing','HLD','reason','current_source_pac_receipt_unresolved');
    end if;

    if p_relation_standing<>'registered' then
      return jsonb_build_object('standing','HLD','reason','current_source_pac_standing_mismatch');
    end if;

    select count(*),min(envpac_key) into v_envpac_count,v_bound_envpac
    from public.c3_envpac
    where env_key=p_env_key
      and is_effective=true;

    if v_envpac_count<>1
       or p_envpac_key is null
       or p_envpac_key is distinct from v_bound_envpac then
      return jsonb_build_object(
        'standing','HLD','reason','current_bound_envpac_unresolved',
        'count',v_envpac_count
      );
    end if;

    return jsonb_build_object(
      'standing','PASS','source_class','pac',
      'source_pac_key',v_pac.pac_key,
      'bound_envpac_key',v_bound_envpac,
      'current_state_key',v_state.current_state_key
    );
  end if;

  if p_source_class='relation' then
    if p_source_pac_key is not null then
      return jsonb_build_object('standing','HLD','reason','current_relation_source_pac_unexpected');
    end if;

    if p_source_key like 'c1_relationship:%' then
      v_relation_key:=substr(p_source_key,length('c1_relationship:')+1);

      if p_subject_type<>'individual'
         or p_subject_key is distinct from v_relation_key
         or p_relation_standing<>'c1_C1_persisted'
         or p_evidence_ref not like 'crs_relationship_event:%' then
        return jsonb_build_object('standing','HLD','reason','current_c1_relation_source_mismatch');
      end if;

      v_event_key:=substr(p_evidence_ref,length('crs_relationship_event:')+1);

      if not exists(
        select 1 from public.crs_relationship r
        where r.relationship_key=v_relation_key
          and r.is_active=true
          and coalesce(r.is_test_relationship,false)=false
          and r.relationship_standing='c1_C1_persisted'
      ) then
        return jsonb_build_object('standing','HLD','reason','current_c1_relation_unresolved');
      end if;

      if p_envpac_key is null or not exists(
        select 1 from public.c3_envpac ep
        where ep.envpac_key=p_envpac_key
          and ep.env_key=p_env_key
          and ep.is_effective=true
          and ep.owner_subject_type='individual'
          and ep.owner_subject_key=v_relation_key
      ) then
        return jsonb_build_object('standing','HLD','reason','current_c1_envpac_unresolved');
      end if;

      if not exists(
        select 1 from public.crs_relationship_event e
        where e.event_key=v_event_key
          and e.relationship_key=v_relation_key
          and e.event_type='c1_relationship_persisted'
          and e.event_standing='c1_C1_persisted'
      ) then
        return jsonb_build_object('standing','HLD','reason','current_c1_evidence_unresolved');
      end if;

      return jsonb_build_object(
        'standing','PASS','source_class','relation',
        'relation_type','c1_relationship',
        'source_relation_key',v_relation_key
      );
    end if;

    if p_source_key like 'native_connection:%' then
      v_relation_key:=substr(p_source_key,length('native_connection:')+1);

      select * into v_conn
      from public.c3_env_native_connection
      where connection_key=v_relation_key;

      if not found then
        return jsonb_build_object('standing','HLD','reason','current_native_connection_unresolved');
      end if;

      if p_subject_type<>'individual'
         or p_envpac_key is null
         or not (
           (
             v_conn.source_relationship_key=p_subject_key
             and v_conn.source_env_key=p_env_key
             and v_conn.source_envpac_key=p_envpac_key
           )
           or
           (
             v_conn.target_relationship_key=p_subject_key
             and v_conn.target_env_key=p_env_key
             and v_conn.target_envpac_key=p_envpac_key
           )
         ) then
        return jsonb_build_object('standing','HLD','reason','current_native_connection_context_mismatch');
      end if;

      v_expected_standing:=case
        when v_conn.revoked_at is not null then 'revoked'
        else v_conn.standing
      end;

      v_event_key:=null;
      if p_evidence_ref like 'connection_event:%'
         and coalesce(pg_input_is_valid(substr(p_evidence_ref,length('connection_event:')+1),'uuid'),false) then
        select ev.event_key::text into v_event_key
        from public.c3_env_native_connection_event ev
        join public.c3_env_invite_acceptance acceptance on acceptance.share_reference=ev.share_reference
          and acceptance.target_relationship_key=ev.actor_relationship_key
        join public.c3_env_share_reference offer on offer.share_reference=ev.share_reference
        where ev.event_key=substr(p_evidence_ref,length('connection_event:')+1)::uuid
          and ev.connection_key=v_conn.connection_key and ev.event_type='invite_accepted'
          and ev.actor_relationship_key=p_subject_key
          and ev.event_data->>'accepted_by_authority'='native_provider_src'
          and ev.event_data->>'effect_class'='native_relationship_persistence'
          and acceptance.acceptance_state='accepted' and acceptance.accepted_at is not null
          and offer.created_at<=ev.created_at and (offer.revoked_at is null or offer.revoked_at>ev.created_at);
      end if;
      if p_relation_standing is distinct from v_expected_standing
         or (p_evidence_ref is distinct from p_source_key and v_event_key is null) then
        return jsonb_build_object('standing','HLD','reason','current_native_connection_evidence_mismatch');
      end if;

      return jsonb_build_object(
        'standing','PASS','source_class','relation',
        'relation_type','native_connection',
        'source_relation_key',v_relation_key,
        'agreement_qualified',v_event_key is not null,
        'acceptance_event_key',v_event_key
      );
    end if;

    if p_source_key like 'initiative_visibility:%' then
      v_relation_key:=substr(p_source_key,length('initiative_visibility:')+1);

      select * into v_vis
      from public.c3_env_initiative_visibility
      where visibility_key=v_relation_key;

      if not found then
        return jsonb_build_object('standing','HLD','reason','current_initiative_visibility_unresolved');
      end if;

      if p_subject_type<>'individual'
         or p_envpac_key is null
         or v_vis.relationship_key is distinct from p_subject_key
         or v_vis.env_key is distinct from p_env_key
         or v_vis.envpac_key is distinct from p_envpac_key then
        return jsonb_build_object('standing','HLD','reason','current_initiative_visibility_context_mismatch');
      end if;

      v_expected_standing:=case
        when v_vis.revoked_at is not null then 'revoked'
        else v_vis.standing
      end;

      if p_relation_standing is distinct from v_expected_standing
         or p_evidence_ref is distinct from p_source_key then
        return jsonb_build_object('standing','HLD','reason','current_initiative_visibility_evidence_mismatch');
      end if;

      return jsonb_build_object(
        'standing','PASS','source_class','relation',
        'relation_type','initiative_visibility',
        'source_relation_key',v_relation_key
      );
    end if;

    return jsonb_build_object('standing','HLD','reason','current_relation_source_unregistered');
  end if;


  if p_source_class='encounter' then
  declare
    ev public.crs_relationship_event%rowtype;rel public.crs_relationship%rowtype;
    rule jsonb;cons public.crs_consent%rowtype;native_cons public.crs_consent%rowtype;
  begin
    if p_source_key not like 'crs_relationship_event:%' or p_evidence_ref is distinct from p_source_key
       or p_subject_type<>'environment' or p_subject_key is distinct from p_env_key or p_relation_standing<>'qualified'
    then return jsonb_build_object('standing','HLD','reason','encounter_exact_provenance_required');end if;
    select * into strict ev from public.crs_relationship_event where event_key=substr(p_source_key,length('crs_relationship_event:')+1);
    select * into strict rel from public.crs_relationship where relationship_key=ev.relationship_key and is_active and not is_test_relationship;
    select * into strict v_pac from public.c3_pac where pac_key=p_source_pac_key and is_effective and superseded_at is null and registration_protocol='registrar_v1' and release_state='public_release_authorized';
    rule:=v_pac.metadata->'current_receiving';
    if v_pac.pac_type<>'c3WebPac' or jsonb_typeof(rule) is distinct from 'object'
      or not exists(select from public.c3_pac_schema s where s.schema_key=v_pac.schema_key and s.pac_type=v_pac.pac_type and s.is_active and s.standing='active')
      or not exists(select from public.c3_pac_registration_receipt where pac_key=v_pac.pac_key and registration_sha256=v_pac.registration_sha256 and standing='registered')
      or not exists(select from public.c3_envpac se join public.c3_environment en using(env_key) where se.envpac_key=v_pac.envpac_key and se.is_effective and se.superseded_at is null and en.is_active and en.system_key=ev.source_system)
    then return jsonb_build_object('standing','HLD','reason','encounter_registered_source_unresolved');end if;
    if not (WITH heads AS (
 SELECT generation_event.resolution_event_key,generation_event.metadata,x.value
 FROM public.c3ops_oar_custody_resolution_event generation_event
 CROSS JOIN LATERAL jsonb_array_elements(coalesce(generation_event.metadata#>'{evidence,pac_returns}','[]'::jsonb)) x
 JOIN public.c3_envpac target ON target.envpac_key=x.value->>'pac_key' AND target.is_effective AND target.superseded_at IS NULL
 WHERE generation_event.object_type='oar1' AND generation_event.intended_function='cancom_oar_return' AND generation_event.resolution_status='resolved'
 AND x.value->>'object_kind'='envpac' AND x.value->>'pac_key'=p_envpac_key
 AND x.value->>'source_sha256'=encode(sha256(convert_to((to_jsonb(target) || jsonb_build_object('effective_at',extract(epoch from target."effective_at"),'superseded_at',extract(epoch from target."superseded_at"),'created_at',extract(epoch from target."created_at"),'updated_at',extract(epoch from target."updated_at")))::text,'UTF8')),'hex')
 AND EXISTS(SELECT FROM public.c3ops_oar_custody_resolution_event proof
   JOIN public.c3ops_oar_custody_resolution_event approval ON approval.resolution_event_key=generation_event.metadata#>>'{evidence,pac_return_authority,approval_ref}'
   JOIN public.c3ops_oar_custody_resolution_event origin ON origin.resolution_event_key=generation_event.metadata#>>'{evidence,pac_return_authority,source_ref}'
   WHERE proof.resolution_event_key=generation_event.metadata#>>'{evidence,pac_return_authority,review_ref}'
   AND proof.intended_function='pac_effect_independent_review_v1' AND proof.related_oar2=generation_event.related_oar2 AND proof.related_execution_instance=generation_event.related_execution_instance
   AND approval.intended_function='pac_effect_operator_disposition_v1' AND origin.intended_function='pac_effect_source_custody_v1'
   AND approval.related_oar2=proof.related_oar2 AND origin.related_oar2=proof.related_oar2 AND approval.related_execution_instance=proof.related_execution_instance AND origin.related_execution_instance=proof.related_execution_instance
   AND approval.integrity_hash=proof.integrity_hash AND origin.integrity_hash=x.value->>'oar2_sha256'
   AND nullif(proof.metadata->>'reviewer_identity_ref','') IS NOT NULL AND nullif(approval.metadata->>'operator_identity_ref','') IS NOT NULL
   AND proof.metadata->>'reviewer_identity_ref'<>approval.metadata->>'operator_identity_ref' AND proof.metadata->>'reviewer_identity_ref'<>proof.metadata#>>'{observed_evidence,executor_ref}'
   AND proof.metadata->>'reviewer_role'='independent_reviewer' AND proof.metadata#>'{observed_evidence,pac_returns}'=generation_event.metadata#>'{evidence,pac_returns}'
   AND proof.integrity_hash=encode(sha256(convert_to((proof.metadata->'observed_evidence')::text,'UTF8')),'hex'))
 AND NOT EXISTS(SELECT FROM public.c3ops_oar_custody_resolution_event newer CROSS JOIN LATERAL jsonb_array_elements(coalesce(newer.metadata#>'{evidence,pac_returns}','[]'::jsonb)) nx
   WHERE newer.object_type='oar1' AND newer.intended_function='cancom_oar_return' AND newer.resolution_status='resolved'
     AND nx.value->>'object_kind'='envpac' AND nx.value->>'pac_key'=x.value->>'pac_key' AND nx.value->>'before_sha256'=x.value->>'after_sha256')
 AND NOT EXISTS(SELECT FROM public.c3ops_oar_custody_resolution_event w WHERE w.intended_function='pac_effect_withdrawal_v1' AND w.standing='admitted' AND w.resolution_status='resolved'
   AND w.metadata->>'withdraws' IN(generation_event.resolution_event_key,generation_event.metadata#>>'{evidence,pac_return_authority,source_ref}',generation_event.metadata#>>'{evidence,pac_return_authority,approval_ref}',generation_event.metadata#>>'{evidence,pac_return_authority,review_ref}'))
 ) SELECT count(*)=1 AND coalesce(bool_and(EXISTS(SELECT FROM jsonb_array_elements(coalesce(heads.value->'qualified_receiving','[]'::jsonb)) r
 WHERE r.value->>'source_pac_key'=v_pac.pac_key AND r.value->>'source_envpac_key'=v_pac.envpac_key
 AND r.value->>'source_owner_subject_type'=v_pac.owner_subject_type AND r.value->>'source_owner_subject_key'=v_pac.owner_subject_key
 AND r.value->>'policy_sha256'=encode(sha256(convert_to(rule::text,'UTF8')),'hex'))),false) FROM heads) or rule->>'receiving_envpac_key' is distinct from p_envpac_key or rule->>'receiving_env_key' is distinct from p_env_key
      or not exists(select from public.c3_envpac ep join public.c3_envpac_environment_binding b using(envpac_key)
        where ep.envpac_key=p_envpac_key and ep.env_key=p_env_key and ep.is_effective and ep.superseded_at is null
        and ep.owner_subject_type=rule->>'receiving_owner_subject_type' and ep.owner_subject_key=rule->>'receiving_owner_subject_key'
        and b.env_key=p_env_key and b.standing='active' and b.is_primary and b.binding_role='owned_environment')
      or (select count(*) from public.c3_envpac_environment_binding b where b.env_key=p_env_key and b.standing='active' and b.is_primary and b.binding_role='owned_environment')<>1
      or (select count(*) from public.c3_pac_encounter_scope s where s.pac_key=v_pac.pac_key and s.encounter_key=rule->>'encounter_key' and s.standing='active'
        and s.selector_type=rule->>'selector_type' and s.selector_value=rule->>'selector_value' and s.free_call_key=rule->>'free_call_key' and s.surface_type=rule->>'surface_type')<>1
      or not exists(select from public.c3_pac_model_binding b where b.pac_key=v_pac.pac_key and b.env_key=ev.metadata->>'env_key' and b.circuit_key='c1' and b.relation_role='public_orientation' and b.standing='active')
      or not exists(select from public.c3_pac_relation r join public.c3_pac dp on dp.pac_key=r.target_key
        join public.c3_pac_registration_receipt dr on dr.pac_key=dp.pac_key and dr.registration_sha256=dp.registration_sha256 and dr.standing='registered'
        where r.source_pac_key=v_pac.pac_key and r.relation_type=rule->>'design_relation_type' and r.target_kind='pac' and r.standing='active'
          and dp.pac_key=rule->>'design_pac_key' and dp.registration_sha256=rule->>'design_registration_sha256' and dp.is_effective and dp.superseded_at is null and dp.release_state='public_release_authorized')
      or ev.event_type is distinct from 'c1_relationship_persisted' or ev.event_standing is distinct from 'c1_C1_persisted'
      or rel.source_encounter is distinct from rule->>'encounter_key' or rel.relationship_standing<>'c1_C1_persisted' or ev.occurred_at>now()
      or not exists(select from public.measures_persistence_state ps where ps.persistence_key=ev.metadata->>'persistence_key' and ps.object_key=ev.relationship_key
         and ps.object_type='c1_relational_relationship' and ps.standing='c1_C1_persisted' and ps.source_sha256=ev.metadata->>'source_sha256')
    then return jsonb_build_object('standing','HLD','reason','encounter_governed_receiving_unresolved');end if;
    select * into strict cons from public.crs_consent c where c.relationship_key=ev.relationship_key and c.consent_scope=rule->>'consent_scope'
      and c.consent_source=rule->>'encounter_key' and c.consent_state='granted' and c.withdrawn_at is null and c.granted_at<=ev.occurred_at
      and c.metadata->'authenticated_receiving_consent'='true'::jsonb and c.metadata->>'source_pac_key'=v_pac.pac_key
      and c.metadata->>'source_envpac_key'=v_pac.envpac_key and c.metadata->>'source_owner_subject_type'=v_pac.owner_subject_type and c.metadata->>'source_owner_subject_key'=v_pac.owner_subject_key
      and c.metadata->>'receiving_policy_sha256'=encode(sha256(convert_to(rule::text,'UTF8')),'hex');
    select * into strict native_cons from public.crs_consent c where c.relationship_key=ev.relationship_key and c.consent_scope='c1_connect_relationship'
      and c.consent_state='granted' and c.withdrawn_at is null and c.granted_at<=ev.occurred_at and c.evidence_ref=cons.evidence_ref and c.metadata->>'provider_uid'=cons.metadata->>'provider_uid';
    if nullif(cons.metadata->>'provider_uid','') is null or cons.metadata->'accuracy_attested' is distinct from 'true'::jsonb or cons.metadata->'participation_intended' is distinct from 'true'::jsonb
    then return jsonb_build_object('standing','HLD','reason','encounter_consent_unresolved');end if;
    return jsonb_build_object('standing','PASS','source_class','encounter','occurrence_sha256',encode(sha256(convert_to(to_jsonb(ev)::text,'UTF8')),'hex'),
      'receiving_envpac_key',p_envpac_key,'current_state_key',p_current_state_key,'source_registration_sha256',v_pac.registration_sha256,
      'receiving_policy_sha256',encode(sha256(convert_to(rule::text,'UTF8')),'hex'),'public_aggregate_authorized',rule->'public_aggregate_authorized'='true'::jsonb,
      'authority_created',false,'personal_data_disclosed',false);
  exception when no_data_found or too_many_rows or data_exception then
    return jsonb_build_object('standing','HLD','reason','encounter_provenance_or_consent_unresolved');
  end;
  end if;

  if p_source_class in ('evidence','encounter','oar_return','system') then
    return jsonb_build_object('standing','HLD','reason','current_source_provenance_unregistered');
  end if;

  return jsonb_build_object('standing','HLD','reason','current_source_class_unresolved');
end $function$
;
DROP FUNCTION public.read_registered_profile_cards_v1(text,text,text,text,integer);
DROP FUNCTION c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer);
DROP FUNCTION c3_registry_pac_internal.profile_card_continuing_projection_v1(text,text,text,text,text);
DROP FUNCTION c3_registry_pac_internal.profile_card_authorization_current_v1(text,text,text,text,text,text);
DROP FUNCTION c3_registry_pac_internal.profile_card_src1_witness_v1(text,text,jsonb,text);
DROP FUNCTION c3_registry_pac_internal.profile_card_contract_v1();
DO $$ BEGIN IF current_user<>'postgres' OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('public.c3_validate_current_accrual_v1(text,text,text,text,text,text,text,text,text,text)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='a39fa5f9958b89370be460ccbae21b86f579a3b7c99ed4f535e2622d092fbaac' AND pg_get_userbyid(proowner)='postgres' AND proacl::text='{postgres=X/postgres,c3_registry_notchazz_native_writer_v2=X/postgres}')
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='c741cd8f7d4d64cefa6635d4af3a1bf4c456bd598c481a0b9d228ae24606598f' AND pg_get_userbyid(proowner)='c3_registry_operator_disposition_writer_v2' AND proacl::text='{c3_registry_operator_disposition_writer_v2=X/c3_registry_operator_disposition_writer_v2}')
 OR to_regprocedure('c3_registry_pac_internal.profile_card_authorization_current_v1(text,text,text,text,text,text)') IS NOT NULL
 OR to_regprocedure('c3_registry_pac_internal.profile_card_continuing_projection_v1(text,text,text,text,text)') IS NOT NULL
 OR to_regprocedure('c3_registry_pac_internal.profile_card_contract_v1()') IS NOT NULL
 OR to_regprocedure('c3_registry_pac_internal.profile_card_src1_witness_v1(text,text,jsonb,text)') IS NOT NULL
 OR to_regprocedure('c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer)') IS NOT NULL
 OR to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') IS NOT NULL
 OR NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon' AND NOT rolbypassrls AND NOT rolsuper) OR has_schema_privilege('anon','c3_registry_pac_internal','USAGE') OR (SELECT count(*) FROM pg_class x JOIN pg_namespace n ON n.oid=x.relnamespace WHERE n.nspname='public' AND x.relname IN ('c3_profile_pac','c3_pac','c3_envpac_access_grant','measures_persistence_state','c3_envpac','c3_current_state','c3_current_accrual','c3_pac_boundary_evaluation') AND x.relrowsecurity AND NOT EXISTS(SELECT FROM pg_policy p WHERE p.polrelid=x.oid AND (0=ANY(p.polroles) OR (SELECT oid FROM pg_roles WHERE rolname='anon')=ANY(p.polroles))))<>8
 OR NOT EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('public.c3_current_state_auth_operation_v1(text,jsonb)') AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')='e1910a9f6092d9a072e7ee13a1068befbc56bf58d4bd3efbca753a125a8d7555') THEN RAISE EXCEPTION 'pavilion_catalog_mismatch'; END IF; END $$;
-- Verify existing native default EXECUTE grants; never alter provider defaults.
DO $$ BEGIN
 IF (SELECT jsonb_agg(jsonb_build_object('schema',coalesce(n.nspname,'global'),'acl',d.defaclacl::text) ORDER BY coalesce(n.nspname,'global'))
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclrole='postgres'::regrole AND d.defaclobjtype='f'
 AND (d.defaclnamespace=0 OR n.nspname IN ('public','c3_registry_pac_internal')))
 IS DISTINCT FROM '[{"schema":"public","acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}"}]'::jsonb
 THEN RAISE EXCEPTION 'pavilion_native_default_acl_mismatch'; END IF;
END $$;
COMMIT;
