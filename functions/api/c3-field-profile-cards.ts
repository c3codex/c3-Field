import type {FieldWebPacEnv} from '../_lib/c3-field-webpac'
import {profileCardPage} from '../_lib/profile-cards'

// A stable locator only. Existing FREE resolves the effective registered snapshot,
// source, owner boundaries and contract; adding profiles needs no runtime edit.
export const profileCardLocator={p_free_call:'c3_public_webpac_encounter',p_selector_type:'encounter',p_selector_value:'c1_profile_card_directory'} as const
export const onRequestGet:PagesFunction<FieldWebPacEnv>=async({request,env})=>{
 const url=new URL(request.url),after=url.searchParams.get('after')||''
 const answer=(body:unknown,status=200)=>{const response=new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8'}});response.headers.set('cache-control','no-store');response.headers.set('referrer-policy','no-referrer');return response}
 if(!['c3field.online','www.c3field.online'].includes(url.hostname))return answer({standing:'DNR'},404)
 if([...url.searchParams.keys()].some(k=>k!=='after')||url.searchParams.getAll('after').length>1||(after!==''&&!/^profile_[a-f0-9]{64}$/.test(after)))return answer({standing:'DNR',reason:'bounded_profile_page_required'},400)
 try{
  if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return answer({standing:'HLD'},503)
  const response=await fetch(env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/read_registered_profile_cards_v1',{
   method:'POST',headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'content-type':'application/json'},
   body:JSON.stringify({...profileCardLocator,p_after:after,p_limit:25}),redirect:'error',signal:AbortSignal.timeout(12000)
  })
  if(!response.ok)return answer({standing:'HLD',reason:'profile_resolution_unavailable'},503)
  const text=await response.text();if(new TextEncoder().encode(text).length>5000000)return answer({standing:'HLD'},503)
  const page=profileCardPage(JSON.parse(text))
  if(!page)return answer({standing:'HLD',reason:'qualified_profile_cards_required'},409)
  return answer({standing:'ACT',contract:'universal_profile_card_v1',...page,C2_authorized:false,authority_created:false})
 }catch{return answer({standing:'HLD',reason:'profile_resolution_unavailable'},503)}
}
export const onRequest:PagesFunction=async()=>new Response(null,{status:405,headers:{allow:'GET','cache-control':'no-store'}})
