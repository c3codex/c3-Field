import {useEffect,useRef,useState} from "react"
import type {SupabaseClient} from "@supabase/supabase-js"
import {occupationRequestId,resolveNominationSource,type NominationSource} from "./roleOccupationRequest"

type Result={action:string;effect_authorized:false;receipt?:string;kind?:string;enrollment?:string;binding_ref?:string|null}
export function RoleOccupation({client,existingNomination}:{client:Pick<SupabaseClient,"auth">;existingNomination?:NominationSource}){
  const [principal,setPrincipal]=useState(existingNomination?.principal??"")
  const [role,setRole]=useState(existingNomination?.role??"c3_registrar_ci_v1")
  const [proof,setProof]=useState("")
  const [result,setResult]=useState<Result|null>(null)
  const [message,setMessage]=useState("")
  const [busy,setBusy]=useState(false)
  const generation=useRef(0)
  const nominationSource=resolveNominationSource(existingNomination,principal,role)
  function reset(){generation.current++;setResult(null);setMessage("");setProof("");setBusy(false)}
  useEffect(()=>{
    const {data}=client.auth.onAuthStateChange(event=>{if(event!=="TOKEN_REFRESHED" && event!=="INITIAL_SESSION")reset()})
    return()=>{generation.current++;data.subscription.unsubscribe()}
  },[client])
  async function call(action:string,ref:string|null,token:string):Promise<Result>{
    const actor=nominationSource.state==="existing"?nominationSource.source!.principal:principal.trim()
    const response=await fetch("/api/c3ops/role-occupation",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify({action,principal:actor,role:role.trim(),ref})})
    const body=await response.json()
    if(!response.ok || body.contract!=="c3ops_role_occupation_v1" || body.effect_authorized!==false || body.action!==action)throw Error(body.error==="registry_role_occupation_refused"?"The Registry refused this role operation. Your provider identity, Operator standing and references must resolve.":"Result unverified. Inspect current standing before retrying; keep the same request.")
    return body
  }
  async function run(action:"request"|"inspect"|"confirm"|"withdraw"){
    if(busy||!principal.trim()||!role.trim())return
    if(action==="request"&&nominationSource.state!=="new"){setMessage("Resume the existing nomination through independent identity proof and confirmation.");return}
    const id=++generation.current;setBusy(true);setMessage("")
    try{
      const {data,error}=await client.auth.getSession()
      if(error||!data.session)throw Error("Your verified c3Ops provider session is required. The dispatch-key sign-in alone cannot identify an Operator to the Registry.")
      const token=data.session.access_token
      const ref=action==="request"?occupationRequestId(sessionStorage,principal,role,existingNomination):action==="confirm"?proof:action==="withdraw"?result?.binding_ref??null:null
      const returned=await call(action,ref,token)
      if(id!==generation.current)return
      if(action==="confirm"||action==="withdraw"){
        const current=await call("inspect",null,token)
        if(id!==generation.current)return
        if(action==="confirm" && (current.enrollment!=="bound"||current.binding_ref!==returned.receipt))throw Error("Binding confirmation readback did not match. Inspect current standing before retrying.")
        if(action==="withdraw" && current.enrollment!=="withdrawn")throw Error("Withdrawal readback did not match. Inspect current standing before retrying.")
        setResult(current)
      }else setResult(returned)
      setMessage(action==="request"?"Nomination recorded. The nominated actor must prove their own identity before you confirm occupation.":action==="confirm"?"Role binding confirmed and read back from the Registry.":action==="withdraw"?"Role binding withdrawn and read back from the Registry.":"Current Registry standing returned.")
    }catch(e){if(id===generation.current)setMessage(e instanceof Error?e.message:"Role call unavailable.")}
    finally{if(id===generation.current)setBusy(false)}
  }
  const nomination=nominationSource.state==="existing"?nominationSource.source!.receipt:result?.kind==="nomination"?result.receipt:null
  return <section className="ops-env" aria-label="Role occupation">
    <h2>Role occupation</h2><p>Request Registrar occupation through your current Operator session. Identity proof, binding confirmation and permission to execute work remain separate Registry decisions.</p>
    <label>Actor <input value={principal} disabled={busy} onChange={e=>{reset();setPrincipal(e.target.value)}} autoComplete="off"/></label>
    <label>Role <input value={role} disabled={busy} onChange={e=>{reset();setRole(e.target.value)}}/></label>
    <button disabled={busy||!principal.trim()||!role.trim()} onClick={()=>run("inspect")}>Inspect occupation</button>{" "}
    <button disabled={busy||!principal.trim()||!role.trim()||nominationSource.state!=="new"} onClick={()=>run("request")}>Request a new nomination</button>
    {nominationSource.state==="held"&&<p role="alert">Existing nomination source is unverified. New nomination is held.</p>}
    {nominationSource.state==="existing"&&<p>Existing nomination found. Resume identity proof and confirmation; a new nomination is unnecessary.</p>}
    {result?.enrollment&&<p>Standing: {result.enrollment}{result.binding_ref&&<> · <code>{result.binding_ref}</code></>}</p>}
    {nomination&&<p>Nomination: <code>{nomination}</code><br/><a target="_blank" rel="noopener noreferrer" href={"/registrar?nomination="+encodeURIComponent(nomination)}>Open actor identity proof in a separate c3Ops tab</a><br/>Keep this Operator tab open for confirmation. The nominated actor must use their own account.</p>}
    <label>Actor proof receipt <input value={proof} disabled={busy} onChange={e=>setProof(e.target.value)} autoComplete="off"/></label>
    <button disabled={busy||!/^registrar_auth_proof:[a-f0-9]{64}$/.test(proof)} onClick={()=>run("confirm")}>Confirm proven occupation</button>{" "}
    {result?.enrollment==="bound"&&<button disabled={busy} onClick={()=>run("withdraw")}>Withdraw occupation</button>}
    <p role="status">{busy?"Resolving role occupation in the Registry…":message}</p>
  </section>
}
