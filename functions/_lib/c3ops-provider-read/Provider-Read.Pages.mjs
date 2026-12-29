// Review-only shared Pages side: no provider credential module or secret binding.
const ORIGIN="https://c3ops.c3field.online", PATH="/api/c3ops/provider-read";
const scalar=(v,re)=>typeof v==="string"&&re.exec(v)?.[0]===v;
const pathOK=v=>typeof v==="string"&&v.length<=1547&&v.split("/").length<=12&&v.split("/").every(s=>scalar(s,/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/));
const dateOK=v=>scalar(v,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const deny=(reason,status=423)=>new Response(JSON.stringify({standing:"HLD",reason,mutation_authority:false,external_effects:0}),
 {status,headers:{"content-type":"application/json","cache-control":"private, no-store"}});
const readProof=request=>{
 const proof=request.headers.get("x-c3ops-session-proof")||"";
 if(proof.length>8192||!/^[-A-Za-z0-9_]+\.[-A-Za-z0-9_]+\.[-A-Za-z0-9_]+$/.test(proof))throw new Error("native_session_required");return proof;
};
export function createPagesProviderForwarder({recognizeOperatorRead,readC3OpsOperatorAuthority,createRegistryReader}){
 return async (request,env)=>{
  try{
   const url=new URL(request.url), view=url.searchParams.get("view"),evidence=url.searchParams.get("evidence");
   if(url.origin!==ORIGIN||url.pathname!==PATH||request.method!=="GET")return deny("read_only",405);
   const fields=view==="github_custody"?["view","evidence"]:view==="pages_deployment"?["view"]:[];
   if(!fields.length||[...url.searchParams.keys()].some(k=>!fields.includes(k))||fields.some(k=>url.searchParams.getAll(k).length!==1)||
      (view==="github_custody"&&!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,199}$/.test(evidence??"")))return deny("read_request_unadmitted",400);
   const who=await recognizeOperatorRead(request,env);
   if(who?.standing!=="VERIFIED"||who.environmentKey!=="env_c3ops")return deny("native_operator_unverified",401);
   const read=createRegistryReader(env);
   const resolve=async actor=>readC3OpsOperatorAuthority(read,"env_c3ops",actor);
   const permitted=r=>r?.authenticated_actor?.standing==="VERIFIED"&&r.eligible_read_effects?.includes("read_preflight_evidence");
   if(!permitted(await resolve(who)))return deny("read_authority_unresolved");
   if(!env.C3OPS_PROVIDER_READ||typeof env.C3OPS_PROVIDER_READ.fetch!=="function")return deny("private_provider_binding_unresolved");
   // Pass only existing authenticated session proof to the private service.
   // No provider secrets in shared Pages, request, response, or model.
   const internal=new URL(ORIGIN+PATH);internal.searchParams.set("view",view);
   if(view==="github_custody")internal.searchParams.set("evidence",evidence);
   const r=await env.C3OPS_PROVIDER_READ.fetch(new Request(internal,{method:"GET",headers:{"x-c3ops-session-proof":readProof(request)}}));
   const t=await r.text();if(t.length>16384)return deny("private_provider_return_unresolved");
   let b;try{b=JSON.parse(t);}catch{return deny("private_provider_return_unresolved");}
   if(r.status!==200||b?.standing!=="ACT"||b?.mutation_authority!==false||b?.external_effects!==0)return deny("private_provider_read_held");
   const latest=await recognizeOperatorRead(request,env);
   if(latest?.standing!=="VERIFIED"||latest.environmentKey!==who.environmentKey||latest.operatorKey!==who.operatorKey||
     latest.carrierKey!==who.carrierKey||latest.namedIndividualKey!==who.namedIndividualKey||!permitted(await resolve(latest)))return deny("read_authority_changed");
   // A second explicit allowlist at the public-facing server boundary. No
   // upstream JSON or credentials, even if worker response shape drifts.
   const q=b.readback, allow=view==="github_custody"?
    ["provider","repository","commit","path","bytes","sha256","evidenceRef"]:
    ["provider","repository","project","branch","deploymentId","commit","status","createdAt","evidenceRef"];
   if(!q||typeof q!=="object"||Array.isArray(q)||Object.keys(q).length!==allow.length||allow.some(k=>!Object.hasOwn(q,k)))return deny("private_provider_return_unresolved");
   if(view==="github_custody"){
    if(q.provider!=="github"||!["c3codex/c3-Field","c3codex/measures-of-inanna-governance"].includes(q.repository)||
      !scalar(q.commit,/^[a-f0-9]{40}$/)||!scalar(q.sha256,/^[a-f0-9]{64}$/)||
      !Number.isSafeInteger(q.bytes)||q.bytes<1||q.bytes>1048576||
      !pathOK(q.path)||
      q.evidenceRef!=="registry://c3ops_oar_custody_resolution_event/"+evidence)return deny("private_provider_return_unresolved");
   }else if(q.provider!=="cloudflare_pages"||q.repository!=="c3codex/c3-Field"||q.project!=="c3-field"||q.branch!=="c3field"||
     !scalar(q.commit,/^[a-f0-9]{40}$/)||!scalar(q.deploymentId,/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i)||
     q.status!=="success"||!dateOK(q.createdAt)||q.evidenceRef!=="registry://system_process_registry/c3field_pages_deployment_identity_v1")return deny("private_provider_return_unresolved");
   return new Response(JSON.stringify({standing:"ACT",readback:Object.fromEntries(allow.map(k=>[k,q[k]])),
    mutation_authority:false,external_effects:0}),{status:200,headers:{"content-type":"application/json","cache-control":"private, no-store"}});
  }catch{return deny("native_provider_read_unresolved");}
 };
}
