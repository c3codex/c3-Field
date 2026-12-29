// outputs/C3OPS-ROLE-OCCUPATION-FREE-20261229-01/native-session-overlay/functions/api/c3ops/role-occupation.ts
var host = "c3ops.c3field.online";
var headers = { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", "vary": "Authorization" };
var reply = (status, body) => new Response(JSON.stringify(body), { status, headers });
var actions = { request: "nominate", inspect: "inspect", confirm: "confirm", withdraw: "withdraw", present: "present", prove: "prove" };
async function handleOccupation(request, env, transport = fetch) {
  const url = new URL(request.url);
  if (url.hostname !== host || url.protocol !== "https:") return reply(404, { error: "not_found" });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, allow: "POST" } });
  if (request.headers.get("origin") !== url.origin) return reply(403, { error: "same_origin_required" });
  const authorization = request.headers.get("authorization") || "";
  if (!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)) return reply(401, { error: "verified_provider_session_required" });
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415, { error: "json_required" });
  const base = env.SUPABASE_URL || env.VITE_SUPABASE_URL, key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  try {
    if (!base || !key || new URL(base).origin !== "https://zfihrspxvennjzazxcbj.supabase.co") throw Error();
  } catch {
    return reply(503, { error: "registry_transport_unavailable" });
  }
  let input;
  try {
    if (Number(request.headers.get("content-length") || 0) > 8192) return reply(413, { error: "request_too_large" });
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 8192) return reply(413, { error: "request_too_large" });
    input = JSON.parse(raw);
    if (!input || Array.isArray(input) || typeof input !== "object" || Object.keys(input).some((k) => !["action", "principal", "role", "ref"].includes(k))) throw Error();
    if (typeof input.action !== "string" || !Object.hasOwn(actions, input.action)) throw Error();
    if (input.action === "present") {
      if (input.principal != null || input.role != null) throw Error();
    } else if (![input.principal, input.role].every((v) => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/.test(v))) throw Error();
    if (input.action === "request" && (typeof input.ref !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(input.ref))) throw Error();
    if (["present", "prove"].includes(input.action) && (typeof input.ref !== "string" || !/^registrar_auth_nomination:[a-f0-9]{64}$/.test(input.ref))) throw Error();
    if (input.action === "confirm" && (typeof input.ref !== "string" || !/^registrar_auth_proof:[a-f0-9]{64}$/.test(input.ref))) throw Error();
    if (input.action === "withdraw" && (typeof input.ref !== "string" || !/^registrar_auth_binding:[a-f0-9]{64}$/.test(input.ref))) throw Error();
    if (input.action === "inspect" && input.ref != null) throw Error();
  } catch {
    return reply(400, { error: "invalid_role_occupation_request" });
  }
  try {
    const response = await transport(new URL("/rest/v1/rpc/c3ops_registrar_identity_v1", base), {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15e3),
      headers: { apikey: key, authorization, "content-type": "application/json" },
      body: JSON.stringify({ action: actions[input.action], principal: input.principal ?? null, role_ref: input.role ?? null, ref: input.ref ?? null })
    });
    if (!response.ok) return reply(response.status === 401 ? 401 : 409, { standing: "HLD", error: "registry_role_occupation_refused", effect_authorized: false });
    const result = await response.json();
    if (!result || result.effect_authorized !== false) throw Error();
    const output = { contract: "c3ops_role_occupation_v1", action: input.action, effect_authorized: false };
    for (const name of ["receipt", "kind", "enrollment", "binding_ref", "subject_session", "principal", "role", "envpac", "nomination", "status"]) {
      if (result[name] !== void 0) {
        if (result[name] !== null && (typeof result[name] !== "string" || result[name].length > 512)) throw Error();
        output[name] = result[name];
      }
    }
    if (input.action === "inspect") {
      if (!["bound", "withdrawn", "no_admitted_binding"].includes(String(output.enrollment))) throw Error();
      if (output.enrollment === "bound" && (typeof output.binding_ref !== "string" || !/^registrar_auth_binding:[a-f0-9]{64}$/.test(output.binding_ref))) throw Error();
    } else if (input.action !== "present") {
      const kind = { request: "nomination", prove: "proof", confirm: "binding", withdraw: "revocation" }[String(input.action)];
      if (result.kind !== kind || typeof result.receipt !== "string" || !new RegExp("^registrar_auth_" + kind + ":[a-f0-9]{64}$").test(result.receipt)) throw Error();
    } else {
      if (!["ready", "proof_recorded", "bound"].includes(String(output.status)) || output.nomination !== input.ref || ![output.principal, output.role, output.envpac].every((v) => typeof v === "string" && v.trim())) throw Error();
      if (output.status === "ready" ? output.receipt !== null : typeof output.receipt !== "string" || !/^registrar_auth_proof:[a-f0-9]{64}$/.test(output.receipt)) throw Error();
    }
    return reply(200, output);
  } catch {
    return reply(503, { standing: "HLD", error: "registry_result_unverified", effect_authorized: false });
  }
}
var onRequest = ({ request, env }) => handleOccupation(request, env);
export {
  handleOccupation,
  onRequest
};
