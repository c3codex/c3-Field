-- Read-only correspondence. No participant invocation, record write or AUTH.
SELECT n.nspname,p.proname,pg_get_userbyid(p.proowner) owner,p.proacl,
 encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') definition_sha256
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE p.proname IN ('profile_card_contract_v1','native_profile_owner_decision_v1','read_profile_cards_v1','read_registered_profile_cards_v1','free_resolve_pac_encounter_v1');
SELECT process_key,status,authority_state,metadata->'contract' contract,
 encode(sha256(convert_to((metadata->'contract')::text,'UTF8')),'hex') contract_sha256
FROM public.system_process_registry WHERE process_key='c1_profile_card_encounter_v1';
SELECT free_snapshot_key,pac_key,standing,registration_sha256,projection_sha256,
 projection->'profile_card_directory' directory_binding
FROM public.c3_free_pac_snapshot WHERE free_call_key='c3_public_webpac_encounter'
 AND selector_type='encounter' AND selector_value='c1_profile_card_directory';
