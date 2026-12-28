import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

// Mount exact reviewed modules into the frozen shared Worker, without duplicate authority.
export function mountWelcomeMediaTransport(worker, root) {
 const src=n=>fs.readFileSync(path.join(root,'functions/_lib/welcome-media',n),'utf8')
 const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique mount marker: '+a.slice(0,100));return s.replace(a,()=>b)}
 const modules=[
  ['create','R2-create-only.work.mjs',{},['validateR2Authority','observeR2Committed','createOnlyR2']],
  ['observer','R2-observer-bridge.work.mjs',{'R2-create-only.work.mjs':'create'},['makeProviderObservationHandler','makeRemoteObservationBucket']],
  ['native','R2-Native-Transport.work.mjs',{'R2-create-only.work.mjs':'create','R2-observer-bridge.work.mjs':'observer'},['makeR2NativeRpc','makeR2NativeObservationRoute','makeR2NativeSignerRoute','makeR2NativeUploadRoute']],
  ['recovery','R2-Recovery-Observation.work.mjs',{},['makeRecoveryStateBridge','makeRecoveryStateSigner']],
  ['pages','Pages-Mount.mjs',{'R2-Native-Transport.work.mjs':'native','R2-Recovery-Observation.work.mjs':'recovery'},['EXPECTED_REGISTRY','WELCOME_ORIGIN','SIGNER','MAX_MEDIA_BYTES','makePagesMount']],
  ['read','Welcome-Read-Scope.mjs',{},['isWelcomeTypedScope','serveWelcomeTypedMedia']]
 ]
 const code=modules.map(([id,name,imports,exports])=>{
  let s=src(name);const used=[]
  s=s.replace(/^import (\{[^\n]+\}) from '\.\/([^']+)';\s*$/gm,(_,binding,from)=>{
   assert.ok(imports[from],'unexpected module import: '+from);used.push(from)
   return 'const '+binding+'='+imports[from]+';'
  })
  assert.deepEqual(used.sort(),Object.keys(imports).sort())
  const names=[...s.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map(m=>m[1])
  assert.deepEqual(names.sort(),[...exports].sort())
  s=s.replace(/^export /gm,'')
  assert.ok(!/^\s*(?:import|export)\s/m.test(s))
  return 'const '+id+'=(()=>{\n'+s+'\nreturn {'+exports.join(',')+'};\n})();'
 }).join('\n')
 const cols='asset_key,owning_system_key,standing,mime_type,byte_size,content_hash,hash_algorithm,authoritative_custody_provider,authoritative_custody_identifier,authoritative_custody_location,public_retrieval_standing,current_free_binding'
 assert.equal(worker.split(cols).length,4,'three preserved FREE asset selectors')
 worker=worker.replaceAll(cols,cols.replace('standing,mime_type','standing,free_eligibility,mime_type'))
 for(const [reader,range] of [['readAsset','parseByteRange'],['readAsset2','parseByteRange2']]){
  const marker='        const asset = await '+reader+'(env22, assetKey);'
  worker=once(worker,marker,marker+'\n        if (__c3WelcomeMedia.isWelcomeTypedScope(request,asset)) return __c3WelcomeMedia.serveWelcomeTypedMedia({request,asset,env:env22,parseRange:'+range+'});')
 }
 // Existing Welcome dispatcher checks the legacy chapter projection before reading any asset.
 // Resolve the same ordinary asset row once, before that legacy presentation-specific gate.
 // Registered glyphs may be represented only in the existing glyph reader; keep that branch.
 worker=once(worker,'  async function readAsset(env, assetKey) {','  async function readAsset(env, assetKey, allowMissing = false) {')
 const missing='    if (rows.length !== 1) throw new FreeMediaError("asset_unavailable", 404);\n    return rows[0];'
 worker=once(worker,missing,'    if (allowMissing && rows.length === 0) return null;\n'+missing)
 const projection='      const projection = isWelcome ? await resolveWelcomeProjection(env) : null;'
 worker=once(worker,projection,
 '      const ordinaryWelcomeAsset = isWelcome ? await readAsset(env, assetKey, true) : null;\n'+
 '      if (ordinaryWelcomeAsset && __c3WelcomeMedia.isWelcomeTypedScope(request,ordinaryWelcomeAsset)) {\n'+
 '        const typedRequest=request.method === "HEAD" ? new Request(request,{method:"GET"}) : request;\n'+
 '        return __c3WelcomeMedia.serveWelcomeTypedMedia({request:typedRequest,asset:ordinaryWelcomeAsset,env,parseRange:parseByteRange});\n'+
 '      }\n'+projection)
 const asset='      const asset = publicGlyph ? await readPublicWebpacGlyph(env, projection, publicGlyph, readRows) : await readAsset(env, assetKey);'
 worker=once(worker,asset,
 '      const asset = publicGlyph ? await readPublicWebpacGlyph(env, projection, publicGlyph, readRows) : isWelcome ? ordinaryWelcomeAsset : await readAsset(env, assetKey);\n'+
 '      if (!asset) throw new FreeMediaError("asset_unavailable",404);\n'+
 '      if (__c3WelcomeMedia.isWelcomeTypedScope(request,asset)) return __c3WelcomeMedia.serveWelcomeTypedMedia({request,asset,env,parseRange:parseByteRange});')
 // The complete immutable Worker is the actual serving artifact; add only the two exact routes.
 return 'const __c3WelcomeMedia=(()=>{\n'+code+'\nreturn {...pages,...read};\n})();\n'+worker+'\n;{\n'+
 'const upload=__c3WelcomeMedia.makePagesMount("upload"),observe=__c3WelcomeMedia.makePagesMount("observe");\n'+
 'const prior=worker_entry_default.fetch;worker_entry_default.fetch=function(request,env,context){const p=new URL(request.url).pathname;\n'+
 'if(p==="/api/welcome-media-upload")return upload({request,env});\nif(p==="/api/welcome-media-observe")return observe({request,env});\n'+
 'return Reflect.apply(prior,this,[request,env,context]);};\n}\n'
}
