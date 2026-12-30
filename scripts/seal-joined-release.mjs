import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
function inventory(root){
 const result={};
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,e.name);
  assert.ok(!e.isSymbolicLink(),'release must not contain symbolic links');
  if(e.isDirectory())walk(p);
  else {assert.ok(e.isFile(),'non-file release member');const b=fs.readFileSync(p),n=path.relative(root,p).split(path.sep).join('/');result[n]={bytes:b.length,sha256:sha(b)};}
 }}
 walk(root);return result;
}
function equalInventory(observed,expected,label){
 assert.deepEqual(Object.keys(observed).sort(),Object.keys(expected).sort(),label+' membership');
 for(const n of Object.keys(expected)){assert.equal(observed[n].bytes,expected[n].bytes,label+' bytes '+n);assert.equal(observed[n].sha256,expected[n].sha256,label+' digest '+n);}
}
export function sealJoinedRelease(output,manifest){
 const root=path.resolve(output);
 assert.equal(manifest.effect_authority,false,'artifact seal grants no deployment effect');
 assert.deepEqual(manifest.exclusions.sort(),['_redirects','audio/obsidian-bed.mp3','site.webmanifest'].sort());
 equalInventory(inventory(root),manifest.input,'unsealed build');
 const expectedOutputKeys=Object.keys(manifest.input).filter(n=>!manifest.exclusions.includes(n)).sort();
 assert.deepEqual(Object.keys(manifest.output).sort(),expectedOutputKeys,'exact exclusion scope');
 for(const n of expectedOutputKeys.filter(n=>n!=='index.html'))assert.deepEqual(manifest.output[n],manifest.input[n],'preserve '+n);
 const index=path.join(root,'index.html'),old=fs.readFileSync(index,'utf8');
 const link='    <link rel="manifest" href="/site.webmanifest" />\n';
 assert.equal(old.split(link).length,2,'one exact unadmitted manifest link');
 const corrected=old.replace(link,'');
 assert.equal(Buffer.byteLength(corrected),manifest.output['index.html'].bytes);
 assert.equal(sha(corrected),manifest.output['index.html'].sha256);
 // Only generated output is changed, and only after all preconditions have passed.
 fs.writeFileSync(index,corrected);
 for(const n of manifest.exclusions)fs.unlinkSync(path.join(root,n));
 equalInventory(inventory(root),manifest.output,'sealed build');
 return {sealedMembers:Object.keys(manifest.output).length,worker:manifest.output['_worker.js'].sha256,effectAuthority:false};
}
