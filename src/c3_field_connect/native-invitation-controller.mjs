// Bind the existing native invitation transaction; this client issues no authority.
export function createNativeInvitationController({request=fetch,nonce=()=>crypto.randomUUID()}={}){
 let pending=null,prepared=null;
 async function commit(){
  if(!pending)throw Error('pending_invitation_required');
  const response=await request('/api/my-environment-encounter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(pending)});
  const value=await response.json();
  if(!response.ok||value.standing!=='ACT'||value.share_reference!==pending.payload.share_reference)throw Error('native_invitation_not_confirmed');
  if(pending.operation==='invite_prepare'){
   if(value.sent!==false)throw Error('unsent_invitation_required');
   const url=new URL('https://c3field.online/');url.searchParams.set('via',value.share_reference);
   const own=new URL('https://my.c3field.online/');own.searchParams.set('via',value.share_reference);
   prepared={share_reference:value.share_reference,copy_text:[pending.payload.message||null,'Connect here:\n'+url.href,'Already have an environment? Sign in to review this invitation:\n'+own.href].filter(Boolean).join('\n\n')};
  }else{if(value.withdrawn!==true)throw Error('invitation_withdrawal_not_confirmed');prepared=null;}
  pending=null;return prepared;
 }
 return {
  snapshot:()=>({pending:pending&&structuredClone(pending),prepared:prepared&&{...prepared}}),
  prepare(message){if(pending)throw Error('resolve_pending_invitation_first');if(typeof message!=='string'||message.length>1200)throw Error('bounded_invitation_required');const id=nonce();pending={operation:'invite_prepare',request_id:id,payload:{share_reference:id,message}};return commit();},
  withdraw(){if(pending||!prepared)throw Error('confirmed_invitation_required');pending={operation:'invite_withdraw',request_id:nonce(),payload:{share_reference:prepared.share_reference}};return commit();},
  retry:commit
 };
}
