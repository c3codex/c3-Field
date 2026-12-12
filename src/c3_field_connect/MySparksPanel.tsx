import {useEffect,useRef,useState,type FormEvent} from 'react'

type Source={title:string;wording:string;idea_need:string;purpose:string;intended_encounter:string;notes:string;provenance:string;organization:string;links:string[];media:Array<{url?:string;rights:string;provenance:string;bytes_base64?:string;sha256?:string}>;status:'draft'|'deferred'|'withdrawn'}
type Spark={spark_key:string;source_version:number;source_sha256:string;source:Source;created_at:string;revised_at:string}
type Summary=Pick<Spark,'spark_key'|'source_version'|'revised_at'>&{title:string;status:string}
const empty=():Source=>({title:'',wording:'',idea_need:'',purpose:'',intended_encounter:'',notes:'',provenance:'',organization:'',links:[],media:[],status:'draft'})

export default function MySparksPanel(){
  const [items,setItems]=useState<Summary[]>([]),[source,setSource]=useState<Source>(empty)
  const [selected,setSelected]=useState<Spark|null>(null),[ready,setReady]=useState(false)
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false)
  const [mediaUrl,setMediaUrl]=useState(''),[mediaRights,setMediaRights]=useState('owner_created'),[mediaProvenance,setMediaProvenance]=useState('')
  const [savePending,setSavePending]=useState(false)
  const pendingSave=useRef<Record<string,unknown>|null>(null),draftKey=useRef(crypto.randomUUID())
  async function call(body?:Record<string,unknown>,query=''){
    const response=await fetch('/api/my-environment-sparks'+query,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
    const data=await response.json() as {ok:boolean;standing?:string;sparks:Summary[];spark:Spark;admitted_types:Array<{pac_type:string}>;proposal:{disposition:string;reason:string;proposal_key?:string}}
    if(!response.ok||!data.ok)throw new Error(data.standing==='stale_source_version'?'This source changed. Reopen it before editing.':data.standing||'My Sparks is unavailable.')
    return data
  }
  async function list(){const data=await call();setItems(data.sparks);setReady(true)}
  useEffect(()=>{void list().catch(()=>setNotice('Your private workspace could not be opened. Try returning to your environment.'))},[])
  const change=(patch:Partial<Source>)=>{setSource(current=>({...current,...patch}))}
  async function open(key:string,version?:number){
    setBusy(true);setNotice('')
    try{const data=await call(undefined,'?spark='+encodeURIComponent(key)+(version?'&version='+version:''));setSelected(data.spark);setSource(data.spark.source)}
    catch(error){setNotice(error instanceof Error?error.message:'Source unavailable.')}
    finally{setBusy(false)}
  }
  async function commitSave(){
    if(!pendingSave.current)return;
    setBusy(true);setNotice('');
    try{
      const saved=await call(pendingSave.current);
      const read=await call(undefined,'?spark='+encodeURIComponent(saved.spark.spark_key));
      if(read.spark.source_version!==saved.spark.source_version||read.spark.source_sha256!==saved.spark.source_sha256)throw Error('The saved version changed. Reopen it before making another revision.');
      setSelected(read.spark);setSource(read.spark.source);pendingSave.current=null;setSavePending(false);try{await list();setNotice('Saved privately. Earlier revisions remain available.');}catch{setNotice('Saved privately. The workspace list could not refresh.');}
    }catch(error){setNotice((error instanceof Error?error.message:'The save response is uncertain.')+' Retry the same save or reopen the saved version.');}
    finally{setBusy(false);}
  }
  async function save(event:FormEvent){
    event.preventDefault();if(pendingSave.current||busy)return;
    pendingSave.current={action:'save',spark_key:selected?.spark_key??draftKey.current,expected_version:selected?.source_version??0,source:structuredClone(source)};
    setSavePending(true);await commitSave();
  }
  async function reopenSaved(){
    const key=String(pendingSave.current?.spark_key||selected?.spark_key||'');if(!key)return;
    setBusy(true);
    try{const data=await call(undefined,'?spark='+encodeURIComponent(key));setSelected(data.spark);setSource(data.spark.source);pendingSave.current=null;setSavePending(false);setNotice('Reopened the saved version.');}
    catch{setNotice('A saved version could not be read. Your draft and exact save request are retained.');}
    finally{setBusy(false);}
  }
  async function exportSource(){
    if(!selected)return
    setBusy(true)
    try{
      const data=await call({action:'export',spark_key:selected.spark_key,version:selected.source_version})
      const url=URL.createObjectURL(new Blob([JSON.stringify(data.spark,null,2)],{type:'application/json'}))
      const link=document.createElement('a');link.href=url;link.download='my-spark-'+selected.spark_key+'-v'+selected.source_version+'.json';link.click();URL.revokeObjectURL(url)
    }catch{setNotice('Export unavailable.')}
    finally{setBusy(false)}
  }
  async function attach(file:File){
    if(file.size>1000000||!mediaProvenance.trim()){setNotice('Provide media provenance; files must be at most 1 MB.');return}
    setBusy(true)
    try{
      const bytes=new Uint8Array(await file.arrayBuffer())
      let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte)
      const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
      change({media:[...source.media,{bytes_base64:btoa(binary),sha256,rights:mediaRights,provenance:mediaProvenance}]})
    }catch{setNotice('The private attachment could not be read. Your draft is retained.')}
    finally{setBusy(false)}
  }
  return <section className="myenv-connections-thread" aria-label="My Sparks">
    <div className="myenv-thread-heading"><h2>My Sparks</h2><p>Private — Only you</p><p>Capture an idea in your own words. Keep it, revise it, or leave it for later.</p></div>
    {notice&&<p role="status">{notice}</p>}
    {ready&&<>
      <button disabled={busy||savePending} onClick={()=>{draftKey.current=crypto.randomUUID();setSelected(null);setSource(empty());setNotice('')}}>New Spark</button>
      {items.length===0&&<p>Your workspace is empty. Start with an idea whenever you’re ready.</p>}
      <ul>{items.map(item=><li key={item.spark_key}><button disabled={busy||savePending} onClick={()=>void open(item.spark_key)}>{item.title} · {item.status} · revision {item.source_version}</button></li>)}</ul>
      <form onSubmit={save} className="myenv-thread-compose"><fieldset className="myenv-thread-compose" disabled={busy||savePending}>
        <label>Title<input required maxLength={160} value={source.title} onChange={e=>change({title:e.target.value})}/></label>
        {(['wording','idea_need','purpose','intended_encounter','notes','organization','provenance'] as const).map(key=><label key={key}>{({wording:'Original words',idea_need:'Idea or need',purpose:'What you’re exploring',intended_encounter:'Intended encounter (optional)',notes:'Notes',organization:'Folder or tags',provenance:'Source / provenance'})[key]}<textarea value={source[key]} onChange={e=>change({[key]:e.target.value})}/></label>)}
        <label>Links (one per line)<textarea value={source.links.join('\n')} onChange={e=>change({links:e.target.value.split('\n').filter(Boolean)})}/></label>
        <label>Status<select value={source.status} onChange={e=>change({status:e.target.value as Source['status']})}><option value="draft">Draft / reopen</option><option value="deferred">Defer indefinitely</option><option value="withdrawn">Withdraw</option></select></label>
        <fieldset><legend>Supporting media</legend>
          <label>Rights<select value={mediaRights} onChange={e=>setMediaRights(e.target.value)}><option value="owner_created">I created this</option><option value="owner_permitted">I have permission</option></select></label>
          <label>Media provenance<input value={mediaProvenance} onChange={e=>setMediaProvenance(e.target.value)}/></label>
          <label>Media URL<input type="url" value={mediaUrl} onChange={e=>setMediaUrl(e.target.value)}/></label>
          <button type="button" disabled={!/^https?:\/\//.test(mediaUrl)||!mediaProvenance.trim()} onClick={()=>{change({media:[...source.media,{url:mediaUrl,rights:mediaRights,provenance:mediaProvenance}]});setMediaUrl('')}}>Add reference</button>
          <label>Or attach a file (up to 1 MB)<input type="file" onChange={e=>{const file=e.target.files?.[0];if(file)void attach(file)}}/></label>
          <ul>{source.media.map((media,index)=><li key={index}>{media.url||'Private attachment'} · {media.rights}<button type="button" onClick={()=>change({media:source.media.filter((_,i)=>i!==index)})}>Remove</button></li>)}</ul>
        </fieldset>
        <button disabled={busy||!source.title.trim()}>Save privately</button>
      </fieldset></form>
      {savePending&&<div><button type="button" disabled={busy} onClick={()=>void commitSave()}>Retry same save</button><button type="button" disabled={busy} onClick={()=>void reopenSaved()}>Discard draft and reopen saved version</button></div>}
      {selected&&<><p>Revision {selected.source_version} · saved {new Date(selected.revised_at).toLocaleString()}</p>
        <button disabled={busy||savePending} onClick={()=>void exportSource()}>Export saved revision</button>
        {selected.source_version>1&&<button disabled={busy||savePending} onClick={()=>void open(selected.spark_key,selected.source_version-1)}>Open previous revision</button>}
      </>}
    </>}
  </section>
}
