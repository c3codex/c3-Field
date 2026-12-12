import {useEffect,useRef,useState} from 'react'
import {drawPictureCrop,formPicture,openPicture,pictureBytes,picturePreviewBlob,type PictureFrame,type ProfilePicture} from './profile-picture'

export function usePicturePreview(picture:ProfilePicture|null|undefined,contextKey:string){
 const [view,setView]=useState<{key:string;url:string}|null>(null),key=contextKey+':'+(picture?.derivative?.sha256||'none')
 useEffect(()=>{let active=true,url:string|undefined;setView(null)
  if(picture)void picturePreviewBlob(picture).then(blob=>{if(!active)return;url=URL.createObjectURL(blob);setView({key,url})}).catch(()=>{})
  return()=>{active=false;if(url)URL.revokeObjectURL(url)}
 },[picture,key])
 return view?.key===key?view.url:undefined
}

export default function ProfilePictureEditor({value,contextKey,disabled,onChange,onEditing,loadOriginal}:{value?:ProfilePicture|null;contextKey:string;disabled:boolean;onChange:(p:ProfilePicture|null)=>void;onEditing:(editing:boolean)=>void;loadOriginal:()=>Promise<ProfilePicture>}){
 const [frame,setFrame]=useState<PictureFrame|null>(null),[crop,setCrop]=useState({x:.5,y:.5,size:1}),[rights,setRights]=useState<ProfilePicture['rights']>('owner_created'),[provenance,setProvenance]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false)
 const canvas=useRef<HTMLCanvasElement>(null),sequence=useRef(0),mounted=useRef(true),preview=usePicturePreview(value,contextKey)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;sequence.current++}},[])
 useEffect(()=>()=>{if(frame)URL.revokeObjectURL(frame.url)},[frame])
 useEffect(()=>{cancel()},[contextKey])
 useEffect(()=>{if(frame&&canvas.current)try{drawPictureCrop(canvas.current,frame,crop)}catch(error){setNotice(error instanceof Error?error.message:'The crop could not be shown.')}},[frame,crop])
 async function select(file?:File,existing?:ProfilePicture){
  if(!mounted.current)return;
  const token=++sequence.current;setBusy(true);setNotice('');onEditing(true)
  try{
   const bytes=file?new Uint8Array(await file.arrayBuffer()):pictureBytes(existing?.original.bytes_base64||'')
   const loaded=await openPicture(bytes,existing?.original)
   if(sequence.current!==token){URL.revokeObjectURL(loaded.url);return}
   setFrame(loaded);setCrop(existing?.crop||{x:.5,y:.5,size:1});setRights(existing?.rights||'owner_created');setProvenance(existing?.provenance||'')
  }catch(error){if(sequence.current===token){setNotice(error instanceof Error?error.message:'The picture could not be opened.');onEditing(Boolean(frame))}}
  finally{if(sequence.current===token)setBusy(false)}
 }
 async function recrop(){const token=sequence.current;setBusy(true);setNotice('');try{const original=value?.original.bytes_base64?value:await loadOriginal();if(mounted.current&&sequence.current===token)await select(undefined,original)}catch{if(mounted.current)setNotice('The saved original could not be read. Reopen the profile before cropping.')}finally{if(mounted.current)setBusy(false)}}
 async function apply(){if(!frame||!canvas.current)return;const token=sequence.current;setBusy(true);setNotice('')
  try{const p=await formPicture(canvas.current,frame,crop,rights,provenance);if(!mounted.current||token!==sequence.current)return;onChange(p);setFrame(null);onEditing(false);setNotice('Crop prepared privately. Save your profile to keep it.')}
  catch(error){if(mounted.current&&token===sequence.current)setNotice(error instanceof Error?error.message:'The crop could not be prepared.')}
  finally{if(mounted.current&&token===sequence.current)setBusy(false)}
 }
 function cancel(){sequence.current++;setFrame(null);onEditing(false);setBusy(false);setNotice('')}
 return <fieldset disabled={disabled||busy}>
  <legend>Profile picture (optional)</legend>
  {preview&&<img src={preview} alt="Your selected private profile picture" style={{width:128,height:128,objectFit:'cover'}}/>}
  {!preview&&!frame&&<p>Your profile works without a picture.</p>}
  <label>{value?'Replace picture':'Choose picture'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void select(file)}}/></label>
  {value&&<><button type="button" onClick={()=>void recrop()}>Crop saved original</button><button type="button" onClick={()=>{cancel();onChange(null);setNotice('Picture removal will be saved with your profile.')}}>Remove picture</button></>}
  {frame&&<>
   <canvas ref={canvas} role="img" aria-label="Private crop preview" style={{width:'100%',maxWidth:320,height:'auto'}}/>
   <label>Crop horizontally<input type="range" min="0" max="1" step="0.01" value={crop.x} onChange={e=>setCrop(v=>({...v,x:Number(e.target.value)}))}/></label>
   <label>Crop vertically<input type="range" min="0" max="1" step="0.01" value={crop.y} onChange={e=>setCrop(v=>({...v,y:Number(e.target.value)}))}/></label>
   <label>Crop size<input type="range" min="0.1" max="1" step="0.01" value={crop.size} onChange={e=>setCrop(v=>({...v,size:Number(e.target.value)}))}/></label>
   <label>Picture rights<select value={rights} onChange={e=>setRights(e.target.value as ProfilePicture['rights'])}><option value="owner_created">I created this</option><option value="owner_permitted">I have permission</option></select></label>
   <label>Picture source<input maxLength={1000} value={provenance} onChange={e=>setProvenance(e.target.value)} placeholder="Where this picture came from"/></label>
   <button type="button" disabled={!provenance.trim()} onClick={()=>void apply()}>Use this crop</button><button type="button" onClick={cancel}>Cancel picture edit</button>
  </>}
  <p>The original stays private. Only the prepared crop belongs on a proposed card.</p>
  {notice&&<p role="status">{notice}</p>}
 </fieldset>
}
