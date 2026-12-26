// The public receiver has no owner/session/service credential. The only request
// is the bounded registered projection. Fail closed if public config is absent.
export function publicCredential(key){
 if(typeof key!=='string'||key.length>4096)return false
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true
 try{const parts=key.split('.');if(parts.length!==3)return false
 const b=parts[1].replace(/-/g,'+').replace(/_/g,'/')
 return JSON.parse(atob(b)).role==='anon'
 }catch{return false}
}
export async function readPublicCardPage(after,signal,config=import.meta.env,fetcher=fetch){
 const base=config?.VITE_SUPABASE_URL,key=config?.VITE_SUPABASE_ANON_KEY
 if(!publicCredential(key)||typeof base!=='string')throw Error('public_projection_configuration_required')
 const url=new URL(base)
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('public_projection_origin_required')
 if(after!==null&&after!==''&&!/^profile_[a-f0-9]{64}$/.test(after))throw Error('bounded_profile_page_required')
 const headers={apikey:key,'Content-Type':'application/json'}
 if(!key.startsWith('sb_publishable_'))headers.authorization='Bearer '+key
 return fetcher(new URL('/rest/v1/rpc/read_registered_profile_cards_v1',url),{method:'POST',headers,body:JSON.stringify({
 p_free_call:'c3_public_webpac_encounter',p_selector_type:'encounter',p_selector_value:'c1_profile_card_directory',p_after:after||'',p_limit:25
 }),signal,cache:'no-store',credentials:'omit',redirect:'error'})
}
