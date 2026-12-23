-- REVIEW CANDIDATE ONLY. Exact target AUTH and independent review required.
BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended('notchazz_formation_dependencies_v2',0));
DO $guard$ BEGIN
 IF encode(sha256(convert_to(pg_get_functiondef('c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)'::regprocedure),'UTF8')),'hex')<>'c741cd8f7d4d64cefa6635d4af3a1bf4c456bd598c481a0b9d228ae24606598f'
 OR to_regprocedure('c3_registry_pac_internal.profile_card_contract_v1()') IS NOT NULL
 OR current_user<>'postgres'
 OR (SELECT pg_get_userbyid(proowner) FROM pg_proc WHERE oid='c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)'::regprocedure)<>'c3_registry_operator_disposition_writer_v2'
 OR (SELECT proacl::text FROM pg_proc WHERE oid='c3_registry_pac_internal.native_profile_owner_decision_v1(text,jsonb,uuid)'::regprocedure) IS DISTINCT FROM '{c3_registry_operator_disposition_writer_v2=X/c3_registry_operator_disposition_writer_v2,authenticated=X/c3_registry_operator_disposition_writer_v2}'
 OR to_regprocedure('public.read_registered_profile_cards_v1(text,text,text,text,integer)') IS NOT NULL
 OR to_regprocedure('c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer)') IS NOT NULL
 THEN RAISE EXCEPTION 'profile_card_preimage_mismatch';END IF;
END$guard$;
-- Bounded internal read bridge. Do not grant the consent writer general Registry
-- table access or direct invocation of unrelated public FREE encounters.
CREATE OR REPLACE FUNCTION c3_registry_pac_internal.profile_card_contract_v1()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE c jsonb;h text;f jsonb;
BEGIN
 SELECT metadata->'contract' INTO STRICT c FROM public.system_process_registry
 WHERE process_key='c1_profile_card_encounter_v1' AND status='active' AND authority_state='operator_confirmed_registered';
 h:=encode(sha256(convert_to(c::text,'UTF8')),'hex');
 IF c->>'contract' IS DISTINCT FROM 'universal_profile_card_v1'
 OR c->>'audience' IS DISTINCT FROM 'c3field_connect_canopy'
 OR c->>'access_scope' IS DISTINCT FROM 'public' OR c->>'discoverability' IS DISTINCT FROM 'listed'
 OR c->>'consent_protocol' IS DISTINCT FROM 'public_profile_card_listing_v1'
 OR c->>'authorization_lifetime' IS DISTINCT FROM 'continuing_while_qualified'
 OR c->>'public_identifiers' IS DISTINCT FROM 'scoped_opaque_handle_and_selected_card_digest'
 OR c->>'qualification' IS DISTINCT FROM 'C1_source_verified_C2_passage_held'
 THEN RAISE insufficient_privilege;END IF;
 f:=public.free_resolve_pac_encounter_v1(c->>'free_call_key',c->>'selector_type',c->>'selector_value');
 IF f->>'standing' IS DISTINCT FROM 'ACT' OR f->>'pac_key' IS DISTINCT FROM c->>'receiving_pac_key'
 OR f#>>'{snapshot,profile_card_directory,contract_key}' IS DISTINCT FROM 'c1_profile_card_encounter_v1'
 OR f#>>'{snapshot,profile_card_directory,contract_sha256}' IS DISTINCT FROM h
 OR NOT EXISTS(SELECT FROM public.c3_envpac ep JOIN public.c3_environment e USING(env_key)
  WHERE ep.envpac_key=c->>'receiving_envpac_key' AND ep.is_effective AND ep.standing='effective'
  AND ep.superseded_at IS NULL AND ep.effective_at<=statement_timestamp()
  AND e.is_active AND e.is_canonical AND e.environment_class='c1_connect_environment')
 THEN RAISE insufficient_privilege;END IF;
 RETURN jsonb_build_object('contract',c,'contract_sha256',h);
EXCEPTION WHEN no_data_found OR too_many_rows OR data_exception OR insufficient_privilege THEN
 RAISE EXCEPTION 'registered_card_contract_required' USING ERRCODE='42501';
END$function$;
REVOKE ALL ON FUNCTION c3_registry_pac_internal.profile_card_contract_v1() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION c3_registry_pac_internal.profile_card_contract_v1() TO c3_registry_operator_disposition_writer_v2;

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
 action_v text;grant_hash text;old_action text;old_hash text;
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
 IF action_v='prepare' THEN
  RETURN jsonb_build_object('standing','ACT','prepared',true,'scope',scope_v,'scope_sha256',hash_v,
   'expected_head',h->>'head','recorded_action',h->>'action','recorded_scope_sha256',h->>'scope_sha256',
   'authorization_current',coalesce(h->>'action'='authorize' AND h->>'scope_sha256'=hash_v
    AND h->>'grant_fingerprint'=grant_hash AND (public_v OR (h->>'expires_at')::timestamptz>clock_timestamp()),false),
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
 PERFORM c3_registry_pac_internal.provider_owner_context_v1();
 RETURN jsonb_build_object('standing','ACT','recorded',true,'decision_ref',key_v,'action',action_v,
 'scope_sha256',hash_v,'idempotent',false,'projection_executed',false,'authority_created',false);
END $function$;
-- Candidate only. Reuses public FREE selection; no new FREE authority, grants,
-- participant writes, CURRENT minting or C2 admission. Not an automatic migration.
CREATE OR REPLACE FUNCTION c3_registry_pac_internal.read_profile_cards_v1(
 p_free_call text,p_selector_type text,p_selector_value text,p_after text DEFAULT '',p_limit integer DEFAULT 25
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE f jsonb;contract jsonb;contract_sha text;binding jsonb;root public.c3_envpac%ROWTYPE;
 row_v record;head jsonb;scope_v jsonb;grant_v public.c3_envpac_access_grant%ROWTYPE;
 profile_v public.c3_profile_pac%ROWTYPE;post jsonb;card jsonb;field_v text;fields_v jsonb;
 state_sha text;cards jsonb:='[]';last_key text;more boolean:=false;
BEGIN
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 OR p_after IS NULL OR (p_after<>'' AND p_after!~'^profile_[a-f0-9]{64}$')
 THEN RAISE EXCEPTION 'bounded_profile_page_required' USING ERRCODE='22023';END IF;
 f:=public.free_resolve_pac_encounter_v1(p_free_call,p_selector_type,p_selector_value);
 IF f->>'standing' IS DISTINCT FROM 'ACT' THEN RETURN jsonb_build_object('standing','DNR','reason','registered_FREE_required');END IF;
 binding:=f#>'{snapshot,profile_card_directory}';
 SELECT metadata->'contract' INTO STRICT contract FROM public.system_process_registry
 WHERE process_key=binding->>'contract_key' AND status='active' AND authority_state='operator_confirmed_registered';
 contract_sha:=encode(sha256(convert_to(contract::text,'UTF8')),'hex');
 IF contract->>'contract' IS DISTINCT FROM 'universal_profile_card_v1'
 OR binding->>'contract_sha256' IS DISTINCT FROM contract_sha
 OR contract->>'receiving_pac_key' IS DISTINCT FROM f->>'pac_key'
 OR contract->>'free_call_key' IS DISTINCT FROM p_free_call
 OR contract->>'selector_type' IS DISTINCT FROM p_selector_type
 OR contract->>'selector_value' IS DISTINCT FROM p_selector_value
 OR contract->>'audience' IS DISTINCT FROM 'c3field_connect_canopy'
 OR contract->>'access_scope' IS DISTINCT FROM 'public' OR contract->>'discoverability' IS DISTINCT FROM 'listed'
 OR contract->>'consent_protocol' IS DISTINCT FROM 'public_profile_card_listing_v1'
 OR contract->>'authorization_lifetime' IS DISTINCT FROM 'continuing_while_qualified'
 OR contract->>'public_identifiers' IS DISTINCT FROM 'scoped_opaque_handle_and_selected_card_digest'
 OR contract->>'qualification' IS DISTINCT FROM 'C1_source_verified_C2_passage_held'
 THEN RAISE EXCEPTION 'registered_card_contract_required' USING ERRCODE='42501';END IF;
 SELECT ep.* INTO STRICT root FROM public.c3_envpac ep JOIN public.c3_environment e USING(env_key)
 WHERE ep.envpac_key=contract->>'receiving_envpac_key' AND ep.is_effective AND ep.standing='effective'
 AND ep.superseded_at IS NULL AND ep.effective_at<=statement_timestamp() AND e.is_active
 AND e.is_canonical AND e.environment_class='c1_connect_environment';
 -- The persistent PAC is the source. The current owner decision is its scoped
 -- active carrier; stale, withdrawn or ambiguous state never becomes a card.
 FOR row_v IN SELECT p.*,'profile_'||encode(sha256(convert_to(jsonb_build_array('universal_profile_card_v1',p.pac_key,p.registration_sha256,contract_sha)::text,'UTF8')),'hex') AS public_handle FROM public.c3_pac p JOIN public.c3_envpac ep USING(envpac_key)
 JOIN public.c3_environment e ON e.env_key=ep.env_key
 WHERE p.pac_type='ProfilePAC' AND p.registration_protocol='src_native_v1'
 AND p.is_effective AND p.superseded_at IS NULL
 AND ('profile_'||encode(sha256(convert_to(jsonb_build_array('universal_profile_card_v1',p.pac_key,p.registration_sha256,contract_sha)::text,'UTF8')),'hex'))>p_after
 AND p.release_state='private' AND p.owner_subject_type='individual'
 AND p.owner_subject_key=ep.owner_subject_key AND p.owner_environment_key=ep.env_key
 AND ep.owner_subject_type='individual' AND ep.is_effective AND ep.standing='effective'
 AND ep.superseded_at IS NULL AND ep.effective_at<=statement_timestamp()
 AND e.is_active AND e.environment_class='c3me_individual_environment' AND e.standing='c1_connected'
 ORDER BY public_handle
 LOOP
  BEGIN
   -- Never choose an arbitrary profile if two effective sources exist.
   IF (SELECT count(*) FROM public.c3_pac WHERE envpac_key=row_v.envpac_key AND pac_type='ProfilePAC' AND is_effective)<>1
   THEN CONTINUE;END IF;
   IF (SELECT count(*) FROM public.c3_current_state WHERE env_key=row_v.owner_environment_key
    AND is_current AND superseded_at IS NULL AND standing='c1_personal_environment' AND effective_at<=statement_timestamp())<>1
   THEN CONTINUE;END IF;
   post:=c3_registry_pac_internal.native_profile_postread_v1(row_v.pac_key);
   IF post->>'standing' IS DISTINCT FROM 'ACT' OR post->'effective' IS DISTINCT FROM 'true'::jsonb
    OR post->'private_only' IS DISTINCT FROM 'true'::jsonb THEN CONTINUE;END IF;
   SELECT * INTO STRICT profile_v FROM public.c3_profile_pac WHERE pac_key=row_v.pac_key
    AND subject_type='individual' AND subject_key=row_v.owner_subject_key;
   head:=c3_registry_pac_internal.encounter_head_v1('profile_projection',row_v.owner_environment_key);
   scope_v:=head->'scope';
   IF head->>'action' IS DISTINCT FROM 'authorize'
    OR head->>'authorization_lifetime' IS DISTINCT FROM 'continuing_while_qualified'
    OR head->>'expires_at' IS NOT NULL
    OR scope_v->>'consent_protocol' IS DISTINCT FROM 'public_profile_card_listing_v1'
    OR scope_v->>'authorization_lifetime' IS DISTINCT FROM 'continuing_while_qualified'
    OR scope_v->'public_listing_intent' IS DISTINCT FROM jsonb_build_object('protocol','public_profile_card_listing_v1','contract_key','c1_profile_card_encounter_v1','contract_sha256',contract_sha,'access_scope','public','discoverability','listed','authorization_lifetime','continuing_while_qualified')
    OR head->>'scope_sha256' IS DISTINCT FROM encode(sha256(convert_to(scope_v::text,'UTF8')),'hex')
    OR scope_v->>'card_contract' IS DISTINCT FROM 'universal_profile_card_v1'
    OR scope_v->>'contract_sha256' IS DISTINCT FROM contract_sha
    OR scope_v->>'target_envpac_key' IS DISTINCT FROM root.envpac_key
    OR scope_v->>'audience' IS DISTINCT FROM contract->>'audience'
    OR scope_v->>'access_scope' IS DISTINCT FROM 'public' OR scope_v->>'discoverability' IS DISTINCT FROM 'listed'
    OR scope_v->>'pac_key' IS DISTINCT FROM row_v.pac_key THEN CONTINUE;END IF;
   IF (SELECT count(*) FROM public.c3_envpac_access_grant WHERE envpac_key=row_v.envpac_key
    AND subject_type='individual' AND subject_key=row_v.owner_subject_key AND relation_role='owner'
    AND standing='active' AND revoked_at IS NULL AND granted_at<=statement_timestamp()
    AND coalesce(expires_at,'infinity')>statement_timestamp() AND metadata->>'owner_generation_protocol'='owner_grant_v2')<>1
   THEN CONTINUE;END IF;
   SELECT * INTO STRICT grant_v FROM public.c3_envpac_access_grant WHERE envpac_key=row_v.envpac_key
    AND subject_type='individual' AND subject_key=row_v.owner_subject_key AND relation_role='owner'
    AND standing='active' AND revoked_at IS NULL AND granted_at<=statement_timestamp()
    AND coalesce(expires_at,'infinity')>statement_timestamp() AND metadata->>'owner_generation_protocol'='owner_grant_v2';
   IF head->>'grant_fingerprint' IS DISTINCT FROM encode(sha256(convert_to(to_jsonb(grant_v)::text,'UTF8')),'hex')
    OR coalesce(grant_v.scope->'withdrawn_pac_projections','[]') ? row_v.pac_key THEN CONTINUE;END IF;
   state_sha:=encode(sha256(convert_to(jsonb_build_array(to_jsonb(row_v)-'public_handle',to_jsonb(profile_v),public.c3_pac_review_sha256_v1(row_v.pac_key))::text,'UTF8')),'hex');
   IF scope_v->>'profile_state_sha256' IS DISTINCT FROM state_sha THEN CONTINUE;END IF;
   fields_v:=scope_v->'fields';card:='{}';
   IF jsonb_typeof(fields_v) IS DISTINCT FROM 'array' OR jsonb_array_length(fields_v) NOT BETWEEN 1 AND 6
    OR NOT(fields_v ? 'display_label') OR EXISTS(SELECT FROM jsonb_array_elements(fields_v) x
     WHERE jsonb_typeof(x) IS DISTINCT FROM 'string' OR x#>>'{}' NOT IN ('display_label','about','interests','location_region','open_to','picture'))
    OR (SELECT count(DISTINCT x) FROM jsonb_array_elements(fields_v) x)<>jsonb_array_length(fields_v) THEN CONTINUE;END IF;
   FOR field_v IN SELECT jsonb_array_elements_text(fields_v) LOOP
    IF field_v='display_label' THEN card:=card||jsonb_build_object(field_v,profile_v.display_label);
    ELSIF field_v='picture' THEN
     IF profile_v.metadata#>'{personalization,picture}' IS NOT NULL AND profile_v.metadata#>'{personalization,picture}'<>'null'::jsonb THEN
      card:=card||jsonb_build_object('picture',(profile_v.metadata#>'{personalization,picture,derivative}')-ARRAY['original_sha256','metadata_removed']);
     END IF;
    ELSE card:=card||jsonb_build_object(field_v,profile_v.metadata#>ARRAY['personalization',field_v]);END IF;
   END LOOP;
   IF card IS DISTINCT FROM scope_v->'card' OR scope_v->>'card_sha256' IS DISTINCT FROM encode(sha256(convert_to(card::text,'UTF8')),'hex')
    OR octet_length(card::text)>150000 THEN CONTINUE;END IF;
   IF jsonb_array_length(cards)=p_limit THEN more:=true;EXIT;END IF;
   cards:=cards||jsonb_build_array(jsonb_build_object('public_handle',row_v.public_handle,'card_sha256',scope_v->>'card_sha256','card',card,
    'qualification','C1_source_verified_C2_passage_held','C2_authorized',false));last_key:=row_v.public_handle;
  EXCEPTION WHEN no_data_found OR too_many_rows OR data_exception OR insufficient_privilege THEN CONTINUE;
  END;
 END LOOP;
 RETURN jsonb_build_object('standing','ACT','contract','universal_profile_card_v1','cards',cards,
  'next_cursor',CASE WHEN more THEN last_key ELSE NULL END,'receiving_pac_key',f->>'pac_key',
  'source_projection_sha256',f->>'projection_sha256','C2_authorized',false,'authority_created',false);
EXCEPTION WHEN no_data_found OR too_many_rows OR data_exception OR insufficient_privilege THEN
 RETURN jsonb_build_object('standing','DNR','reason','registered_profile_card_binding_unresolved');
END$function$;
REVOKE ALL ON FUNCTION c3_registry_pac_internal.read_profile_cards_v1(text,text,text,text,integer) FROM PUBLIC;
-- Existing HTTP/RPC gateway requires a public entry point; this is a bounded
-- read adapter, with all semantic authority re-resolved through existing FREE.
CREATE OR REPLACE FUNCTION public.read_registered_profile_cards_v1(p_free_call text,p_selector_type text,p_selector_value text,p_after text DEFAULT '',p_limit integer DEFAULT 25)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $function$
 SELECT c3_registry_pac_internal.read_profile_cards_v1(p_free_call,p_selector_type,p_selector_value,p_after,p_limit);
$function$;
REVOKE ALL ON FUNCTION public.read_registered_profile_cards_v1(text,text,text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_registered_profile_cards_v1(text,text,text,text,integer) TO service_role;

COMMIT;
