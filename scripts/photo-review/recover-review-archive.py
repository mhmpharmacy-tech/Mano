#!/usr/bin/env python3
"""Validate and recover an existing unverified photo-review archive, offline.

This never changes the repository or approves images. Output is a new directory
outside the checkout and retains the original audit, hashes and review status.
"""
import argparse
import hashlib
import json
import re
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / 'src/data/catalog-review/pediatric-products.json'
PREFIX = 'src/data/catalog-review/'
SAFE = re.compile(r'^[a-z0-9][a-z0-9_-]*$')


def recover(archive, output, catalog=CATALOG):
    output = Path(output).resolve()
    if output == ROOT or ROOT in output.parents or output.exists():
        raise ValueError('Output must be a new directory outside the repository')
    products = json.loads(Path(catalog).read_text(encoding='utf8'))['categories']
    product_ids = {(c['id'], p['id']) for c in products for p in c['products']}
    with zipfile.ZipFile(archive) as z:
        names = z.namelist()
        if len(names) != len(set(names)):
            raise ValueError('Duplicate archive entry')
        for name in (PREFIX + 'photo-candidates.json', 'audit.json'):
            info = z.getinfo(name)
            if info.file_size > 1_000_000:
                raise ValueError('Oversized manifest')
        manifest_bytes = z.read(PREFIX + 'photo-candidates.json')
        audit_bytes = z.read('audit.json')
        manifest, audit = json.loads(manifest_bytes), json.loads(audit_bytes)
        if manifest.get('schemaVersion') != 1 or manifest.get('status') != 'visual_review_only' or not isinstance(manifest.get('candidates'), list) or not manifest['candidates'] or not isinstance(audit, list):
            raise ValueError('Invalid review manifest')
        audit_by_key = {}
        for item in audit:
            key = (item['category'], item['id'])
            if key in audit_by_key:
                raise ValueError('Duplicate audit identity')
            audit_by_key[key] = item
        recovered, hashes, keys = [], set(), set()
        for item in manifest['candidates']:
            category, pid = item['category'], item['id']
            if not all(isinstance(s, str) and SAFE.fullmatch(s) for s in (category, pid)):
                raise ValueError('Unsafe identity')
            key = (category, pid)
            if key in keys or key not in product_ids:
                raise ValueError('Duplicate or unknown product identity')
            keys.add(key)
            relative = f'candidate-photos/{category}/{pid}.webp'
            evidence = audit_by_key.get(key) or {}
            source = urlparse(evidence.get('source', ''))
            if evidence.get('status') != 'visual_candidate' or evidence.get('path') != relative or evidence.get('sha256') != item['sha256'] or source.scheme != 'https' or not source.netloc:
                raise ValueError('Audit does not match candidate identity, hash or source')
            info = z.getinfo(PREFIX + relative)
            if not 20 < info.file_size <= 1024 * 1024:
                raise ValueError('Invalid image size')
            image = z.read(info)
            digest = hashlib.sha256(image).hexdigest()
            if image[:4] != b'RIFF' or image[8:12] != b'WEBP' or digest != item['sha256'] or digest in hashes:
                raise ValueError('Invalid, changed or duplicate image')
            hashes.add(digest)
            recovered.append((relative, image))
        if keys != set(audit_by_key):
            raise ValueError('Audit and candidate lists differ')
    exclusions = json.loads((ROOT / 'src/data/catalog-review/photo-exclusions.json').read_text(encoding='utf8'))
    blocked = {item['sha256']: item for item in exclusions['blocked']}
    flagged = [blocked[item['sha256']] for item in manifest['candidates'] if item['sha256'] in blocked]
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.mano-recover-', dir=output.parent) as temp:
        staging = Path(temp) / 'recovered'
        staging.mkdir()
        for relative, image in recovered:
            path = staging / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(image)
        (staging / 'photo-candidates.json').write_bytes(manifest_bytes)
        (staging / 'audit.json').write_bytes(audit_bytes)
        (staging / 'known-photo-issues.json').write_text(json.dumps({'schemaVersion':1,'flagged':flagged}, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
        (staging / 'README.txt').write_text('UNVERIFIED VISUAL CANDIDATES ONLY. Not approved, not verified packaging, not for publication.\n', encoding='utf8')
        staging.rename(output)
    print(f'Recovered {len(recovered)} unverified candidates; {len(flagged)} known photo issues; no approvals granted.')
    return len(recovered)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    recover(args.archive, args.output)
