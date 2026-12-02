import {useEffect,useState} from "react"

type Operation={
  oar_key:string
  queue_standing:string
  execution_instance:string
  requested_action:string
  preflight_standing:string
  return_standing?:string|null
  model_resolution_standing?:string|null
  validation_standing?:string|null
  execution_summary?:string|null
  deploy_standing?:string|null
  executor_ref?:string|null
  created_at?:string|null
  updated_at?:string|null
}
type Payload={ok?:boolean;interface?:string;standing?:string;reason?:string;optics_only?:boolean;operations?:Operation[]}
type NativePayload={ok?:boolean;interface?:string;standing?:string;binding_ref?:string;disposition_ref?:string;occupation_duration?:string;admission_offer?:{operator_ref:string;refresh_read_only?:boolean;previous_read_disposition_ref?:string;decision:Record<string,unknown>};native_encounters?:{standing:string;Operations?:{occupation_recognized:boolean};Interops?:{bindings?:Array<{nug_key:string;service_name:string}>};c3Optics?:{CURRENT_accrual_ref?:string|null;ONE?:{Open?:string[]}}}}

export default function OperationsPanel(){
  const [state,setState]=useState<"loading"|"ready"|"held">("loading")
  const [operations,setOperations]=useState<Operation[]>([])
  const [notice,setNotice]=useState("")
  const [native,setNative]=useState<NativePayload|null>(null)
  const [submitting,setSubmitting]=useState(false)
  const [occupationChoice,setOccupationChoice]=useState<"continuing"|"bounded">("continuing")
  useEffect(()=>{
    let active=true
    fetch("/api/my-environment-operations",{headers:{accept:"application/json"}})
      .then(async response=>{
        const body=await response.json().catch(()=>null) as (Payload&NativePayload)|null
        if(response.ok&&body?.ok&&body.interface==="c3ops_native_operational_encounters_v1"){
          if(active){setNative(body);setState("ready")};return
        }
        if(!response.ok||!body?.ok||body.interface!=="c3ops_oar_lifecycle_optics_resolution_v1"||!Array.isArray(body.operations))throw new Error(body?.reason||"Operations could not be resolved.")
        if(active){setOperations(body.operations||[]);setState("ready")}
      })
      .catch(error=>{if(active){setNotice(error instanceof Error?error.message:"Operations could not be resolved.");setState("held")}})
    return()=>{active=false}
  },[])

  async function admit(){
    if(!native?.admission_offer)return
    setSubmitting(true);setNotice("")
    try{
      const response=await fetch("/api/my-environment-operations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"admit",requestId:crypto.randomUUID(),decisionRef:native.admission_offer.previous_read_disposition_ref,decision:native.admission_offer.refresh_read_only?native.admission_offer.decision:{...native.admission_offer.decision,occupation_duration:occupationChoice,...(occupationChoice==="bounded"?{occupation_expires_at:native.admission_offer.decision.expires_at}:{})}})})
      const value=await response.json() as NativePayload
      if(!response.ok||!value.ok)throw new Error("Your occupation could not be recognized yet. No additional authority has been granted.")
      setNative(value)
    }catch(error){setNotice(error instanceof Error?error.message:"Recognition remains held.")}
    finally{setSubmitting(false)}
  }
  async function withdraw(){
    if(!native?.binding_ref||!native.disposition_ref)return
    setSubmitting(true);setNotice("")
    try{
      const response=await fetch("/api/my-environment-operations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"withdraw",bindingRef:native.binding_ref,decisionRef:native.disposition_ref})})
      if(!response.ok)throw new Error("Withdrawal could not be confirmed. Refresh to check the recorded state.")
      const refresh=await fetch("/api/my-environment-operations",{headers:{accept:"application/json"}}),value=await refresh.json() as NativePayload
      if(!refresh.ok||!value.ok)throw new Error("Refresh to check your occupation.")
      setNative(value)
    }catch(error){setNotice(error instanceof Error?error.message:"Withdrawal remains unresolved.")}
    finally{setSubmitting(false)}
  }
  if(native){
    const encounters=native.native_encounters,open=encounters?.c3Optics?.ONE?.Open||[]
    const meanings:Record<string,string>={qualified_operational_CURRENT_trace_unresolved:"Qualified CURRENT evidence is still needed.",registered_c3ops_FREE_receiving_call_unresolved:"The c3Ops receiving call is not registered yet."}
    return <section className="myenv-connections-thread">
      <div className="myenv-thread-heading"><p className="myenv-kicker">C3OPS</p><h2>Operations · Interops · c3Optics</h2></div>
      {native.admission_offer&&<div className="myenv-thread-entries"><p>Your registered Operator relationship resolves as {native.admission_offer.operator_ref}.</p>
        {native.admission_offer.refresh_read_only?<p>Your continuing occupation remains recognized. Allow a fresh operational read without withdrawing or repeating occupation consent.</p>:native.binding_ref?<p>Your previous bounded occupation must be withdrawn before choosing a new occupation duration.</p>:<><label>Occupation duration <select value={occupationChoice} onChange={event=>setOccupationChoice(event.target.value as "continuing"|"bounded")}><option value="continuing">Continuing until withdrawn</option><option value="bounded">Bounded until this read expires</option></select></label><p>Occupation carries no effect rights. A continuing occupation does not expire when an authentication session or read permission ends.</p></>}
        <p>This workset's read expires at {new Date(String(native.admission_offer.decision.expires_at)).toLocaleString()}. Deployment, publication and other effects require their own authority.</p>
        {(!native.binding_ref||native.admission_offer.refresh_read_only)&&<button type="button" disabled={submitting} onClick={admit}>{submitting?"Working...":native.admission_offer.refresh_read_only?"Allow operational read":"Recognize occupation and allow read"}</button>}</div>}
      {native.occupation_duration==="continuing"&&!native.admission_offer&&<p>Your continuing occupation remains in place until withdrawn. Authentication and operational read permissions remain separately bounded.</p>}
      {native.binding_ref&&native.disposition_ref&&<button type="button" disabled={submitting} onClick={withdraw}>{submitting?"Withdrawing…":"Withdraw occupation and read"}</button>}
      {encounters&&<><h3>Operations</h3><p>{encounters.Operations?.occupation_recognized?"Your occupation is recognized.":"Occupation recognition is held."}</p><h3>Interops</h3>{encounters.Interops?.bindings?.length?<ul>{encounters.Interops.bindings.map(binding=><li key={binding.nug_key}>{binding.service_name}</li>)}</ul>:<p>No qualified service bindings are available in this read scope.</p>}<p>Service recognition does not authorize an invocation.</p><h3>c3Optics</h3><p>{encounters.c3Optics?.CURRENT_accrual_ref?"Qualified CURRENT evidence resolves.":"CURRENT evidence remains unresolved."}</p>{open.map(item=><p key={item}>{meanings[item]||"An operational receiving condition remains unresolved."}</p>)}</>}
      {notice&&<p role="status" className="myenv-runtime-warning">{notice}</p>}
    </section>
  }

  return <section className="myenv-connections-thread">
    <div className="myenv-thread-heading">
      <p className="myenv-kicker">C3OPS · OPERATOR OPTICS</p>
      <h2>Operations</h2>
      <p>Execution and return state from c3ops.</p>
    </div>
    {state==="loading"&&<p className="myenv-relations-empty">Resolving OAR state from Registry…</p>}
    {state==="held"&&<p className="myenv-runtime-warning">{notice}</p>}
    {state==="ready"&&operations.length===0&&<p className="myenv-relations-empty">No operator OARs are currently registered.</p>}
    <div className="myenv-thread-entries">
      {operations.map(operation=><article key={operation.execution_instance}>
        <div>
          <span>{operation.queue_standing.replace(/_/g," ")}</span>
          {operation.created_at&&<time>{new Date(operation.created_at).toLocaleString()}</time>}
        </div>
        <h3>{operation.oar_key}</h3>
        <p>{operation.requested_action}</p>
        <p><strong>Executor:</strong> {operation.executor_ref||"unresolved"} · <strong>Preflight:</strong> {operation.preflight_standing}</p>
        <p><strong>Return:</strong> {operation.return_standing||"unresolved"} · <strong>Model:</strong> {operation.model_resolution_standing||"unresolved"}</p>
        <p><strong>Validation:</strong> {operation.validation_standing||"unresolved"} · <strong>Deploy:</strong> {operation.deploy_standing||"unresolved"}</p>
        {operation.execution_summary&&<p>{operation.execution_summary}</p>}
        <small>{operation.execution_instance}</small>
      </article>)}
    </div>
  </section>
}
