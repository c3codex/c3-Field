// Durable owner presentation uses the existing native append-only decision
// passage. A position or backdrop choice grants no PAC or execution authority.
export function createNativeLayoutController({webpacKey,designHash,request=fetch,nonce=()=>crypto.randomUUID()}={}){
 let pending=null;
 const normalize=v=>{
  const l=v?.layout;
  if(v?.standing!=='ACT'||v.authority_created!==false||v.CURRENT_accrued!==false||!l||l.webpac_key!==webpacKey||l.design_registration_sha256!==designHash||!Number.isSafeInteger(l.revision)||l.revision<0||!l.placements||typeof l.placements!=='object'||Array.isArray(l.placements)||typeof l.backdrop_asset_key!=='string')throw Error('exact_native_layout_required');
  return {revision:l.revision,placements:l.placements,backdrop_asset_key:l.backdrop_asset_key};
 };
 async function call(body){const response=await request('/api/my-environment-encounter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),v=await response.json();if(!response.ok)throw Error('native_layout_not_resolved');return v;}
 async function load(){const v=await call({operation:'layout',payload:{action:'read'}});return {layout:normalize(v),selectionStanding:v.layout.selection_standing};}
 async function commit(){if(!pending)throw Error('pending_layout_required');const v=await call(pending),confirmed=normalize(v);if(confirmed.revision!==pending.payload.revision+1)throw Error('layout_successor_changed');const post=await load();if(JSON.stringify(post.layout)!==JSON.stringify(confirmed))throw Error('layout_postread_changed');pending=null;return confirmed;}
 return {load,async reopen(){const value=await load();pending=null;return value;},snapshot:()=>pending&&structuredClone(pending),
  save(layout){if(!pending)pending={operation:'layout',request_id:nonce(),payload:{action:'save',revision:layout.revision,placements:structuredClone(layout.placements),backdrop_asset_key:layout.backdrop_asset_key,webpac_key:webpacKey,design_registration_sha256:designHash}};return commit();},retry:commit
 };
}
