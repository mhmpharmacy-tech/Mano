"""Verify and stage a checksum-pinned private WebP review overlay; never publish."""
import argparse, hashlib, io, json, re, shutil, subprocess, tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
FOLDER=Path('docs/review/packshots/20261206-bulkprivate')
PIN='8673a9fd270973c51db0185c3908f1fdc5c7f22aa4255cdefedac9d88f9b28bd'
SIZE=7868895
COUNT=232
TOTAL=7529912
NEW={'base:parsilact-kidiflora','base:zisttakhmir-kidilact-zinc','family:cerelac-rice-milk','family:magnum-immumax-200','family:majan-almond-135','family:majan-wheat-135'}
FLAGS=('photoApproved','labelVerified','clinicalApproved','runtimeImported')
SOURCES={'MANO-246-reference-review-v8.zip':'dc518a5623122459a6562265d09bb93672eb4994ade8f269411ed1313ef1573f','MANO-226-static-webp-review.zip':'93a1e80978ac20461494d4da6395cfa0e0f55e877b1559c3f3e270d75f8249ad','MANO-six-nonmedicine-webp-review.zip':'86e992f97e7c06182e6d4667b6d1bda0b4e4d2b7ee1deb162e712778e2aae934'}
def need(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def verify(package,catalog,blocked):
    need(package.stat().st_size==SIZE and sha(package.read_bytes())==PIN,'unrecognized ZIP')
    Image.MAX_IMAGE_PIXELS=20_000_000
    keys=set(); hashes=set(); originals=set(); new=set(); payload={}; rows=[]
    with ZipFile(package) as z:
        names=z.namelist();need(len(names)==len(set(names))==COUNT+1 and z.testzip() is None,'invalid archive')
        m=json.loads(z.read('manifest.json'))
        need(m['schemaVersion']==1 and m['mode']=='unified_private_visual_review' and len(m['entries'])==COUNT,'invalid manifest')
        need({r['name']:r['sha256'] for r in m['sourcePackages']}==SOURCES,'source pin mismatch')
        for r in m['entries']:
            k=r['productKey']; name=r['file']
            need(k in catalog and k not in blocked and k not in keys and re.fullmatch(r'(?:base|family):[a-z0-9][a-z0-9_-]*',k),'unknown, blocked or duplicate product')
            need(name==k.replace(':','--')+'.webp','invalid filename')
            need(all(r.get(f) is False for f in FLAGS) and r['reusePermission']=='not_verified' and r['visualDisposition']=='packshot_candidate','approval boundary')
            need(re.fullmatch(r'[0-9a-f]{64}',r['originalSha256']) and r['originalSha256'] not in originals,'duplicate original digest')
            if r['sourceBatch']=='six_nonmedicine_increment':
                need(k in NEW and catalog[k]['group'] in ('supplement','food') and r['sourceOriginalBytesVerified'] is False,'increment scope')
                need(r['sourceArtifact'] in ('github-actions-artifact-15991494530','github-actions-artifact-15994481037'),'unexpected source artifact')
                new.add(k)
            else:need(r['sourceBatch']=='v8_compact' and k not in NEW and r['sourceOriginalBytesVerified'] is True,'prior provenance mismatch')
            b=z.read('images/'+name); h=sha(b)
            need(h==r['sha256'] and h not in hashes and len(b)==r['bytes'] and 20<len(b)<=1024*1024,'invalid or duplicate display')
            with Image.open(io.BytesIO(b)) as im:
                need(im.format=='WEBP' and im.n_frames==1 and im.size==(r['width'],r['height']),'not a static WebP or geometry mismatch');im.load()
            keys.add(k);hashes.add(h);originals.add(r['originalSha256']);payload[name]=b;rows.append(r)
        need(new==NEW and len(keys)==COUNT and sum(map(len,payload.values()))==TOTAL,'incomplete image inventory')
        need(set(names)=={'manifest.json'}|{'images/'+k for k in payload},'unexpected archive paths')
    return dict(schemaVersion=1,mode='private_bulk_packshot_review_only',packageSha256=PIN,sourcePackages=m['sourcePackages'],entries=rows),payload
def stage(package,root,write=False):
    catalog={p['key']:p for p in read(root/'src/data/clinical-rules/unified-product-review.json')['items']}
    blocked=set()
    for path in (root/'docs/review/packshots').glob('*/manifest.json'):
        if path.parent!=root/FOLDER:blocked.update(r['productKey'] for r in read(path)['entries'])
    for filename,field,origin in (('photo-approvals.json','approved','base'),('family-photo-library.json','entries','family'),('family-reference-photos.json','entries','family')):
        blocked.update(origin+':'+r['id'] for r in read(root/'src/data/catalog-review'/filename)[field])
    manifest,payload=verify(package,catalog,blocked)
    if not write:print(f'Verified {len(payload)} private static images; no files written.');return
    dest=root/FOLDER;parent=dest.parent
    need(not dest.exists() and not dest.is_symlink(),'refusing to overwrite overlay')
    need(parent.is_dir() and not parent.is_symlink() and parent.resolve().is_relative_to(root.resolve()),'unsafe overlay parent')
    need(subprocess.run(['git','check-ignore','-q',str(FOLDER/'manifest.json')],cwd=root).returncode==0,'overlay must be ignored')
    need(not subprocess.check_output(['git','ls-files','--',str(FOLDER)],cwd=root).strip(),'overlay must not be tracked')
    temp=Path(tempfile.mkdtemp(prefix='.bulkprivate-',dir=parent))
    try:
        for name,b in payload.items():(temp/name).write_bytes(b)
        (temp/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');temp.rename(dest)
    finally:
        if temp.exists():shutil.rmtree(temp)
    print(f'Staged {len(payload)} private static images. Never publish this review build.')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('package',type=Path);p.add_argument('--stage-local',action='store_true');a=p.parse_args();stage(a.package,ROOT,a.stage_local)
