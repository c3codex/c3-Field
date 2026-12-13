// Retain the actual encrypted packet across an uncertain response; never re-encrypt a retry.
export function createNativeConnectionSend({request=fetch}={}){
 let pending=null;
 async function commit(){
  if(!pending)throw Error('pending_encrypted_message_required');
  const response=await request('/api/my-environment-connections',{method:'POST',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify(pending)});
  const value=await response.json();if(!response.ok||value.ok!==true||value.message?.message_key!==pending.message_key||value.message?.connection_key!==pending.connection_key)throw Error(value.reason||'native_encrypted_message_not_confirmed');
  pending=null;return value.message;
 }
 return {snapshot:()=>pending&&structuredClone(pending),send(packet){if(pending)throw Error('resolve_pending_encrypted_message_first');pending=structuredClone({action:'send_e2ee_message',...packet});return commit()},retry:commit};
}
