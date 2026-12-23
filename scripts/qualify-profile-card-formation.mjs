import{PGlite}from'@electric-sql/pglite';import{readFileSync,writeFileSync}from'node:fs';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';import assert from'node:assert/strict';
const root=new URL('../',import.meta.url),q='docs/qualification/c1-profile-cards/',p='supabase/proposals/c1-profile-cards/',read=x=>readFileSync(new URL(x,root),'utf8'),load=x=>JSON.parse(read(x));
const doc=load(p+'directory-pac.presented.candidate.json'),identity=load(p+'directory-formation-identity.json'),plan=load(p+'directory-formation-plan.json'),contract=load(p+'contract.candidate.json'),live=load(q+'formation-registry-readback.json')[0].evidence;
const db=new PGlite(),checks=[],report={scope:'Actual registered C1 schema/path/rule evaluator bodies on repository formation candidate and catalog-shaped root fixture; no native registration or authority admission',passed:false,checks};
try{
 const shape=load(q+'catalog-shape.json').tables;await db.exec('CREATE SCHEMA c3_registry_pac_internal;');
 for(const name of ['c3_pac_schema','c3_envpac','c3_environment','c3_pac','c3_free_pac_snapshot','c3_pac_registration_receipt'])await db.exec('CREATE TABLE public.'+name+'('+shape[name].map(c=>'"'+c.name+'" '+(c.type.startsWith('_')?c.type.slice(1)+'[]':c.type)).join(',')+')');
 const insert=async(t,v)=>db.query('INSERT INTO public.'+t+' SELECT * FROM jsonb_populate_record(NULL::public.'+t+',$1::jsonb)',[JSON.stringify(v)]);
 for(const schema of live.schemas)await insert('c3_pac_schema',schema);
 await insert('c3_envpac',{envpac_key:plan.envpac_key,env_key:plan.owner_environment_key,is_effective:true});await insert('c3_environment',{env_key:plan.owner_environment_key,is_active:true,system_key:'c3_field',environment_class:live.receiving_root.environment_class});
 // Other schema paths are not silently simulated as PASS; they throw if used.
 await db.exec("CREATE FUNCTION public.c3_validate_pac_supersession_v1(jsonb,boolean) RETURNS jsonb LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'unrelated_supersession_path_not_qualified_here';END$$;CREATE FUNCTION c3_registry_pac_internal.evaluate_pac_src_3ms_v1(jsonb,text) RETURNS jsonb LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'different_schema_SRC_rule_not_qualified_here';END$$;");
 for(const source of ['formation-schema-path.sql','formation-schema-rules.sql','formation-schema-evaluator.sql'])await db.exec(read(q+source));
 const rules=async(d,s=doc.schema_key)=>(await db.query('SELECT public.c3_evaluate_pac_schema_rules_v1($1,$2::jsonb) r',[s,JSON.stringify(d)])).rows[0].r;
 const schema=live.schemas.find(s=>s.schema_key===doc.schema_key);assert.equal(schema.schema_key,live.current_shared_source.schema);
 for(const field of schema.required_fields){assert.equal((await db.query('SELECT public.c3_jsonb_path_satisfied($1::jsonb,$2) ok',[JSON.stringify(doc),field])).rows[0].ok,true,field)}
 checks.push('Every field required by the actual applicable registered C1 schema is present');
 assert.equal((await rules(doc)).standing,'PASS');checks.push('Actual active C1 schema evaluator returns PASS without changing the evaluator or schema');
 assert.equal((await rules({...doc,pac_type:'ProfilePAC'})).standing,'HLD');checks.push('Wrong PAC type refuses under the actual evaluator');
 assert.equal((await rules(doc,'pac_schema_c3webpac_v1')).reason,'nonweb3_contract_schema_not_admissible');checks.push('Older Web3-contract residue is not used as a fallback schema');
 assert.equal((await rules(doc,'pac_schema_c3webpac_v1_2')).reason,'welcome_operational_schema_scope_mismatch');checks.push('Welcome-specific schema is refused for the C1 directory scope');
 const hash=async v=>(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') h",[JSON.stringify(v)])).rows[0].h;
 function structural(d){
  if(d.envpac_key!==live.receiving_root.envpac_key||d.owner_environment_key!==live.receiving_root.env_key||d.owner_subject_type!==live.current_shared_source.owner_type||d.owner_subject_key!==live.current_shared_source.owner_key)return false;
  if(d.model_bindings.length!==1||d.model_bindings[0].env_key!==live.receiving_root.env_key||d.model_bindings[0].circuit_key!=='c1')return false;
  for(const rule of schema.required_member_rules){const members=d.members.filter(m=>m.member_kind===rule.kind&&m.member_role===rule.role);if(members.length<(rule.min||1)||members.some(m=>m.standing!=='active'||!m.custody_location||m.integrity_algorithm!=='sha256'||m.integrity_value!==identity.source_presentation_raw_sha256))return false}
  return d.metadata.C2_authorized===false&&!d.metadata.participant_sources_embedded&&d.free_projections.length===1&&d.encounter_scopes.length===1;
 }
 assert.equal(structural(doc),true);checks.push('Exact observed C1 root, shared source/system owner pattern, model binding and required manifest correspond');
 assert.equal(structural({...doc,members:[]}),false);assert.equal(structural({...doc,envpac_key:'foreign'}),false);assert.equal(structural({...doc,metadata:{...doc.metadata,C2_authorized:true}}),false);checks.push('Missing manifest, foreign root and C2 authority substitution refuse formation correspondence');
 assert.equal(await hash(doc),identity.registration_document_sha256);assert.equal(await hash(contract.contract),identity.contract_sha256);assert.equal(await hash(doc.free_projections[0].projection),identity.projection_sha256);checks.push('Presented document, universal contract and FREE projection match exact PostgreSQL JSONB hashes');
 const scope=doc.encounter_scopes[0];assert.equal(scope.selector_value,contract.contract.selector_value);assert.equal(scope.free_call_key,contract.contract.free_call_key);assert.equal(doc.pac_key,contract.contract.receiving_pac_key);assert.equal(doc.free_projections[0].projection.profile_card_directory.contract_sha256,contract.contract_sha256);checks.push('One universal contract binds the exact directory PAC and existing FREE locator');
 const uri=doc.custody_uri;const match=uri.match(/^github_file:c3codex\/c3-Field@([a-f0-9]{40}):(.+)$/);assert.ok(match);const bytes=execFileSync('git',['show',match[1]+':'+match[2]],{cwd:root});assert.equal(createHash('sha256').update(bytes).digest('hex'),identity.source_presentation_raw_sha256);assert.deepEqual(JSON.parse(bytes),doc.free_projections[0].projection);checks.push('Manifest custody resolves exact committed repository bytes and agrees with the registered projection candidate');
 assert.equal(doc.members.length,1);assert.ok(!JSON.stringify(doc).includes('owner_1'));assert.equal(identity.C2_authorized,false);checks.push('Directory source contains no participant list or copied private profiles and keeps C2 held');
 report.actual_schema_result=await rules(doc);report.passed=true;
}catch(e){report.error={message:e.message,code:e.code};process.exitCode=1}finally{await db.close();writeFileSync(new URL(q+'formation-results.json',root),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))}
