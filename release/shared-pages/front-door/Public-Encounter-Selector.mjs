// Review-only candidate for the existing shared Pages dispatch.
// Only an exact public path may reach an existing registered FREE reader.
// The caller must supply the genuine registered receipt; this helper grants nothing.
const publicPaths = new Map([
  ["/charter-of-coherence","c3field_welcome_public_orientation"],
  ["/charter-of-coherence/read","c3field_welcome_resource_charter"],
  ["/charter-of-coherence/v1.0.pdf","c3field_welcome_resource_charter_pdf"],
  ["/the-21-of-coherence","c3field_welcome_resource_21"],
  ["/current-state","current_state_public_entrance"],
]);
export function selectPublicEncounter(request) {
  let url;
  try { url = new URL(request.url); } catch { return null; }
  if (url.origin !== "https://my.c3field.online" || url.username || url.password || url.hash) return null;
  // Reject alternate encodings/paths instead of normalizing them into public admission.
  const rawPath=request.url.match(/^https:\/\/my\.c3field\.online([^?#]*)/i)?.[1];
  if (rawPath !== url.pathname) return null;
  const encounter = publicPaths.get(url.pathname);
  if (!encounter) return null; // Existing private/API/other-host dispatch remains untouched.
  if (!["GET","HEAD"].includes(request.method)) return {disposition:"refuse", status:405};
  if (url.search) return {disposition:"refuse", status:400};
  return {disposition:"read", free_call_key:"c3_public_webpac_encounter", selector_type:"route", selector_value:url.hostname+url.pathname, encounter_key:encounter, head:request.method==="HEAD"};
}
export function qualifiedPublicReturn(selection,result) {
  if (!selection || selection.disposition !== "read") return false;
  const p=result?.snapshot;
  const path=selection.selector_value.slice("my.c3field.online".length);
  const pathCorresponds = p?.canonical_path===path || (Array.isArray(p?.resources) && p.resources.filter(r=>r?.path===path).length===1);
  return pathCorresponds && result?.standing==="ACT" && result.free_call_key===selection.free_call_key && result.encounter_key===selection.encounter_key && result.surface_type==="c3_field" && /^[a-f0-9]{64}$/.test(result.registration_sha256||"") && /^[a-f0-9]{64}$/.test(result.projection_sha256||"") && p?.canonical_host==="my.c3field.online" && p.release_state==="public" && p.authority_effect==="none" && p.frontend_invention===false;
}
