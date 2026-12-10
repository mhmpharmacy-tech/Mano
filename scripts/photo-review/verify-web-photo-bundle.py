#!/usr/bin/env python3
"""Check real or synthetic review-only asset bytes in web build files and data URLs."""
import argparse
import base64
import hashlib
import json
import re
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
    if mode == 'production' and present:
        details = '; '.join(f'{source}:{key} {digest} -> {", ".join(bundled[digest])}' for source, key, digest in records if digest in present)
        raise ValueError('Review-only image bytes present in regular web build: ' + details)
    if mode == 'review' and present != set(hashes):
        raise ValueError('Review-only image bytes missing from review web build')
    print(f'{mode}: {len(present)} of {len(hashes)} review-only images in bundle')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=('production', 'review'))
    parser.add_argument('--require-fixtures', action='store_true')
    args = parser.parse_args()
    verify(args.mode, args.require_fixtures)
