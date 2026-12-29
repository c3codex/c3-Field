export type NominationSource={receipt:string;standing:string;resolution_status:string;integrity_hash:string;principal:string;role:string;envpac:string;capability:string}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export function resolveNominationSource(source:NominationSource|undefined,principal:string,role:string):{state:"new"|"held"|"existing";source?:NominationSource}{
  if(!source || source.principal.toLowerCase()!==principal.trim().toLowerCase() || source.role!==role.trim())return {state:"new"}
  if(source.standing!=="admitted" || source.resolution_status!=="resolved" || !/^[a-f0-9]{64}$/.test(source.integrity_hash) || source.receipt!=="registrar_auth_nomination:"+source.integrity_hash || !source.envpac || source.capability!=="submit_registrar_auth_request_v1")return {state:"held"}
  return {state:"existing",source}
}
// Persist only a noncredential request UUID in this tab so a lost response,
// refresh or auth reset replays the same request, never a fresh nomination.
export function occupationRequestId(storage:Pick<Storage,"getItem"|"setItem">,principal:string,role:string,source?:NominationSource,create=()=>crypto.randomUUID()):string{
  if(resolveNominationSource(source,principal,role).state!=="new")throw Error("Resume the existing nomination; a new request is not permitted here.")
  const key="c3ops:occupation-request:v1:"+encodeURIComponent(principal.trim())+":"+encodeURIComponent(role.trim())
  const prior=storage.getItem(key)
  if(prior!==null){if(!uuid.test(prior))throw Error("Request identifier is unverified. Inspect standing before retrying.");return prior}
  const next=create();if(!uuid.test(next))throw Error("Request identifier unavailable.")
  storage.setItem(key,next)
  if(storage.getItem(key)!==next)throw Error("Request identifier could not be retained. No request was sent.")
  return next
}
