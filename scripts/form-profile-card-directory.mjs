import{PGlite}from'@electric-sql/pglite';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';
const runtimeRevision=process.argv[2];if(!/^[a-f0-9]{40}$/.test(runtimeRevision||''))throw Error('exact_runtime_source_revision_required');
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),write=(p,v)=>writeFileSync(new URL(p,root),JSON.stringify(v,null,2)+'\n');
const q='docs/qualification/c1-profile-cards/',p='supabase/proposals/c1-profile-cards/';
const evidence=JSON.parse(read(q+'formation-registry-readback.json'))[0].evidence;
const db=new PGlite();
try{
 const hash=async v=>(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') h",[JSON.stringify(v)])).rows[0].h;
 const key='c1me_universal_profile_card_directory_webpac_v1';
 const contract={...JSON.parse(read(p+'contract.candidate.json')).contract,receiving_pac_key:key,receiving_envpac_key:evidence.receiving_root.envpac_key,consent_protocol:'public_profile_card_listing_v1',authorization_lifetime:'continuing_while_qualified',public_identifiers:'scoped_opaque_handle_and_selected_card_digest'};
 const contract_sha256=await hash(contract);
 const projection={canonical_host:'c3field.online',canonical_path:'/connect',authority_effect:'none',release_state:'public',frontend_invention:false,
  profile_card_directory:{contract_key:'c1_profile_card_encounter_v1',contract_sha256},
  source_policy:'current_exact_SRC1_authorized_selected_fields_only',qualification:'C1_source_verified_C2_passage_held',C2_authorized:false};
 write(p+'contract.candidate.json',{process_key:'c1_profile_card_encounter_v1',standing:'candidate_not_admitted',contract,contract_sha256});
 write(p+'directory-presentation.candidate.json',projection);
 const entry={standing:'formation_candidate_not_admitted',candidate_pac_key:key,envpac_key:evidence.receiving_root.envpac_key,schema_key:evidence.current_shared_source.schema,
  architecture_version:evidence.current_shared_source.architecture_version,source_runtime_commit:runtimeRevision,
  source_authority:evidence.current_shared_source.source_authority,owner_subject_type:evidence.current_shared_source.owner_type,owner_subject_key:evidence.current_shared_source.owner_key,
  owner_environment_key:evidence.current_shared_source.owner_env,custodian_subject_type:evidence.receiving_root.custodian_type,custodian_subject_key:evidence.receiving_root.custodian_key,
  proposed_relation_role:'profile_card_directory_only',source_semantics:'Shared source/system directory encounter; each participant ProfilePAC and exact active SRC1 authorization remain independently held',
  proposed_design_reuse:{pac_key:'c1me_current_state_connect_app_experience_designpac_v2',registration_sha256:'cec185a616e7bc2bb9abb60763aa20119fe83681aa77332310449f345ceb4484',standing:'reuse_proposed_for_review_not_new_design_authority'},
  existing_personal_composition_replaced:false,participant_members_embedded:false,participant_custody_transferred:false,C2_authorized:false,
  formation_rule:'Resolve exact revision and source hashes at admission; all effective/released/registered states in the later presented document are intended postconditions, not present standing'};
 write(p+'directory-formation-plan.json',entry);
 console.log(JSON.stringify({formed:'repository_candidates_only',pac_key:key,schema:entry.schema_key,contract_sha256,projection_sha256:await hash(projection)}));
}finally{await db.close()}
