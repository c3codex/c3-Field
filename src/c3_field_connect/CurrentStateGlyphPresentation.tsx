import {useEffect,useState} from 'react'
import {parseComposition,qualifyComposition,type Media,type QualifiedComposition} from '../../functions/_lib/environmental-composition'
import {RegisteredCurrentStateGlyphs} from './RegisteredCurrentStateGlyphs'

type Evidence={standing:string;effect_authority:boolean;env_key:string;envpac_key:string;source_env_key:string;webpac_key:string;designpac_key:string;registration_sha256:string;composition:unknown}
const defaults={revision:0,placements:{}}

// This mount consumes the recovered protected native projection. It cannot admit
// a PAC, media object, receiving environment, service or owner arrangement.
export function CurrentStateGlyphPresentation({evidence,envKey,envpacKey,overlays,onOverlay}:{
 evidence?:Evidence;envKey:string;envpacKey:string;overlays:string[];onOverlay:(key:string)=>void
}){
 const [view,setView]=useState<{composition:QualifiedComposition;mediaUrls:Record<string,string>}|null>(null)
 const overlayKeys=JSON.stringify([...overlays].sort())
 useEffect(()=>{
  let active=true
  const controller=new AbortController(),urls:string[]=[]
  setView(null)
  async function resolve(){
   if(!evidence||evidence.standing!=='ACT'||evidence.effect_authority!==false||evidence.env_key!==envKey||evidence.envpac_key!==envpacKey)return
   const composition=parseComposition(evidence.composition,{surface:'current_state',environment:evidence.source_env_key,webpac:evidence.webpac_key,designpac:evidence.designpac_key,registration:evidence.registration_sha256})
   const loaded=new Map<string,{sha:string;url:string}>(),mediaUrls:Record<string,string>={}
   async function media(m:Media){
    const existing=loaded.get(m.asset_key)
    if(existing)return existing.sha===m.sha256
    const response=await fetch(m.runtime_uri+'&scope=owner_current_state',{signal:controller.signal,redirect:'error',cache:'no-store'})
    if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='image/webp'||!response.body)return false
    const reader=response.body.getReader(),chunks:Uint8Array[]=[]
    let length=0
    try{for(;;){const next=await reader.read();if(next.done)break;length+=next.value.length;if(length>2_000_000)throw Error('bounded_registered_media_required');chunks.push(next.value)}}finally{await reader.cancel().catch(()=>{})}
    const bytes=new Uint8Array(length);let offset=0
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
    if(sha!==m.sha256||length<12||String.fromCharCode(...bytes.subarray(0,4))!=='RIFF'||String.fromCharCode(...bytes.subarray(8,12))!=='WEBP')return false
    if(!active)return false
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));urls.push(url);loaded.set(m.asset_key,{sha,url});mediaUrls[m.asset_key]=url
    return true
   }
   const qualified=await qualifyComposition(composition,{
    media,
    // No receiving ACT or NUG acceptance is inferred from presentation data.
    encounter:async()=>({standing:'DNR'}),nug:async()=>({standing:'HLD'})
   })
   const available=new Set(JSON.parse(overlayKeys) as string[])
   qualified.glyphs=qualified.glyphs.map(g=>g.kind==='overlay'&&!available.has(g.overlay!)?{...g,standing:'HLD',placeable:false,reason:'native_capability_unresolved'}:g)
   if(active)setView({composition:qualified,mediaUrls})
  }
  void resolve().catch(()=>{if(active)setView(null)})
  return()=>{active=false;controller.abort();for(const url of urls)URL.revokeObjectURL(url)}
 },[evidence,envKey,envpacKey,overlayKeys])
 if(!view)return null
 return <RegisteredCurrentStateGlyphs composition={view.composition} layout={defaults} mediaUrls={view.mediaUrls} onOverlay={onOverlay} onInvoke={async()=>{throw Error('qualified_receiving_encounter_required')}}/>
}
