// Review candidate: public rendering consumes existing FREE authority, never serves R2 directly.
const noStore={"cache-control":"private, no-store, max-age=0","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
const obj=v=>v && typeof v==="object" && !Array.isArray(v)?v:{};
const failure=(reason,status=409)=>new Response(JSON.stringify({standing:"free_media_held",reason}),{status,headers:{...noStore,"content-type":"application/json"}});
export function isWelcomeTypedScope(request,asset){
  return typeof asset.authoritative_custody_location==="string" && asset.authoritative_custody_location.startsWith("welcome/");
}
export async function serveWelcomeTypedMedia({request,asset,env,parseRange,fetcher=fetch}){
  try{
    const url=new URL(request.url), key=url.searchParams.get("asset"), a=asset;
    if(url.hostname!=="welcome.c3field.online"||url.pathname!=="/api/free-media"||
      url.searchParams.getAll("asset").length!==1||!key||! /^[a-zA-Z0-9_-]+$/.test(key)||request.method!=="GET")
      return failure("typed_media_request_scope",404);
    if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY||!env.WELCOME_MEDIA_R2)
      return failure("typed_media_transport_unavailable",503);
    if(a.asset_key!==key||a.owning_system_key!=="c3_field"||a.standing!=="operator_approved_webpac_reference"||
      a.free_eligibility!==true||a.public_retrieval_standing!=="bounded_public_runtime"||a.mime_type!=="video/mp4"||
      a.hash_algorithm!=="sha256"||typeof a.content_hash!=="string"||! /^[0-9a-f]{64}$/.test(a.content_hash)||
      !Number.isSafeInteger(a.byte_size)||a.byte_size<=0||a.authoritative_custody_provider!=="cloudflare_r2"||
      a.authoritative_custody_identifier!=="c3-field-media"||a.authoritative_custody_location!=="welcome/"+a.content_hash+"_intro.mp4"||
      a.current_free_binding!=="/api/free-media?asset="+key) return failure("typed_media_admission_unresolved",423);
    const free=await fetcher(env.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/rpc/free_resolve_pac_encounter_v1",{
       method:"POST",redirect:"manual",signal:AbortSignal.timeout(12000),
       headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json"},
       body:JSON.stringify({p_free_call_key:"c3_public_webpac_encounter",p_selector_type:"host",p_selector_value:url.hostname})
    });
    if(!free.ok)return failure("typed_media_free_unavailable",503);
    const result=obj(await free.json()),p=obj(result.snapshot),l=obj(p.public_landing),f=obj(l.recognition_film);
    if(result.standing!=="ACT"||typeof result.pac_key!=="string"||!result.pac_key||
       p.canonical_host!==url.hostname||p.canonical_path!=="/"||p.presentation_kind!=="charter_centered_encounter"||
       p.release_state!=="public"||p.authority_effect!=="none"||p.frontend_invention!==false||
       l.format!=="literary_single_page"||l.media_policy!=="optional_qualified_recognition_film"||
       f.admitted!==true||f.source_object_key!==key||f.runtime_uri!==a.current_free_binding||
       f.sha256!==a.content_hash||f.byte_size!==a.byte_size||f.mime_type!==a.mime_type||
       typeof f.object_version!=="string"||!f.object_version) return failure("typed_media_free_unresolved",423);
    const range=parseRange(request.headers.get("range"),a.byte_size);
    const headers=new Headers({...noStore,"content-type":a.mime_type,"accept-ranges":"bytes","etag":'"'+a.content_hash+'"',"x-c3-pac-key":result.pac_key});
    if(range.kind==="invalid"){headers.set("content-range","bytes */"+a.byte_size);headers.set("content-length","0");return new Response(null,{status:416,headers});}
    const options=range.kind==="range"?{range:{offset:range.offset,length:range.length}}:undefined;
    const returned=await env.WELCOME_MEDIA_R2.get(a.authoritative_custody_location,options);
    if(!returned||!returned.body||returned.version!==f.object_version||returned.size!==a.byte_size)
      return failure("typed_media_provider_version_unresolved",423);
    if(range.kind==="range"){
      if(returned.range?.offset!==range.offset||returned.range?.length!==range.length)
        return failure("typed_media_provider_range_unresolved",423);
      headers.set("content-range","bytes "+range.offset+"-"+range.end+"/"+a.byte_size);
      headers.set("content-length",String(range.length));
      return new Response(returned.body,{status:206,headers});
    }
    headers.set("content-length",String(a.byte_size));return new Response(returned.body,{status:200,headers});
  }catch{return failure("typed_media_delivery_unavailable",503);}
}
