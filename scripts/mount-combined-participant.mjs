import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex')
export function mountCombinedParticipant(worker,root,out){
 assert.equal(sha(worker),'09f7f073dee9d90c42217b7d2d1a45d3fc35baac69242d0170ff6d3eee04850b','exact Welcome preimage required')
 const base=path.join(root,'release/shared-pages/byoa-owner')
 const addon=fs.readFileSync(path.join(base,'addon.js')),wrapper=fs.readFileSync(path.join(base,'route-wrapper.js'))
 assert.equal(sha(addon),'9c2f91ffa8d983c51898e15655ab765ede2a7d520106151785b54b1add03d69a')
 assert.equal(sha(wrapper),'b6b0c4135de5541143610ff19c1ed5df0afc7ac708c593ae93b8d79b5ce16a29')
 let retired=fs.readFileSync(path.join(root,'functions/api/c3-field-profile-cards.ts'),'utf8').replaceAll('\r\n','\n')
 const marker='export const onRequest: PagesFunction ='
 assert.equal(retired.split(marker).length,2)
 retired=retired.replace(marker,'const c1RetiredProfileCards =')
 const mount='\n;{\n'+retired+'\nconst prior=worker_entry_default.fetch;worker_entry_default.fetch=function(request,env,context){if(new URL(request.url).pathname==="/api/c3-field-profile-cards")return c1RetiredProfileCards();return Reflect.apply(prior,this,[request,env,context]);};\n}\n'
 const final=Buffer.concat([Buffer.from(worker),Buffer.from('\n'),addon,Buffer.from('\n'),wrapper,Buffer.from(mount)])
 assert.equal(sha(final),'4e4b8b9840962b88c19d2e0cf4072346571756c242c2a6527946242534f05c97','exact retained combined Worker required')
 const staticBytes=fs.readFileSync(path.join(root,'release/shared-pages/Retained-Static.json'))
 assert.equal(sha(staticBytes),'02f836d42fff4156ec8fee05821451fc6e5185c6a47f55cfbf748a877d8e70f5')
 for(const item of JSON.parse(staticBytes)){
  assert.ok(/^assets\/[A-Za-z0-9_.-]+\.js$/.test(item.path))
  const bytes=fs.readFileSync(path.join(root,'release/shared-pages/retained-static',item.path))
  assert.equal(bytes.length,item.bytes);assert.equal(sha(bytes),item.sha256)
  const target=path.join(out,item.path);fs.mkdirSync(path.dirname(target),{recursive:true})
  if(fs.existsSync(target)) assert.equal(sha(fs.readFileSync(target)),item.sha256)
  else fs.writeFileSync(target,bytes)
 }
 for(const name of ['byoa-owner-consent.html','byoa-owner-consent.mjs']) fs.copyFileSync(path.join(base,name),path.join(out,name))
 return final
}
