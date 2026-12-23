CREATE OR REPLACE FUNCTION public.c3_jsonb_path_satisfied(p_document jsonb, p_dotted_path text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  v_value jsonb;
  v_type text;
begin
  if p_document is null or p_dotted_path is null or btrim(p_dotted_path)='' then
    return false;
  end if;

  v_value := p_document #> string_to_array(p_dotted_path,'.');

  if v_value is null or v_value = 'null'::jsonb then
    return false;
  end if;

  v_type := jsonb_typeof(v_value);

  if v_type='string' then
    return length(btrim(v_value #>> '{}')) > 0;
  elsif v_type='array' then
    return jsonb_array_length(v_value) > 0;
  elsif v_type='object' then
    return v_value <> '{}'::jsonb;
  end if;

  return true;
end;
$function$
