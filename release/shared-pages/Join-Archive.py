#!/usr/bin/env python3
"""Rejoin exact repository-custodied archive. Offline only; no deployment."""
import pathlib,json,hashlib,io,zipfile,argparse
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=pathlib.Path);a=p.parse_args()
root=pathlib.Path(__file__).parent
manifest=json.loads((root/'Archive-Parts.json').read_text())
expected=json.loads((root/'Combined-Pages-Manifest.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
acc=bytearray()
for i,r in enumerate(manifest['parts'],1):
 assert r['part']==i
 b=(root/'archive-parts'/r['name']).read_bytes()
 assert len(b)==r['bytes'] and sha(b)==r['sha256'],r['name']
 acc.extend(b)
assert sha(acc)==manifest['sha256']==expected['archive']['sha256'] and len(acc)==manifest['bytes']==expected['archive']['bytes']
with zipfile.ZipFile(io.BytesIO(acc)) as z:
 assert z.testzip() is None and z.namelist()==[x['path'] for x in expected['files']]
 for x in expected['files']:
  b=z.read(x['path']);assert len(b)==x['bytes'] and sha(b)==x['sha256'],x['path']
if a.output:
 with a.output.open('xb') as f:f.write(acc)
print(json.dumps({'status':'verified','sha256':sha(acc),'bytes':len(acc),'members':len(expected['files']),'output':str(a.output) if a.output else None}))
