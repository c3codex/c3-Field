import test from "node:test"
import assert from "node:assert/strict"
import {createHash} from "node:crypto"
import {resolveCurrentStatePresentation} from "./current-state-presentation"
import type {EnvironmentSession} from "./env-session"

const session:EnvironmentSession={
  token:"a".repeat(64),envKey:"owner-env",envpacKey:"owner-envpac",subjectType:"individual",
  subjectKey:"owner",expiresAt:"2026-12-01T00:00:00Z",
}
const env={SUPABASE_URL:"https://fixture.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"fixture-key"}
const backdrop={
  src_key:"current_state_backdrop_src_v1",
  sha256:"5031c3191d0e8ec0f5730c88a193d5f0e0c78bd592342ee003b2a919a338b87b",
  custody_uri:"supabase://fixture/c3-field-media/current-state-backdrop.webp",
}
const fixture={
  standing:"ACT",envpac_key:session.envpacKey,designpac_key:"c1me_current_state_connect_app_experience_designpac_v1",
  projection:{
    title:"Current State",tagline:"A field of possibility",line:"Change what is possible.",
    field_entry_label:"Enter c3 Field",field_entry:"https://c3field.online/",
    field_navigation:["Connect","Contribute","Create","External"],
    workspace_overlays:["My Stash","Connections","Injected"],
    connections_actions:[{capability:"invite_connection"}],backdrop,
  },
}
test("owner presentation uses a session hash and exposes only recognized controls",async t=>{
  t.mock.method(globalThis,"fetch",async (url:URL,init:RequestInit)=>{
    assert.equal(url.pathname,"/rest/v1/rpc/free_resolve_my_env_current_state_v1")
    assert.deepEqual(JSON.parse(String(init.body)),{p_session_sha256:createHash("sha256").update(session.token).digest("hex")})
    return Response.json(fixture)
  })
  const design=await resolveCurrentStatePresentation(session,env)
  assert.ok(design)
  assert.deepEqual(design.workspaceOverlays,["My Stash","Connections"])
  assert.deepEqual(design.fieldNavigation,["Connect","Contribute","Create"])
  assert.equal(design.inviteConnection,true)
  assert.equal(design.backdropUrl,"https://fixture.supabase.co/storage/v1/object/public/c3-field-media/current-state-backdrop.webp")
})
test("refuses a hold, a different owner, unregistered media, and an unavailable RPC",async t=>{
  let response:Response
  t.mock.method(globalThis,"fetch",async()=>response)
  for(const result of [
    {...fixture,standing:"DNR"},
    {...fixture,envpac_key:"different-owner"},
    {...fixture,projection:{...fixture.projection,backdrop:{...backdrop,custody_uri:"supabase://other/c3-field-media/current-state-backdrop.webp"}}},
  ]){
    response=Response.json(result)
    assert.equal(await resolveCurrentStatePresentation(session,env),null)
  }
  response=new Response(null,{status:503})
  assert.equal(await resolveCurrentStatePresentation(session,env),null)
})

test("shared presentation follows exact native DesignPAC succession and protected media instead of legacy v1 pins",async t=>{
 const {readProviderEnvironmentSession}=await import("./provider-current-state.mjs")
 const hash="b".repeat(64),proof="synthetic.provider.proof",providerEnv={SUPABASE_URL:"https://zfihrspxvennjzazxcbj.supabase.co",SUPABASE_ANON_KEY:"synthetic-publishable",C3_CURRENT_STATE_AUTH_MODE:"supabase_auth_registry_v1"}
 const recognition={standing:"ACT",contract:"current_state_provider_recognition_v1",subject_type:"individual",subject_key:"owner",env_key:"owner-env",envpac_key:"owner-envpac",authorization_context_ref:"native-context",expires_at:new Date(Date.now()+60000).toISOString(),effect_authority:false,authority_created:false,bearer_issued:false}
 const shared={...fixture,env_key:"owner-env",subject_key:"owner",presentation_class:"shared_system",authority_effect:"none",receiver_confirmation:"authenticated_owner_shared_system",source_env_key:"env_c3_community_connect",webpac_key:"shared_webpac",designpac_key:"shared_design_successor",design_registration_sha256:hash,projection_sha256:hash,free_snapshot_key:"exact_snapshot",projection:{...fixture.projection,tagline:"Your environment in a field of possibility.",workspace_overlays:["CURRENT","My Sparks","Connections"],environmental_glyph_composition:{schema:"environmental_glyph_composition_v1",surface:"current_state",environment_key:"env_c3_community_connect",webpac_key:"shared_webpac",designpac_key:"shared_design_successor",registration_sha256:hash,backdrop:{asset_key:"registered_backdrop",sha256:hash,runtime_uri:"/api/free-media?asset=registered_backdrop"}}}}
 let value=shared
 t.mock.method(globalThis,"fetch",async(url:URL|string)=>Response.json(String(url).endsWith("c3_current_state_auth_recognize_v1")?recognition:value))
 const owner=await readProviderEnvironmentSession(proof,providerEnv)
 const presentation=await resolveCurrentStatePresentation(owner,providerEnv)
 assert.equal(presentation?.tagline,shared.projection.tagline)
 assert.equal(presentation?.backdropUrl,"/api/free-media?asset=registered_backdrop&scope=owner_current_state")
 assert.deepEqual(presentation?.workspaceOverlays,["CURRENT","My Sparks","Connections"])
 for(const invalid of [{...shared,subject_key:"foreign"},{...shared,receiver_confirmation:"unverified"},{...shared,projection:{...shared.projection,environmental_glyph_composition:{...shared.projection.environmental_glyph_composition,registration_sha256:"c".repeat(64)}}}]){value=invalid;assert.equal(await resolveCurrentStatePresentation(owner,providerEnv),null)}
})
