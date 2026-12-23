CREATE OR REPLACE FUNCTION public.c3_evaluate_pac_schema_rules_v1(p_schema_key text, p_presented_pac jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
 DECLARE old_result jsonb; src jsonb; target_system text;
 BEGIN
 IF p_schema_key='pac_schema_c3webpac_v1_2' AND
    (p_presented_pac->>'owner_subject_type' IS DISTINCT FROM 'system'
    OR p_presented_pac->>'owner_subject_key' IS DISTINCT FROM 'c3_field'
    OR p_presented_pac->>'owner_environment_key' IS DISTINCT FROM 'env_c3_field'
    OR p_presented_pac->>'envpac_key' IS DISTINCT FROM 'c3envpac_field_v0_1'
    OR NOT (
      (p_presented_pac->>'pac_key' IS NOT DISTINCT FROM 'c3field_welcome_c3webpac_v1'
       AND NOT (p_presented_pac ? 'supersedes_pac_key'))
      OR
      (nullif(btrim(p_presented_pac->>'pac_key'),'') IS NOT NULL
       AND p_presented_pac->>'pac_key' <> 'c3field_welcome_c3webpac_v1'
       AND p_presented_pac->>'pac_type' IS NOT DISTINCT FROM 'c3WebPac'
       AND p_presented_pac->'is_effective' IS NOT DISTINCT FROM 'true'::jsonb
       AND p_presented_pac->>'release_state' IS NOT DISTINCT FROM 'public_release_authorized'
       AND p_presented_pac->>'authority_effect' IS NOT DISTINCT FROM 'none'
       AND p_presented_pac->'encounter_scopes' IS NOT DISTINCT FROM
         '[{"free_call_key":"c3_public_webpac_encounter","encounter_key":"c3field_welcome_public_orientation","selector_type":"host","selector_value":"welcome.c3field.online","surface_type":"c3_field","standing":"active"}]'::jsonb
       AND (CASE WHEN jsonb_typeof(p_presented_pac->'free_projections')='array'
           THEN jsonb_array_length(p_presented_pac->'free_projections')=1 ELSE false END)
       AND p_presented_pac#>'{free_projections,0,projection}' @>
         '{"canonical_host":"welcome.c3field.online","canonical_path":"/","authority_effect":"none","release_state":"public","frontend_invention":false}'::jsonb
       AND EXISTS (
         SELECT 1 FROM public.c3_free_pac_snapshot snap
         JOIN public.c3_pac p ON p.pac_key=snap.pac_key
         JOIN public.c3_pac_registration_receipt rc ON rc.pac_key=p.pac_key
           AND rc.registration_sha256=p.registration_sha256
           AND rc.registrar_role_call_key=p.registrar_role_call_key AND rc.standing='registered'
         WHERE snap.free_call_key='c3_public_webpac_encounter' AND snap.selector_type='host'
           AND snap.selector_value='welcome.c3field.online' AND snap.encounter_key='c3field_welcome_public_orientation'
           AND snap.surface_type='c3_field' AND snap.standing='active' AND snap.superseded_at IS NULL
           AND snap.registration_sha256=p.registration_sha256
           AND p.pac_key=p_presented_pac->>'supersedes_pac_key' AND p.is_effective AND p.superseded_at IS NULL
           AND p.registration_protocol='registrar_v1' AND p.schema_key='pac_schema_c3webpac_v1_2'
           AND p.pac_type='c3WebPac' AND p.envpac_key='c3envpac_field_v0_1'
           AND p.owner_subject_type='system' AND p.owner_subject_key='c3_field'
           AND p.owner_environment_key='env_c3_field' AND p.release_state='public_release_authorized'
       )
       AND (public.c3_validate_pac_supersession_v1(p_presented_pac,false)->>'standing') IS NOT DISTINCT FROM 'PASS'
      ) IS TRUE
    ))
 THEN RETURN jsonb_build_object('standing','HLD','reason','welcome_operational_schema_scope_mismatch'); END IF;
 old_result:=public.c3_evaluate_pac_schema_rules_pre_map_v1(p_schema_key,p_presented_pac);
 IF old_result->>'standing' IS DISTINCT FROM 'PASS' THEN RETURN old_result; END IF;
 SELECT e.system_key INTO target_system FROM public.c3_envpac ep JOIN public.c3_environment e ON e.env_key=ep.env_key WHERE ep.envpac_key=p_presented_pac->>'envpac_key' AND ep.is_effective;
 IF (target_system IS DISTINCT FROM 'c3_field' AND target_system IS DISTINCT FROM 'c3ops') OR NOT EXISTS(SELECT 1 FROM public.c3_pac_schema s CROSS JOIN jsonb_array_elements(s.required_relation_rules) x WHERE s.schema_key=p_schema_key AND x ? 'src_responsibility') THEN RETURN old_result;END IF;
 src:=c3_registry_pac_internal.evaluate_pac_src_3ms_v1(p_presented_pac,'Route');
 IF src->'requirements_satisfied' IS DISTINCT FROM 'true'::jsonb THEN RETURN jsonb_build_object('standing','HLD','reason','src_requirements_unresolved','unresolved',src->'unresolved');END IF;
 RETURN old_result||jsonb_build_object('src_requirements',src,'authority_created',false);
 END$function$
