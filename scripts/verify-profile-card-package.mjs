import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import assert from'node:assert/strict';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const manifest=JSON.parse(read('docs/qualification/c1-profile-cards/MANIFEST.json'));
for(const[path,hash]of Object.entries(manifest.files)){
 assert.ok(!path.startsWith('/')&&!path.split('/').includes('..'),'repository-relative custody required');
 assert.equal(createHash('sha256').update(read(path)).digest('hex'),hash,'source hash mismatch: '+path);
}
const formation=JSON.parse(read('docs/qualification/c1-profile-cards/FORMATION-INPUTS.json'));
assert.equal(formation.repository,'c3codex/c3-Field');assert.equal(formation.standing,'source_candidate_not_registry_admitted');assert.equal(formation.C2_authorized,false);
for(const path of [formation.contract_input,formation.formation_plan,formation.presentation_source,formation.presented_document,formation.formation_identity,...Object.values(formation.implementation),...Object.entries(formation.qualification).filter(([k])=>k!=='scope_limit').map(([,p])=>p)])assert.ok(manifest.files[path],'missing formation input: '+path);
for(const path of [formation.qualification.reader_installer_recovery,formation.qualification.actual_function_integration,formation.qualification.formation])assert.equal(JSON.parse(read(path)).passed,true);
console.log(JSON.stringify({source_integrity:'PASS',files:Object.keys(manifest.files).length,formation_inputs:'present',registry_admission:false,production_authorized:false,C2_authorized:false}));
