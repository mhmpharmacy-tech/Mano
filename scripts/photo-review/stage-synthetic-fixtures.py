#!/usr/bin/env python3
"""Stage clearly marked synthetic images only in a disposable CI checkout; never publish."""
import hashlib
import json
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2]
data = root / 'src/data/catalog-review'
legacy = data / 'photo-candidates.json'
family = data / 'family-photo-candidates.json'
for manifest in (legacy, family):
    if json.loads(manifest.read_text())['candidates']:
        raise SystemExit('Refusing to overwrite existing candidate data')
for folder in ('candidate-photos', 'family-candidate-photos'):
    if (data / folder).exists():
        raise SystemExit('Refusing to overwrite candidate files')


def picture(text):
    image = Image.new('RGB', (640, 640), '#f3e7ce')
    draw = ImageDraw.Draw(image)
    draw.rectangle((30, 30, 610, 610), outline='#830000', width=12)
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 29)
    draw.text((70, 260), 'SYNTHETIC TEST IMAGE', font=font, fill='#830000')
    draw.text((70, 310), text, font=font, fill='#830000')
    draw.text((70, 360), 'NOT A PRODUCT PHOTO', font=font, fill='#830000')
    buffer = BytesIO()
    image.save(buffer, 'WEBP', quality=90)
    return buffer.getvalue()


def stage(folder, category, pid, text):
    b = picture(text)
    path = data / folder / category / (pid + '.webp')
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b)
    return dict(category=category, id=pid, sha256=hashlib.sha256(b).hexdigest())

record = stage('candidate-photos', 'probiotics', 'zisttakhmir-kidilact-zinc', 'FIXTURE A')
legacy.write_text(json.dumps(dict(schemaVersion=1, status='visual_review_only', candidates=[record]), indent=2)+'\n')
products = json.loads((root / 'src/data/clinical-rules/family-care-intake.json').read_text())['products']
screened = {x['id'] for x in json.loads((data / 'family-photo-visual-screen.json').read_text())['entries']}
representative = next(p for p in products if p['id'] == 'cetirizine-abidi-60' and p['id'] in screened)
identity = representative['reportedIdentity']
fields = ('active', 'form', 'strength')
group = {p['id']: {'id': representative['id'], 'name': representative['name']} for p in products
         if p['category'] == 'medicine' and all(identity.get(f) and (p.get('reportedIdentity') or {}).get(f) == identity[f] for f in fields)}
if len(group) < 2:
    raise SystemExit('Representative fixture requires at least two matching medicines')
record = stage('family-candidate-photos', 'medicine', representative['id'], 'FIXTURE B')
family.write_text(json.dumps(dict(schemaVersion=1, status='visual_review_only', candidates=[record], representatives=group), ensure_ascii=False, indent=2)+'\n')
print('Staged two explicitly synthetic test images; no actual product photos were verified.')
