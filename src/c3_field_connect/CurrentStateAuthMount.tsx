import NativeInvitationReceiving from './NativeInvitationReceiving';
import NativeFirstArrival from './NativeFirstArrival';
import './owner-access.css';
import React,{useCallback,useEffect,useMemo,useState,useRef} from 'react';
import ExistingEnvironment from './MyEnvironmentEncounter';
import {CurrentStateSignIn} from './CurrentStateSignIn';
import {createCurrentStateBrowserClient} from './current-state-auth-browser.mjs';
import {loadC3PublicPresentation,type C3PublicPresentation} from './c3PublicPresentation';

function RegisteredFooter(){
 const [presentation,setPresentation]=useState<C3PublicPresentation|null>(null);
 useEffect(()=>{let active=true;loadC3PublicPresentation().then(p=>{if(active)setPresentation(p);}).catch(()=>{});return()=>{active=false;};},[]);
 const identity=presentation?.public_identity;
 return <footer className="c3-public-doc-footer c3-connect-width">
  {identity&&<div><strong>{identity.brand}</strong><p>{identity.environment_definition}</p><p>{identity.formal_authority_statement}</p><p>{identity.copyright}</p></div>}
  <nav aria-label="Footer">{presentation?.navigation.filter(item=>['/community-potential','/privacy','/terms','/contact'].includes(item.route)).map(item=><a key={item.route} href={item.route}>{item.label}</a>)}<a href="/my-environment">Current State</a></nav>
 </footer>;
}

export default function CurrentStateAuthMount(){
 const client=useMemo(()=>createCurrentStateBrowserClient(import.meta.env.VITE_SUPABASE_ANON_KEY),[]);
 const [context,setContext]=useState<any>(null),[ready,setReady]=useState(false);
 const [originArrival,setOriginArrival]=useState<any>(null);
 const finishArrival=useCallback(()=>setOriginArrival(null),[]);
 const denied=useRef(false),[admissionEpoch,setAdmissionEpoch]=useState(0);
 const recognized=useCallback((next:any)=>{
  if(next&&new URLSearchParams(location.hash.slice(1)).has('claim'))history.replaceState(null,'',location.pathname+location.search);
  if(next)denied.current=false;setContext(next);
 },[]);
 useEffect(()=>{
  const original=globalThis.fetch;
  const protectedFetch:typeof fetch=async(input,init)=>{
   const request=new Request(input instanceof Request?input:new URL(String(input),location.href),init);
   const url=new URL(request.url);
   const ownerMedia=url.pathname==='/api/free-media';
   if(url.origin!==location.origin||(!url.pathname.startsWith('/api/my-environment')&&!ownerMedia))return original(input,init);
   const {data,error}=await client.auth.getSession();
   if(error||!data.session)return new Response(JSON.stringify({standing:'HLD',reason:'provider_sign_in_required'}),{status:401,headers:{'content-type':'application/json','cache-control':'private, no-store'}});
   const headers=new Headers(request.headers);headers.set('authorization','Bearer '+data.session.access_token);
   const response=await original(new Request(request,{headers}));
   if(response.status===401||response.status===409){const body=await response.clone().json().catch(()=>null);if(['provider_sign_in_required','native_provider_passage_refused'].includes(body?.reason)&&!denied.current){denied.current=true;setContext(null);setAdmissionEpoch(v=>v+1);}}
   return response;
  };
  globalThis.fetch=protectedFetch;setReady(true);
  return()=>{if(globalThis.fetch===protectedFetch)globalThis.fetch=original;};
 },[client]);
 return <>
  <div hidden={!!context}><CurrentStateSignIn key={admissionEpoch} client={client} onRecognized={recognized} onNativeOrigin={setOriginArrival}/></div>
  {ready&&context&&(originArrival?.envpac_key===context.envpac_key&&originArrival?.current_ref===context.current_ref?<NativeFirstArrival onFinished={finishArrival}/>:<><NativeInvitationReceiving key={"invitation:"+context.authorization_context_ref}/><ExistingEnvironment key={context.authorization_context_ref}/><details className="myenv-owner-access"><summary>Owner access</summary><button type="button" onClick={()=>void client.auth.signOut({scope:'local'})}>Sign out</button></details></>)}
  <RegisteredFooter/>
 </>;
}
