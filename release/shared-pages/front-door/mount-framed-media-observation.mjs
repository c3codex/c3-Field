import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const sha=x=>createHash("sha256").update(x).digest("hex");
// Apply only the reviewed observer module and exact receiving marker to the
// already-verified 123-member predecessor. No other Worker byte may change.
export function mountFramedMediaObservation(worker,root){
 assert.equal(sha(worker),"40fac3179223bca52eb1a2e5e8c555f8396c6c86e97107a9556cdfbf0261cbae");
 const read=p=>fs.readFileSync(path.join(root,p),"utf8");
 const old=read("functions/_lib/welcome-media/R2-Recovery-Observation.work.mjs");
 const next=read("release/shared-pages/front-door/Framed-Recovery-Observation.work.mjs");
 const pages=read("functions/_lib/welcome-media/Pages-Mount.mjs");
 assert.equal(sha(old),"6e9a37c987001d588d3f90c74bd5174f31c87a25a140ceb01e4b466ff27154a4");
 assert.equal(sha(next),"24f06049c38948dd9c7b8ba70dc3ea87227e71966d24c3945a9b72b6c4aab1cb");
 assert.equal(sha(pages),"55601bddd664c90d028fcc7d84c2f9c0e65d96857661688b8f80f8f35176ef8c");
 const priorClause="if(kind!=='observe'||req.headers.get('x-c3-recovery-observation')!=='head')return deny();";
 const revisedClause="if(kind!=='observe'||!['head','head-framed-v1'].includes(req.headers.get('x-c3-recovery-observation')))return deny();";
 const prior=old.replace(/^export /gm,""),revised=next.replace(/^export /gm,"");
 assert.equal(worker.split(prior).length,2);assert.equal(worker.split(priorClause).length,2);
 assert.equal(pages.split(priorClause).length,2);
 const result=worker.replace(prior,()=>revised).replace(priorClause,()=>revisedClause);
 assert.equal(sha(result),"0fe7a33dd8ded9af4967f1ba23cf608d95b542880ffd22d33edff2b68d292340");
 assert.equal(Buffer.byteLength(result),4545311);
 return result;
}
