import {json, hold, verifyCandidate, type PassageEnv} from "../_lib/c1-passage"
import {unable} from "../_lib/c1-abuse"

export const onRequestPost: PagesFunction<PassageEnv> = async ({request,env}) => {
  if(env.C3_CURRENT_STATE_AUTH_MODE==='supabase_auth_registry_v1')return json({standing:'HLD',reason:'provider_first_native_entrance_required',saved:false},409)
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      request.headers.get("origin") !== env?.C1_PUBLIC_ORIGIN) return hold("origin_mismatch")
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return unable(415)
  const reader = request.body?.getReader()
  if (!reader) return hold("verification_input")
  let size = 0
  const chunks: Uint8Array[] = []
  try {
    while (true) {
      const {done,value} = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 4096) { await reader.cancel(); return unable(413) }
      chunks.push(value)
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.byteLength }
    const body = JSON.parse(new TextDecoder().decode(bytes))
    if (!body || typeof body !== "object" || Array.isArray(body)) return hold("verification_input")
    if (typeof body.receipt !== "string" || body.receipt.length > 2048) return hold("verification_input")
    return verifyCandidate(body,env)
  } catch { return hold("verification_input") }
}
export const onRequestGet: PagesFunction<PassageEnv> = async ({request,env}) => {
  const nonce = crypto.randomUUID().replace(/-/g,"")
  if(env.C3_CURRENT_STATE_AUTH_MODE==='supabase_auth_registry_v1')return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Continue your connection</title><body><p>Continue to your Current State sign-in.</p><a id="continue" href="https://my.c3field.online/">Continue</a><script nonce="${nonce}">const p=new URLSearchParams(location.hash.slice(1));const r=p.get('receipt'),t=p.get('token');const next=new URL('https://my.c3field.online/');if(p.getAll('receipt').length===1&&p.getAll('token').length===1&&r&&r.length<=2048&&t&&/^[a-f0-9]{48}$/.test(t)){next.hash=new URLSearchParams({receipt:r,token:t}).toString();const via=p.get('via');if(p.getAll('via').length===1&&via&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(via))next.searchParams.set('via',via);}document.getElementById('continue').href=next.href;location.replace(next.href);</script></body></html>`,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer','content-security-policy':`default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`}})
  // GET has no effect. Email scanners cannot consume a challenge by following the link.
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Confirm your connection</title>
<body><main><h1>Confirm your connection</h1><p id="result" role="status">Confirm your email to continue your c3 Community Partners connection.</p><button id="confirm" type="button">Confirm connection</button><p><a href="/connect">Return to Connect</a></p></main>
<script nonce="${nonce}">
const parameters = new URLSearchParams(location.hash.slice(1));
const receipt = parameters.get("receipt"), token = parameters.get("token");
history.replaceState(null,"",location.pathname);
const button = document.getElementById("confirm"), result = document.getElementById("result");
if (!receipt || !token) {button.disabled=true; result.textContent="This confirmation link is unavailable.";}
button.addEventListener("click",async () => {
 button.disabled=true;
 try {
  const response=await fetch(location.pathname,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({receipt,token})});
  const value=await response.json();
  const acknowledgementRequired=response.ok && value.standing==="322_acknowledgment_required" &&
    value.saved===true && value.acknowledgment_required===true && typeof value.ack_ticket==="string";
  const recorded=response.ok && value.standing==="connection_recorded" && value.saved===true;
  result.textContent=acknowledgementRequired
    ? "Email confirmed. Opening the 3-2-2 acknowledgment…"
    : recorded
      ? (value.environment_ready===true ? "Connection confirmed. Opening your environment…" : "Your Connect relationship is confirmed and recorded.")
      : "We could not confirm your connection. Return to Connect to request a fresh confirmation email.";
  if(acknowledgementRequired){
    window.setTimeout(()=>location.assign("/api/c3-community-connect-acknowledge#ticket="+encodeURIComponent(value.ack_ticket)),450);
  }else if(recorded && typeof value.next_url==="string"){
    try {
      const next=new URL(value.next_url,location.origin);
      if(next.origin==="https://my.c3field.online" && next.pathname==="/my-environment" && next.hash.startsWith("#claim=")){
        window.setTimeout(()=>location.assign(next.href),650);
      }
    } catch {}
  }
 } catch { result.textContent="We could not confirm your connection. Return to Connect to request a fresh confirmation email."; }
});
</script></body></html>`,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store",
    "referrer-policy":"no-referrer","x-content-type-options":"nosniff",
    "content-security-policy":`default-src 'none'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`}})
}
export const onRequest: PagesFunction = async () => json({error:"method not allowed"},405)
