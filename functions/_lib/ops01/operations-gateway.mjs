// Existing authenticated owner gateway / c3Ops receiving adapter; no public RPC.
export async function receiveOperations(client,bearer,{action,requestId,decision,decisionRef,bindingRef,workset,instance,traceRef=null,traceEvidence=null,freeCallRef=null}){
 const row=(await client.query('select session_user::text principal,current_user::text role,rolsuper,rolbypassrls from pg_roles where rolname=session_user')).rows[0];
 if(row.principal!=='c3_registry_operator_ingress_v1'||row.role!==row.principal||row.rolsuper||row.rolbypassrls||!/^[a-f0-9]{64}$/.test(bearer||''))throw new Error('qualified_operator_receiving_required');
 const q=async(sql,args)=>(await client.query(sql,args)).rows[0].result;
 if(action==='free')return q('select c3_registry_occupation.read_native_operations_v1($1,$2,$3) result',[bearer,workset,instance]);
 if(action==='withdraw'){
  await client.query('BEGIN');try{
   const read=await q('select c3_registry_occupation.withdraw_operational_read_v1($1,$2) result',[bearer,decisionRef]);
   const occupation=bindingRef?await q('select c3_registry_occupation.withdraw_operator_occupation_v1($1,$2) result',[bearer,bindingRef]):null;
   await client.query('COMMIT');return {standing:'ACT',read,occupation};
  }catch{try{await client.query('ROLLBACK');}catch{}throw new Error('native_withdrawal_refused_or_commit_uncertain');}
 }
 if(action!=='admit')throw new Error('bounded_operation_required');
 await client.query('BEGIN');
 try{
  const d=await q('select c3_registry_occupation.record_operator_disposition_v1($1,$2,$3) result',[bearer,requestId,decision]);
  const ref=d.disposition_ref;
  const occupation=await q('select c3_registry_occupation.admit_operator_occupation_v1($1,$2) result',[bearer,ref]);
  const policy=await q('select c3_registry_occupation.admit_invocation_policy_v1($1,$2) result',[bearer,ref]);
  // A fresh bounded read decision does not revoke or recreate a continuing
  // occupation. Hold only the owner's previous scoped reader in this transaction.
  if(decision.action==='refresh_operational_read'&&decisionRef)await q('select c3_registry_occupation.withdraw_operational_read_v1($1,$2) result',[bearer,decisionRef]);
  const receiving=await q('select c3_registry_occupation.admit_operational_read_v1($1,$2,$3,$4,$5) result',[bearer,ref,traceRef,traceEvidence,freeCallRef]);
  const free=await q('select c3_registry_occupation.read_native_operations_v1($1,$2,$3) result',[bearer,decision.workset,decision.instance]);
  await client.query('COMMIT');return {disposition:d,occupation,policy,receiving,FREE:free};
 }catch(e){try{await client.query('ROLLBACK');}catch{}throw new Error('native_operational_admission_refused_or_commit_uncertain');}
}
