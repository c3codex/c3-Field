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
