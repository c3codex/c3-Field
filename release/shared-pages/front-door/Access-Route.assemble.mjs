import {createHash} from "node:crypto";
const sha=s=>createHash("sha256").update(s,"utf8").digest("hex");
const BASE_AUTH_SHA="4e0a7ebabc4dfedbf0dd1c04d6d5ac8a46ff06f250e2bff2fb3a9682be07be6f";
export function accessDocumentPath(path,phase,recognized){
 if(!["/","/access","/my-environment","/account/recovery"].includes(path))return null;
 if(phase==="recognized"&&recognized===true)return "/my-environment";
 if(path==="/account/recovery"||phase==="recovery")return null;
 if(["signed_out","eligible","held","admission_uncertain"].includes(phase))return "/access";
 return null;
}
const once=(s,from,to)=>{if(s.split(from).length!==2)throw Error("access_patch_preimage_unresolved");return s.replace(from,to)};
export function prepareAccessRoute(worker,auth){
 if(sha(auth)!==BASE_AUTH_SHA)throw Error("access_auth_asset_preimage_unresolved");
 const marker='t(r.phase==="recognized"?r.context:null)},[r,t])';
 const oldCallback='h=(0,Ye.useCallback)(f=>{f&&new URLSearchParams(location.hash.slice(1)).has("claim")&&history.replaceState(null,"",location.pathname+location.search),f&&(l.current=!1),n(f)},[])';
 const helper="const __c3AccessDocumentPath="+accessDocumentPath.toString()+";";
 let asset=once(auth,marker,'t(r.phase==="recognized"?r.context:null,r.phase)},[r,t])');
 asset=once(asset,"function rp(){",helper+"function rp(){");
 asset=once(asset,oldCallback,'h=(0,Ye.useCallback)((f,phase)=>{f&&new URLSearchParams(location.hash.slice(1)).has("claim")&&history.replaceState(null,"",location.pathname+location.search);const path=__c3AccessDocumentPath(location.pathname,phase,!!f);if(path&&path!==location.pathname)history.replaceState(null,"",path+location.search+location.hash);f&&(l.current=!1),n(f)},[])');
 const assetSha=sha(asset),name="assets/current-state-auth."+assetSha.slice(0,16)+".js";
 const start=worker.indexOf('var worker_entry_default = { async fetch(request, env3, context3) {');
 const end=worker.indexOf('\nexport {\n  worker_entry_default as default\n};',start);
 if(start<0||end<0)throw Error("registered_worker_entry_preimage_unresolved");
 let entry=worker.slice(start,end), before=entry;
 if(sha(before)!=="889007b555c0fd56972536c5cedc9251da1c560fe999dacba364fe835d74b2e3")throw Error("registered_worker_entry_preimage_unresolved");
 entry=once(entry,'["/", "/my-environment", "/account/recovery"].includes(u.pathname)','["/", "/access", "/my-environment", "/account/recovery"].includes(u.pathname)');
 entry=once(entry,'if (u.pathname === "/api/my-environment-access-link" && ["GET", "HEAD"].includes(request.method)) return Response.redirect("https://my.c3field.online/my-environment", 303);','if (u.pathname === "/api/my-environment-access-link" && ["GET", "HEAD"].includes(request.method)) return Response.redirect("https://my.c3field.online/access", 303);');
 entry=once(entry,'/assets/current-state-auth.4e0a7ebabc4dfedb.js','/'+name);
 return {worker:worker.slice(0,start)+entry+worker.slice(end),asset,name,assetSha,entryBeforeSha:sha(before),entryAfterSha:sha(entry),retainedAuthSha:BASE_AUTH_SHA};
}
