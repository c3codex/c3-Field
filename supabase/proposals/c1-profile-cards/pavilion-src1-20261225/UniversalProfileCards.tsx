import {useEffect,useRef,useState} from 'react'
import {profileCardPage,type ProfileCard} from '../../functions/_lib/profile-cards'

// Cards are resolved afresh from the registered directory. No participant list,
// qualification grant, private source or C2-entry decision lives in this renderer.
export default function UniversalProfileCards(){
 const [cards,setCards]=useState<ProfileCard[]>([]),[cursor,setCursor]=useState<string|null>(null)
 const [notice,setNotice]=useState('Loading profiles…'),[busy,setBusy]=useState(false)
 const request=useRef<AbortController|null>(null),alive=useRef(true)
 const activeAfter=useRef<string|null>(null)
 async function load(after:string|null=null){
  request.current?.abort();const controller=new AbortController();request.current=controller;activeAfter.current=after;setBusy(true)
  // Clear the prior page before every revalidation, including next-page requests.
  setCards([]);setCursor(null);setNotice('Checking current profiles…')
  try{
   const response=await fetch('/api/c3-field-profile-cards'+(after?'?after='+encodeURIComponent(after):''),{signal:controller.signal,cache:'no-store'})
   const page=response.ok?profileCardPage(await response.json()):null
   if(!page)throw Error('held')
   if(!alive.current||controller.signal.aborted)return
   // Replace rather than accumulate old pages: a withdrawn earlier card
   // must not survive a later fresh response.
   setCards(page.cards)
   setCursor(page.next_cursor);setNotice(page.cards.length?'':'No profiles are available to encounter.')
  }catch{if(alive.current&&!controller.signal.aborted){setCards([]);setCursor(null);setNotice('Profiles are temporarily unavailable.')}}
  finally{if(alive.current&&!controller.signal.aborted)setBusy(false)}
 }
 useEffect(()=>{
  alive.current=true;void load()
  const clear=()=>{request.current?.abort();setCards([]);setCursor(null);setNotice('Checking current profiles…')}
  const refresh=()=>{if(document.visibilityState==='visible')void load(activeAfter.current)}
  const visibility=()=>{if(document.visibilityState==='hidden')clear();else refresh()}
  window.addEventListener('pagehide',clear);window.addEventListener('pageshow',refresh);window.addEventListener('focus',refresh)
  document.addEventListener('visibilitychange',visibility)
  const timer=window.setInterval(refresh,30000)
  return()=>{alive.current=false;request.current?.abort();window.clearInterval(timer);window.removeEventListener('pagehide',clear);window.removeEventListener('pageshow',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',visibility)}
 },[])
 return <section aria-label="Participant profiles" aria-busy={busy}>
  <p>Profiles shared by their participants. Visible listings are rechecked when the page is resumed and every 30 seconds while visible. Public copies already viewed or saved cannot be recalled. C2 progression remains held.</p>
  {cards.map(({public_handle,card})=><article key={public_handle} className="c3-profile-card">
   {card.picture&&<img src={'data:image/webp;base64,'+card.picture.bytes_base64} width={card.picture.width} height={card.picture.height} alt="" loading="lazy"/>}
   <h3>{card.display_label}</h3>{card.about&&<p>{card.about}</p>}{card.interests&&<p>{card.interests}</p>}
   {card.location_region&&<p>{card.location_region}</p>}{card.open_to?.length?<p>Open to {card.open_to.join(', ')}</p>:null}
   <small>C1 source verified · C2 passage held</small>
  </article>)}
  {notice&&<p role="status">{notice}</p>}
  {cursor&&<button type="button" disabled={busy} onClick={()=>void load(cursor)}>Next profiles</button>}
  <button type="button" disabled={busy} onClick={()=>void load()}>Refresh profiles</button>
 </section>
}
