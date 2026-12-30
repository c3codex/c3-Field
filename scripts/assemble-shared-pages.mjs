import {mountReceiptReconciliation} from '../release/shared-pages/receipt-reconciliation/mount-receipt-reconciliation.mjs'
import {mountFramedMediaObservation} from "../release/shared-pages/front-door/mount-framed-media-observation.mjs"
import {sealJoinedRelease} from './seal-joined-release.mjs'
import {mountUnifiedFrontDoor} from '../release/shared-pages/front-door/mount-unified-front-door.mjs'
import {mountRoleOccupation} from './mount-c3ops-role-occupation.mjs'
import {mountCombinedParticipant} from './mount-combined-participant.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mountWelcomeMediaTransport} from './mount-welcome-media-transport.mjs'
import {mountProviderRead} from './mount-c3ops-provider-read.mjs'

// Preserve the independently reviewed complete shared Worker and static members.
// Vite supplies the changed signup frontend; it must not replace shared APIs.
const root=process.cwd(),out=path.resolve(process.argv[2]||'dist')
const custody=path.join(root,'release/shared-pages')
const sha=b=>createHash('sha256').update(b).digest('hex')
const sourceManifest=JSON.parse(fs.readFileSync(path.join(custody,'Combined-Pages-Manifest.json'),'utf8'))
assert.equal(sha(fs.readFileSync(path.join(custody,'Combined-Pages-Manifest.json'))),'b691d5ebd2f94c12c800c1bb42877a641cf89002e62e67b0a6ccfcc4792fc871')
const baseWorker=execFileSync('python3',['-c',String.raw`
import sys,pathlib,json,hashlib,zipfile,io
root,out=map(pathlib.Path,sys.argv[1:]);parts=json.loads((root/'Archive-Parts.json').read_text());manifest=json.loads((root/'Combined-Pages-Manifest.json').read_text());buf=bytearray()
sha=lambda b:hashlib.sha256(b).hexdigest()
for i,r in enumerate(parts['parts'],1):
 b=(root/'archive-parts'/r['name']).read_bytes();assert r['part']==i and sha(b)==r['sha256'] and len(b)==r['bytes'];buf.extend(b)
assert sha(buf)==manifest['archive']['sha256'] and len(buf)==manifest['archive']['bytes']
with zipfile.ZipFile(io.BytesIO(buf)) as z:
 assert z.namelist()==[r['path'] for r in manifest['files']] and z.testzip() is None
 for r in manifest['files']:
  n=r['path'];p=pathlib.PurePosixPath(n);assert not p.is_absolute() and '..' not in p.parts
  b=z.read(n);assert sha(b)==r['sha256'] and len(b)==r['bytes']
  if n=='_worker.js':sys.stdout.buffer.write(b)
  elif n!='index.html':
   target=out/n;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b)
`,custody,out],{maxBuffer:8*1024*1024})
assert.equal(sha(baseWorker),'7ec0c7687b0c645488ca9ec66399431eb60053bdcc89a17963eec5815e2a6625')
let worker=baseWorker.toString('utf8')
const begin=worker.indexOf('// functions/_lib/welcome.ts'),end=worker.indexOf('// functions/_lib/env-session.ts',begin)
assert.ok(begin>=0&&end>begin)
let welcome=worker.slice(begin,end)
function once(s,a,b){assert.equal(s.split(a).length,2,'unique source marker: '+a.slice(0,70));return s.replace(a,()=>b)}
const publicGlyph=fs.readFileSync(path.join(root,'functions/_lib/public-webpac-glyph.mjs'),'utf8').replace(/^export /gm,'')
welcome=once(welcome,'  function welcomeActionResources(landing, chapters) {',publicGlyph+'\n  function welcomeActionResources(landing, chapters) {')
welcome=once(welcome,'    for (const chapter of chapters) for (const action of Array.isArray(chapter.actions) ? chapter.actions.map(row) : []) {',
 '    const groups=[...chapters,{id:"$navigation",actions:landing.navigation},{id:"$highlights",actions:landing.highlights}];\n    for (const chapter of groups) for (const action of Array.isArray(chapter.actions) ? chapter.actions.map(row) : []) {')
welcome=once(welcome,'        chapters.filter(c => c.id === chapter.id).length !== 1 ||','        groups.filter(c => c.id === chapter.id).length !== 1 ||')
assert.equal(welcome.split('links(landing.navigation)').length,3)
welcome=welcome.replaceAll('links(landing.navigation)','links(landing.navigation, glyphs.filter(g => g.chapter_id === "$navigation"))')
welcome=once(welcome,'links(highlights)','links(highlights, glyphs.filter(g => g.chapter_id === "$highlights"))')
welcome=once(welcome,'pac_key: "eq." + webKey, member_role: "eq.media", standing: "eq.active", release_scope: "eq.registered"','pac_key: "eq." + webKey, standing: "eq.active", release_scope: "eq.registered"')
welcome=once(welcome,'m.member_kind === "media" && m.member_role === "media" && m.source_object_key === g.asset_key','isRegisteredGlyphMember(m) && m.source_object_key === g.asset_key')
welcome=once(welcome,'!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(text(x.object_version))','!(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(text(x.object_version)) || x.object_version === "sha256:" + x.sha256)')
worker=worker.slice(0,begin)+welcome+worker.slice(end)
worker=once(worker,'      const asset = await readAsset(env, assetKey);','      const publicGlyph = isWelcome ? welcomeGlyphForAsset(projection, assetKey) : null;\n      const asset = publicGlyph ? await readPublicWebpacGlyph(env, projection, publicGlyph, readRows) : await readAsset(env, assetKey);')
worker=once(worker,'      const asset = publicGlyph ? await readPublicWebpacGlyph(env, projection, publicGlyph, readRows) : await readAsset(env, assetKey);\n      if (asset.standing !== "operator_approved_webpac_reference" && asset.standing !== "operator_approved_default_environment_visual")','      const asset = publicGlyph ? await readPublicWebpacGlyph(env, projection, publicGlyph, readRows) : await readAsset(env, assetKey);\n      if (!(publicGlyph && asset.standing === "registered_public_webpac_member") && asset.standing !== "operator_approved_webpac_reference" && asset.standing !== "operator_approved_default_environment_visual")')
worker=once(worker,'member.member_kind !== "media" || member.member_role !== "media"','!isRegisteredGlyphMember(member)')
worker=once(worker,'normalizedProvider(member.custody_provider) !== "supabase" : !["asset", "media", "derivative"].includes','!["supabase", "cloudflare_pages"].includes(normalizedProvider(member.custody_provider)) : !["asset", "media", "derivative"].includes')
worker=once(worker,'        const media = version && normalizedProvider(asset.authoritative_custody_provider) === "supabase" ? await resolveSupabase(asset, env, version) : await resolveNativeCustody(asset, env, request);','        const media = glyph && normalizedProvider(asset.authoritative_custody_provider) === "cloudflare_pages" ? await env.ASSETS.fetch(new Request(new URL("/" + asset.authoritative_custody_location, request.url))) : version && normalizedProvider(asset.authoritative_custody_provider) === "supabase" ? await resolveSupabase(asset, env, version) : await resolveNativeCustody(asset, env, request);')
worker=once(worker,'        if (offset !== size || digest !== asset.content_hash) throw new FreeMediaError("welcome_media_integrity_mismatch", 423);','        if (glyph && (size < 12 || String.fromCharCode(...bytes.subarray(0,4)) !== "RIFF" || String.fromCharCode(...bytes.subarray(8,12)) !== "WEBP")) throw new FreeMediaError("welcome_glyph_webp_required", 423);\n        if (offset !== size || digest !== asset.content_hash) throw new FreeMediaError("welcome_media_integrity_mismatch", 423);')
const redirectSource=fs.readFileSync(path.join(root,'functions/_lib/public-signup.mjs'),'utf8').replace('export function publicSignupRedirect','function publicSignupRedirect')
worker+='\n;{\n'+redirectSource+'\nconst prior=worker_entry_default.fetch;worker_entry_default.fetch=function(request,env,context){return publicSignupRedirect(request)||Reflect.apply(prior,this,[request,env,context]);};\n}\n'
worker=mountWelcomeMediaTransport(worker,root)
worker=mountCombinedParticipant(worker,root,out)
const providerReadPreimage=sha(worker)
const providerReadSource=fs.readFileSync(path.join(root,'functions/_lib/c3ops-provider-read/Provider-Read.Pages.mjs'),'utf8')
worker=mountProviderRead(worker.toString('utf8'),providerReadSource,'4e4b8b9840962b88c19d2e0cf4072346571756c242c2a6527946242534f05c97','a9bb7e5fe758464b150d342622180bae2b4f2f7d5b51429320d15870fb50310c')
assert.equal(sha(worker),'833b9efee11c193c92b5f3dbb665768ff625d87284c36333a20f6a23fc38ac1c','exact combined plus qualified c3Ops reader')
worker=mountRoleOccupation(worker,root,out)
const frontDoor=mountUnifiedFrontDoor(worker.toString('utf8'),path.join(custody,'front-door'),out)
worker=mountFramedMediaObservation(frontDoor.worker,root)
worker=mountReceiptReconciliation(worker,root)
fs.writeFileSync(path.join(out,'_worker.js'),worker)
const preserved=sourceManifest.files.filter(f=>!['_worker.js','index.html'].includes(f.path))
for(const f of preserved)assert.equal(sha(fs.readFileSync(path.join(out,f.path))),f.sha256,f.path)
const evidence={sourceCommit:'543760b96c3cc66b5223ef6d64b8dc28ed139ef5',baseWorker:sha(baseWorker),worker:sha(worker),preservedMembers:preserved.length,welcomeMediaTransportMounted:true,c3opsProviderReadMounted:true,c3opsProviderReadPreimage:providerReadPreimage,c3opsProviderReadDefaultDisabled:true,claim:'prospective shared successor; glyph assignments remain registered WebPAC data; no effect authority created'}
const releaseSeal=sealJoinedRelease(out,JSON.parse(fs.readFileSync(path.join(custody,'Joined-Release-Seal.json'),'utf8')))
console.log(JSON.stringify({...evidence,releaseSeal}))
