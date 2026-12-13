// Existing provider session is transported as a bearer, never minted or reissued here.
const origin='https://my.c3field.online',project='https://zfihrspxvennjzazxcbj.supabase.co';
const proofs=new WeakMap();
const diagnosticCodes=new Set(['08001','08004','08006','08P01','23505','28000','28P01','42501','53300','57014','ECONNRESET','ECONNREFUSED','ETIMEDOUT','ENOTFOUND','ERR_TLS_CERT_ALTNAME_INVALID','SELF_SIGNED_CERT_IN_CHAIN','UNABLE_TO_VERIFY_LEAF_SIGNATURE']);
function report(code){console.warn('c3_native_owner_failure',JSON.stringify({purpose:'handoff',stage:'owner_route',code:diagnosticCodes.has(code)?code:null}));}
const reply=(body,status)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'private, no-store','referrer-policy':'no-referrer'}});
const readPaths=new Set(['/api/my-environment','/api/my-environment-primitives','/api/my-environment-current','/api/my-environment-profile','/api/my-environment-pacs','/api/my-environment-initiatives','/api/my-environment-calendar','/api/my-environment-canopy','/api/my-environment-connections']);
export const providerProofForSession=session=>proofs.get(session);
export async function providerRpc(env,proof,name,body={}){
 const key=env.SUPABASE_ANON_KEY||env.VITE_SUPABASE_ANON_KEY;
 if((env.SUPABASE_URL||env.VITE_SUPABASE_URL||'').replace(/\/$/,'')!==project||!key||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(proof||'')||proof.length>8192)throw new Error('provider_receiving_required');
 const response=await fetch(project+'/rest/v1/rpc/'+name,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(12000),headers:{apikey:key,authorization:'Bearer '+proof,'content-type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok){let code=null;try{code=(await response.json()).code;}catch{}report(code);throw new Error('native_provider_receiving_refused');}
 const text=await response.text();const responseLimit=name==='c3_current_state_auth_free_v1'||(name==='c3_current_state_auth_operation_v1'&&['sparks','profile_read','profile_write','free'].includes(body.operation))?2_000_000:262144;if(new TextEncoder().encode(text).length>responseLimit)throw new Error('native_response_bound_required');return JSON.parse(text);
}
export async function readProviderEnvironmentSession(proof,env){
 if(env.C3_CURRENT_STATE_AUTH_MODE!=='supabase_auth_registry_v1')throw new Error('provider_release_required');
 const r=await providerRpc(env,proof,'c3_current_state_auth_recognize_v1');
 if(r.standing!=='ACT'||r.contract!=='current_state_provider_recognition_v1'||r.subject_type!=='individual'||r.effect_authority!==false||r.authority_created!==false||r.bearer_issued!==false||!r.authorization_context_ref||!r.env_key||!r.envpac_key||!r.subject_key||!Number.isFinite(Date.parse(r.expires_at))||Date.parse(r.expires_at)<=Date.now())throw new Error('native_provider_context_required');
 const session={token:r.authorization_context_ref,envKey:r.env_key,envpacKey:r.envpac_key,subjectType:'individual',subjectKey:r.subject_key,expiresAt:r.expires_at,providerAuthentication:true,authorizationContextRef:r.authorization_context_ref};
 proofs.set(session,proof);return session;
}
export async function providerPresentationRpc(session,env){
 const proof=proofs.get(session);if(!proof)throw new Error('provider_proof_required');return providerRpc(env,proof,'c3_current_state_auth_free_v1');
}
export async function handleProviderCurrentState(request,env,context,next){
 const url=new URL(request.url);
 if(url.origin!==origin||env.C3_CURRENT_STATE_AUTH_MODE!=='supabase_auth_registry_v1'||!url.pathname.startsWith('/api/my-environment'))return next(request);
 const header=request.headers.get('authorization')||'';
 if(!header.startsWith('Bearer '))return reply({standing:'HLD',reason:'provider_sign_in_required'},401);
 const proof=header.slice(7);
 try{
  if(url.pathname==='/api/my-environment-encounter'&&request.method==='POST'){
   if(request.headers.get('origin')!==origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({standing:'DNR',reason:'same_origin_owner_post_required'},403);
   const raw=await request.clone().text();if(new TextEncoder().encode(raw).length>1_500_000)return reply({standing:'DNR',reason:'bounded_request_required'},413);
   const first=JSON.parse(raw);
   if(new TextEncoder().encode(raw).length>32768&&first?.operation!=='profile_write')return reply({standing:'DNR',reason:'bounded_request_required'},413);
   if(first&&['c1_verify','c1_consent','c1_complete'].includes(first.operation)){
    if(env.C3_CURRENT_STATE_AUTH_MODE!=='supabase_auth_registry_v1'||typeof first!=='object'||Array.isArray(first)||Object.keys(first).some(k=>!['operation','request_id','payload'].includes(k))||!first.payload||typeof first.payload!=='object'||Array.isArray(first.payload))return reply({standing:'DNR',reason:'native_first_use_shape_required'},400);
    const p=first.payload;let rpc,args,keys;
    if(first.operation==='c1_verify'){rpc='c3_c1_provider_first_verify_v1';keys=['relationship_key','challenge_token'];args={p_relationship_key:p.relationship_key,p_challenge_token:p.challenge_token};}
    if(first.operation==='c1_consent'){rpc='c3_c1_native_consent_v1';keys=['relationship_key','proof_ref','accepted','accuracy_attested','participation_intended','notice_sha256'];args={p_relationship:p.relationship_key,p_proof:p.proof_ref,p_request:first.request_id,p_accepted:p.accepted,p_accuracy:p.accuracy_attested,p_participation:p.participation_intended,p_notice_sha256:p.notice_sha256};}
    if(first.operation==='c1_complete'){rpc='c3_c1_native_complete_v1';keys=['relationship_key'];args={p_relationship:p.relationship_key,p_request:first.request_id};}
    if(Object.keys(p).some(k=>!keys.includes(k))||Object.values(args).some(v=>v===undefined))return reply({standing:'DNR',reason:'native_first_use_fields_required'},400);
    // The protected RPC derives the provider actor. No owner context, legacy
    // cookie, Registrar receipt, operational AI, or caller actor is substituted.
    return reply(await providerRpc(env,proof,rpc,args),200);
   }
  }
  const before=await readProviderEnvironmentSession(proof,env);
  if(url.pathname==='/api/my-environment-connections'){
   let payload;
   if(request.method==='GET'){
    if(url.searchParams.size)return reply({standing:'DNR',reason:'native_connection_query_required'},400);
    payload={action:'list'};
   }else if(request.method==='POST'){
    if(request.headers.get('origin')!==origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({standing:'DNR',reason:'same_origin_owner_post_required'},403);
    const text=await request.text();if(new TextEncoder().encode(text).length>32768)return reply({standing:'DNR',reason:'bounded_ciphertext_required'},413);
    payload=JSON.parse(text);
    const fields={register_e2ee_device:['action','device_key','encryption_public_key','signing_public_key'],resolve_e2ee_devices:['action','connection_key'],send_e2ee_message:['action','connection_key','message_type','message_key','sender_device_key','ciphertext','content_iv','key_wraps','signature','additional_data','ciphertext_sha256']};
    if(!payload||typeof payload!=='object'||Array.isArray(payload)||!Object.hasOwn(fields,payload.action)||Object.keys(payload).some(k=>!fields[payload.action].includes(k)))return reply({standing:'DNR',reason:'native_encrypted_connection_fields_required'},400);
   }else return reply({standing:'DNR',reason:'method_not_allowed'},405);
   try{const value=await providerRpc(env,proof,'c3_current_state_auth_operation_v1',{operation:'connections',body:{operation:'connections',payload}});return reply(value,value.standing==='connections_ready'||value.ok===true?200:409)}
   catch{await readProviderEnvironmentSession(proof,env);return reply({standing:'DNR',reason:'native_connection_operation_not_resolved'},409)}
  }
  if(url.pathname==='/api/my-environment-canopy'){
   let payload,requestId=null;
   if(request.method==='GET'){
    if(url.searchParams.size)return reply({standing:'DNR',reason:'native_canopy_query_required'},400);
    payload={action:'list'};
   }else if(request.method==='POST'){
    if(request.headers.get('origin')!==origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({standing:'DNR',reason:'same_origin_owner_post_required'},403);
    const text=await request.text();if(new TextEncoder().encode(text).length>8192)return reply({standing:'DNR',reason:'bounded_canopy_required'},413);
    const body=JSON.parse(text);
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['action','request_id','reference_key','expected_updated_at','surface_label','display_label','external_url','handle','sort_order'].includes(k)))return reply({standing:'DNR',reason:'native_canopy_fields_required'},400);
    const {request_id,...fields}=body;requestId=request_id;payload=fields;
   }else return reply({standing:'DNR',reason:'method_not_allowed'},405);
   try{return reply(await providerRpc(env,proof,'c3_current_state_auth_operation_v1',{operation:'canopy',body:{operation:'canopy',request_id:requestId,payload}}),200)}
   catch{await readProviderEnvironmentSession(proof,env);return reply({standing:'DNR',reason:'native_canopy_operation_not_resolved'},409)}
  }
  if(url.pathname==='/api/my-environment-sparks'){
   let payload;
   if(request.method==='GET'){
    if([...url.searchParams.keys()].some(k=>!['spark','version'].includes(k))||url.searchParams.getAll('spark').length>1||url.searchParams.getAll('version').length>1)return reply({ok:false,standing:'invalid_sparks_query'},400);
    const spark=url.searchParams.get('spark'),version=url.searchParams.get('version');
    if(version&&(!spark||!Number.isSafeInteger(Number(version))||Number(version)<1))return reply({ok:false,standing:'invalid_spark_version'},400);
    payload={action:spark?'open':'list',spark_key:spark,version:version?Number(version):null};
   }else if(request.method==='POST'){
    if(request.headers.get('origin')!==origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({ok:false,standing:'same_origin_owner_post_required'},403);
    const raw=await request.text();if(new TextEncoder().encode(raw).length>1_500_000)return reply({ok:false,standing:'source_too_large'},413);
    payload=JSON.parse(raw);
    if(!payload||typeof payload!=='object'||Array.isArray(payload)||!['save','export'].includes(payload.action)||Object.keys(payload).some(k=>!['action','spark_key','expected_version','source','version'].includes(k)))return reply({ok:false,standing:'invalid_private_sparks_request'},400);
   }else return reply({ok:false,standing:'method_not_allowed'},405);
   try{const value=await providerRpc(env,proof,'c3_current_state_auth_operation_v1',{operation:'sparks',body:{operation:'sparks',payload}});return reply(value,value.ok===true?200:409)}
   catch{await readProviderEnvironmentSession(proof,env);return reply({ok:false,standing:'DNR',reason:'native_sparks_operation_not_resolved'},409)}
  }
  if(url.pathname==='/api/my-environment-encounter'){
   if(request.method!=='POST'||request.headers.get('origin')!==origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({standing:'DNR',reason:'same_origin_owner_post_required'},403);
   const text=await request.text();const largePrivateProfile=new TextEncoder().encode(text).length>32768;if(new TextEncoder().encode(text).length>1_500_000)return reply({standing:'DNR',reason:'bounded_request_required'},413);
   const body=JSON.parse(text);if(!body||typeof body!=='object'||Array.isArray(body)||!['prepare','decide','resolve_cancom','invoke_cancom','free','profile_read','profile_write','profile_decision','layout','invite_read','invite_prepare','invite_withdraw','invite_accept'].includes(body.operation))return reply({standing:'DNR',reason:'native_operation_required'},400);
   if(largePrivateProfile&&body.operation!=='profile_write')return reply({standing:'DNR',reason:'bounded_request_required'},413);
   try{
    const result=await providerRpc(env,proof,'c3_current_state_auth_operation_v1',{operation:body.operation,body});
    return reply(result,200);
   }catch{
    // Domain/source refusal must not revoke a legitimate owner context.
    // Fresh proof distinguishes it from actual withdrawal or identity refusal.
    await readProviderEnvironmentSession(proof,env);
    return reply({standing:'DNR',reason:'native_owner_operation_not_resolved'},409);
   }
  }
  // Existing mutations and unrelated services do not inherit authority from Auth.
  if(!['GET','HEAD'].includes(request.method)||!readPaths.has(url.pathname))return reply({standing:'HLD',reason:'separate_native_service_authority_required'},409);
  const headers=new Headers(request.headers);
  const cookies=(headers.get('cookie')||'').split(';').map(v=>v.trim()).filter(v=>v&&!v.startsWith('c3_env_session='));
  // Internal request carrier only: no custom cookie is issued to the browser.
  cookies.push('c3_env_session='+encodeURIComponent(proof));headers.set('cookie',cookies.join('; '));
  const response=await next(new Request(request,{headers}));
  const after=await readProviderEnvironmentSession(proof,env);
  if(after.authorizationContextRef!==before.authorizationContextRef||after.envpacKey!==before.envpacKey)throw new Error('provider_context_changed');
  if(request.method==='GET'&&url.pathname==='/api/my-environment-primitives'){
   try{
    const shared=await providerPresentationRpc(after,env);
    if(shared?.standing==='ACT'&&shared.presentation_class==='shared_system'&&shared.authority_effect==='none'&&
       shared.envpac_key===after.envpacKey&&shared.env_key===after.envKey&&shared.subject_key===after.subjectKey&&
       Array.isArray(shared.runtime_components)&&shared.runtime_components.length>0&&shared.runtime_components.length<=64){
     const prior=response.ok?await response.clone().json():null;
     const last=await readProviderEnvironmentSession(proof,env);
     if(last.authorizationContextRef!==before.authorizationContextRef||last.envpacKey!==before.envpacKey)throw Error('shared_component_context_changed');
     const contextual=prior?.authenticated===true&&prior.envpac_key===after.envpacKey&&Array.isArray(prior.contextual_components)?prior.contextual_components:[];
     return reply({authenticated:true,standing:'envpac_components_ready',env_key:after.envKey,envpac_key:after.envpacKey,
      current_ref:shared.current_state_key,runtime_component_contract:'registered_shared_webpac_C1',runtime_component_count:shared.runtime_components.length,
      components:shared.runtime_components,contextual_components:contextual,contextual_component_count:contextual.length,
      free_resolution_source:shared.webpac_key,effect_authority:false},200);
    }
   }catch{}
  }
  if(response.ok&&request.method==='GET'&&url.pathname==='/api/my-environment'){
   let resolved=null;
   try{const {readOwnGlyphPresentation}=await import('./owner-glyph-media.mjs');resolved=await readOwnGlyphPresentation(after,env);}catch{}
   if(resolved){
    const last=await readProviderEnvironmentSession(proof,env);
    if(last.subjectKey!==before.subjectKey||last.envKey!==before.envKey||last.envpacKey!==before.envpacKey||last.authorizationContextRef!==before.authorizationContextRef)throw Error('glyph_context_changed');
    const out=await response.clone().json();
    if(out?.authenticated===true&&out?.environment?.env_key===last.envKey&&out?.envpac?.envpac_key===last.envpacKey)
     return reply({...out,provider_authenticated:true,current_state_glyph_presentation:{standing:'ACT',effect_authority:false,env_key:last.envKey,envpac_key:last.envpacKey,source_env_key:resolved.native.source_env_key||last.envKey,designpac_key:resolved.native.designpac_key,webpac_key:resolved.native.webpac_key,registration_sha256:resolved.native.design_registration_sha256,composition:resolved.composition}},response.status);
   }
  }
  if(response.ok&&request.method==='GET'&&url.pathname==='/api/my-environment'){const out=await response.clone().json();if(out?.authenticated===true&&out?.environment?.env_key===after.envKey&&out?.envpac?.envpac_key===after.envpacKey)return reply({...out,provider_authenticated:true},response.status);}
  const output=new Headers(response.headers);output.set('cache-control','private, no-store');output.set('cdn-cache-control','no-store');
  // A provider-backed request must not mint or migrate a legacy owner cookie.
  if((output.get('set-cookie')||'').includes('c3_env_session='))throw new Error('legacy_cookie_in_provider_response');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:output});
 }catch{return reply({standing:'DNR',reason:'native_provider_passage_refused'},409);}
}
