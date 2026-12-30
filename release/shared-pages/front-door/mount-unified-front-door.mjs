import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {prepareAccessRoute} from "./Access-Route.assemble.mjs";
const sha=x=>createHash("sha256").update(x).digest("hex");
const oldWorkerSha="7ffb55d8e7008cf84ea04cf4aeecfc15b3fdee59c7d867a219f2a92512d617f9";
const charterSha="4b46d1a32156284d0c7e53142e597f5718fa5f3d4446015312dfdb2d7e463c64",twentySha="d97d9e94e69abfed8cf0f793024911f539d0390946391c8c845122b44a8ffa4d",pdfSha="2c026896f9c2354572cd190ab6d133644c325df492394962ae028d7b4a7962e0";
function sourceBytes(worker,marker,expected){
 const start=worker.indexOf(marker);assert.ok(start>=0);const match=worker.slice(start).match(/"body": ("(?:[^"\\]|\\.)*")/);assert.ok(match);const raw=JSON.parse(match[1]);assert.equal(sha(raw),expected);return raw;
}
export function extractRegisteredResources(worker){
 assert.equal(sha(worker),oldWorkerSha,"exact previous qualified joined worker required");
 const charter=sourceBytes(worker,'"/charter-of-coherence": {',charterSha),twenty=sourceBytes(worker,'"/the-21-of-coherence": {',twentySha);
 const found=[...worker.matchAll(/"pdf": "([A-Za-z0-9+/=]+)"/g)];assert.equal(found.length,1);assert.equal(sha(Buffer.from(found[0][1],"base64")),pdfSha);
 return {"/charter-of-coherence/read":{source_object_key:"charter-of-coherence.v1.0.md",title:"The Charter of Coherence",text:charter},"/charter-of-coherence/v1.0.pdf":{source_object_key:"charter-of-coherence.v1.0.pdf",base64:found[0][1]},"/the-21-of-coherence":{source_object_key:"the-21-of-coherence.v3.md",title:"The 21 of Coherence",text:twenty}};
}
export function mountUnifiedFrontDoor(worker,root,out){
 assert.equal(sha(worker),oldWorkerSha,"preserve exact prior native provider, role, C1, and BYOA boundaries");
 const read=name=>fs.readFileSync(path.join(root,name),"utf8"),css=read("welcome.css"),share=read("share.js");
 assert.equal(sha(css),"b2dfc75c2d76bb9c6cd0ffe8592d1c5c16bc04316edc86552a3bd9ae3f0499ac");
 assert.equal(sha(share),"bdb1eccf4c0405f74607277d61e1564244af64cc08e46bdda54c4347bc3d43cd");
 assert.ok(!/<\/script/i.test(share)&&!/<\/style/i.test(css));
 const resources=extractRegisteredResources(worker),auth=fs.readFileSync(path.join(out,"assets/current-state-auth.4e0a7ebabc4dfedb.js"),"utf8");
 const access=prepareAccessRoute(worker,auth);
 const target=path.join(out,access.name);assert.ok(!fs.existsSync(target)||sha(fs.readFileSync(target))===access.assetSha,"successor auth path collision");
 fs.writeFileSync(target,access.asset);
 const selector=read("Public-Encounter-Selector.mjs").replace(/^export /gm,""),render=read("Public-Encounter-Render.mjs").replace(/^export /gm,"");
 assert.ok(!/^\s*(?:import|export)\s/m.test(selector+"\n"+render));
 const block="\n;{\n"+selector+"\n"+render+"\nconst __frontDoor=createPublicEncounterDispatch({resourceBytes:"+JSON.stringify(resources)+",approvedWelcomeCss:"+JSON.stringify(css)+",approvedShareScript:"+JSON.stringify(share)+",select:selectPublicEncounter,qualify:qualifiedPublicReturn});\nconst __prior=worker_entry_default.fetch;worker_entry_default.fetch=async function(request,env,context){const hit=await __frontDoor(request,env);return hit||Reflect.apply(__prior,this,[request,env,context]);};\n}\n";
 const final=access.worker+block;
 return {worker:final,workerSha:sha(final),workerBytes:Buffer.byteLength(final),authFile:access.name,authSha:access.assetSha,authBytes:Buffer.byteLength(access.asset),baseWorkerSha:oldWorkerSha,accessEntryBefore:access.entryBeforeSha,accessEntryAfter:access.entryAfterSha};
}
