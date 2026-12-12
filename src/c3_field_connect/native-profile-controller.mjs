// UI binding to the existing native SRC protocol. This module creates no authority.
export function createNativeProfileController({request=fetch,nonce=()=>crypto.randomUUID(),onState=()=>{}}={}){
 let state={phase:'idle',baseline:null,profile:null,pending:null};
 const publish=patch=>{state={...state,...patch};onState({...state});return state;};
 async function call(body){
  const response=await request('/api/my-environment-encounter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();if(!response.ok)throw Error('native_profile_refused');return result;
 }
 async function read(includePictureOriginal=false){
  const result=await call({operation:'profile_read',...(includePictureOriginal?{payload:{include_picture_original:true}}:{})});
  if(result.authority_created!==false)throw Error('native_profile_context_required');
  if(result.standing==='HLD'&&result.reason==='profile_not_formed')return {baseline:{key:null,sha:null},profile:null};
  if(result.standing!=='ACT'||typeof result.expected_pac_key!=='string'||!/^[a-f0-9]{64}$/.test(result.expected_sha256)||!result.profile)throw Error('native_profile_predecessor_required');
  return {baseline:{key:result.expected_pac_key,sha:result.expected_sha256},profile:result.profile};
 }
 async function commit(){
  const pending=state.pending;if(!pending)throw Error('exact_pending_profile_required');
  publish({phase:'saving'});
  try{
   const result=await call(pending);
   if(result.standing!=='ACT'||result.private_only!==true||result.authority_created!==false||typeof result.pac_key!=='string')throw Error('native_profile_postread_required');
   // Exact replay uses the original request and predecessor. Never create a new
   // revision merely because the previous response was interrupted.
   const current=await read();
   if(current.baseline.key!==result.pac_key)throw Error('native_profile_successor_changed');
   return publish({phase:'saved',...current,pending:null});
  }catch{return publish({phase:'uncertain'});}
 }
 return {
  snapshot:()=>({...state}),
  async load(){if(state.pending)throw Error('pending_profile_must_resolve');publish({phase:'loading'});try{return publish({phase:'ready',...await read()});}catch{return publish({phase:'held',baseline:null});}},
  async save(fields){
   if(!['ready','saved'].includes(state.phase)||!state.baseline||state.pending)throw Error('reviewed_profile_baseline_required');
   if(!fields||typeof fields!=='object'||Array.isArray(fields)||Object.keys(fields).some(k=>!['display_label','about','interests','location_region','open_to','picture'].includes(k)))throw Error('native_profile_fields_required');
   const pending={operation:'profile_write',request_id:nonce(),payload:{expected_pac_key:state.baseline.key,expected_sha256:state.baseline.sha,fields:structuredClone(fields)}};
   publish({pending});return commit();
  },
  async pictureOriginal(){
   if(!['ready','saved'].includes(state.phase)||state.pending||!state.baseline)throw Error('saved_profile_required');
   const current=await read(true);
   if(current.baseline.key!==state.baseline.key||current.baseline.sha!==state.baseline.sha)throw Error('profile_version_changed');
   const picture=current.profile?.personalization?.picture;
   if(!picture?.original?.bytes_base64)throw Error('private_picture_original_unavailable');
   return picture;
  },
  retry(){if(state.phase!=='uncertain')throw Error('uncertain_profile_required');return commit();}
 };
}
