import type { SupabaseClient } from "@supabase/supabase-js"

export type Presentation = {
  principal: string; role: string; envpac: string; nomination: string
  status: "ready" | "proof_recorded" | "bound"; receipt: string | null
}
export const validNomination = /^registrar_auth_nomination:[a-f0-9]{64}$/
const validProof = /^registrar_auth_proof:[a-f0-9]{64}$/

// The caller supplies its own authenticated client. No session export or identity claims.
export async function checkPresentation(client: Pick<SupabaseClient, "rpc">, ref: string): Promise<Presentation> {
  if (!validNomination.test(ref)) throw Error("Invalid nomination")
  const {data:v,error} = await client.rpc("c3ops_registrar_identity_v1", {
    action:"present", ref, principal:null, role_ref:null
  })
  if (error || v?.effect_authorized !== false || v.nomination !== ref ||
      ![v.principal,v.role,v.envpac].every(x => typeof x === "string" && x.trim()) ||
      !["ready","proof_recorded","bound"].includes(v.status) ||
      (v.status === "ready" ? v.receipt !== null : !validProof.test(v.receipt))) throw Error("Unverified presentation")
  return {principal:v.principal,role:v.role,envpac:v.envpac,nomination:ref,status:v.status,receipt:v.receipt}
}

export async function presentProof(client: Pick<SupabaseClient, "rpc">, view: Presentation): Promise<Presentation> {
  if (view.status !== "ready" || !validNomination.test(view.nomination)) throw Error("Preview required")
  const {data,error} = await client.rpc("c3ops_registrar_identity_v1", {
    action:"prove",ref:view.nomination,principal:view.principal,role_ref:view.role
  })
  if (error || data?.effect_authorized !== false || data.kind !== "proof" ||
      !validProof.test(data.receipt)) throw Error("Proof unverified")
  const v = await checkPresentation(client,view.nomination)
  if (v.receipt !== data.receipt || v.principal !== view.principal ||
      v.role !== view.role || v.envpac !== view.envpac) throw Error("Readback mismatch")
  return v
}
