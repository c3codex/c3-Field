// Existing Canopy controls use the protected native provider transaction.
export function createNativeCanopyController({request=fetch,nonce=()=>crypto.randomUUID()}={}){
 let pending=null;
 async function list(){const r=await request('/api/my-environment-canopy',{cache:'no-store'}),v=await r.json();if(!r.ok||v.standing!=='canopy_ready'||!Array.isArray(v.references))throw Error('native_canopy_read_required');return v.references;}
 async function commit(){
  if(!pending)throw Error('pending_canopy_request_required');
  const response=await request('/api/my-environment-canopy',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(pending)}),value=await response.json();
  if(!response.ok||value.effect_authority!==false||!value.reference)throw Error('native_canopy_confirmation_required');
  const references=await list(),saved=references.find(r=>r.reference_key===pending.reference_key);
  if(pending.action==='remove'?!!saved:!saved||saved.updated_at!==value.reference.updated_at||saved.external_url!==value.reference.external_url)throw Error('native_canopy_saved_version_changed');
  pending=null;return references;
 }
 return {list,async reopen(){const references=await list();pending=null;return references;},snapshot:()=>pending&&structuredClone(pending),retry:commit,
  save(fields,reference){if(pending)throw Error('resolve_pending_canopy_first');const url=new URL(fields.external_url);if(!['https:','http:','mailto:'].includes(url.protocol)||url.username||url.password)throw Error('owner_supplied_navigation_url_required');const id=nonce();pending={...structuredClone(fields),external_url:url.href,action:reference?'edit':'add',request_id:id,reference_key:reference?.reference_key||id,...(reference?{expected_updated_at:reference.updated_at}:{})};return commit();},
  remove(reference){if(pending||!reference?.updated_at)throw Error('current_canopy_reference_required');pending={action:'remove',request_id:nonce(),reference_key:reference.reference_key,expected_updated_at:reference.updated_at};return commit();}
 };
}
