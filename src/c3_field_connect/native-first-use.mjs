const key='c3.c1.first-use.v1',uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function firstUseHint(hash,now=Date.now()){
 const p=new URLSearchParams(hash.replace(/^#/,''));if(!p.has('receipt')&&!p.has('token'))return null;
 if(p.getAll('receipt').length!==1||p.getAll('token').length!==1)throw Error('verification_link_required');
 const receipt=p.get('receipt'),token=p.get('token');if(receipt.length>2048||!/^[A-Za-z0-9+/_=-]+\.[a-f0-9]{64}$/.test(receipt)||!/^[a-f0-9]{48}$/.test(token))throw Error('verification_link_required');
 const text=atob(receipt.split('.')[0].replaceAll('-','+').replaceAll('_','/'));
 const v=JSON.parse(text);if(v.env!=='env_c3_community_connect'||!/^crs_[a-f0-9]{32}$/.test(v.key)||!Number.isFinite(v.expires)||v.expires<=now)throw Error('fresh_verification_link_required');
 // Receipt decoding is only a locator. Native SQL verifies actual provider,
 // candidate email, original challenge and expiry. No browser signature claim.
 return {relationship:v.key,challenge:token,expires:v.expires,request:crypto.randomUUID()};
}
export function createNativeFirstUse(client,{storage,hash='',noticeDigest,onState=()=>{},onComplete=async()=>{},now=()=>Date.now()}={}){
 let pending=null,busy=false,stopped=false,phase='waiting',failure=null;
 const valid=v=>v&&/^crs_[a-f0-9]{32}$/.test(v.relationship)&&/^[a-f0-9]{48}$/.test(v.challenge)&&uuid.test(v.request)&&Number.isFinite(v.expires)&&(v.expires>now()||v.accepted===true);
 try{const hint=firstUseHint(hash,now());const cached=JSON.parse(storage?.getItem(key)||'null');pending=hint&&cached&&valid(cached)&&hint.relationship===cached.relationship&&hint.challenge===cached.challenge?cached:hint||(valid(cached)?cached:null);if(pending)storage?.setItem(key,JSON.stringify(pending));}catch{failure='verification_link_required'}
 const publish=(p,reason=null)=>{phase=p;failure=reason;const next={phase,reason,available:!!pending,contactVerified:!!pending?.proof};if(!stopped)onState(next);return next};
 const save=()=>storage?.setItem(key,JSON.stringify(pending));
 async function verified(){const {data,error}=await client.auth.getUser();if(error||!data.user?.email_confirmed_at||data.user.is_anonymous)throw Error('confirmed_provider_email_required');if(pending.uid&&pending.uid!==data.user.id)throw Error('original_provider_owner_required');return data.user}
 async function rpc(name,args){const r=await client.rpc(name,args);if(r.error)throw Error('native_first_use_not_resolved');if(r.data?.standing!=='ACT')throw Error('native_first_use_not_resolved');return r.data}
 async function act(action){if(busy||!pending||!valid(pending)||stopped)return publish('held','fresh_verification_link_required');busy=true;publish('pending');try{await action();}catch(e){publish('held',e.message)}finally{busy=false}}
 async function complete(){const r=await rpc('c3_c1_native_complete_v1',{p_relationship:pending.relationship,p_request:pending.request});if(!r.current_ref||!r.env_key||!r.envpac_key||r.authority_created!==false||typeof r.idempotent!=='boolean')throw Error('native_origin_readback_required');
  // Keep this same request until native recognition succeeds, including an
  // interrupted committed formation response. Never create a replacement origin.
  await onComplete({...r,request_id:pending.request});storage?.removeItem(key);pending=null;publish('complete');
 }
 return {
  start(){stopped=false;return publish(pending?.accepted?'held':pending?.proof?'consent':phase,pending?.accepted?'resume_existing_request':failure)},
  available:()=>!!pending,
  snapshot:()=>({phase,reason:failure,available:!!pending}),
  async verify(){return act(async()=>{const u=await verified();pending.uid=u.id;save();const r=await rpc('c3_c1_provider_first_verify_v1',{p_relationship_key:pending.relationship,p_challenge_token:pending.challenge});if(r.verification!=='contact_only'||!/^c1_provider_proof:[a-f0-9]{64}$/.test(r.occurrence_ref)||r.current_created!==false||r.consent_recorded!==false||r.authority_created!==false)throw Error('contact_only_readback_required');pending.proof=r.occurrence_ref;save();publish('consent')})},
  async accept({consent,accuracy,participation}){return act(async()=>{await verified();if(!pending.proof||consent!==true||accuracy!==true||participation!==true)throw Error('explicit_consent_required');const digest=await noticeDigest();if(!/^[a-f0-9]{64}$/.test(digest))throw Error('notice_binding_required');pending.notice=digest;save();const r=await rpc('c3_c1_native_consent_v1',{p_relationship:pending.relationship,p_proof:pending.proof,p_request:pending.request,p_accepted:true,p_accuracy:true,p_participation:true,p_notice_sha256:digest});if(r.consent_state!=='granted'||r.current_created!==false||r.authority_created!==false)throw Error('consent_readback_required');pending.accepted=true;save();await complete()})},
  async resume(){return act(async()=>{await verified();if(pending.accepted)await complete();else publish(pending.proof?'consent':'waiting')})},
  async withdraw(){return act(async()=>{await verified();if(pending.proof&&pending.notice){const r=await client.rpc('c3_c1_native_consent_v1',{p_relationship:pending.relationship,p_proof:pending.proof,p_request:pending.request,p_accepted:false,p_accuracy:false,p_participation:false,p_notice_sha256:pending.notice});if(r.error||r.data?.consent_state!=='withdrawn')throw Error('withdrawal_not_confirmed')};storage?.removeItem(key);pending=null;publish('withdrawn')})},
  async signUp(email,password){if(busy)return;busy=true;publish('pending');try{const r=await client.auth.signUp({email,password,options:{emailRedirectTo:'https://my.c3field.online/'}});if(r.error)throw Error('provider_signup_not_resolved');publish('waiting','confirm_provider_email_then_return')}catch(e){publish('held',e.message)}finally{busy=false}},
  stop(){stopped=true},
 };
}
