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
