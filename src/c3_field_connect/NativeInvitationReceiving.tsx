import {useEffect,useMemo,useState} from 'react';
import {createInvitationReceiving,invitationReference} from './native-invitation-receiving.mjs';
export default function NativeInvitationReceiving({search=location.search}:{search?:string}){
 const reference=invitationReference(search);
 const ctl=useMemo(()=>reference?createInvitationReceiving({shareReference:reference}):null,[reference]);
 const [offer,setOffer]=useState<any>(null),[busy,setBusy]=useState(false),[pending,setPending]=useState(false),[notice,setNotice]=useState(''),[done,setDone]=useState(false),[dismissed,setDismissed]=useState(false);
 useEffect(()=>{let active=true;setOffer(null);setDone(false);setDismissed(false);setPending(false);if(ctl){setBusy(true);ctl.preview().then(o=>{if(active)setOffer(o)}).catch(()=>{if(active)setNotice('This invitation could not be verified. No connection has been confirmed.')}).finally(()=>{if(active)setBusy(false)})}return()=>{active=false}},[ctl]);
 async function accept(){if(!ctl||busy)return;setBusy(true);try{await (pending?ctl.retry():ctl.accept());setPending(false);setDone(true);setNotice('Connection confirmed through your personal environment. Your CURRENT retains the qualified relation.')}catch{setPending(!!ctl.snapshot().pending);setNotice('Acceptance could not be confirmed. Retry the same request to resolve its result.')}finally{setBusy(false)}}
 if(!reference||dismissed)return null;
 return <section className="myenv-owner-access" aria-label="Received personal invitation">
 <h2>Personal invitation</h2>{offer&&<><p>From {offer.inviter_name||'a c3 Field participant'}</p><p style={{whiteSpace:'pre-wrap'}}>{offer.message}</p><p>Accepting forms a native personal connection. It gives neither participant access to the other’s private environment.</p></>}
 {notice&&<p role="status">{notice}</p>}
 {!done&&offer&&<button disabled={busy} onClick={()=>void accept()}>{pending?'Retry same acceptance':offer.already_accepted?'Resolve accepted connection':'Accept personal connection'}</button>}
 {!pending&&<button disabled={busy} onClick={()=>{setDismissed(true);const u=new URL(location.href);u.searchParams.delete('via');history.replaceState(null,'',u.pathname+u.search+u.hash)}}>{done?'Close':'Not now'}</button>}
 </section>;
}
