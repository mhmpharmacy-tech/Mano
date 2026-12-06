#!/usr/bin/env python3
"""Verify internal-review APK assets against the exact shared catalog source bytes."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'src/data/catalog-review'
fixed = ('form-atlas.json', 'form-atlas.webp', 'photo-approvals.json',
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
    print('Shared review assets match the source; approved photos:', len(json.loads((source / 'photo-approvals.json').read_text())['approved']))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: verify-android-shared-assets.py <review.apk>')
    verify(sys.argv[1], root)
