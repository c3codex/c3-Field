// Existing Pages routes, existing pinned pg transport and existing role custody.
import {createCurrentStateSignIn} from '../current-state-sign-in.mjs';
import {receiveOperations} from '../operations-gateway.mjs';
const roles={descriptor:'c3_registry_owner_descriptor_ingress_v2',bootstrap:'c3_registry_owner_bootstrap_ingress_v2',personal:'c3_registry_personal_pac_ingress_v1',operator:'c3_registry_operator_ingress_v1'};
const vars={descriptor:'C3_OWNER_DESCRIPTOR_DATABASE_URL',bootstrap:'C3_OWNER_BOOTSTRAP_DATABASE_URL',personal:'C3_PERSONAL_PAC_DATABASE_URL',operator:'C3_OPERATOR_DATABASE_URL'};
const answer=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','referrer-policy':'no-referrer'}});
const bearer=request=>(request.headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('c3_env_session='))?.slice(15);
const bounded=async request=>{const text=await request.text();if(text.length>16384)throw new Error('bounded_request_required');const b=JSON.parse(text);if(!b||typeof b!=='object'||Array.isArray(b))throw new Error('object_required');return b;};
async function clientsFor(env,fn,ClientOverride){
 const Client=ClientOverride||(await import('pg')).Client,opened=[];
 const get=kind=>{let connection;return {async query(sql,args){if(!connection){
  const url=new URL(env[vars[kind]]);if(url.hostname!=='aws-1-us-east-1.pooler.supabase.com'||url.port!=='5432'||url.pathname!=='/postgres'||decodeURIComponent(url.username)!==roles[kind]+'.zfihrspxvennjzazxcbj'||[...url.searchParams.keys()].length||!env.C3_DATABASE_CA_PEM)throw new Error('qualified_role_transport_required');
  connection=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:env.C3_DATABASE_CA_PEM},connectionTimeoutMillis:12000,application_name:'ops01_current_state'});opened.push(connection);await connection.connect();
  const actual=(await connection.query('select session_user::text principal,current_user::text role,rolcanlogin,rolsuper,rolbypassrls from pg_roles where rolname=session_user')).rows[0];if(actual.principal!==roles[kind]||actual.role!==roles[kind]||!actual.rolcanlogin||actual.rolsuper||actual.rolbypassrls)throw new Error('qualified_role_transport_required');
 }return connection.query(sql,args);}};};
 try{return await fn(get);}finally{for(const c of opened)try{await c.end();}catch{}}
}
export async function readNativeOwnerSession(token,env,ClientOverride){
 if(!/^[a-f0-9]{64}$/.test(token||''))throw new Error('native_owner_session_required');
 return clientsFor(env,async get=>{const client=get('personal'),s=(await client.query('select c3_registry_pac_internal.read_personal_owner_session_v1($1) result',[token])).rows[0].result;
 if(!s||s.nativeOwner!==true||s.subjectType!=='individual'||Date.parse(s.expiresAt)<=Date.now())throw new Error('native_owner_session_required');return {token,...s};},ClientOverride);
}
export async function handleNativeOwnerRoute(request,env,route,ClientOverride){
 const origin=env.C3_CURRENT_STATE_ORIGIN||'https://my.c3field.online';
 if(new URL(request.url).origin!==origin)return answer({standing:'DNR',reason:'receiving_origin_required'},403);
 try{return await clientsFor(env,async get=>{
  if(route==='accessLink'||route==='claim'){
   const bytes=Uint8Array.from(atob(env.C3_OWNER_HANDOFF_KEY_B64||''),c=>c.charCodeAt(0));if(bytes.length!==32)throw new Error('owner_key_custody_unresolved');
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==env.C3_OWNER_HANDOFF_KEY_SHA256)throw new Error('owner_key_custody_digest_mismatch');
   const descriptorClient=get('descriptor'),gateway=createCurrentStateSignIn({origin,descriptorClient,bootstrapClient:get('bootstrap'),signingKeyBytes:bytes,
    lookupRecordedOwner:async email=>(await descriptorClient.query('select c3_registry_pac_internal.read_recorded_owner_contact_v1($1) result',[email])).rows[0].result,
    deliverRecordedEmail:async({to,url,claimId})=>{
     if(!env.C3_RESEND_API_KEY||!env.C1_VERIFICATION_FROM||/[\r\n]/.test(env.C1_VERIFICATION_FROM))throw new Error('existing_email_custody_unresolved');
     const response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'content-type':'application/json',authorization:'Bearer '+env.C3_RESEND_API_KEY,'idempotency-key':'native-owner-'+claimId},body:JSON.stringify({from:env.C1_VERIFICATION_FROM,to:[to],subject:'Open your Current State',text:'Open your existing Current State:\n'+url+'\nThis private link expires in eight hours. It does not create a new environment or grant operational authority.'})});if(!response.ok)throw new Error('existing_email_delivery_unresolved');
    }});
   return gateway[route](request);
  }
  if(route!=='operations')throw new Error('existing_route_required');const token=bearer(request);if(!/^[a-f0-9]{64}$/.test(token||''))return answer({standing:'HLD',reason:'owner_sign_in_required'},401);
  const client=get('operator'),workset=env.C3_OPS01_WORKSET,instance=env.C3_OPS01_INSTANCE;
  if(!workset||!instance)throw new Error('operational_scope_unresolved');
  if(request.method==='GET'){
   try{const value=await receiveOperations(client,token,{action:'free',workset,instance});if(!value.Operations)throw new Error('native_occupation_or_read_unresolved');return answer({ok:true,interface:'c3ops_native_operational_encounters_v1',standing:value.standing,native_encounters:value,binding_ref:value.binding_ref,disposition_ref:value.disposition_ref,occupation_duration:value.occupation_duration});}
   catch{const proposal=(await client.query('select c3_registry_occupation.prepare_operator_disposition_v1($1,$2) result',[token,'env_c3ops'])).rows[0].result;
    if(!env.C3_OPS01_REVIEW_REF||!/^[a-f0-9]{64}$/.test(env.C3_OPS01_REVIEW_SHA256||''))return answer({standing:'HLD',reason:'reviewed_operational_release_required'},409);
    const expiry=new Date(Math.min(Date.now()+3600000,Date.parse(proposal.owner_expires_at))).toISOString();
    const existing=proposal.existing_occupation,continuing=existing?.occupation_duration==='continuing',reads=(proposal.scoped_reads||[]).filter(x=>x.workset===workset&&x.instance===instance);if(reads.length>1)throw new Error('ambiguous_scoped_read');
    const decision={action:continuing?'refresh_operational_read':'admit_occupation_invocation_and_read',target_env:'env_c3ops',workset,instance,expires_at:expiry,review_ref:env.C3_OPS01_REVIEW_REF,review_sha256:env.C3_OPS01_REVIEW_SHA256,...(continuing?{occupation_binding_ref:existing.binding_ref}:{})};
    return answer({ok:true,interface:'c3ops_native_operational_encounters_v1',standing:'HLD',binding_ref:existing?.binding_ref,disposition_ref:reads[0]?.disposition_ref||existing?.disposition_ref,occupation_duration:existing?.occupation_duration,admission_offer:{operator_ref:proposal.operator_ref,refresh_read_only:continuing,previous_read_disposition_ref:reads[0]?.disposition_ref,decision}});}
  }
  if(request.method!=='POST'||request.headers.get('origin')!==origin||!request.headers.get('content-type')?.startsWith('application/json'))return answer({standing:'DNR',reason:'same_origin_owner_post_required'},403);
  const body=await bounded(request);
  if(body.action==='admit'){
   if(body.decision?.workset!==workset||body.decision?.instance!==instance||body.decision?.review_ref!==env.C3_OPS01_REVIEW_REF||body.decision?.review_sha256!==env.C3_OPS01_REVIEW_SHA256||!Number.isFinite(Date.parse(body.decision?.expires_at))||Date.parse(body.decision.expires_at)>Date.now()+3600000)throw new Error('exact_review_scope_required');
   if(body.decision?.action==='admit_occupation_invocation_and_read'&&!['bounded','continuing'].includes(body.decision?.occupation_duration))throw new Error('explicit_occupation_choice_required');
   const result=await receiveOperations(client,token,body);return answer({ok:true,interface:'c3ops_native_operational_encounters_v1',standing:result.FREE.standing,native_encounters:result.FREE,disposition_ref:result.disposition.disposition_ref,binding_ref:result.occupation.binding,occupation_duration:result.FREE.occupation_duration});
  }
  if(body.action==='withdraw')return answer(await receiveOperations(client,token,body));
  throw new Error('bounded_operation_required');
 },ClientOverride);}catch{return answer({ok:false,standing:'HLD',reason:'native_owner_or_operational_admission_unresolved'},409);}
}
