// Existing FREE consumer: public text route only; never renders unpublished/unadmitted content.
const FRONT_ORIGIN="https://my.c3field.online", REGISTRY="https://zfihrspxvennjzazxcbj.supabase.co";
const footerHash="819102c92167a77895671bd2b31bd29abeb571696274b1072de33e1ccccf61cf";
const utility={Privacy:"https://c3field.online/privacy",Terms:"https://c3field.online/terms",Contact:"https://c3field.online/contact"};
const paths={charter:"/charter-of-coherence",reader:"/charter-of-coherence/read",pdf:"/charter-of-coherence/v1.0.pdf",current:"/current-state",access:"/access",twentyOne:"/the-21-of-coherence"};
const sha64=/^[a-f0-9]{64}$/;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const para=x=>"<p>"+esc(x)+"</p>";
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
const b64Hash=async s=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))));
const safeHeaders={"cache-control":"no-store","cdn-cache-control":"no-store","referrer-policy":"no-referrer","x-content-type-options":"nosniff"};
const held=(status=503)=>new Response("This encounter is not yet available.",{status,headers:{...safeHeaders,"content-type":"text/plain; charset=utf-8","x-robots-tag":"noindex, nofollow"}});
const publicCss=".current-entry{--gold:#7998d6;--obsidian:#0e1220;--ivory:#f7f6f2;background:var(--obsidian);color:var(--ivory)}\n.current-entry article{max-width:1120px;padding:clamp(45px,7vw,110px) 24px}\n.current-entry .current-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:clamp(28px,5vw,80px);align-items:center}\n.current-entry h1{font:600 clamp(38px,6vw,78px)/1.05 Inter,Jost,system-ui,sans-serif;text-align:left;margin:0 0 26px;max-width:16ch;letter-spacing:-.05em}\n.current-entry .eyebrow{text-transform:uppercase;font-size:12px;letter-spacing:.22em;color:#a7b9eb}\n.current-entry .canopy-preview{border:1px solid #8093c14d;border-radius:18px;padding:32px;background:#111b31}\n.current-entry .canopy-preview h2{font:500 24px/1.2 Inter,Jost,system-ui,sans-serif;margin:0 0 24px}\n.current-entry .canopy-preview ul{list-style:none;padding:0;margin:0}.current-entry .canopy-preview li{border-top:1px solid #8093c14d;padding:13px 0}\n.current-entry .entry-actions{display:flex;gap:1rem;flex-wrap:wrap;align-items:center;margin:30px 0}\n.current-entry .entry-actions a:first-child{background:#284b9c;color:white;border-radius:6px;padding:13px 20px;text-decoration:none}\n@media(max-width:760px){.current-entry .current-grid{grid-template-columns:1fr}}";
function footer(f){
 if(!obj(f)||f.source_key!=="c3field_public_identity_authority_v1_0"||f.source_sha256!==footerHash||!obj(f.required_routes)||!Array.isArray(f.required_links)||f.required_links.length!==3||!Object.keys(utility).every(k=>f.required_links.includes(k)&&f.required_routes[k]===utility[k])||f.frontend_invention!==false)return null;
 for(const k of ["brand","formal_authority_statement","environment_line","model_name","model_path","model_descriptor","copyright","contact_email","contact_phone","contact_phone_href"])if(typeof f[k]!=="string"||!f[k])return null;
 if(!/^[a-zA-Z0-9._+-]+@c3field\.online$/.test(f.contact_email)||!/^tel:\+\d{7,15}$/.test(f.contact_phone_href))return null;
 return '<footer><div class="footer-identity"><p><strong>'+esc(f.brand)+'</strong></p>'+[f.formal_authority_statement,f.environment_line,f.model_name+" · "+f.model_path+" · "+f.model_descriptor,f.copyright].map(para).join("")+'<p><a href="mailto:'+esc(f.contact_email)+'">'+esc(f.contact_email)+'</a> · <a href="'+esc(f.contact_phone_href)+'">'+esc(f.contact_phone)+'</a></p></div><nav aria-label="Utility">'+Object.entries(utility).map(([k,v])=>'<a href="'+v+'">'+k+'</a>').join("")+'</nav></footer>';
}
async function shell({title,description,canonical,body,foot,css,share,klass=""}){
 if(!foot)return null;
 const shareTag=share?'<script>'+share+'</script>':"";
 const scriptPolicy=share?"'sha256-"+await b64Hash(share)+"'":"'none'";
 const csp="default-src 'none'; style-src 'unsafe-inline'; script-src "+scriptPolicy+"; connect-src 'none'; img-src 'none'; media-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
 return {csp,html:'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(canonical)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:url" content="'+esc(canonical)+'"><style>'+css+'</style></head><body class="'+klass+'"><a class="skip" href="#main">Skip to content</a><header><a href="https://c3field.online/">c3 Field</a><a class="label" href="'+paths.charter+'">Charter of Coherence</a></header>'+body+foot+shareTag+'</body></html>'};
}
function charter(p){
 const l=p.public_landing,s=l?.sections;if(!obj(s)||l.format!=="literary_single_page"||l.media_policy!=="none"||l.recognition_film!=null||l.optional_intro!=null)return null;
 if(!["Recognition","The Charter of Coherence","Founder reflection","Possibility"].every(k=>typeof s[k]==="string"&&s[k].trim()))return null;
 if(l.charter?.read!==paths.reader||l.charter?.download!==paths.pdf||l.charter?.share!==FRONT_ORIGIN+paths.charter||l.current_state?.destination!==FRONT_ORIGIN+paths.current)return null;
 if(!Array.isArray(p.resources)||![paths.reader,paths.pdf,paths.twentyOne].every(path=>p.resources.filter(r=>r.path===path).length===1))return null;
 const items=s.Recognition.split("\n\n"),title=items.shift()?.replace(/^# /,"");if(!title||items.length<4)return null;
 const opening='<div class="opening-list">'+items.splice(0,3).map(para).join("")+'</div>';
 const recog=items.map(x=>x==="What are we accelerating?"?'<p class="emphasis">'+esc(x)+'</p>':para(x)).join("");
 const c=s["The Charter of Coherence"].split("\n\n"),sub=c.shift()?.replace(/^\*|\*$/g,"");if(c.pop()!=="READ · DOWNLOAD · SHARE")return null;
 const q=s["Founder reflection"].split("\n").filter(x=>x.trim()&&x.trim()!==">").map(x=>x.replace(/^> ?/,""));if(q.length<2)return null;
 const credit=q.pop(),poss=s.Possibility.split("\n\n");if(poss.pop()!==l.current_state.label)return null;
 const controls='<div class="controls"><a href="'+paths.reader+'">READ</a><a href="'+paths.pdf+'" download>DOWNLOAD</a><button type="button" id="share">SHARE</button><button type="button" disabled aria-disabled="true" title="Endorsement passage pending hosted qualification">ACKNOWLEDGE THE CHARTER</button></div><div class="share-fallback" id="share-fallback" hidden><label for="share-link">Copy this link</label><input id="share-link" readonly value="'+FRONT_ORIGIN+paths.charter+'"><p role="status" id="share-status"></p></div>';
 const canContinue=["qualified","effective","ACT","registered"].includes(l.current_state.standing);
 const closing=poss.map(x=>x.startsWith("**")&&x.endsWith("**")?"<p><strong>"+esc(x.slice(2,-2))+"</strong></p>":para(x)).join("");
 return '<main id="main"><section class="hero"><h1>'+esc(title)+'</h1></section><section class="film-encounter"><p class="film-note">Recognition is available as readable text.</p><nav aria-label="Recognition choices"><a href="#recognition-text">Read the film text</a><a id="film-charter-read" href="'+paths.reader+'">Skip to the Charter</a></nav></section><article id="recognition-text" class="recognition">'+opening+recog+'</article><section id="principles" class="light"><article><h2>The Charter of Coherence</h2><p class="subtitle">'+esc(sub)+'</p>'+c.map(para).join("")+controls+'</article></section><article class="reflection"><blockquote>'+esc(q.join("\n"))+'<cite>'+esc(credit)+'</cite></blockquote></article><article class="possibility">'+closing+(canContinue?'<a class="current" href="'+paths.current+'">'+esc(l.current_state.label)+'</a>':'<span class="current" aria-disabled="true">'+esc(l.current_state.label)+'</span><p class="held-note">Public entrance not yet available.</p>')+'</article></main>';
}
function current(p){
 const l=p.public_landing,a=l?.action_destinations,x=l?.example;
 if(!obj(l)||l.format!=="public_orientation"||l.media_policy!=="none"||l.optional_film!=null||!obj(a)||a.establish!==FRONT_ORIGIN+paths.access||a.sign_in!==FRONT_ORIGIN+paths.access||a.charter!==FRONT_ORIGIN+paths.charter||a.field!=="https://c3field.online/"||!obj(x)||!Array.isArray(x.links)||x.behavior!=="Local preview only"||!Array.isArray(l.actions)||l.actions.length!==2)return null;
 if(!["title","headline","body","field"].every(k=>typeof l[k]==="string"&&l[k].trim()))return null;
 const note=l.BYOA_status==="staged_disabled_pending_owner_consent_qualification"?"<p>Bring Your Own AI is planned, not yet enabled.</p>":"";
 return '<main id="main"><article><div class="current-grid"><section><p class="eyebrow">'+esc(l.title)+'</p><h1>'+esc(l.headline)+'</h1>'+para(l.body)+note+'<nav class="entry-actions" aria-label="Current State access"><a href="'+paths.access+'">'+esc(l.actions[0])+'</a><a href="'+paths.access+'">'+esc(l.actions[1])+'</a></nav></section><aside class="canopy-preview"><h2>'+esc(x.label)+'</h2><ul>'+x.links.map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul><p>'+esc(x.behavior)+'</p></aside></div></article><article>'+para(l.field)+'<nav><a href="'+paths.charter+'">The Charter of Coherence</a> · <a href="https://c3field.online/">c3 Field</a></nav></article></main>';
}
function reading(source){return '<main id="main"><article><a href="'+paths.charter+'">Return to the Charter encounter</a>'+source.split("\n").map(line=>line.startsWith("### ")?'<h3>'+esc(line.slice(4))+'</h3>':line.startsWith("## ")?'<h2>'+esc(line.slice(3))+'</h2>':line.startsWith("# ")?'<h1>'+esc(line.slice(2))+'</h1>':line.trim()?para(line):"").join("")+'</article></main>';}
async function routeFree(sel,env,fetcher){
 if(env.SUPABASE_URL!==REGISTRY&&env.SUPABASE_URL!==REGISTRY+"/")throw Error("registry_origin_unqualified");
 const key=env.SUPABASE_SERVICE_ROLE_KEY;if(typeof key!=="string"||!key)throw Error("existing_server_read_unavailable");
 const res=await fetcher(REGISTRY+"/rest/v1/rpc/free_resolve_pac_encounter_v1",{method:"POST",redirect:"error",signal:AbortSignal.timeout(6000),headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json","accept":"application/json"},body:JSON.stringify({p_free_call_key:sel.free_call_key,p_selector_type:sel.selector_type,p_selector_value:sel.selector_value})});
 if(!res.ok)throw Error("registry_read_unresolved");const text=await res.text();if(new TextEncoder().encode(text).length>262144)throw Error("bounded_registry_result_required");return JSON.parse(text);
}
export function createPublicEncounterDispatch({resourceBytes,approvedWelcomeCss,approvedShareScript,select,qualify,fetcher=globalThis.fetch}){
 return async function dispatch(request,env){
  const sel=select(request);if(!sel)return null;if(sel.disposition!=="read")return held(sel.status||400);
  try{
   const r=await routeFree(sel,env,fetcher);if(!qualify(sel,r)||r.authority_passage!=="operational_oar"||r.CURRENT_accrued!==false||r.schema_key!=="pac_schema_c3webpac_v1_2")return held();
   const p=r.snapshot,l=p.public_landing,pathname=new URL(request.url).pathname,foot=footer(p.footer_contract||l?.footer_contract);if(!foot||!obj(l)||l.media_policy!=="none")return held();
   let body,title,description="",share="",css=approvedWelcomeCss,klass="";
   if(pathname===paths.current){if(p.canonical_path!==pathname||p.presentation_kind!=="public_orientation_encounter")return held();body=current(p);title=l.title;description=l.headline;css+=publicCss;klass="current-entry";}
   else if(pathname===paths.charter){if(p.canonical_path!==pathname||p.presentation_kind!=="charter_centered_encounter")return held();body=charter(p);title=l.seo?.title;description=l.seo?.description;share=approvedShareScript;}
   else{
    if(p.canonical_path!==paths.charter||p.presentation_kind!=="charter_centered_encounter"||!Array.isArray(p.resources))return held();
    const refs=p.resources.filter(x=>x.path===pathname),resource=resourceBytes[pathname];if(refs.length!==1||!resource||!sha64.test(refs[0].sha256)||refs[0].source_object_key!==resource.source_object_key)return held();
    const bytes=resource.base64?Uint8Array.from(atob(resource.base64),c=>c.charCodeAt(0)):new TextEncoder().encode(resource.text);if(await digest(bytes)!==refs[0].sha256)return held(423);
    if(resource.base64)return new Response(sel.head?null:bytes,{headers:{...safeHeaders,"content-type":"application/pdf","content-disposition":'attachment; filename="charter-of-coherence-v1.0.pdf"',"x-c3-public-resolution":"registered-free-route-resource","x-content-sha256":refs[0].sha256,"content-length":String(bytes.length)}});
    title=resource.title;body=reading(resource.text);klass="resource";
   }
   if(!body||typeof title!=="string"||!title.trim())return held();
   const page=await shell({title,description,canonical:FRONT_ORIGIN+pathname,body,foot,css,share,klass});if(!page)return held();
   return new Response(sel.head?null:page.html,{headers:{...safeHeaders,"content-type":"text/html; charset=utf-8","content-security-policy":page.csp,"x-c3-public-resolution":"registered-free-route","x-c3-registration-sha256":r.registration_sha256}});
  }catch{return held()}
 };
}
