#!/usr/bin/env python3
"""Check real or synthetic review-only asset bytes in web build files and data URLs."""
import argparse
import base64
import hashlib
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
    for path in Path('docs/review/packshots').glob('*/manifest.json'):
        records.extend((str(path), e.get('productKey', '?'), e['sha256']) for e in json.loads(path.read_text())['entries'])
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
    gallery_paths = {}
    for e in gallery['entries']:
        digest, path = e['sha256'], e['path']
        if not re.fullmatch(r'[a-f0-9]{64}', digest) or not re.fullmatch(r'/assets/images/(?:family-representatives/[a-f0-9]{64}|published-products/[a-f0-9]{64}|products/[a-z0-9-]+)\.(webp|png|jpg|jpeg)', path):
            raise ValueError('Unexpected gallery publication path')
        # The independent validator checks owner approvals AND the narrow
        # explicitly pinned alternate/general/recovered reference exceptions.
        if e.get('clinicalApprovalGranted') is not False or e.get('labelTextVerified') is not False:
            raise ValueError('Gallery reference scope changed')
        gallery_paths.setdefault(digest, set()).add('dist' + path)

    # Three independently authorized identification/related-form visuals, not
    # approved catalog products. Pin the actual archive and public bytes.
    special = (
        ('20261215-alfamino-recall-identification', 'alfamino-regional-original.png',
         '98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae',
         'recall-identification', 'family:alfamino-400-recall-review'),
        ('20261215-owner-emad-tamavir', 'tamavir-60-75.webp',
         '77b4be483e9ce3f8efaefe38ac4ef098c7c18b573debc9d1e56aa71aab383ad7',
         'related-form-references', 'family:tamavir-60-75'),
        ('20261215-owner-emad-tamavir', 'triamcinolone-emad-cream.webp',
         '0e511a87c4a534c7bb619a2b88157d3ebf0a0be56de6bfde5bfb9ed5816aaac8',
         'related-form-references', None),
    )
    for folder, filename, digest, directory, key in special:
        archive = Path('docs/review/packshots') / folder
        entries = json.loads((archive / 'manifest.json').read_text())['entries']
        matches = [e for e in entries if e.get('productKey') == key and e.get('file') == filename and e.get('sha256') == digest]
        if len(matches) != 1 or any(matches[0].get(flag) is not False for flag in ('photoApproved', 'clinicalApproved', 'labelVerified', 'runtimeImported', 'productionDisplayAllowed')):
            raise ValueError('Special gallery reference changed scope')
        if directory == 'recall-identification':
            if matches[0].get('recallHold') is not True:
                raise ValueError('Recall identification lost its hold')
        elif matches[0].get('ownerVisualApproved') is not True:
            raise ValueError('Related form lacks owner authorization')
        path = f'/assets/images/{directory}/{digest}{Path(filename).suffix}'
        for file in (archive / filename, Path('public' + path)):
            if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
                raise ValueError('Special gallery reference changed bytes')
        gallery_paths.setdefault(digest, set()).add('dist' + path)

    if mode == 'production':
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
