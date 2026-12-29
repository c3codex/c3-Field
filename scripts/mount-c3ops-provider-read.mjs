import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const sha=s=>createHash("sha256").update(s,"utf8").digest("hex");
// Review-only append-only exact Worker assembly mount. The archived serving
// artifact, not standalone functions/api, is the runtime. Reject drift.
export function mountProviderRead(worker,source,expectedWorkerSha,expectedSourceSha){
 assert.equal(sha(worker),expectedWorkerSha,"held shared Worker preimage");
 assert.equal(sha(source),expectedSourceSha,"held Pages read module preimage");
 assert.equal(worker.split('async function recognizeOperatorRead(request, env22) {').length,2);
 assert.equal(worker.split('async function readC3OpsOperatorAuthority(read102, environmentKey = K.env, actor =').length,2);
 assert.equal(worker.split('function createRegistryReader(env22) {').length,2);
 assert.equal(worker.split('worker_entry_default as default').length,2);
 assert.equal(worker.split('var init_manifest = __esm({').length,2);
 assert.equal(worker.split('    init_recognition();').length>1,true);
 assert.equal(worker.split('const actor = await recognizeOperatorRead(request, env22);').length,2);
 assert.ok(!worker.includes('/api/c3ops/provider-read'),"new exact route only");
 assert.equal(source.split('export function createPagesProviderForwarder').length,2);
 const code=source.replace('export function createPagesProviderForwarder','function createPagesProviderForwarder');
 assert.ok(!/^\s*(?:import|export)\s/m.test(code));
 // Same existing compiled recognition and authority helpers used by manifest.
 // Append only: every prior byte and routing behavior preserved.
 return worker+'\n;{\n'+code+'\n'+
 'const handle=createPagesProviderForwarder({recognizeOperatorRead,readC3OpsOperatorAuthority,createRegistryReader});\n'+
 'const prior=worker_entry_default.fetch;worker_entry_default.fetch=function(request,env,context){const url=new URL(request.url);\n'+
 'if(url.origin==="https://c3ops.c3field.online"&&url.pathname==="/api/c3ops/provider-read"){\n'+
 'if(env.C3OPS_PROVIDER_READ_ROUTE_ENABLED!=="true")return deny("provider_connection_not_enabled");\n'+
 'init_manifest();return handle(request,env);}\n'+
 'return Reflect.apply(prior,this,[request,env,context]);};\n}\n';
}
