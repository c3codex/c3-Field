-- Review candidate only. Never remove valid owner decision history.
BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended('notchazz_formation_dependencies_v2',0));
DO $guard$ BEGIN
IF to_regprocedure('c3_registry_pac_internal.profile_card_contract_v1()') IS NULL OR encode(sha256(convert_to(pg_get_functiondef(to_regprocedure('c3_registry_pac_internal.profile_card_contract_v1()')),'UTF8')),'hex')<>'5e8beed719f84c674e7b3fa8e3a05598110811d0cc2152b84d7c6e7ff2b7d666' THEN RAISE EXCEPTION 'profile_card_recovery_preimage_mismatch';END IF;
IF to_regprocedure('c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)') IS NULL OR encode(sha256(convert_to(pg_get_functiondef(to_regprocedure('c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)')),'UTF8')),'hex')<>'d26269acb687bf95f299155fdce5a382d067d8b8ce38a20b9cc5622ef3c4cef9' THEN RAISE EXCEPTION 'profile_card_recovery_preimage_mismatch';END IF;
IF to_regprocedure('c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer)') IS NULL OR encode(sha256(convert_to(pg_get_functiondef(to_regprocedure('c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer)')),'UTF8')),'hex')<>'eab2463d1d7548c0e1fa1cc66ba34d27ec909c2f6e44613632dfc235736a61da' THEN RAISE EXCEPTION 'profile_card_recovery_preimage_mismatch';END IF;
IF to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') IS NULL OR encode(sha256(convert_to(pg_get_functiondef(to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)')),'UTF8')),'hex')<>'b029c35cc36326c51ae218501ea11d6a47e6ba2db6d5728f2ba3dad670ed1187' THEN RAISE EXCEPTION 'profile_card_recovery_preimage_mismatch';END IF;
IF EXISTS(SELECT FROM public.measures_persistence_state WHERE governed_state#>>'{scope,card_contract}'='universal_profile_card_v1') THEN RAISE EXCEPTION 'preserve_admitted_profile_card_decisions_use_forward_recovery';END IF;
END$guard$;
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
DROP FUNCTION public.read_registered_profile_cards_v1(text,text,text,text,integer);
DROP FUNCTION c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer);
DROP FUNCTION c3_registry_pac_internal.profile_card_contract_v1();
COMMIT;
