CREATE OR REPLACE FUNCTION public.c3_pac_review_payload_v1(p_pac_key text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select case
    when p.pac_type='c3WebPac' then public.c3_pac_public_payload_v1(p.pac_key)
    when p.pac_type='ProfilePAC' then jsonb_build_object(
      'pac_key',p.pac_key,
      'version',p.version,
      'pac_type',p.pac_type,
      'custody_uri',p.custody_uri,
      'profile',coalesce((
        select jsonb_build_object(
          'profile_key',pp.profile_key,
          'profile_class',pp.profile_class,
          'display_label',pp.display_label,
          'visibility_scope',pp.visibility_scope,
          'metadata',pp.metadata
        )
        from public.c3_profile_pac pp
        where pp.pac_key=p.pac_key
        limit 1
      ),'{}'::jsonb)
    )
    else jsonb_build_object(
      'pac_key',p.pac_key,
      'version',p.version,
      'pac_type',p.pac_type,
      'custody_uri',p.custody_uri,
      'source_authority',p.source_authority
    )
  end
  from public.c3_pac p
  where p.pac_key=p_pac_key
    and p.is_effective=true;
$function$
