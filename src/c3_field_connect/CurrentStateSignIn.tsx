import {useEffect,useMemo,useState} from 'react';
import {createCurrentStateAuthentication} from './current-state-auth-client.mjs';
import NativeFirstUse from './NativeFirstUse';

// Entrance component only. Parent must mount it into the accepted Current State
// composition and adapt its existing protected read gateway before live release.
export function CurrentStateSignIn({client,onRecognized,onNativeOrigin=()=>{}}:{client:any;onRecognized:(context:any)=>void;onNativeOrigin?:(result:any)=>void}){
 const [state,setState]=useState<any>({phase:'signed_out',context:null});
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState('');
 const controller=useMemo(()=>createCurrentStateAuthentication(client,{onState:setState}),[client]);
 useEffect(()=>{void controller.start();return()=>controller.stop();},[controller]);
 useEffect(()=>{onRecognized(state.phase==='recognized'?state.context:null);},[state,onRecognized]);
 const busy=['signing_in','admitting'].includes(state.phase);
 async function submit(event:React.FormEvent){event.preventDefault();const input=password;setPassword('');
  if(state.phase==='recovery')await controller.completeRecovery(input);else await controller.signIn(email,input);
 }
 return <section aria-label="Current State sign-in">
  <h1>Open your Current State</h1>
  <form onSubmit={submit}>
   {state.phase!=='recovery'&&<label>Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label>}
   <label>{state.phase==='recovery'?'New password':'Password'}<input type="password" autoComplete={state.phase==='recovery'?'new-password':'current-password'} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
   <button disabled={busy}>{state.phase==='recovery'?'Update password':'Sign in'}</button>
  </form>
  <button disabled={busy||!email} type="button" onClick={async()=>setMessage((await controller.requestRecovery(email)).message)}>Recover account</button>
  {state.phase==='eligible'&&<button type="button" onClick={()=>void controller.enter()}>Open my existing environment</button>}
  {['admission_uncertain','held'].includes(state.phase)&&<button type="button" onClick={()=>void controller.recognize()}>Check recognition</button>}
  <p role="status">{message||({signed_out:'Sign in to continue.',signing_in:'Signing in…',recognizing:'Checking recognition…',eligible:'Your existing relationship is recognized.',admitting:'Checking native access…',recognized:'Current State recognized.',recovery:'Choose a new password.',admission_uncertain:'The response is uncertain. Check recognition before continuing.',held:'Recognition could not be completed.'} as Record<string,string>)[state.phase]}</p>
  <NativeFirstUse client={client} onComplete={async result=>{
   let recognized=await controller.recognize();if(recognized.phase==='eligible')recognized=await controller.enter();
   if(recognized.phase!=='recognized'||recognized.context.envpac_key!==result.envpac_key||recognized.context.current_ref!==result.current_ref)throw Error('native_owner_recognition_required');
   onNativeOrigin(result);
  }}/>
 </section>;
}
