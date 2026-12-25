CREATE OR REPLACE FUNCTION c3_registry_pac_internal.native_profile_owner_decision_v1(p_reference text, p jsonb, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE o jsonb;r jsonb;profile jsonb;personal jsonb;card jsonb:='{}';scope_v jsonb;h jsonb;
 fields_v jsonb;field_v text;hash_v text;key_v text;request_hash text;prior public.measures_persistence_state%ROWTYPE;
 contract_v jsonb;contract_hash text;free_v jsonb;intent_v jsonb;public_v boolean:=false;
 action_v text;grant_hash text;old_action text;old_hash text;current_return jsonb; continuation jsonb; prior_relationship boolean;
BEGIN
 IF current_user<>'c3_registry_operator_disposition_writer_v2' OR session_user<>'authenticator'
 OR current_setting('role')<>'authenticated' OR jsonb_typeof(p) IS DISTINCT FROM 'object'
 OR octet_length(p::text)>16384 OR p-ARRAY['action','fields','audience','expected_pac_key','expected_sha256','scope_sha256','expected_head','public_listing_intent']<>'{}'::jsonb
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
 public_v:=p ? 'public_listing_intent';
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
  IF public_v THEN
  free_v:=c3_registry_pac_internal.profile_card_contract_v1();
  contract_v:=free_v->'contract';contract_hash:=free_v->>'contract_sha256';
  intent_v:=jsonb_build_object('protocol','public_profile_card_listing_v1','contract_key','c1_profile_card_encounter_v1',
   'access_scope','public','discoverability','listed','authorization_lifetime','continuing_while_qualified','contract_sha256',contract_hash);
  IF jsonb_typeof(p->'public_listing_intent') IS DISTINCT FROM 'object'
   OR (action_v='prepare' AND (p->'public_listing_intent' IS DISTINCT FROM intent_v AND p->'public_listing_intent' IS DISTINCT FROM intent_v-'contract_sha256'))
   OR (action_v<>'prepare' AND p->'public_listing_intent' IS DISTINCT FROM intent_v)
  THEN RAISE EXCEPTION 'explicit_current_public_listing_intent_required' USING ERRCODE='42501';END IF;
  scope_v:=jsonb_build_object('scope_key','profile_projection','pac_key',r->>'expected_pac_key',
   'profile_state_sha256',r->>'expected_sha256','audience','c3field_connect_canopy','target_envpac_key',contract_v->>'receiving_envpac_key',
   'fields',fields_v,'card_contract','universal_profile_card_v1','contract_sha256',contract_hash,
   'access_scope','public','discoverability','listed','public_listing_intent',intent_v,
   'authorization_lifetime','continuing_while_qualified','consent_protocol','public_profile_card_listing_v1','card',card,
   'card_sha256',encode(sha256(convert_to(card::text,'UTF8')),'hex'),
   'receiver_parity','C1_source_verified_C2_passage_held','projection_executed',false,'authority_effect','none');
  scope_v:=scope_v||c3_registry_pac_internal.profile_card_src1_witness_v1(r->>'expected_pac_key',r->>'expected_sha256',fields_v,scope_v->>'card_sha256');
  ELSE
  scope_v:=jsonb_build_object('scope_key','profile_projection','pac_key',r->>'expected_pac_key',
   'profile_state_sha256',r->>'expected_sha256','audience','c3field_connect_canopy','target_envpac_key','c3envpac_c2me_v0_1',
   'fields',fields_v,'card_contract','proposed_profile_card_v1','card',card,
   'card_sha256',encode(sha256(convert_to(card::text,'UTF8')),'hex'),
   'receiver_parity','OPEN_until_C2','projection_executed',false,'authority_effect','none');
  END IF;
  hash_v:=encode(sha256(convert_to(scope_v::text,'UTF8')),'hex');
 END IF;
 public_v:=scope_v->>'consent_protocol' IS NOT DISTINCT FROM 'public_profile_card_listing_v1';
 SELECT encode(sha256(convert_to(to_jsonb(g)::text,'UTF8')),'hex') INTO STRICT grant_hash
 FROM public.c3_envpac_access_grant g WHERE grant_key=o->>'grant_key' FOR SHARE;
 IF public_v AND action_v<>'withdraw' THEN
  continuation:=c3_registry_pac_internal.profile_card_continuing_projection_v1(o->>'subject_key',o->>'env_key',o->>'envpac_key',o->>'current_state_key',scope_v->>'pac_key');
 END IF;
 IF action_v='prepare' THEN
  RETURN jsonb_build_object('standing','ACT','prepared',true,'scope',scope_v,'scope_sha256',hash_v,
   'expected_head',h->>'head','recorded_action',h->>'action','recorded_scope_sha256',h->>'scope_sha256',
   'authorization_current',coalesce(h->>'action'='authorize' AND h->>'scope_sha256'=hash_v
    AND h->>'grant_fingerprint'=grant_hash AND (public_v OR (h->>'expires_at')::timestamptz>clock_timestamp()),false)
     OR coalesce(public_v AND continuation->>'standing'='PASS' AND continuation->>'relationship_sha256'=scope_v->>'relationship_sha256',false),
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
 IF public_v AND action_v<>'withdraw' AND continuation->>'standing'='PASS'
  AND continuation->>'relationship_sha256'=scope_v->>'relationship_sha256' THEN
  RAISE EXCEPTION 'continuing_projection_already_authorized' USING ERRCODE='42501';END IF;
 IF h->>'head' IS DISTINCT FROM p->>'expected_head' THEN RAISE EXCEPTION 'profile_decision_head_changed' USING ERRCODE='42501';END IF;
 old_action:=h->>'action';old_hash:=h->>'scope_sha256';
 IF action_v IN ('approve','authorize') AND (h->>'grant_fingerprint' IS DISTINCT FROM grant_hash
 OR (NOT public_v AND coalesce((h->>'expires_at')::timestamptz,'-infinity'::timestamptz)<=clock_timestamp()))
 THEN RAISE EXCEPTION 'profile_review_authority_expired_or_changed' USING ERRCODE='42501';END IF;
 IF (action_v='approve' AND (old_action IS DISTINCT FROM 'review' OR old_hash IS DISTINCT FROM hash_v))
 OR (action_v='authorize' AND (old_action IS DISTINCT FROM 'approve' OR old_hash IS DISTINCT FROM hash_v))
 THEN RAISE EXCEPTION 'exact_profile_review_approval_sequence_required' USING ERRCODE='42501';END IF;
 INSERT INTO public.measures_persistence_state(persistence_key,process_key,environment_key,object_key,object_type,governed_state,
 source_sha256,evidence,custody,lineage,standing,persisted_by)
 VALUES(key_v,'native_personal_pac_decision_v1',o->>'env_key','current_state_provider_encounter:'||p_request::text,
 'native_current_state_decision',jsonb_build_object('scope_key','profile_projection','scope',scope_v,'scope_sha256',hash_v,
 'action',action_v,'owner_subject_key',o->>'subject_key','envpac_key',o->>'envpac_key','grant_fingerprint',grant_hash,
 'expires_at',CASE WHEN public_v THEN NULL ELSE o->>'expires_at' END,'request_sha256',request_hash)
 ||CASE WHEN public_v THEN jsonb_build_object('authorization_lifetime','continuing_while_qualified','decision_session_expires_at',o->>'expires_at') ELSE '{}'::jsonb END,hash_v,
 jsonb_build_object('session_key',o->>'session_key','grant_key',o->>'grant_key','current_state_key',o->>'current_state_key'),
 jsonb_build_object('owner_subject_key',o->>'subject_key'),jsonb_build_object('predecessor',h->>'head'),'recorded',current_user);
 IF public_v AND action_v='authorize' THEN
  SELECT EXISTS(SELECT FROM public.measures_persistence_state x
   WHERE x.environment_key=o->>'env_key' AND x.process_key='native_personal_pac_decision_v1'
    AND x.persisted_by=current_user AND x.standing='recorded' AND x.governed_state->>'action'='authorize'
    AND x.governed_state#>>'{scope,relationship_sha256}'=scope_v->>'relationship_sha256' AND x.persistence_key<>key_v)
  INTO prior_relationship;
  IF prior_relationship THEN
   continuation:=c3_registry_pac_internal.profile_card_continuing_projection_v1(o->>'subject_key',o->>'env_key',o->>'envpac_key',o->>'current_state_key',scope_v->>'pac_key');
   IF continuation->>'standing' IS DISTINCT FROM 'PASS' THEN RAISE EXCEPTION 'prior_relationship_CURRENT_unresolved' USING ERRCODE='42501';END IF;
   current_return:=jsonb_build_object('standing','ACT','retained_existing_relationship_CURRENT',true);
  ELSE
  current_return:=c3_registry_pac_internal.persist_native_current_accrual_v1(p_reference,'pac',
    'profile_projection_authorization:'||hash_v,scope_v->>'pac_key','profile_projection_authorization:'||hash_v,p_request);
  END IF;
  IF current_return->>'standing' IS DISTINCT FROM 'ACT' THEN RAISE EXCEPTION 'profile_projection_CURRENT_unresolved' USING ERRCODE='42501'; END IF;
 END IF;
 PERFORM c3_registry_pac_internal.provider_owner_context_v1();
 RETURN jsonb_build_object('standing','ACT','recorded',true,'decision_ref',key_v,'action',action_v,
   'scope_sha256',hash_v,'idempotent',false,'projection_executed',false,'authority_created',false)
   ||CASE WHEN current_return IS NOT NULL THEN jsonb_build_object('CURRENT_return',current_return) ELSE '{}'::jsonb END;
END $function$;
