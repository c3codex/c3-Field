import NativeProfileDecisionPanel from "./NativeProfileDecisionPanel"
import {createNativeProfileController} from "./native-profile-controller.mjs"
import ProfilePictureEditor from "./ProfilePictureEditor"
import type {ProfilePicture} from "./profile-picture"
import {FormEvent,useEffect,useMemo,useState} from "react"

export type ProfileQuestion={
  key:string
  label:string
  input:"text"|"select"|"textarea"|"multiselect"
  required?:boolean
  max_length?:number
  placeholder?:string
  default?:string
  options?:Array<{value:string;label:string}>
}
export type ProfileContract={pac_type:string;contract_version:string;questions:ProfileQuestion[];authority_effect:string}
export type ProfileShape={
  display_label:string
  visibility_scope:string
  about?:string|null
  interests?:string|null
  open_to?:string[]
  location_region?:string|null
  picture?:ProfilePicture|null
}

type Props={
  nativeSrc?:boolean
  initialProfile?:ProfileShape|null
  contract?:ProfileContract|null
  loaded:boolean
  held:boolean
  onSaved?:(profile:ProfileShape)=>void
}

function keyOf(question:ProfileQuestion){return question.key.replace(/^profile\./,"")}
function defaultValue(question:ProfileQuestion,profile?:ProfileShape|null):string|string[]{
  const key=keyOf(question) as keyof ProfileShape
  const current=profile?.[key]
  if(question.input==="multiselect") return Array.isArray(current)?current:[]
  if(typeof current==="string") return current
  return question.default||""
}

export default function ProfilePacPanel({nativeSrc,initialProfile,contract,loaded,held,onSaved}:Props){
  const questions=contract?.questions||[]
  const [values,setValues]=useState<Record<string,string|string[]>>({})
  const [notice,setNotice]=useState("")
  const [busy,setBusy]=useState(false)
  const [pictureDraft,setPictureDraft]=useState<ProfilePicture|null|undefined>(undefined)
  const [pictureEditing,setPictureEditing]=useState(false)
  const [decisionBlocked,setDecisionBlocked]=useState(false)
  const [nativeState,setNativeState]=useState<any>({phase:'idle'})
  const native=useMemo(()=>createNativeProfileController({onState:setNativeState}),[])
  useEffect(()=>{if(nativeSrc)void native.load()},[native,nativeSrc])
  useEffect(()=>{
    if(!nativeSrc||!nativeState.profile)return
    const profile=nativeState.profile,personalization=profile.personalization||{}
    setPictureDraft(undefined);setPictureEditing(false)
    setValues({display_label:profile.display_label||'',visibility_scope:'private',about:personalization.about||'',interests:personalization.interests||'',location_region:personalization.location_region||'',open_to:personalization.open_to||[]})
  },[nativeSrc,nativeState.profile])

  useEffect(()=>{
    if(nativeSrc)return
    const next:Record<string,string|string[]>={}
    for(const question of questions) next[keyOf(question)]=defaultValue(question,initialProfile)
    setValues(next)
  },[contract,initialProfile,nativeSrc])

  const profileReady=(nativeSrc?["ready","saved"].includes(nativeState.phase):loaded&&!held)&&questions.length>0
  const ready=profileReady&&!pictureEditing&&!decisionBlocked
  const savedPicture=nativeState.profile?.personalization?.picture as ProfilePicture|null|undefined
  const pictureContext=String(nativeState.baseline?.key||'unformed')
  const preview=useMemo(()=>({
    display_label:String(values.display_label??initialProfile?.display_label??""),
    visibility_scope:nativeSrc?"private":String(values.visibility_scope??initialProfile?.visibility_scope??"private"),
    about:String(values.about??initialProfile?.about??""),
    interests:String(values.interests??initialProfile?.interests??""),
    open_to:Array.isArray(values.open_to)?values.open_to:(initialProfile?.open_to||[]),
    location_region:String(values.location_region??initialProfile?.location_region??"")
  }),[values,initialProfile,nativeSrc])

  async function save(event:FormEvent){
    event.preventDefault()
    if(!ready||busy)return
    setBusy(true);setNotice("")
    if(nativeSrc){
      try{
        const {visibility_scope,...fields}=preview
        const result=await native.save({...fields,...(pictureDraft!==undefined?{picture:pictureDraft}:{})})
        if(result.phase==='saved'){setNotice('Private ProfilePAC saved.');onSaved?.({display_label:result.profile.display_label,visibility_scope:'private',...result.profile.personalization})}
        else setNotice('The response is uncertain. Retry the same request before making another revision.')
      }finally{setBusy(false)}
      return
    }
    try{
      const response=await fetch("/api/my-environment-profile",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({fields:preview})
      })
      const body=await response.json().catch(()=>null) as {ok?:boolean;standing?:string;reason?:string}|null
      if(!response.ok||!body?.ok)throw new Error(body?.reason||body?.standing||"Profile-PAC could not be saved.")
      setNotice("Profile-PAC saved in your EnvPAC.")
      onSaved?.(preview)
    }catch(error){
      setNotice(error instanceof Error?error.message:"Profile-PAC could not be saved.")
    }finally{setBusy(false)}
  }

  async function retryNativeSave(){
    setBusy(true)
    try{
      const result=await native.retry()
      setNotice(result.phase==='saved'?'Private ProfilePAC saved.':'The response remains uncertain.')
      if(result.phase==='saved')onSaved?.({display_label:result.profile.display_label,visibility_scope:'private',...result.profile.personalization})
    }finally{setBusy(false)}
  }

  if(!nativeSrc&&!loaded)return <p className="myenv-runtime-warning">Profile-PAC state could not be resolved from this EnvPAC.</p>
  if(!nativeSrc&&held)return <p className="myenv-runtime-warning">Profile-PAC is held inside this EnvPAC.</p>
  if(!contract||questions.length===0)return <p className="myenv-runtime-warning">Profile-PAC intake contract is unavailable.</p>

  return <>
    {!nativeSrc&&initialProfile&&<article className="myenv-initiative-card"><div>
      <span>{initialProfile.visibility_scope}</span>
      <h3>{initialProfile.display_label}</h3>
      {initialProfile.about&&<p>{initialProfile.about}</p>}
      {initialProfile.open_to&&initialProfile.open_to.length>0&&<p>Open to: {initialProfile.open_to.join(" · ")}</p>}
      {initialProfile.location_region&&<p>{initialProfile.location_region}</p>}
    </div></article>}
    <form className="myenv-thread-compose" onSubmit={save}>
      {nativeSrc&&<p>Profile content is private. A projection decision is separate from saving.</p>}
      {questions.filter(question=>!nativeSrc||keyOf(question)!=='visibility_scope').map(question=>{
        const key=keyOf(question)
        const value=values[key]??(question.input==="multiselect"?[]:"")
        if(question.input==="select")return <label key={question.key}>{question.label}
          <select disabled={nativeSrc&&(busy||nativeState.phase==='uncertain')} aria-label={question.label} required={question.required} value={String(value)} onChange={e=>setValues(current=>({...current,[key]:e.target.value}))}>
            {(question.options||[]).map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        if(question.input==="textarea")return <label key={question.key}>{question.label}
          <textarea disabled={nativeSrc&&(busy||nativeState.phase==='uncertain')} aria-label={question.label} rows={4} required={question.required} maxLength={question.max_length} placeholder={question.placeholder} value={String(value)} onChange={e=>setValues(current=>({...current,[key]:e.target.value}))}/>
        </label>
        if(question.input==="multiselect"){
          const selected=Array.isArray(value)?value:[]
          return <fieldset key={question.key}><legend>{question.label}</legend>
            <div className="myenv-profile-options">
              {(question.options||[]).map(option=><label key={option.value}>
                <input type="checkbox" disabled={nativeSrc&&(busy||nativeState.phase==='uncertain')} checked={selected.includes(option.value)} onChange={e=>setValues(current=>({...current,[key]:e.target.checked?[...selected,option.value]:selected.filter(item=>item!==option.value)}))}/>
                <span>{option.label}</span>
              </label>)}
            </div>
          </fieldset>
        }
        return <label key={question.key}>{question.label}
          <input disabled={nativeSrc&&(busy||nativeState.phase==='uncertain')} aria-label={question.label} type="text" required={question.required} maxLength={question.max_length} placeholder={question.placeholder} value={String(value)} onChange={e=>setValues(current=>({...current,[key]:e.target.value}))}/>
        </label>
      })}
      {nativeSrc&&<ProfilePictureEditor value={pictureDraft===undefined?savedPicture:pictureDraft} contextKey={pictureContext} disabled={busy||!profileReady} onChange={setPictureDraft} onEditing={setPictureEditing} loadOriginal={()=>native.pictureOriginal()}/>}
      <button type="submit" disabled={busy||!ready||!String(values.display_label||"").trim()}>{busy?"SAVING…":initialProfile?"SAVE PROFILE-PAC":"COMPLETE PROFILE-PAC"}</button>
    </form>
    {nativeSrc&&nativeState.profile&&nativeState.baseline&&["ready","saved"].includes(nativeState.phase)&&<NativeProfileDecisionPanel key={nativeState.baseline.key} baseline={nativeState.baseline} picture={savedPicture} onBlocked={setDecisionBlocked} onRefresh={()=>void native.load()}/>}
    {nativeSrc&&nativeState.phase==='uncertain'&&<button type="button" disabled={busy} onClick={()=>void retryNativeSave()}>Retry same save</button>}
    {nativeSrc&&nativeState.phase==='held'&&<p role="status">The native private profile could not be resolved.</p>}
    {notice&&<p className="myenv-initiative-notice" role="status">{notice}</p>}
  </>
}
