"""Synthetic static packshot optimizer regression (no third-party photo bytes)."""
import hashlib,importlib.util,io
from pathlib import Path
from PIL import Image,ImageDraw
spec=importlib.util.spec_from_file_location('opt',Path(__file__).with_name('optimize-static-packshots.py'))
o=importlib.util.module_from_spec(spec);spec.loader.exec_module(o)
im=Image.new('RGBA',(600,600),(255,255,255,0))
d=ImageDraw.Draw(im);d.rectangle((180,70,420,530),fill=(255,253,248,255));d.text((200,160),'EXAMPLE 10 mg / 5 mL',fill=(15,35,25,255));d.rectangle((200,210,400,320),fill=(24,110,80,255))
b=io.BytesIO();im.save(b,format='WEBP',lossless=True);raw=b.getvalue()
r=dict(productKey='family:synthetic',displaySha256=o.sha(raw),displayWidth=600,displayHeight=600,sourceImageUrl='https://example.invalid/photo.webp',sourcePage='https://example.invalid/product',originalSha256=o.sha(raw),archiveId=0,archiveSha256='0'*64,reusePermission='not_verified',**{f:False for f in o.FLAGS})
entry,out=o.optimize(r,raw)
assert len(out)<=len(raw) and entry['sha256']==o.sha(out) and entry['frames']==1
with Image.open(io.BytesIO(out)) as v:
    assert v.format=='WEBP' and v.n_frames==1 and v.size==(600,600)
    assert v.convert('RGBA').getchannel('A').tobytes()==im.getchannel('A').tobytes()
r['displaySha256']='0'*64
try:o.optimize(r,raw)
except ValueError:pass
else:raise AssertionError('hash mismatch accepted')
b=io.BytesIO();im.save(b,format='GIF');raw=b.getvalue();r['displaySha256']=o.sha(raw)
try:o.optimize(r,raw)
except ValueError:pass
else:raise AssertionError('GIF accepted')
print('Static WebP, exact alpha, geometry, non-increasing bytes and invalid format rejection verified.')
