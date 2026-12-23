import {useEffect,useRef,useState} from 'react'
import {publicListingIntent,publicListingDecision} from './profile-card-consent-protocol.mjs'
import ProfileCard from './ProfileCard'
import {usePicturePreview} from './ProfilePictureEditor'
import type {ProfilePicture} from './profile-picture'

const choices=['display_label','about','interests','location_region','open_to','picture'] as const
const labels={display_label:'Name',about:'About',interests:'Interests',location_region:'Region',open_to:'Open to',picture:'Prepared picture crop'}
type Prepared={standing:string;prepared:boolean;scope_sha256:string;expected_head:string|null;recorded_action?:string;recorded_scope_sha256?:string;authorization_current:boolean;public_listing_available:boolean;scope:{card:Record<string,any>&{display_label:string};card_sha256:string;audience:string;pac_key:string;fields:string[];card_contract:string;access_scope:string;discoverability:string;contract_sha256:string;public_listing_intent:Record<string,unknown>}}
type Props={baseline:{key:string;sha:string};picture?:ProfilePicture|null;onBlocked:(blocked:boolean)=>void;onRefresh:()=>void}

// Persist exact public-listing consent through the existing native ledger.
// FREE consumes the current scoped decision; C2 execution remains separate.
export default function NativeProfileDecisionPanel({baseline,picture,onBlocked,onRefresh}:Props){
 const [fields,setFields]=useState<string[]>([...choices]),[prepared,setPrepared]=useState<Prepared|null>(null)
 const [busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[notice,setNotice]=useState('')
 const pending=useRef<Record<string,unknown>|null>(null),generation=useRef(0),alive=useRef(true)
 const payload={action:'prepare',public_listing_intent:publicListingIntent(),fields,audience:'c3field_connect_canopy',expected_pac_key:baseline.key,expected_sha256:baseline.sha}
 const selected=JSON.stringify(fields)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;generation.current++}},[])
 useEffect(()=>{onBlocked(busy||uncertain);return()=>onBlocked(false)},[busy,uncertain,onBlocked])
 async function call(body:Record<string,unknown>){
  const response=await fetch('/api/my-environment-encounter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
  const value=await response.json()
  if(!response.ok||value.standing!=='ACT'||value.authority_created!==false)throw Error('native_owner_decision_not_resolved')
  return value
 }
 async function prepare(token:number){
  let value:any
  try{
   value=await call({operation:'profile_decision',payload})
   if(value.prepared!==true||value.scope?.pac_key!==baseline.key||value.scope?.audience!=='c3field_connect_canopy'||value.projection_executed!==false||value.scope.card_contract!=='universal_profile_card_v1'||Object.entries(publicListingIntent(value.scope.contract_sha256)).some(([key,expected])=>value.scope.public_listing_intent?.[key]!==expected)||Object.keys(value.scope.public_listing_intent||{}).length!==6)throw Error('exact_saved_card_required')
   value.public_listing_available=true
  }catch{
   // A missing/older public receiver must preserve read/withdraw of private
   // decisions. It must never fall back to an implicit public authorization.
   const {public_listing_intent,...privatePayload}=payload
   value=await call({operation:'profile_decision',payload:privatePayload})
   if(value.prepared!==true||value.scope?.pac_key!==baseline.key||value.projection_executed!==false)throw Error('private_decision_readback_required')
   value.public_listing_available=false
  }
  if(alive.current&&generation.current===token)setPrepared(value)
 }
 useEffect(()=>{
  const token=++generation.current;setPrepared(null);setNotice('')
  if(pending.current)return
  setBusy(true)
  void prepare(token).catch(()=>{if(alive.current&&generation.current===token)setNotice('The exact saved card could not be resolved. Reopen the saved profile.')}).finally(()=>{if(alive.current&&generation.current===token)setBusy(false)})
 },[baseline.key,baseline.sha,selected])
 async function commit(){
  if(!pending.current||busy)return
  const token=generation.current;setBusy(true);setNotice('')
  try{
   const value=await call(pending.current)
   if(value.recorded!==true||value.projection_executed!==false)throw Error('owner_decision_readback_required')
   await prepare(token)
   if(!alive.current||generation.current!==token)return
   pending.current=null;setUncertain(false)
   setNotice(value.action==='authorize'?'Public listing authorized for this exact card. FREE can now resolve it; C2 passage remains held.':value.action==='withdraw'?'Owner authorization withdrawn. Private work and history remain.':'Exact saved-card decision recorded.')
  }catch{if(alive.current&&generation.current===token){setUncertain(true);setNotice('The response is uncertain. Retry the same decision or reopen recorded state before making another decision.')}}
  finally{if(alive.current&&generation.current===token)setBusy(false)}
 }
 function decide(action:string){
  if(!prepared||busy||pending.current||(action!=='withdraw'&&!prepared.public_listing_available))return
  pending.current={operation:'profile_decision',request_id:crypto.randomUUID(),payload:publicListingDecision(payload,prepared,action)}
  void commit()
 }
 const same=prepared?.recorded_scope_sha256===prepared?.scope_sha256
 const card=prepared?.scope.card,derivative=card?.picture
 const image=usePicturePreview(derivative?.sha256===picture?.derivative.sha256?picture:null,prepared?.scope_sha256||baseline.key)
 return <section className="myenv-pac-review-preview" aria-label="Saved ProfilePAC card and owner decisions">
  <h3>Preview and sharing decision</h3>
  <p>Universal Profile Card for the Connect pavilion. This preview is private. Authorizing the exact reviewed card permits its selected fields to be publicly browsed through FREE. Saving alone does not share it.</p>
  <fieldset disabled={busy||uncertain}><legend>Fields on the proposed card</legend>{choices.map(field=><label key={field}><input type="checkbox" checked={fields.includes(field)} disabled={field==='display_label'} onChange={e=>setFields(current=>e.target.checked?[...current,field]:current.filter(v=>v!==field))}/>{labels[field]}</label>)}</fieldset>
  {card&&prepared&&<>
   <ProfileCard profile={card} visibilityLabel="Private proposed card" imageSrc={derivative?image:undefined}/>
   <p>Private original picture, media source, unselected fields and private workspace remain private.</p>
   <p>Saved version: <code>{prepared.scope.pac_key}</code> · card <code>{prepared.scope.card_sha256.slice(0,16)}…</code></p>
   <p>{!prepared.public_listing_available?'Public listing is unavailable; existing private decisions can still be withdrawn.':prepared.authorization_current?'Public listing authorized for this exact card; FREE rechecks its standing when encountered.':'Private; no current authorization for this exact card.'}</p>
   <fieldset disabled={busy||uncertain}><legend>Owner decisions</legend>
    <button type="button" disabled={!prepared.public_listing_available} onClick={()=>decide('review')}>I reviewed this exact card</button>
    <button type="button" disabled={!prepared.public_listing_available||!same||prepared.recorded_action!=='review'} onClick={()=>decide('approve')}>Approve reviewed card</button>
    <button type="button" disabled={!prepared.public_listing_available||!same||prepared.recorded_action!=='approve'} onClick={()=>decide('authorize')}>Authorize public Profile Card listing</button>
    <button type="button" disabled={!prepared.expected_head||prepared.recorded_action==='withdraw'} onClick={()=>decide('withdraw')}>Withdraw sharing decision</button>
   </fieldset>
   <p>You can remain private, return later, or withdraw your listing. Listing continues while this exact source, consent and qualifying owner standing remain effective. Signing out does not withdraw it. Withdrawal stops future resolutions; it cannot recall public copies already viewed or saved. C2 entry and execution remain held.</p>
  </>}
  {uncertain&&<><button type="button" disabled={busy} onClick={()=>void commit()}>Retry same owner decision</button><button type="button" disabled={busy} onClick={onRefresh}>Reopen saved profile and recorded decision</button></>}
  {notice&&<p role="status">{notice}</p>}
 </section>
}
