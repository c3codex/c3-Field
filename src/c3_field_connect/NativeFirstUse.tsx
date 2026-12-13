import {useEffect,useMemo,useRef,useState} from 'react';
import {createNativeFirstUse} from './native-first-use.mjs';
import {nativeFirstUseNotice as notice,nativeFirstUseNoticeDigest} from './native-first-use-notice';

export default function NativeFirstUse({client,onComplete}:{client:any;onComplete:(result:any)=>Promise<void>}){
 const callback=useRef(onComplete);callback.current=onComplete;
 const [state,setState]=useState<any>({phase:'waiting'}),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [consent,setConsent]=useState(false),[accuracy,setAccuracy]=useState(false),[participation,setParticipation]=useState(false);
 const controller=useMemo(()=>createNativeFirstUse(client,{storage:window.sessionStorage,hash:location.hash,noticeDigest:nativeFirstUseNoticeDigest,onState:setState,onComplete:(r:any)=>callback.current(r)}),[client]);
 useEffect(()=>{controller.start();const p=new URLSearchParams(location.hash.slice(1));if(p.has('receipt')||p.has('token'))history.replaceState(null,'',location.pathname+location.search);return()=>controller.stop()},[controller]);
 if(!controller.available()&&state.phase!=='complete'&&state.phase!=='withdrawn')return state.reason?<p role="alert">Request a fresh Connect verification link.</p>:<p><a href={'https://c3field.online/connect'+location.search}>New participant? Begin at Connect</a></p>;
 if(state.phase==='complete')return null;
 const busy=state.phase==='pending';
 return <section aria-label="Complete your C1 connection">
  <h2>Complete your connection</h2>
  <p>Sign in with the email used to Connect. If you need an account, create it below, confirm the provider email, then return to this verification page.</p>
  {!state.contactVerified&&<form onSubmit={async e=>{e.preventDefault();const input=password;setPassword('');await controller.signUp(email,input)}}>
   <label>Email<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
   <label>New password<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
   <button disabled={busy}>Create account</button>
  </form>}
  {!state.contactVerified&&<button type="button" disabled={busy||state.phase==='withdrawn'} onClick={()=>void controller.verify()}>Verify my Connect email</button>}
  {state.contactVerified&&['consent','held'].includes(state.phase)&&<form onSubmit={e=>{e.preventDefault();void controller.accept({consent,accuracy,participation})}}>
   <p>{notice.custody}</p>
   <label><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/>{notice.consent}</label>
   <label><input type="checkbox" required checked={accuracy} onChange={e=>setAccuracy(e.target.checked)}/>{notice.accuracy}</label>
   <label><input type="checkbox" required checked={participation} onChange={e=>setParticipation(e.target.checked)}/>{notice.participation}</label>
   <button disabled={busy||!consent||!accuracy||!participation}>Confirm and enter my environment</button>
  </form>}
  {state.phase==='held'&&<button type="button" disabled={busy} onClick={()=>void controller.resume()}>Check and resume this request</button>}
  <button type="button" disabled={busy||state.phase==='withdrawn'} onClick={()=>void controller.withdraw()}>Withdraw this request</button>
  <p role="status">{state.phase==='pending'?'Checking your connection…':state.phase==='withdrawn'?'Request withdrawn.':state.reason==='confirm_provider_email_then_return'?'Check your provider confirmation email, then return here.':state.phase==='held'?'This request could not be completed. Check recognition or resume this same request.':state.phase==='consent'?'Email verified. Review and choose each agreement to continue.':'Confirm your provider email and sign in before continuing.'}</p>
 </section>;
}
