#!/usr/bin/env python3
"""Check real or synthetic review-only asset bytes in web build files and data URLs."""
import argparse
import base64
import hashlib
import importlib.util
import json
import re
import subprocess
from pathlib import Path

root = Path('src/data/catalog-review')
manifests = (('photo-candidates.json', 'candidates'),
             ('family-photo-candidates.json', 'candidates'),
             ('family-photo-library.json', 'entries'),
             ('family-reference-photos.json', 'entries'))


def verify(mode, require_fixtures=False):
    records = []
    for name, field in manifests:
        records.extend((name, e.get('id', '?'), e['sha256']) for e in json.loads((root / name).read_text())[field])
    atlas_displays = {}
    reconstruction_private = set()
    atlas = {e['key']: e for e in json.loads((root / 'pediatric-shelf-package-intake.json').read_text())['items']}
    spec = importlib.util.spec_from_file_location('image_queue', Path(__file__).with_name('build-complete-image-queue.py'))
    queue = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(queue)
    for path in Path('docs/review/packshots').glob('*/manifest.json'):
        for entry in json.loads(path.read_text())['entries']:
            if entry.get('origin') == 'reference_reconstruction':
                queue.verify_atlas_reconstruction(Path.cwd(), path, entry, atlas)
                digest = entry['displaySha256']
                records.append((str(path), entry['key'], digest))
                atlas_displays.setdefault(digest, set()).add('dist/' + entry['display'].removeprefix('public/'))
                reconstruction_private.update((entry['sourceSha256'], entry['generatedSha256']))
            else:
                records.append((str(path), entry.get('productKey', '?'), entry['sha256']))
    hashes = [record[2] for record in records]
    if require_fixtures and len(hashes) < 2:
        raise ValueError('Synthetic test requires at least two review-only assets')
    bundled = {}
    for path in Path('dist').rglob('*'):
        if not path.is_file():
            continue
        content = path.read_bytes()
        if path.suffix.lower() in ('.webp', '.png', '.jpg', '.jpeg'):
            bundled.setdefault(hashlib.sha256(content).hexdigest(), []).append(str(path))
        elif path.suffix in ('.js', '.html', '.css'):
            for encoded in re.findall(rb'data:image/(?:webp|png|jpe?g);base64,([A-Za-z0-9+/=]+)', content):
                bundled.setdefault(hashlib.sha256(base64.b64decode(encoded)).hexdigest(), []).append(str(path) + ' (data URL)')
    present = set(hashes) & set(bundled)
    central = json.loads((root / 'central-asset-registry.json').read_text())
    production_allowed = {
        asset['sha256'] for asset in central.get('assets', [])
        if asset.get('displayAllowed') is True
        and asset.get('imageOrigin') == 'original_packaging'
        and asset.get('confidenceTier') == 'approved_original'
        and isinstance(asset.get('webPath'), str)
        and asset['webPath'].startswith('/assets/images/products/')
        and re.fullmatch(r'[a-f0-9]{64}', asset.get('sha256', ''))
    }
    # Only the explicit owner-authorized publication list can promote historical
    # review bytes. Re-run its independent source, hash and exclusion checks.
    subprocess.run(['node', 'scripts/validate-published-product-photos.mjs'], check=True)
    published = json.loads((root / 'published-product-photos.json').read_text())
    production_allowed.update(e['sha256'] for e in published['entries'])
    # Gallery-only publications are already pinned and independently checked by
    # the validator above. Allow their exact public paths, not arbitrary copies
    # or inline data URLs. They do not become exact-product or clinical photos.
    gallery = json.loads((root / 'family-representative-visuals.json').read_text())
    if gallery.get('scope') != 'standalone_gallery_only' or gallery.get('clinicalApprovalGranted') is not False:
        raise ValueError('Invalid gallery publication scope')
    gallery_paths = dict(atlas_displays)
    for e in gallery['entries']:
        digest, path = e['sha256'], e['path']
        if not re.fullmatch(r'[a-f0-9]{64}', digest) or not re.fullmatch(r'/assets/images/(?:family-representatives/[a-f0-9]{64}|published-products/[a-f0-9]{64}|products/[a-z0-9-]+)\.(webp|png|jpg|jpeg)', path):
            raise ValueError('Unexpected gallery publication path')
        # The independent validator checks owner approvals AND the narrow
        # explicitly pinned alternate/general/recovered reference exceptions.
        if e.get('clinicalApprovalGranted') is not False or e.get('labelTextVerified') is not False:
            raise ValueError('Gallery reference scope changed')
        gallery_paths.setdefault(digest, set()).add('dist' + path)

    # Recall-only reference with the original scope and byte checks intact.
    archive = Path('docs/review/packshots/20261215-alfamino-recall-identification')
    entries = json.loads((archive / 'manifest.json').read_text())['entries']
    digest = '98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae'
    filename = 'alfamino-regional-original.png'
    matches = [e for e in entries if e.get('productKey') == 'family:alfamino-400-recall-review' and e.get('file') == filename and e.get('sha256') == digest]
    if len(matches) != 1 or any(matches[0].get(flag) is not False for flag in ('photoApproved', 'clinicalApproved', 'labelVerified', 'runtimeImported', 'productionDisplayAllowed')) or matches[0].get('recallHold') is not True:
        raise ValueError('Recall identification lost its hold')
    path = f'/assets/images/recall-identification/{digest}.png'
    for file in (archive / filename, Path('public' + path)):
        if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
            raise ValueError('Recall reference changed bytes')
    gallery_paths.setdefault(digest, set()).add('dist' + path)

    # Narrowly allow the specific owner-authorized same-form/strength OTHER
    # brand photograph, independently hash-checked by the JS validator above.
    digest = '007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86'
    path = f'/assets/images/related-form-references/{digest}.webp'
    replacement = json.loads(Path('docs/review/packshots/20261220-owner-authorized-residual-photos/manifest.json').read_text())
    matches = [e for e in replacement['entries'] if e.get('productKey') == 'family:triamcinolone-irandarou-oint-15' and e.get('sha256') == digest and e.get('displayPath') == path]
    if len(matches) != 1 or matches[0].get('scope') != 'same_form_strength_other_brand_reference' or matches[0].get('ownerReuseAttested') is not True or matches[0].get('aiVisualReviewed') is not True or any(matches[0].get(flag) is not False for flag in ('photoApproved','clinicalApproved','labelVerified','runtimeImported','recognitionGroundTruth','exactPhotoApproved')):
        raise ValueError('Trilotop gallery reference changed its limited scope')
    if hashlib.sha256(Path('public' + path).read_bytes()).hexdigest() != digest:
        raise ValueError('Trilotop reference changed bytes')
    gallery_paths.setdefault(digest, set()).add('dist' + path)

    # The scoped lossless display derivatives are separately hash-pinned.
    # Permit only these exact paths, not arbitrary copies or embedded data URLs.
    for e in replacement['entries']:
        digest = e['sha256']
        derivative_path = f'/assets/images/normalized-display/{digest}.webp'
        if hashlib.sha256(Path('public' + derivative_path).read_bytes()).hexdigest() != e['normalizedDisplaySha256']:
            raise ValueError('Scoped normalized display copy changed bytes')
        gallery_paths.setdefault(digest, set()).add('dist' + derivative_path)

    # The four retired files and their display derivatives must not be in
    # the public bundle; historical copies are retained outside public/.
    if mode == 'production':
        for e in replacement['retiredPublicAssets']:
            for key in ('sourceSha256','displaySha256'):
                if e[key] in bundled:
                    raise ValueError('Retired image still appears in production: ' + e[key])

    if mode == 'production':
        if reconstruction_private.intersection(bundled):
            raise ValueError('Private reconstruction source or generated image in production bundle')
        leaked = {digest for digest in present - production_allowed
                  if not set(bundled[digest]).issubset(gallery_paths.get(digest, set()))}
        if leaked:
            details = '; '.join(f'{source}:{key} {digest} -> {", ".join(bundled[digest])}' for source, key, digest in records if digest in leaked)
            raise ValueError('Review-only image bytes present in regular web build: ' + details)
    if mode == 'review' and present != set(hashes):
        raise ValueError('Review-only image bytes missing from review web build')
    print(f'{mode}: {len(present)} of {len(hashes)} registered review/reference images in bundle')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=('production', 'review'))
    parser.add_argument('--require-fixtures', action='store_true')
    args = parser.parse_args()
    verify(args.mode, args.require_fixtures)
