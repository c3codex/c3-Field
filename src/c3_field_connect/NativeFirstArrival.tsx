import {useEffect,useState} from 'react';

// Presentation only, reached from an actual native formation return matched
// against authenticated owner recognition. No URL flag creates this passage.
export default function NativeFirstArrival({onFinished}:{onFinished:()=>void}){
 const [reduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [source,setSource]=useState<string|null>(null);
 useEffect(()=>{if(reduced)onFinished()},[reduced,onFinished]);
 useEffect(()=>{
  if(reduced)return;
  const abort=new AbortController();let active=true,objectUrl:string|null=null;
  void(async()=>{try{
   const response=await fetch('/api/free-media?asset=c3_field_c1me_arrival_video_v1',{cache:'no-store',signal:abort.signal});
   if(!response.ok||!response.headers.get('content-type')?.startsWith('video/mp4')||!response.body)throw Error('arrival_media_unavailable');
   const limit=32_000_000,length=Number(response.headers.get('content-length')||0),etag=response.headers.get('etag');if(length>limit||!etag||!/^"[a-f0-9]{64}"$/.test(etag))throw Error('arrival_media_integrity_required');
   const reader=response.body.getReader(),chunks:Uint8Array[]=[];let count=0;
   try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>limit)throw Error('arrival_media_bound_required');chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
   if(!count||(length&&count!==length))throw Error('arrival_media_incomplete');
   const blob=new Blob(chunks as BlobPart[],{type:'video/mp4'}),digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
   const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');if('"'+hash+'"'!==etag)throw Error('arrival_media_integrity_mismatch');
   if(active){objectUrl=URL.createObjectURL(blob);setSource(objectUrl)}
  }catch{if(active)onFinished()}})();
  return()=>{active=false;abort.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)};
 },[reduced,onFinished]);
 if(reduced)return null;
 return <main className="myenv-shell myenv-arrival" aria-label="Entering your environment">
  <video className="myenv-arrival-video" src={source||undefined} autoPlay muted playsInline preload="auto" onEnded={onFinished} onError={onFinished}/>
  <button type="button" className="myenv-skip" onClick={onFinished}>Skip introduction</button>
 </main>;
}
