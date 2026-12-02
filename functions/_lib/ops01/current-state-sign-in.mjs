// Mount on the EXISTING access-link and claim routes. No new identity scheme.
// lookupRecordedOwner is the existing server-side recorded-contact/reentry lookup;
// deliverRecordedEmail is the existing email transport. Neither is browser input.
const enc=new TextEncoder(),hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const reject=()=>new Error('native_owner_sign_in_unresolved');
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}});
const fields=['purpose','claimId','relationshipKey','envKey','envpacKey','grantKey','sourceEventKey','grantFingerprint','issuedAt','expires'];
function decodeClaim(raw,now){
 if(typeof raw!=='string'||raw.length>4096||!/^[A-Za-z0-9+/]+={0,2}\.[a-f0-9]{64}$/.test(raw))throw reject();
 const payload=raw.split('.')[0],bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));if(btoa(String.fromCharCode(...bytes))!==payload)throw reject();
 const a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(!obj(a)||Object.keys(a).some(k=>!fields.includes(k))||Object.keys(a).length!==fields.length||a.purpose!=='owner_environment_exchange_v2'
 ||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(a.claimId||'')
 ||!/^crs_[a-f0-9]{32}$/.test(a.relationshipKey||'')||!/^env_person_[a-f0-9]{24}$/.test(a.envKey||'')||!/^c3envpac_person_[a-f0-9]{24}_v0_1$/.test(a.envpacKey||'')
 ||!a.grantKey||!a.sourceEventKey||!/^[a-f0-9]{64}$/.test(a.grantFingerprint||'')||!Number.isSafeInteger(a.issuedAt)||!Number.isSafeInteger(a.expires)
 ||a.issuedAt>now+60000||a.expires<=now||a.expires<=a.issuedAt||a.expires-a.issuedAt>28800000)throw reject();
 return a;
}
async function role(client,expected){const r=(await client.query('select session_user::text principal,current_user::text role,rolcanlogin,rolsuper,rolbypassrls from pg_roles where rolname=session_user')).rows[0];if(r.principal!==expected||r.role!==expected||!r.rolcanlogin||r.rolsuper||r.rolbypassrls)throw reject();}
function post(request,origin){if(request.method!=='POST'||new URL(request.url).origin!==origin||request.headers.get('origin')!==origin||!request.headers.get('content-type')?.startsWith('application/json'))throw reject();}
async function boundedBody(request){const s=await request.text();if(s.length>8192)throw reject();const b=JSON.parse(s);if(!obj(b))throw reject();return b;}
export function createCurrentStateSignIn({origin,lookupRecordedOwner,deliverRecordedEmail,descriptorClient,bootstrapClient,signingKeyBytes,clock=Date.now}){
 if(new URL(origin).protocol!=='https:'||!(signingKeyBytes instanceof Uint8Array)||signingKeyBytes.byteLength!==32)throw reject();
 return {
  async accessLink(request){
   try{post(request,origin);const b=await boundedBody(request);if(Object.keys(b).length!==1||typeof b.email!=='string'||b.email.length>254)throw reject();
    const owner=await lookupRecordedOwner(b.email); // no creation, reactivation or legacy-session promotion
    if(owner){await role(descriptorClient,'c3_registry_owner_descriptor_ingress_v2');
     const d=(await descriptorClient.query('select c3_registry_pac_internal.issue_owner_exchange_descriptor_v2($1,$2,$3) result',[owner.relationshipKey,owner.envKey,owner.envpacKey])).rows[0].result;
     if(d.relationshipKey!==owner.relationshipKey||d.envKey!==owner.envKey||d.envpacKey!==owner.envpacKey)throw reject();
     const a={purpose:'owner_environment_exchange_v2',claimId:crypto.randomUUID(),...Object.fromEntries(fields.slice(2).map(k=>[k,d[k]]))};
     const payload=btoa(String.fromCharCode(...enc.encode(JSON.stringify(a)))),key=await crypto.subtle.importKey('raw',signingKeyBytes,{name:'HMAC',hash:'SHA-256'},false,['sign']);
     const claim=payload+'.'+hex(await crypto.subtle.sign('HMAC',key,enc.encode(payload)));decodeClaim(claim,clock());
     await deliverRecordedEmail({to:owner.recordedEmail,url:origin+'/my-environment#claim='+encodeURIComponent(claim),claimId:a.claimId});
    }
    return json({accepted:true,message:'If this address belongs to an existing environment, a secure access link is on its way.'});
   }catch{return json({accepted:false,message:'The access-link request could not be completed.'},409);}
  },
  async claim(request){
   try{post(request,origin);const b=await boundedBody(request);if(Object.keys(b).length!==1)throw reject();const a=decodeClaim(b.claim,clock());await role(bootstrapClient,'c3_registry_owner_bootstrap_ingress_v2');
    const bearer=hex(crypto.getRandomValues(new Uint8Array(32))),digest=hex(await crypto.subtle.digest('SHA-256',enc.encode(bearer)));
    const s=(await bootstrapClient.query('select c3_registry_pac_internal.issue_personal_owner_session_v2($1,$2) result',[b.claim,digest])).rows[0].result;
    const age=Math.floor((Date.parse(s.expires_at)-clock())/1000);
    if(s.standing!=='ACT'||s.authority_created!==false||s.subject_type!=='individual'||s.subject_key!==a.relationshipKey||s.env_key!==a.envKey||s.envpac_key!==a.envpacKey||!s.session_key||!Number.isFinite(age)||age<=0||age>2592000)throw reject();
    const response=json({accepted:true,next_url:'/my-environment'});response.headers.set('set-cookie','c3_env_session='+bearer+'; Path=/; Max-Age='+age+'; HttpOnly; Secure; SameSite=Lax');return response;
   }catch{return json({accepted:false,message:'This access link has expired or is unavailable.'},409);}
  }
 };
}
