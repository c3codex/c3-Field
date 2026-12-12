import type {PassageEnv} from "./c1-passage"
import {providerPresentationRpc} from "./provider-current-state.mjs"
import type {EnvironmentSession} from "./env-session"

const backdropSource="current_state_backdrop_src_v1"
const backdropObject="c3-field-media/current-state-backdrop.webp"
const backdropSha="5031c3191d0e8ec0f5730c88a193d5f0e0c78bd592342ee003b2a919a338b87b"

export type CurrentStatePresentation={
  title:string
  tagline:string
  line:string
  backdropUrl:string
  fieldEntryLabel:string
  fieldEntry:string
  fieldNavigation:string[]
  workspaceOverlays:string[]
  inviteConnection:boolean
}

function row(value:unknown):Record<string,unknown>{
  return value!==null&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{}
}

export async function resolveCurrentStatePresentation(
  session:EnvironmentSession,
  env:PassageEnv,
):Promise<CurrentStatePresentation|null>{
  if(!env.SUPABASE_URL||(!session.providerAuthentication&&!env.SUPABASE_SERVICE_ROLE_KEY)) return null
  try {
    const origin=new URL(env.SUPABASE_URL)
    const token=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(session.token))
    const digest=Array.from(new Uint8Array(token),byte=>byte.toString(16).padStart(2,"0")).join("")
    const response=session.providerAuthentication
      ? Response.json(await providerPresentationRpc(session,env))
      : await fetch(new URL("/rest/v1/rpc/free_resolve_my_env_current_state_v1",origin),{
      method:"POST",redirect:"manual",signal:AbortSignal.timeout(4000),
      headers:{
        apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,
        "content-type":"application/json",
      },
      body:JSON.stringify({p_session_sha256:digest}),
    })
    if(!response.ok) return null
    const resolved=row(await response.json())
    const design=row(resolved.projection)
    const backdrop=row(design.backdrop)
    if(resolved.presentation_class==="shared_system"){
      const glyphs=row(design.environmental_glyph_composition),media=row(glyphs.backdrop)
      const hash=(v:unknown)=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v)
      const key=(v:unknown)=>typeof v==="string"&&/^[a-zA-Z0-9_:-]{1,200}$/.test(v)
      if(!session.providerAuthentication||resolved.standing!=="ACT"||resolved.authority_effect!=="none"||
         resolved.envpac_key!==session.envpacKey||resolved.env_key!==session.envKey||
         resolved.subject_key!==session.subjectKey||resolved.receiver_confirmation!=="authenticated_owner_shared_system"||
         !key(resolved.webpac_key)||!key(resolved.designpac_key)||!hash(resolved.design_registration_sha256)||
         !hash(resolved.projection_sha256)||!key(resolved.free_snapshot_key)||
         glyphs.schema!=="environmental_glyph_composition_v1"||glyphs.surface!=="current_state"||
         glyphs.environment_key!==resolved.source_env_key||glyphs.webpac_key!==resolved.webpac_key||
         glyphs.designpac_key!==resolved.designpac_key||glyphs.registration_sha256!==resolved.design_registration_sha256||
         !key(media.asset_key)||!hash(media.sha256)||media.runtime_uri!=="/api/free-media?asset="+media.asset_key||
         typeof design.title!=="string"||typeof design.tagline!=="string"||typeof design.line!=="string"||
         typeof design.field_entry_label!=="string"||design.field_entry!=="https://c3field.online/")return null
      const names=(value:unknown,allowed:string[])=>Array.isArray(value)?allowed.filter(name=>value.includes(name)):[]
      return {title:design.title,tagline:design.tagline,line:design.line,
        backdropUrl:media.runtime_uri+"&scope=owner_current_state",fieldEntryLabel:design.field_entry_label,
        fieldEntry:design.field_entry,fieldNavigation:names(design.field_navigation,["Connect","Contribute","Create"]),
        workspaceOverlays:names(design.workspace_overlays,["CURRENT","My PACs","My Sparks","Canopy","Connections"]),
        inviteConnection:Array.isArray(design.connections_actions)&&design.connections_actions.some(action=>row(action).capability==="invite_connection")}
    }

    if(resolved.standing!=="ACT"||resolved.envpac_key!==session.envpacKey||
       resolved.designpac_key!=="c1me_current_state_connect_app_experience_designpac_v1"||
       backdrop.src_key!==backdropSource||backdrop.sha256!==backdropSha||
       typeof design.title!=="string"||typeof design.tagline!=="string"||typeof design.line!=="string"||
       typeof design.field_entry_label!=="string"||design.field_entry!=="https://c3field.online/") return null
    const names=(value:unknown,allowed:string[])=>Array.isArray(value)?allowed.filter(name=>value.includes(name)):[]
    const project=origin.hostname.split(".")[0]
    if(backdrop.custody_uri!==`supabase://${project}/${backdropObject}`) return null
    return {
      title:design.title,tagline:design.tagline,line:design.line,
      backdropUrl:new URL("/storage/v1/object/public/"+backdropObject,origin).href,
      fieldEntryLabel:design.field_entry_label,fieldEntry:design.field_entry,
      fieldNavigation:names(design.field_navigation,["Connect","Contribute","Create"]),
      workspaceOverlays:names(design.workspace_overlays,["My PACs","My Stash","My Canopy","Connections"]),
      inviteConnection:Array.isArray(design.connections_actions)&&design.connections_actions.some(action=>row(action).capability==="invite_connection"),
    }
  } catch {
    return null
  }
}
