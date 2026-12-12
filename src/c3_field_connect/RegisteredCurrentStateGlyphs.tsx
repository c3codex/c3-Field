import {useEffect,useState} from 'react';
import {validateLayout,type Layout,type Point,type QualifiedComposition} from '../../functions/_lib/environmental-composition';
import './registered-current-state-glyphs.css';

type Props={
 composition:QualifiedComposition;
 layout:Layout;
 // These ports must be bound to the existing authenticated native gateway.
 // An image, position or client callback never supplies effect authority.
 onOverlay:(overlay:string)=>void;
 onInvoke:(memberKey:string)=>Promise<void>;
 onSaveLayout?: (request:Layout)=>Promise<Layout>;
 mediaUrls?:Record<string,string>;
};

export function RegisteredCurrentStateGlyphs({composition,layout,onOverlay,onInvoke,onSaveLayout,mediaUrls}:Props){
 const [arranging,setArranging]=useState(false),[selected,setSelected]=useState('');
 const [saved,setSaved]=useState(layout),[placements,setPlacements]=useState(layout.placements);
 const [status,setStatus]=useState<'idle'|'saving'|'uncertain'>('idle'),[notice,setNotice]=useState('');
 const [invoking,setInvoking]=useState(false);
 useEffect(()=>{setSaved(layout);setPlacements(layout.placements);setArranging(false);setSelected('');setStatus('idle');},[composition.registration_sha256,layout]);
 if(composition.surface!=='current_state')return null;
 const available=composition.glyphs.filter(g=>g.standing==='ACT'&&g.placeable);
 const member=available.find(g=>g.key===selected);
 const position=(key:string,initial:Point)=>placements[key]||initial;
 const move=(key:string,next:Point)=>{
  if(!arranging||status!=='idle'||!available.some(g=>g.key===key))return;
  setPlacements(p=>({...p,[key]:{x:Math.max(0,Math.min(1,next.x)),y:Math.max(0,Math.min(1,next.y))}}));
 };
 const invoke=async(key:string)=>{
  const g=available.find(v=>v.key===key);if(!g||invoking)return;
  if(arranging){setSelected(key);return;}
  if(g.kind==='overlay'){onOverlay(g.overlay!);return;}
  setInvoking(true);setNotice('Resolving the registered encounter…');
  try{await onInvoke(g.key);setNotice('');}catch{setNotice('The registered encounter could not be resolved.');}
  finally{setInvoking(false);}
 };
 const save=async()=>{
  if(!onSaveLayout||!arranging||status!=='idle')return;
  try{validateLayout({revision:saved.revision,placements},composition,saved.revision);}catch{setNotice('The arrangement needs a fresh registered composition.');return;}
  setStatus('saving');
  try{
   const confirmed=await onSaveLayout({revision:saved.revision,placements});
   if(confirmed.revision!==saved.revision+1)throw Error('authoritative_layout_revision_required');
   validateLayout(confirmed,composition,confirmed.revision);
   setSaved(confirmed);setPlacements(confirmed.placements);setArranging(false);setStatus('idle');setNotice('Your arrangement is saved.');
  }catch{setStatus('uncertain');setNotice('The save response is uncertain. Reload to read the recorded arrangement before trying again.');}
 };
 return <section className="c3-registered-current-state" aria-label="Current State glyph environment">
  {onSaveLayout&&<div className="c3-arrange-controls">
   <button type="button" disabled={status!=='idle'} onClick={()=>{setArranging(v=>!v);setPlacements(saved.placements);setNotice('');}}>{arranging?'Cancel arrangement':'Arrange my environment'}</button>
   {arranging&&<><button type="button" disabled={status!=='idle'} onClick={()=>setPlacements({})}>Reset to registered defaults</button><button type="button" disabled={status!=='idle'} onClick={()=>void save()}>Save arrangement</button></>}
  </div>}
  <div className="c3-glyph-landscape" style={{backgroundImage:`url("${mediaUrls?mediaUrls[composition.backdrop.asset_key]:composition.backdrop.runtime_uri}")`}}>
   {composition.glyphs.map(g=>{
    const p=position(g.key,g.position),enabled=g.standing==='ACT'&&g.placeable;
    return <button key={g.key} type="button" className="c3-environment-glyph" style={{left:`clamp(3rem, ${p.x*100}%, calc(100% - 3rem))`,top:`clamp(3rem, ${p.y*100}%, calc(100% - 3rem))`}}
     disabled={!enabled||invoking||status!=='idle'} aria-label={g.label} aria-pressed={arranging?selected===g.key:undefined}
     onClick={()=>void invoke(g.key)} onKeyDown={event=>{
      if(!arranging||!enabled||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
      event.preventDefault();setSelected(g.key);
      const step=event.shiftKey ? 0.05 : 0.01;
      move(g.key,{x:p.x+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),y:p.y+(event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0)});
     }}>
     <img src={mediaUrls?mediaUrls[g.media.asset_key]:g.media.runtime_uri} width={g.media.width} height={g.media.height} alt="" draggable={false}/>
     <span>{g.label}</span>{!enabled&&<small>{g.standing}</small>}
    </button>;
   })}
  </div>
  {arranging&&<fieldset className="c3-placement-editor" disabled={status!=='idle'}>
   <legend>Position without dragging</legend>
   <label>Glyph<select value={selected} onChange={event=>setSelected(event.target.value)}><option value="">Choose a glyph</option>{available.map(g=><option key={g.key} value={g.key}>{g.label}</option>)}</select></label>
   {member&&(['x','y'] as const).map(axis=><label key={axis}>{axis==='x'?'Across':'Down'}<input type="range" min="0" max="100" step="1" value={Math.round(position(member.key,member.position)[axis]*100)} onChange={event=>move(member.key,{...position(member.key,member.position),[axis]:Number(event.target.value)/100})}/></label>)}
   <p>Use the controls, or focus a glyph and use the arrow keys. Shift moves farther.</p>
  </fieldset>}
  <p role="status">{notice}</p>
  <a className="c3-persistent-current-return" href={composition.return_current_state}>Return to Current State</a>
  {/* Existing RegisteredFooter stays mounted by CurrentStateAuthMount. */}
 </section>;
}
