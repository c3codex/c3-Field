;{
 const predecessorFetch=worker_entry_default.fetch;
 worker_entry_default.fetch=async function(request,env,context){
  const url=new URL(request.url);
  if(url.origin!=='https://my.c3field.online')return Reflect.apply(predecessorFetch,this,[request,env,context]);
  if(url.pathname==='/byoa-owner-consent.mjs'){
   if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
   const response=await env.ASSETS.fetch(new Request(new URL('/byoa-owner-consent.mjs',url),{method:request.method}));
   return new Response(response.body,{status:response.status,headers:{'content-type':'text/javascript; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
  }
  const metadata=['/.well-known/oauth-authorization-server','/.well-known/oauth-authorization-server/api/byoa','/.well-known/oauth-protected-resource','/.well-known/oauth-protected-resource/api/byoa/mcp'];
  if(!url.pathname.startsWith('/api/byoa/')&&!metadata.includes(url.pathname))return Reflect.apply(predecessorFetch,this,[request,env,context]);
  if(url.pathname==='/api/byoa/owner-consent')return OwnerMcpRelease.handleOwnerWeb(request,env,{adapter:{installed:false},peerIp:request.headers.get('cf-connecting-ip')});
  try{
   return await clientsFor(env,async get=>{
    const client=get('personal');
    const adapter=OwnerMcpRelease.nativeOwnerMcpAdapter({query:(sql,args)=>client.query(sql,args)});
    return OwnerMcpRelease.handleOwnerWeb(request,env,{adapter,peerIp:request.headers.get('cf-connecting-ip')});
   });
  }catch{return Response.json({standing:'DNR',reason:'owner_mcp_unavailable'},{status:503,headers:{'cache-control':'private, no-store'}})}
 };
}
