"""Render owner-approved visual references. Preserve sources and label pixels."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / 'src/data/catalog-review/normalized-display-photos.json'
# Boundaries in the 400px source preview. Separate contours retain carton and bottle.
POLYGONS = {
 '0c541b14314b': [[(100,39),(196,35),(299,39),(299,349),(199,365),(101,352)]],
 '0de46c123e9c': [[(75,64),(84,56),(214,60),(214,343),(83,350),(75,343)],[(229,91),(277,91),(279,113),(287,130),(307,150),(319,184),(319,332),(308,345),(229,349),(216,338),(216,186),(223,152),(235,130),(229,112)]],
 '18dc5371f089': [[(174,71),(231,71),(234,114),(247,132),(258,159),(259,319),(252,333),(178,338),(149,329),(148,166),(154,141),(174,116)]],
 '6926d9313a85': [[(36,148),(364,148),(362,251),(39,253)]],
 '7cc22c36dc27': [[(37,88),(309,66),(341,73),(341,165),(362,165),(363,327),(239,327),(238,313),(54,334),(37,325)]],
 '80a6e229c39f': [[(71,61),(81,43),(94,42),(210,49),(210,342),(75,347),(70,337)],[(242,72),(294,72),(299,102),(311,122),(325,151),(325,325),(317,342),(238,345),(216,335),(215,176),(224,140),(244,110)]],
 'd4f89660089e': [[(38,118),(346,94),(363,103),(362,280),(65,304),(38,283)]],
 'ffed039e3ecf': [[(117,61),(213,45),(279,80),(279,329),(183,347),(117,312)]],
 '7c21ee5ffaa0': [[(126,37),(271,37),(271,361),(127,361)]],
}

def digest(path):
 return hashlib.sha256(path.read_bytes()).hexdigest()

def render(source, polygons):
 with Image.open(source) as im:
  rgba = ImageOps.exif_transpose(im).convert('RGBA')
 rgb = Image.alpha_composite(Image.new('RGBA', rgba.size, 'white'), rgba).convert('RGB')
 box = ImageChops.difference(rgb, Image.new('RGB', rgb.size, 'white')).getbbox()
 if not box: raise ValueError('blank source')
 crop = rgb.crop(box)
 scale = 680 / max(crop.size)
 w,h = [max(1, round(n*scale)) for n in crop.size]
 x,y = (800-w)//2,(800-h)//2
 mask = Image.new('L',(800,800))
 draw = ImageDraw.Draw(mask)
 for poly in polygons: draw.polygon([(a*2,b*2) for a,b in poly],fill=255)
 mask = mask.crop((x,y,x+w,y+h)).resize(crop.size,Image.Resampling.NEAREST)
 crop = Image.composite(crop,Image.new('RGB',crop.size,'white'),mask)
 box = ImageChops.difference(crop,Image.new('RGB',crop.size,'white')).getbbox()
 if not box: raise ValueError('empty mask')
 crop = crop.crop(box)
 scale = 1312 / max(crop.size)
 size = tuple(max(1,round(n*scale)) for n in crop.size)
 canvas = Image.new('RGB',(1600,1600),'white')
 canvas.paste(crop.resize(size,Image.Resampling.LANCZOS),((1600-size[0])//2,(1600-size[1])//2))
 return canvas

def main():
 registry = json.loads(REGISTRY.read_text())
 for row in registry['entries']:
  sha=row['sourceSha256']
  prefix=next((p for p in POLYGONS if sha.startswith(p)),None)
  if prefix is None: continue
  source=ROOT/'public'/row['sourcePath'].lstrip('/')
  if digest(source)!=sha: raise ValueError('source hash mismatch')
  target=ROOT/'public'/row['displayPath'].lstrip('/')
  render(source,POLYGONS[prefix]).save(target,'WEBP',lossless=True,method=3)
  row.update(displaySha256=digest(target),backgroundMethod='source_pinned_mask',displayAllowed=True,
             visualReviewNote='Owner authorized visual display on 2026-12-22. Source and identity limitations remain unchanged.')
 REGISTRY.write_text(json.dumps(registry,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__': main()
