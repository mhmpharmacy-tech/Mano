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
        entries = json.loads(path.read_text())['entries']
        if path.parent.name == '20261221-pediatric-acetaminophen-reconstructions':
            # Keep both originals and generated review copies out of production;
            # the lossy/lossless public derivative is a separate pinned asset.
            for e in entries:
                if e.get('origin') != 'reference_reconstruction' or e.get('labelTextVerified') is not False or e.get('clinicalApproval') is not False:
                    raise ValueError('Unexpected Atlas reconstruction provenance')
                for field in ('source', 'generated'):
                    digest = e[field + 'Sha256']
                    original = Path(e[field])
                    if original.parent != path.parent or not re.fullmatch(r'[a-f0-9]{64}', digest) or hashlib.sha256(original.read_bytes()).hexdigest() != digest:
                        raise ValueError('Atlas reconstruction evidence hash mismatch')
                    records.append((str(path), e['key'], digest))
            continue
        records.extend((str(path), e.get('productKey', '?'), e['sha256']) for e in entries)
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
    # Retired derivatives are audit evidence only, not review-build candidates.
    retired = Path('docs/review/retired-public-assets/20261225')
    manifest = json.loads((retired / 'manifest.json').read_text())
    if manifest.get('schemaVersion') != 1 or manifest.get('mode') != 'retired_public_regression_archive':
        raise ValueError('Unexpected retired asset archive schema')
    retired_paths = set()
    for entry in manifest['entries']:
        file, digest = entry['file'], entry['sha256']
        if (not re.fullmatch(r'(?:lusidamin-normalized|lusidamin-studio|normalized|studio)/[a-f0-9]{64}\.webp', file)
                or not re.fullmatch(r'[a-f0-9]{64}', digest)
                or file in retired_paths or entry['productKey'] is not None
                or any(entry.get(flag) is not False for flag in ('photoApproved', 'labelVerified', 'clinicalApproved', 'runtimeImported'))):
            raise ValueError('Invalid retired asset archive entry')
        image = retired / file
        if image.is_symlink() or not image.is_file() or hashlib.sha256(image.read_bytes()).hexdigest() != digest:
            raise ValueError('Retired asset archive checksum mismatch: ' + file)
        if digest in bundled:
            raise ValueError('Retired derivative appears in web build: ' + file)
        retired_paths.add(file)
    if retired_paths != {p.relative_to(retired).as_posix() for p in retired.rglob('*.webp')} or not retired_paths:
        raise ValueError('Retired asset archive inventory mismatch')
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

    # Thymex is an explicitly authorized supplemental reconstruction. Allow only
    # its pinned public path, while retaining the original archive restrictions.
    thymex = json.loads((root / 'thymex-public-reconstruction.json').read_text())
    authorization = json.loads((root / '20261221-reconstruction-authorization.json').read_text())
    matches = [e for e in authorization['entries'] if e['productKey'] == thymex['productKey']]
    digest, path = thymex['sha256'], thymex['path']
    if (len(matches) != 1 or matches[0].get('disposition') != 'supplemental_visual'
            or matches[0].get('ownerVisualApproved') is not True
            or thymex.get('clinicalApprovalGranted') is not False
            or thymex.get('labelTextVerified') is not False
            or thymex.get('visualKind') != 'reference_reconstruction'
            or path != f'/assets/images/reference-reconstructions/{digest}.webp'
            or not re.fullmatch(r'[a-f0-9]{64}', digest)
            or hashlib.sha256(Path('public' + path).read_bytes()).hexdigest() != digest):
        raise ValueError('Invalid Thymex supplemental reference')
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
