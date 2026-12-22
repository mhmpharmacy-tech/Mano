"""One-pass MANO private review archive installer. Does not publish or commit images."""
import argparse, hashlib, io, json, re, shutil, subprocess, tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
PIN='e2f170a35cc76f60810bed12accff3015be7d800fc5ad7bedb6ac58a34fc7cde'
BASE=Path('docs/review/packshots')
FOLDERS={'20261206-v93private':84,'20261206-v94private':24,'20261206-v95private':21,'20261206-v96private':3,'20261206-v97private':38,'20261207-v83private':6}
FLAGS=('photoApproved','labelVerified','clinicalApproved','runtimeImported','productionDisplayAllowed')
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def load(p): return json.loads(p.read_text(encoding='utf-8'))
def git(root,*args): return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()
def install(package,root,write=False):
    root=root.resolve(); require(Path(git(root,'rev-parse','--show-toplevel')).resolve()==root,'not repository root')
    require(package.stat().st_size==8492617 and sha(package.read_bytes())==PIN,'unexpected archive bytes')
    for path in ('src/components/PreservedPackshotEvidence.tsx','app/src/main/java/com/example/ui/components/PreservedPackshotEvidence.kt'):
        text=(root/path).read_text();require(all(folder in text for folder in FOLDERS),'V98-compatible review display is required')
    keys={p['key']:p for p in load(root/'src/data/clinical-rules/unified-product-review.json')['items']}
    scope=load(root/'src/data/clinical-rules/owner-catalog-scope-v71.json'); excluded=set(scope['excludedKeys'])
    require('v98HeldCorrectionReview' in scope,'V98 catalog correction must be present')
    conflicts={r['key'] for r in load(root/'src/data/clinical-rules/catalog-storage-brand-review.json')['identityConflicts']}
    parent=root/BASE;require(parent.is_dir() and not parent.is_symlink() and parent.resolve().is_relative_to(root),'unsafe review directory')
    existing_keys=set();existing_hashes=set();seen=set();seen_keys=set();skipped=[]; plans={};expected={'review-index.json'};unbound=0
    for path in parent.glob('*/manifest.json'):
        require(path.parent.name not in FOLDERS,'private overlay already installed; no overwrite: '+path.parent.name)
        for r in load(path)['entries']:
            if r.get('productKey'): existing_keys.add(r['productKey'])
            if r.get('sha256'): existing_hashes.add(r['sha256'])
    for fn,field,prefix in [('family-reference-photos.json','entries','family:'),('family-photo-library.json','entries','family:'),('family-photo-candidates.json','candidates','family:'),('photo-approvals.json','approved','base:'),('photo-candidates.json','candidates','base:')]:
        for r in load(root/'src/data/catalog-review'/fn)[field]:
            if r.get('id'):existing_keys.add(prefix+r['id'])
            if r.get('sha256'):existing_hashes.add(r['sha256'])
    with ZipFile(package) as z:
        require(len(z.namelist())==len(set(z.namelist()))==183 and z.testzip() is None,'invalid archive layout')
        index=json.loads(z.read('review-index.json'));require(index['stage']=='V101' and index['uniqueImages']==176 and index['mappedProductKeys']==175,'invalid archive index')
        for folder,count in FOLDERS.items():
            prefix=(BASE/folder).as_posix()+'/'; mn=prefix+'manifest.json';expected.add(mn);m=json.loads(z.read(mn));require(m['schemaVersion']==1 and m['mode']=='private_bulk_packshot_review_only' and len(m['entries'])==count,'invalid manifest')
            files={};entries=[]
            for r in m['entries']:
                k=r['productKey'];name=r['file'];require(re.fullmatch(r'[a-zA-Z0-9._-]+\.(webp|jpg|jpeg|png)',name),'unsafe filename');expected.add(prefix+name);raw=z.read(prefix+name);digest=sha(raw);require(digest==r['sha256'] and digest not in seen and len(raw)<=2*1024*1024,'invalid/duplicate image');seen.add(digest)
                require(all(r[f] is False for f in FLAGS),'approval boundary')
                with Image.open(io.BytesIO(raw)) as im:
                    require(im.format in ('WEBP','JPEG','PNG') and im.size==(r['width'],r['height']) and min(im.size)>=250 and max(im.size)<=4096 and getattr(im,'n_frames',1)==1,'invalid image geometry');im.load()
                if folder=='20261207-v83private':require(r.get('ownerVisualApproved') is True and r['origin'] in ('owner_approved_reconstruction_preview','processed_source_candidate') and r['width']==r['height']==800,'V83 review boundary')
                else:require(r.get('visualMatchApproved') is True and r['origin']=='archived_source_candidate','visual review boundary')
                if k is None:
                    require(folder=='20261207-v83private' and name=='parakid-suspension-preview.png','unexpected unbound image');unbound+=1;continue
                require(k in keys and k not in excluded and k not in conflicts and keys[k].get('sourceStatus')!='conflict' and k not in seen_keys,'excluded, conflicting or duplicate key: '+k);seen_keys.add(k)
                if k in existing_keys or digest in existing_hashes:skipped.append(k);continue
                entries.append(r);files[name]=raw
            plans[folder]=(files,{**m,'entries':entries,'installedFromArchiveSha256':PIN})
        require(set(z.namelist())==expected and len(seen)==176 and len(seen_keys)==175 and unbound==1,'archive coverage mismatch')
    for folder in FOLDERS:
        dest=parent/folder;require(not dest.exists() and not dest.is_symlink(),'destination exists: '+folder)
        require(not git(root,'ls-files','--',str(BASE/folder)),'tracked destination')
        require(subprocess.run(['git','-C',str(root),'check-ignore','-q',str(BASE/folder/'manifest.json')]).returncode==0,'destination not ignored')
    staged=sum(len(x[0]) for x in plans.values());result=dict(validatedImages=176,eligibleMappedImages=staged,unboundEvidenceExcluded=unbound,existingReferencesRetained=skipped,staged=write,clinicalApproved=0,publicationApproved=0)
    if not write:return result
    work=Path(tempfile.mkdtemp(prefix='mano-private-import-',dir=Path(git(root,'rev-parse','--path-format=absolute','--git-dir'))));created=[]
    try:
        for folder,(files,m) in plans.items():
            p=work/folder;p.mkdir()
            for name,raw in files.items():(p/name).write_bytes(raw)
            (p/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        for folder in plans:
            dest=parent/folder;require(not dest.exists() and not dest.is_symlink(),'destination appeared: '+folder);(work/folder).rename(dest);created.append(dest)
    except Exception:
        for dest in reversed(created):shutil.rmtree(dest)
        raise
    finally:shutil.rmtree(work)
    return result
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('package',type=Path);p.add_argument('--root',type=Path,required=True);p.add_argument('--stage-local',action='store_true');a=p.parse_args();print(json.dumps(install(a.package,a.root,a.stage_local),ensure_ascii=False,indent=2))
