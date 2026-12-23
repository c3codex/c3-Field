import{PGlite}from'@electric-sql/pglite';import{execFileSync}from'node:child_process';import{writeFileSync}from'node:fs';import{createHash}from'node:crypto';
const revision=process.argv[2];if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('exact_committed_formation_source_required');
const root=new URL('../',import.meta.url),base='supabase/proposals/c1-profile-cards/';
const bytes=path=>execFileSync('git',['show',revision+':'+path],{cwd:root}),load=path=>JSON.parse(bytes(path));
const plan=load(base+'directory-formation-plan.json'),projection=load(base+'directory-presentation.candidate.json'),c=load(base+'contract.candidate.json');
if(plan.standing!=='formation_candidate_not_admitted'||plan.candidate_pac_key!==c.contract.receiving_pac_key||plan.envpac_key!==c.contract.receiving_envpac_key)throw Error('source_correspondence_unresolved');
const uri='github_file:c3codex/c3-Field@'+revision+':'+base+'directory-presentation.candidate.json';
const raw_sha=createHash('sha256').update(bytes(base+'directory-presentation.candidate.json')).digest('hex');
const db=new PGlite();try{
 const hash=async v=>(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') h",[JSON.stringify(v)])).rows[0].h;
 if(await hash(c.contract)!==c.contract_sha256||projection.profile_card_directory.contract_sha256!==c.contract_sha256)throw Error('contract_binding_mismatch');
 const scope={free_call_key:c.contract.free_call_key,encounter_key:c.contract.selector_value,surface_type:'c3_field',selector_type:c.contract.selector_type,selector_value:c.contract.selector_value,standing:'active'};
 const document={pac_key:plan.candidate_pac_key,envpac_key:plan.envpac_key,pac_type:'c3WebPac',version:'v1',standing:'registered_complete',custody_uri:uri,
  source_authority:plan.source_authority,schema_key:plan.schema_key,architecture_version:plan.architecture_version,
  custodian_subject_type:plan.custodian_subject_type,custodian_subject_key:plan.custodian_subject_key,custody_provider:'github',authority_effect:'none',release_state:'public_release_authorized',execution_authority_state:'held',formation_state:'complete',return_evidence_required:true,
  owner_subject_type:plan.owner_subject_type,owner_subject_key:plan.owner_subject_key,owner_environment_key:plan.owner_environment_key,is_effective:true,
  metadata:{governing_mgs:'c1me_minimum_governed_standard_v0_1',primary_six:['Identity','Ownership','Custody','Verification','Relationship','Persistence'],source_runtime_commit:plan.source_runtime_commit,formation_source_commit:revision,participant_ownership_transferred:false,participant_sources_embedded:false,C2_authorized:false,projection_source_raw_sha256:raw_sha,qualification:'C1_source_verified_C2_passage_held'},
  model_bindings:[{env_key:plan.owner_environment_key,circuit_key:'c1',relation_role:plan.proposed_relation_role}],
  members:[{member_key:plan.candidate_pac_key+':presentation_manifest',member_kind:'record',member_role:'presentation_manifest',standing:'active',required:true,custody_provider:'github',custody_identifier:'c3codex/c3-Field',custody_location:uri,integrity_algorithm:'sha256',integrity_value:raw_sha,release_scope:'registered',metadata:projection}],
  relations:[{relation_type:'design_package',target_kind:'pac',target_key:plan.proposed_design_reuse.pac_key,standing:'active',metadata:{registration_sha256:plan.proposed_design_reuse.registration_sha256}}],
  encounter_scopes:[scope],free_projections:[{...scope,projection,projection_sha256:await hash(projection)}]};
 writeFileSync(new URL(base+'directory-pac.presented.candidate.json',root),JSON.stringify(document,null,2)+'\n');
 const identity={standing:'formation_candidate_not_admitted',states_in_presented_document:'intended_post_admission_only_not_current_standing',formation_source_commit:revision,source_repository:'c3codex/c3-Field',presented_document_path:base+'directory-pac.presented.candidate.json',registration_document_sha256:await hash(document),contract_sha256:c.contract_sha256,projection_sha256:await hash(projection),source_presentation_raw_sha256:raw_sha,required_next_passage:'independent_review_and_exact_native_source_system_registration_AUTH',proposed_design_reuse_requires_review:true,C2_authorized:false};
 writeFileSync(new URL(base+'directory-formation-identity.json',root),JSON.stringify(identity,null,2)+'\n');console.log(JSON.stringify(identity));
}finally{await db.close()}
