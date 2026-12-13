// Presentation over registered PAC/SRC/FREE state. This module creates no standing.
export type Standing="ACT"|"HLD"|"DNR"
export type Point={x:number;y:number}
export type Media={asset_key:string;runtime_uri:string;sha256:string;width:number;height:number;label?:string}
export type Entrance={pac_key:string;encounter_scope:string;free_call_key:string;selector_type:string;selector_value:string}
export type Glyph={key:string;label:string;meaning:string;kind:"overlay"|"entrance"|"nug";media:Media;position:Point;overlay?:string;entrance?:Entrance;nug?:{nug_key:string;version:string;receiving_env_key:string}}
export type Composition={schema:"environmental_glyph_composition_v1";surface:"current_state"|"field_arrival"|"contribute";environment_key:string;webpac_key:string;designpac_key:string;registration_sha256:string;backdrop:Media;backdrop_choices?:Media[];glyphs:Glyph[];return_current_state:string;return_field?:string;footer:{source_key:string;lines:string[];links:{label:string;href:string}[]}}
export type QualifiedGlyph=Glyph&{standing:Standing;reason?:string;placeable:boolean}
export type QualifiedComposition=Omit<Composition,"glyphs">&{glyphs:QualifiedGlyph[]}
export type Layout={revision:number;placements:Record<string,Point>;backdrop_asset_key?:string}
export type CompositionPorts={
 media:(media:Media,pac:string)=>Promise<boolean>
 encounter:(entrance:Entrance)=>Promise<{standing:Standing;pac_key?:string;encounter_scope?:string;entry_url?:string;direct_test_only?:boolean}>
 nug:(glyph:Glyph,environment:string)=>Promise<{standing:Standing;owner_acceptance_ref?:string;nug_key?:string;version?:string;receiving_env_key?:string}>
}
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{}
const key=(v:unknown):v is string=>typeof v==="string"&&/^[a-zA-Z0-9_:-]{1,200}$/.test(v)
const text=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=500
const hash=(v:unknown)=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v)
export const point=(v:unknown):v is Point=>{const p=record(v);return Object.keys(p).length===2&&[p.x,p.y].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1)}
export function safeHref(v:unknown):v is string{
 if(typeof v!=="string"||/[\\\s]/.test(v))return false
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password}catch{return false}
}
function media(v:unknown):v is Media{const m=record(v);return key(m.asset_key)&&m.runtime_uri==="/api/free-media?asset="+m.asset_key&&hash(m.sha256)&&Number.isInteger(m.width)&&Number(m.width)>0&&Number.isInteger(m.height)&&Number(m.height)>0}
function entrance(v:unknown):v is Entrance{const e=record(v);return [e.pac_key,e.encounter_scope,e.free_call_key,e.selector_type].every(key)&&text(e.selector_value)}
export function parseComposition(value:unknown,expected:{surface:Composition["surface"];environment:string;webpac:string;designpac:string;registration:string}):Composition{
 const c=record(value),footer=record(c.footer),glyphs=c.glyphs
 if(c.schema!=="environmental_glyph_composition_v1"||c.surface!==expected.surface||c.environment_key!==expected.environment||c.webpac_key!==expected.webpac||c.designpac_key!==expected.designpac||c.registration_sha256!==expected.registration||!hash(expected.registration)||!media(c.backdrop)||!safeHref(c.return_current_state)||new URL(c.return_current_state).origin!=="https://my.c3field.online"||!Array.isArray(glyphs)||glyphs.length>64||!key(footer.source_key)||!Array.isArray(footer.lines)||footer.lines.length<1||!footer.lines.every(text)||!Array.isArray(footer.links)||!footer.links.length||!footer.links.every(v=>text(record(v).label)&&safeHref(record(v).href)))throw new Error("registered_composition_unresolved")
 if(c.surface!=="current_state"&&(!safeHref(c.return_field)||new URL(c.return_field).origin!=="https://c3field.online"))throw new Error("registered_field_return_required")
 if(c.backdrop_choices!==undefined){
  if(!Array.isArray(c.backdrop_choices)||c.backdrop_choices.length>16||!c.backdrop_choices.every(v=>media(v)&&(record(v).label===undefined||text(record(v).label))))throw Error("registered_backdrop_choices_required")
  const keys=c.backdrop_choices.map(v=>record(v).asset_key)
  if(new Set(keys).size!==keys.length||!c.backdrop_choices.some(v=>record(v).asset_key===record(c.backdrop).asset_key&&record(v).sha256===record(c.backdrop).sha256))throw Error("exact_default_backdrop_choice_required")
 }
 const seen=new Set<string>()
 for(const value of glyphs){const g=record(value)
  if(!key(g.key)||seen.has(g.key)||!text(g.label)||!key(g.meaning)||!point(g.position)||!media(g.media)||!["overlay","entrance","nug"].includes(String(g.kind)))throw new Error("registered_glyph_unresolved")
  seen.add(g.key)
  if(g.meaning==="invite_connection"||g.meaning==="field_emblem_alternate")throw new Error("held_glyph_reference")
  if(g.kind==="overlay"&&(!(typeof g.overlay==="string"&&/^[a-zA-Z0-9_.:-]{1,200}$/.test(g.overlay))||c.surface!=="current_state"))throw new Error("owner_overlay_required")
  if(g.kind==="entrance"&&!entrance(g.entrance))throw new Error("registered_entrance_required")
  if(g.kind==="nug"&&(!key(record(g.nug).nug_key)||!key(record(g.nug).version)||record(g.nug).receiving_env_key!==c.environment_key))throw new Error("registered_nug_receiver_required")
 }
 if(c.surface==="field_arrival"&&(["connect","contribute","create"].some(k=>!glyphs.some(v=>record(v).meaning===k))||glyphs.length!==3))throw new Error("three_pavilion_arrival_required")
 return c as unknown as Composition
}
export async function qualifyComposition(c:Composition,ports:CompositionPorts):Promise<QualifiedComposition>{
 if(!await ports.media(c.backdrop,c.webpac_key))throw new Error("registered_backdrop_custody_unresolved")
 const glyphs:QualifiedGlyph[]=[]
 for(const g of c.glyphs){
  let standing:Standing="ACT",reason:string|undefined,placeable=true
  if(!await ports.media(g.media,c.webpac_key)){standing="DNR";reason="registered_media_custody_unresolved";placeable=false}
  else if(g.kind==="entrance"){
   const r=await ports.encounter(g.entrance!)
   if(r.standing!=="ACT"||r.pac_key!==g.entrance!.pac_key||r.encounter_scope!==g.entrance!.encounter_scope||r.direct_test_only||!safeHref(r.entry_url)){standing=r.standing==="HLD"?"HLD":"DNR";reason="receiving_encounter_unresolved";placeable=false}
  }else if(g.kind==="nug"){
   const r=await ports.nug(g,c.environment_key)
   if(r.standing!=="ACT"||!text(r.owner_acceptance_ref)||r.nug_key!==g.nug!.nug_key||r.version!==g.nug!.version||r.receiving_env_key!==c.environment_key){standing=r.standing==="DNR"?"DNR":"HLD";reason="independent_owner_acceptance_unresolved";placeable=false}
  }
  glyphs.push({...g,standing,reason,placeable})
 }
 return {...c,glyphs}
}
export function validateLayout(input:unknown,qualified:QualifiedComposition,currentRevision:number):Layout{
 const l=record(input),placements=record(l.placements)
 if(!Number.isSafeInteger(l.revision)||l.revision!==currentRevision||Object.keys(l).some(k=>!["revision","placements","backdrop_asset_key"].includes(k))||Object.keys(placements).length>64)throw new Error("layout_revision_or_shape_refused")
 const available=new Set(qualified.glyphs.filter(g=>g.standing==="ACT"&&g.placeable).map(g=>g.key))
 for(const [k,p] of Object.entries(placements))if(!available.has(k)||!point(p))throw new Error("layout_member_or_position_refused")
 if(l.backdrop_asset_key!==undefined&&(!key(l.backdrop_asset_key)||![qualified.backdrop,...(qualified.backdrop_choices||[])].some(m=>m.asset_key===l.backdrop_asset_key)))throw Error("registered_backdrop_selection_required")
 return {revision:currentRevision+1,placements:placements as Record<string,Point>,...(l.backdrop_asset_key!==undefined?{backdrop_asset_key:l.backdrop_asset_key as string}:{})}
}
export async function invokeEntrance(c:QualifiedComposition,memberKey:string,ports:CompositionPorts){
 // Resolve again now; a displayed ACT and a saved position confer no authority.
 const g=c.glyphs.find(v=>v.key===memberKey)
 if(!g||g.kind!=="entrance"||!g.entrance||!await ports.media(g.media,c.webpac_key))throw new Error("registered_entrance_unresolved")
 const r=await ports.encounter(g.entrance)
 if(r.standing!=="ACT"||r.pac_key!==g.entrance.pac_key||r.encounter_scope!==g.entrance.encounter_scope||r.direct_test_only||!safeHref(r.entry_url))throw new Error("receiving_encounter_refused")
 return r.entry_url
}
