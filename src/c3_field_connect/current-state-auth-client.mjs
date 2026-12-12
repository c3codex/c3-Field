// Uses an existing configured Supabase SDK client. No custom credential or session store.
export function createCurrentStateAuthentication(client,{onState=()=>{},recoveryUrl='https://my.c3field.online/account/recovery'}={}){
 const allowed=new URL(recoveryUrl);
 if(allowed.origin!=='https://my.c3field.online'||allowed.pathname!=='/account/recovery'||allowed.search||allowed.hash)throw new Error('qualified_recovery_redirect_required');
 let state={phase:'signed_out',context:null},version=0,lifecycle=0,stopped=false,recovering=false,uncertain=false,admitting=false,subscription;
 const publish=(next,turn=version)=>{if(!stopped&&turn===version){state=Object.freeze(next);try{onState(state);}catch{}}return state;};
 const valid=r=>r&&r.standing==='ACT'&&r.contract==='current_state_provider_recognition_v1'&&r.subject_type==='individual'
  &&typeof r.subject_key==='string'&&typeof r.env_key==='string'&&typeof r.envpac_key==='string'&&typeof r.current_ref==='string'
  &&typeof r.authorization_context_ref==='string'&&Date.parse(r.expires_at)>Date.now()
  &&r.authority_created===false&&r.bearer_issued===false&&r.effect_authority===false;
 async function recognize(){
  const turn=++version;
  try{
   const session=await client.auth.getSession();if(session.error||!session.data.session)return publish({phase:'signed_out',context:null},turn);
   const user=await client.auth.getUser();if(user.error||!user.data.user?.email_confirmed_at||user.data.user.is_anonymous)return publish({phase:'held',reason:'provider_identity_unverified',context:null},turn);
   if(recovering)return publish({phase:'recovery',context:null},turn);
   const {data,error}=await client.rpc('c3_current_state_auth_recognize_v1',{});
   if(error)return publish({phase:'held',reason:'registered_recognition_unresolved',context:null},turn);
   if(valid(data)){uncertain=false;return publish({phase:'recognized',context:data},turn);}
   if(data?.standing==='HLD'&&data.reason==='owner_context_admission_required'&&data.identity_recognized===true){
    return publish({phase:uncertain?'admission_uncertain':'eligible',context:null},turn);
   }
   return publish({phase:'held',reason:'native_recognition_refused',context:null},turn);
  }catch{return publish({phase:'held',reason:'recognition_unavailable',context:null},turn);}
 }
 return {
  snapshot:()=>state,
  async start(){
   if(subscription)throw new Error('authentication_listener_already_started');
   stopped=false;const activeLifecycle=++lifecycle;
   const listener=client.auth.onAuthStateChange((event)=>{
    if(stopped||activeLifecycle!==lifecycle)return;
    if(event==='SIGNED_OUT'){++version;recovering=false;uncertain=false;publish({phase:'signed_out',context:null});return;}
    if(event==='PASSWORD_RECOVERY')recovering=true;
    ++version;publish({phase:'recognizing',context:null});
    // Avoid awaiting SDK calls within its own auth-state callback lock.
    queueMicrotask(()=>{if(!stopped&&activeLifecycle===lifecycle)void recognize();});
   });subscription=listener.data.subscription;return recognize();
  },
  async signIn(email,password){
   ++version;publish({phase:'signing_in',context:null});
   try{const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;return await recognize();}
   catch{return publish({phase:'held',reason:'sign_in_failed',context:null});}
  },
  recognize,
  async enter(){
   if(admitting||uncertain||state.phase!=='eligible')return state;
   admitting=true;const turn=++version;publish({phase:'admitting',context:null},turn);
   try{
    const {data,error}=await client.rpc('c3_current_state_auth_admit_v1',{request_id:crypto.randomUUID()});
    if(error||!valid(data)){uncertain=true;return publish({phase:'admission_uncertain',context:null},turn);}
    return publish({phase:'recognized',context:data},turn);
   }catch{uncertain=true;return publish({phase:'admission_uncertain',context:null},turn);}
   finally{admitting=false;}
  },
  async requestRecovery(email){
   try{await client.auth.resetPasswordForEmail(email,{redirectTo:recoveryUrl});}catch{}
   // Enumeration-safe response; no success/delivery receipt inferred.
   return {message:'If recovery is available for this account, check your email.'};
  },
  async completeRecovery(password){
   if(!recovering)return publish({phase:'held',reason:'recovery_session_required',context:null});
   try{const {error}=await client.auth.updateUser({password});if(error)throw error;recovering=false;return recognize();}
   catch{return publish({phase:'held',reason:'password_update_failed',context:null});}
  },
  async signOut(){++version;recovering=false;uncertain=false;publish({phase:'signed_out',context:null});
   try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;return state;}
   catch{return publish({phase:'held',reason:'sign_out_unconfirmed',context:null});}},
  stop(){stopped=true;++version;++lifecycle;subscription?.unsubscribe();subscription=undefined;}
 };
}
