import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex')
export function mountRoleOccupation(worker,root,out){
 assert.equal(sha(worker),'833b9efee11c193c92b5f3dbb665768ff625d87284c36333a20f6a23fc38ac1c','qualified joined provider Worker required')
 const source=fs.readFileSync(path.join(root,'functions/_lib/c3ops-role-occupation/Role-Occupation.Pages.mjs'),'utf8')
 assert.equal(sha(source),'3117cdea94191fae6b9f4fac1496cfe88ac005d324c61de325c11dacaf5a5340','qualified role receiver required')
 const retainedBytes=fs.readFileSync(path.join(root,'release/shared-pages/Role-Occupation-Retained-Static.json'))
 assert.equal(sha(retainedBytes),'1e93f63149ac247b4e29f66d7da39cc8a16a8ff5443a2694ae8ef7fa0ffb6fc2','qualified old frontend assets required')
 for(const item of JSON.parse(retainedBytes)){
  assert.ok(/^assets\/[A-Za-z0-9_.-]+\.js$/.test(item.path))
  const bytes=fs.readFileSync(path.join(root,'release/shared-pages/role-occupation-retained-static',item.path))
  assert.equal(bytes.length,item.bytes);assert.equal(sha(bytes),item.sha256)
  const target=path.join(out,item.path);fs.mkdirSync(path.dirname(target),{recursive:true})
  if(fs.existsSync(target))assert.equal(sha(fs.readFileSync(target)),item.sha256)
  else fs.writeFileSync(target,bytes)
 }
 const marker=/\nexport \{\s*handleOccupation,\s*onRequest\s*\};\s*$/
 assert.ok(marker.test(source),'exact standalone receiver exports')
 const code=source.replace(marker,'')
 assert.ok(!/^\s*(?:import|export)\s/m.test(code))
 return worker+'\n;{\n'+code+'\nconst prior=worker_entry_default.fetch;worker_entry_default.fetch=function(request,env,context){const url=new URL(request.url);if(url.origin==="https://c3ops.c3field.online"&&url.pathname==="/api/c3ops/role-occupation")return handleOccupation(request,env);return Reflect.apply(prior,this,[request,env,context]);};\n}\n'
}
