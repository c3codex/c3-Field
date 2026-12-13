// Preview and explicit acceptance through the existing native SRC transaction.
export function invitationReference(search){
 const q=new URLSearchParams(search),v=q.get('via');
 return q.getAll('via').length===1&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v||'')?v:null;
}
export function createInvitationReceiving({shareReference,request=fetch,nonce=()=>crypto.randomUUID()}={}){
 if(invitationReference('?via='+encodeURIComponent(shareReference||''))!==shareReference)throw Error('exact_invitation_reference_required');
 let offer=null,pending=null,result=null;
 async function call(body){
  const response=await request('/api/my-environment-encounter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const value=await response.json();if(!response.ok||value.standing!=='ACT')throw Error('native_invitation_not_resolved');return value;
 }
 async function commit(){
  if(!pending)throw Error('pending_acceptance_required');
  const value=await call(pending);
  if(typeof value.connection_key!=='string'||!value.connection_key||value.CURRENT?.standing!=='ACT')throw Error('native_connection_not_confirmed');
  result=value;pending=null;return value;
 }
 return {
  snapshot:()=>({offer:offer&&structuredClone(offer),pending:pending&&structuredClone(pending),result:result&&structuredClone(result)}),
  async preview(){if(pending)throw Error('resolve_pending_acceptance_first');const value=await call({operation:'invite_read',payload:{share_reference:shareReference}});if(value.share_reference!==shareReference||value.accepted!==false||value.authority_created!==false||value.environment_access_granted!==false)throw Error('exact_offer_required');offer=value;return structuredClone(value);},
  accept(){if(!offer||pending||result)throw Error('reviewed_offer_required');pending={operation:'invite_accept',request_id:nonce(),payload:{share_reference:shareReference}};return commit();},
  retry:commit
 };
}
