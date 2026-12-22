"""Synthetic tests; no third-party imagery or network dependencies."""
import importlib.util, io, json, tempfile, subprocess
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
spec=importlib.util.spec_from_file_location('importer',Path(__file__).with_name('import-unified-private-packshots.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
key='family:synthetic-food';name='family--synthetic-food.webp'
b=io.BytesIO();Image.new('RGB',(16,16),'white').save(b,'WEBP');raw=b.getvalue()
row=dict(productKey=key,file=name,sha256=m.sha(raw),originalSha256=m.sha(b'synthetic-source'),width=16,height=16,bytes=len(raw),sourceBatch='six_nonmedicine_increment',sourceOriginalBytesVerified=False,sourceArtifact='github-actions-artifact-15991494530',reusePermission='not_verified',visualDisposition='packshot_candidate',**{f:False for f in m.FLAGS})
m.COUNT=1;m.TOTAL=len(raw);m.NEW={key}
catalog={key:{'key':key,'group':'food'}}
def fail(fn):
    try:fn()
    except ValueError:return
    raise AssertionError('unsafe operation accepted')
with tempfile.TemporaryDirectory() as td:
    root=Path(td);p=root/'test.zip'
    def pack(r):
        with ZipFile(p,'w') as z:
            z.writestr('manifest.json',json.dumps(dict(schemaVersion=1,mode='unified_private_visual_review',entries=[r],sourcePackages=[dict(name=k,sha256=v) for k,v in m.SOURCES.items()])))
            z.writestr('images/'+name,raw)
        m.PIN=m.sha(p.read_bytes());m.SIZE=p.stat().st_size
    pack(row);assert len(m.verify(p,catalog,set())[1])==1
    fail(lambda:m.verify(p,catalog,{key}));fail(lambda:m.verify(p,{key:{'group':'medicine'}},set()))
    pack(dict(row,photoApproved=True));fail(lambda:m.verify(p,catalog,set()))
    pack(dict(row,file='../bad.webp'));fail(lambda:m.verify(p,catalog,set()))
    pack(row);m.PIN='0'*64;fail(lambda:m.verify(p,catalog,set()))
    pack(row);subprocess.run(['git','init','-q',td],check=True)
    for path,data in [('src/data/clinical-rules/unified-product-review.json',{'items':list(catalog.values())}),('src/data/catalog-review/photo-approvals.json',{'approved':[]}),('src/data/catalog-review/family-photo-library.json',{'entries':[]}),('src/data/catalog-review/family-reference-photos.json',{'entries':[]})]:
        f=root/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(data))
    (root/'docs/review/packshots').mkdir(parents=True)
    m.stage(p,root);assert not (root/m.FOLDER).exists()
    fail(lambda:m.stage(p,root,True))
    (root/'.gitignore').write_text('/docs/review/packshots/20261206-bulkprivate/\n')
    m.stage(p,root,True);assert len(list((root/m.FOLDER).iterdir()))==2
    fail(lambda:m.stage(p,root,True))
    assert not subprocess.check_output(['git','ls-files','--',str(m.FOLDER)],cwd=root).strip()
print('Synthetic private overlay safety checks passed.')
