#!/usr/bin/env python3
"""Verify internal-review APK assets against the exact shared catalog source bytes."""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'src/data/catalog-review'
fixed = ('iran-visual-decisions.json', 'iran-packshot-pins.json', 'form-atlas.json', 'form-atlas.webp', 'photo-approvals.json',
         'photo-candidates.json', 'family-photo-candidates.json', 'family-photo-library.json', 'family-reference-photos.json', 'photo-exclusions.json')
registries = (('photo-approvals.json', 'approved', 'photos'),
              ('photo-candidates.json', 'candidates', 'candidate-photos'),
              ('family-photo-candidates.json', 'candidates', 'family-candidate-photos'),
              ('family-photo-library.json', 'entries', 'family-photos'),
              ('family-reference-photos.json', 'entries', 'family-reference-photos'))


def verify(apk, source):
    exclusions = json.loads((source / 'photo-exclusions.json').read_text())
    if exclusions.get('schemaVersion') != 1:
        raise ValueError('Invalid photo exclusion registry')
    blocked = {item['sha256'] for item in exclusions['blocked']}
    with zipfile.ZipFile(apk) as archive:
        names = archive.namelist()
        for path in fixed:
            name = 'assets/' + path
            if names.count(name) != 1 or archive.read(name) != (source / path).read_bytes():
                raise ValueError(f'Shared asset missing, duplicated or changed: {name}')
        for registry, field, folder in registries:
            entries = json.loads((source / registry).read_text())[field]
            expected = set()
            for entry in entries:
                category, identifier = entry['category'], entry['id']
                if entry['sha256'] in blocked:
                    raise ValueError('Known unsuitable photo must be replaced')
                if any(not isinstance(part, str) or not part or part in ('.', '..') or '/' in part or '\\' in part for part in (category, identifier)):
                    raise ValueError('Unsafe asset identifier')
                relative = f'{folder}/{category}/{identifier}.webp'
                if relative in expected:
                    raise ValueError(f'Duplicate registry path: {relative}')
                expected.add(relative)
                data = (source / relative).read_bytes()
                if hashlib.sha256(data).hexdigest() != entry['sha256']:
                    raise ValueError(f'Source checksum mismatch: {relative}')
                name = 'assets/' + relative
                if names.count(name) != 1 or archive.read(name) != data:
                    raise ValueError(f'APK asset mismatch: {name}')
            actual = [n.removeprefix('assets/') for n in names if n.startswith('assets/' + folder + '/') and not n.endswith('/')]
            if len(actual) != len(expected) or set(actual) != expected:
                raise ValueError(f'Unexpected or missing APK files in {folder}')
        for path in (source.parents[2] / 'docs/review/packshots').glob('*/*'):
            if path.is_file():
                name = 'assets/' + path.parent.name + '/' + path.name
                if names.count(name) != 1 or archive.read(name) != path.read_bytes():
                    raise ValueError(f'Archived review asset mismatch: {name}')
    print('Shared review assets match the source; approved photos:', len(json.loads((source / 'photo-approvals.json').read_text())['approved']))


def verify_standard(apk, source):
    """Review-only registries and image payloads must not ship in a standard APK."""
    reference = json.loads((source / 'family-reference-photos.json').read_text())
    if reference.get('status') != 'exact_product_reference_review_only':
        raise ValueError('Invalid exact-reference registry')
    restricted_hashes = {entry['sha256'] for entry in reference['entries']}
    archived = source.parents[2] / 'docs/review/packshots'
    restricted_hashes.update(hashlib.sha256(p.read_bytes()).hexdigest() for p in archived.glob('*/*') if p.is_file())
    retired = source.parents[2] / 'docs/review/retired-public-assets'
    restricted_hashes.update(hashlib.sha256(p.read_bytes()).hexdigest() for p in retired.rglob('*.webp') if p.is_file())
    if not restricted_hashes:
        raise ValueError('Missing review-only reference checksums')
    with zipfile.ZipFile(apk) as archive:
        for info in archive.infolist():
            name = info.filename
            if info.is_dir():
                continue
            if re.match(r'assets/202[0-9]{5}[^/]*/', name) or name in {'assets/' + p for p in fixed} or any(
                name.startswith('assets/' + folder + '/') for _, _, folder in registries
            ):
                raise ValueError(f'Review-only asset leaked into standard APK: {name}')
            if name.startswith('assets/') and hashlib.sha256(archive.read(info)).hexdigest() in restricted_hashes:
                raise ValueError(f'Exact-reference image leaked under a different asset name: {name}')

        # Independently verify exact public projection, not just its absence of restricted bytes.
        exclusions = json.loads((source / 'photo-exclusions.json').read_text())
        if exclusions.get('schemaVersion') != 1:
            raise ValueError('Invalid photo exclusions')
        blocked = restricted_hashes | {entry['sha256'] for entry in exclusions['blocked']}
        public = json.loads((source / 'published-product-photos.json').read_text())
        aliases = {
            'variant:var_iron_sideral': '/assets/images/products/sideral-gocce.webp',
            'variant:var_iron_irofix_syrup': '/assets/images/products/irofix-syrup-150.webp',
        }
        if public.get('schemaVersion') != 1 or public.get('publicationScope') != 'package_visual_only':
            raise ValueError('Invalid public registry')
        studio = json.loads((source / 'studio-packshots-manifest.json').read_text())
        if studio.get('schemaVersion') != 1 or studio.get('canvasSize') != 800:
            raise ValueError('Invalid studio derivative manifest')
        by_digest = studio['bySourceSha256']
        expected = []
        selected_payloads = {}
        for entry in public['entries']:
            key, path, digest = entry['productKey'], entry['path'], entry['sha256']
            if not re.fullmatch('[a-f0-9]{64}', digest):
                raise ValueError('Invalid public hash')
            canonical = key.startswith(('base:', 'family:')) and re.fullmatch(
                rf'/assets/images/published-products/{digest}[.](webp|jpg|png)', path)
            if digest in blocked or not (canonical or aliases.get(key) == path):
                continue
            original = (source.parents[2] / ('public' + path)).read_bytes()
            if hashlib.sha256(original).hexdigest() != digest:
                raise ValueError('Original public visual bytes changed: ' + path)
            derivative = by_digest.get(digest)
            asset_path, payload = path, original
            if derivative is not None:
                studio_path, studio_digest = derivative['studioPath'], derivative['studioSha256']
                if (derivative.get('sourceSha256') != digest
                        or derivative.get('width') != 800 or derivative.get('height') != 800
                        or not re.fullmatch(rf'/assets/images/studio-packshots/(?:published|representatives|products|catalog|references)/{digest}[.]webp', studio_path)
                        or not re.fullmatch('[a-f0-9]{64}', studio_digest)
                        or studio_digest in blocked):
                    raise ValueError('Invalid derivative binding for public visual: ' + key)
                payload = (source.parents[2] / ('public' + studio_path)).read_bytes()
                if hashlib.sha256(payload).hexdigest() != studio_digest:
                    raise ValueError('Public studio derivative bytes changed: ' + studio_path)
                asset_path = studio_path
                entry = dict(entry, studioPath=studio_path, studioSha256=studio_digest)
            expected.append(entry)
            previous = selected_payloads.setdefault(asset_path, payload)
            if previous != payload:
                raise ValueError('Conflicting public visual payload: ' + asset_path)
        prefix = 'assets/published-package-visuals/'
        expected_names = {prefix + 'registry.json'}
        names = archive.namelist()
        registry_path = prefix + 'registry.json'
        if names.count(registry_path) != 1 or json.loads(archive.read(registry_path)) != dict(public, entries=expected):
            raise ValueError('Incorrect public visual registry projection')
        for path, payload in selected_payloads.items():
            name = prefix + path.removeprefix('/assets/images/')
            if names.count(name) != 1 or archive.read(name) != payload:
                raise ValueError(f'Public visual missing or changed: {name}')
            expected_names.add(name)
        if {name for name in names if name.startswith(prefix) and not name.endswith('/')} != expected_names:
            raise ValueError('Unexpected public visual assets')
    print('Standard APK excludes review-only registries and exact reference image bytes; public projection verified')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--standard':
        verify_standard(sys.argv[2], root)
    elif len(sys.argv) == 2:
        verify(sys.argv[1], root)
    else:
        raise SystemExit('Usage: verify-android-shared-assets.py [--standard] <apk>')
