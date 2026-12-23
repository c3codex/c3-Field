import {fieldRecord} from './c3-field-webpac'

export type ProfileCard={public_handle:string;card_sha256:string;card:{display_label:string;about?:string;interests?:string;location_region?:string;open_to?:string[];picture?:{mime:'image/webp';bytes_base64:string;width:number;height:number}};qualification:'C1_source_verified_C2_passage_held';C2_authorized:false}
export function profileCardPage(value:unknown):{cards:ProfileCard[];next_cursor:string|null}|null{
 const body=fieldRecord(value)
 if(body.standing!=='ACT'||body.contract!=='universal_profile_card_v1'||body.authority_created!==false||body.C2_authorized!==false||!Array.isArray(body.cards)||body.cards.length>50)return null
 if(body.next_cursor!==null&&(typeof body.next_cursor!=='string'||!/^profile_[a-f0-9]{64}$/.test(body.next_cursor)))return null
 const cards:ProfileCard[]=[];const keys=new Set<string>()
 for(const raw of body.cards){
  const item=fieldRecord(raw),source=fieldRecord(item.card)
  if(typeof item.public_handle!=='string'||!/^profile_[a-f0-9]{64}$/.test(item.public_handle)||keys.has(item.public_handle)||typeof item.card_sha256!=='string'||!/^[a-f0-9]{64}$/.test(item.card_sha256)||item.qualification!=='C1_source_verified_C2_passage_held'||item.C2_authorized!==false||typeof source.display_label!=='string'||!source.display_label.trim()||source.display_label.length>160)return null
  keys.add(item.public_handle)
  const card:ProfileCard['card']={display_label:source.display_label}
  for(const key of ['about','interests','location_region'] as const){if(source[key]!=null){if(typeof source[key]!=='string'||source[key].length>600)return null;card[key]=source[key]}}
  if(source.open_to!=null){if(!Array.isArray(source.open_to)||source.open_to.length>6||source.open_to.some(x=>typeof x!=='string'||!['connect','collaborate','contribute','create','support','learn'].includes(x)))return null;card.open_to=source.open_to}
  if(source.picture!=null){const p=fieldRecord(source.picture);if(p.mime!=='image/webp'||typeof p.bytes_base64!=='string'||p.bytes_base64.length>200000||!/^[A-Za-z0-9+/]+={0,2}$/.test(p.bytes_base64)||!Number.isSafeInteger(p.width)||!Number.isSafeInteger(p.height)||Number(p.width)<1||Number(p.height)<1||Number(p.width)>4096||Number(p.height)>4096)return null;card.picture={mime:'image/webp',bytes_base64:p.bytes_base64,width:Number(p.width),height:Number(p.height)}}
  cards.push({public_handle:item.public_handle,card_sha256:item.card_sha256,card,qualification:'C1_source_verified_C2_passage_held',C2_authorized:false})
 }
 return {cards,next_cursor:body.next_cursor as string|null}
}
