import {createClient} from '@supabase/supabase-js';
export function createCurrentStateBrowserClient(publicKey,{storage}={}){
 // Only existing public project configuration enters the browser.
 if(typeof publicKey!=='string'||publicKey.startsWith('sb_secret_'))throw new Error('public_provider_configuration_required');
 if(!publicKey.startsWith('sb_publishable_')){
  try{const segment=publicKey.split('.')[1];const payload=JSON.parse(atob(segment.replaceAll('-','+').replaceAll('_','/')));
   if(payload.role!=='anon')throw new Error('public_key_required');
  }catch{throw new Error('public_provider_configuration_required');}
 }
 return createClient('https://zfihrspxvennjzazxcbj.supabase.co',publicKey,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',...(storage?{storage}:{})}
 });
}
