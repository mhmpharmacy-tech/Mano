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

# Exercise the separate private archive viewer using labelled synthetic bytes.
# This is the same directory/mode as the real ignored overlay; never upload it.
private = root / "docs/review/packshots/20261206-bulkprivate"
if private.exists():
    raise SystemExit("Refusing to overwrite a local private overlay")
private.mkdir()
canonical = json.loads((root / "src/data/clinical-rules/unified-product-review.json").read_text())["items"]
by_key = {p["key"]:p for p in canonical}
primary = by_key["family:lactulose-kimazi-120"]
alias = by_key["family:lactulose-exir"]
exact = by_key["family:lactulose-shahrdaru"]
assert all(primary["reportedIdentity"][k] == alias["reportedIdentity"][k] == exact["reportedIdentity"][k] for k in fields)
def archived(p, label, aliases=()):
    key=p["key"]
    raw=picture(label)
    name=key.replace(":","--")+".webp"
    (private/name).write_bytes(raw)
    return dict(productKey=key,file=name,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False,representativeName=p["name"],representativeFor=list(aliases),triageStatus="candidate_review_only")
entries=[archived(primary,"PRIVATE FIXTURE C",[alias["key"],exact["key"]]),archived(exact,"PRIVATE FIXTURE D")]
(private/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=entries),ensure_ascii=False,indent=2)+"\n")
print("Staged two additional synthetic private archive images; no product approval.")

# V83 compact-card fixture: explicitly synthetic, never upload or deploy.
v83 = root / "docs/review/packshots/20261207-v83private"
if v83.exists():
    raise SystemExit("Refusing to overwrite V83 local private overlay")
v83.mkdir()
key = "family:mahbaflu-75"
assert key in by_key
with Image.open(BytesIO(picture("PRIVATE V83 FIXTURE E"))) as img:
    img = img.resize((800, 800))
    buf = BytesIO()
    img.save(buf, "PNG")
raw = buf.getvalue()
filename = "synthetic-compact-fixture.png"
(v83 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=800,height=800,sha256=hashlib.sha256(raw).hexdigest(),origin="owner_approved_reconstruction_preview",ownerVisualApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v83 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")
print("Staged explicitly synthetic V83 fixture for compact-card rendering and production bundle exclusion.")

# V93 candidate fixture: synthetic only, never published or committed as image bytes.
v93 = root / "docs/review/packshots/20261206-v93private"
if v93.exists():
    raise SystemExit("Refusing to overwrite V93 private overlay")
v93.mkdir()
key = "family:cerelac-wheat-apple-milk"
assert key in by_key
raw = picture("PRIVATE V93 FIXTURE F")
filename = "family--cerelac-wheat-apple-milk.webp"
(v93 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v93 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V94 fixture is synthetic only; never commit or deploy its bytes.
v94 = root / "docs/review/packshots/20261206-v94private"
if v94.exists():
    raise SystemExit("Refusing to overwrite V94 private overlay")
v94.mkdir()
key = "family:proderma-cicavest"
assert key in by_key
raw = picture("PRIVATE V94 FIXTURE G")
filename = "family--proderma-cicavest.webp"
(v94 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v94 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V95 fixture is synthetic only; never commit or deploy its bytes.
v95 = root / "docs/review/packshots/20261206-v95private"
if v95.exists():
    raise SystemExit("Refusing to overwrite V95 private overlay")
v95.mkdir()
key = "family:eadeh-sunactin-forte-30"
assert key in by_key
raw = picture("PRIVATE V95 FIXTURE H")
filename = "family--eadeh-sunactin-forte-30.webp"
(v95 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v95 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V96 fixture is synthetic only; never commit or deploy its bytes.
v96 = root / "docs/review/packshots/20261206-v96private"
if v96.exists():
    raise SystemExit("Refusing to overwrite V96 private overlay")
v96.mkdir()
key = "family:zingavish-artiman"
assert key in by_key
raw = picture("PRIVATE V96 FIXTURE I")
filename = "family--zingavish-artiman.webp"
(v96 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v96 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V97 fixture is synthetic only; never commit or deploy its bytes.
v97 = root / "docs/review/packshots/20261206-v97private"
if v97.exists():
    raise SystemExit("Refusing to overwrite V97 private overlay")
v97.mkdir()
key = "family:farabiotic-ramnoflor-drops-5"
assert key in by_key
raw = picture("PRIVATE V97 FIXTURE J")
filename = "family--farabiotic-ramnoflor-drops-5.webp"
(v97 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v97 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V102 fixture: synthetic image, not a real package.
v102 = root / "docs/review/packshots/20261206-v102private"
if v102.exists():
    raise SystemExit("Refusing to overwrite V102 private overlay")
v102.mkdir()
key = "family:rinosaltin-sina"
assert key in by_key
original = picture("PRIVATE V102 FIXTURE K")
with Image.open(BytesIO(original)) as img:
    buf=BytesIO();img.resize((600,600)).save(buf,"PNG");raw=buf.getvalue()
filename = "family--rinosaltin-sina.png"
(v102 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=600,height=600,sha256=hashlib.sha256(raw).hexdigest(),originalSha256=hashlib.sha256(original).hexdigest(),processingMethod="background_isolation_only",origin="processed_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v102 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V103 is synthetic, never a real package.
v103 = root / "docs/review/packshots/20261206-v103private"
if v103.exists():
    raise SystemExit("Refusing to overwrite V103 private overlay")
v103.mkdir()
key = "base:irox-baby-body-lotion"
assert key in by_key
raw = picture("PRIVATE V103 FIXTURE L")
filename = "base--irox-baby-body-lotion.webp"
(v103 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v103 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V105 is synthetic, never a real package.
v105 = root / "docs/review/packshots/20261206-v105private"
if v105.exists():
    raise SystemExit("Refusing to overwrite V105 private overlay")
v105.mkdir()
key = "base:alhavi-vitokid"
assert key in by_key
raw = picture("PRIVATE V105 FIXTURE M")
filename = "base--alhavi-vitokid.webp"
(v105 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v105 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")

# V109 fixture: synthetic image, not a real package.
v109 = root / "docs/review/packshots/20261208-v109private"
if v109.exists():
    raise SystemExit("Refusing to overwrite V109 private overlay")
v109.mkdir()
key = "family:farabiotic-atoflor-drops-5"
assert key in by_key
original = picture("PRIVATE V109 FIXTURE N")
with Image.open(BytesIO(original)) as img:
    buf=BytesIO();img.resize((670,670)).save(buf,"PNG");raw=buf.getvalue()
filename = "family--farabiotic-atoflor-drops-5.png"
(v109 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=670,height=670,sha256=hashlib.sha256(raw).hexdigest(),originalSha256=hashlib.sha256(original).hexdigest(),processingMethod="background_isolation_only",origin="processed_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v109 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")


# V112 is synthetic, never a real package.
v112 = root / "docs/review/packshots/20261208-v112private"
if v112.exists():
    raise SystemExit("Refusing to overwrite V112 private overlay")
v112.mkdir()
key = "family:bsk-klevikids-30"
assert key in by_key
raw = picture("PRIVATE V112 FIXTURE P")
filename = "family--bsk-klevikids-30.webp"
(v112 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v112 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")


# V113 is synthetic, never a real package.
v113 = root / "docs/review/packshots/20261208-v113private"
if v113.exists():
    raise SystemExit("Refusing to overwrite V113 private overlay")
v113.mkdir()
key = "family:farabiotic-sabular-sachet-10"
assert key in by_key
raw = picture("PRIVATE V113 FIXTURE Q")
filename = "family--farabiotic-sabular-sachet-10.webp"
(v113 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v113 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")


# V115 is synthetic, never a real package.
v115 = root / "docs/review/packshots/20261208-v115private"
if v115.exists():
    raise SystemExit("Refusing to overwrite V115 private overlay")
v115.mkdir()
key = "base:vitaviva-melatonight"
assert key in by_key
raw = picture("PRIVATE V115 FIXTURE R")
filename = "base--vitaviva-melatonight.webp"
(v115 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v115 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")


# V119 is synthetic, never a real package.
v119 = root / "docs/review/packshots/20261208-v119private"
if v119.exists():
    raise SystemExit("Refusing to overwrite V119 private overlay")
v119.mkdir()
key = "family:bsk-colief-30"
assert key in by_key
raw = picture("PRIVATE V119 FIXTURE S")
filename = "family--bsk-colief-30.webp"
(v119 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v119 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")


# V121 is synthetic, never a real package.
v121 = root / "docs/review/packshots/20261208-v121private"
if v121.exists():
    raise SystemExit("Refusing to overwrite V121 private overlay")
v121.mkdir()
key = "family:dentikid-barij"
assert key in by_key
raw = picture("PRIVATE V121 FIXTURE T")
filename = "family--dentikid-barij.webp"
(v121 / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=hashlib.sha256(raw).hexdigest(),origin="archived_source_candidate",visualMatchApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(v121 / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_bulk_packshot_review_only",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")


# Check the selected overlay viewer with explicitly synthetic bytes. Never publish.
selected = root / "docs/review/packshots/20261209-selectedprivate"
if selected.exists():
    raise SystemExit("Refusing to overwrite selected private overlay")
selected.mkdir()
key = "base:multi-sanostol"
assert key in by_key
raw = picture("PRIVATE SELECTED FIXTURE")
digest = hashlib.sha256(raw).hexdigest()
filename = digest + ".webp"
(selected / filename).write_bytes(raw)
entry = dict(productKey=key,file=filename,width=640,height=640,sha256=digest,origin="historical_visual_match_private",historicalStatus="historical_visual_match",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
(selected / "manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="private_selected_reference_review_only",installedFromArchiveSha256="bca5c6c530e370c36905bfc7ae710cbf782849c608a902d2f6967f2a76f02a31",sourceArchiveSha256="2a4170b9b763a0ad453bfadc4c738d7e03cbd8df9e2c413c138f4162b6b6afc0",catalogBlob="ae9c3ceb611aac14d79939e80cccdf5376fca4c3",ownerScopeBlob="6220c216c50ab7848ad97031c3ad12ef84248ad7",entries=[entry],syntheticTestOnly=True),ensure_ascii=False,indent=2)+"\n")
