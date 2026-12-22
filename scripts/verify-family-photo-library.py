#!/usr/bin/env python3
"""Fail closed on identity, provenance, uniqueness or shared image byte drift."""
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'src/data/catalog-review'
CATALOG = ROOT / 'src/data/clinical-rules/family-care-intake.json'
SAFE = re.compile(r'^[a-z0-9][a-z0-9_-]*$')


def verify(data=DATA, catalog_path=CATALOG, exclusions_path=DATA / 'photo-exclusions.json'):
    library = json.loads((data / 'family-photo-library.json').read_text(encoding='utf8'))
    catalog = json.loads(catalog_path.read_text(encoding='utf8'))
    if library.get('schemaVersion') != 1 or not isinstance(library.get('entries'), list) or not isinstance(library.get('representatives'), dict):
        raise ValueError('Invalid photo library schema')
    products = {p['id']: p for p in catalog['products']}
    if len(products) != len(catalog['products']):
        raise ValueError('Duplicate product ID')
    exclusions = json.loads(exclusions_path.read_text(encoding='utf8'))
    if exclusions.get('schemaVersion') != 1 or not isinstance(exclusions.get('blocked'), list):
        raise ValueError('Invalid photo exclusion registry')
    blocked = {entry['sha256'] for entry in exclusions['blocked']}
    if any(not isinstance(h, str) or not re.fullmatch(r'[0-9a-f]{64}', h) for h in blocked):
        raise ValueError('Invalid excluded image checksum')
    groups, expected_files, hashes = {}, set(), set()
    for e in library['entries']:
        category, pid = e['category'], e['id']
        if not all(isinstance(s, str) and SAFE.fullmatch(s) for s in (category, pid)):
            raise ValueError('Unsafe photo key')
        product = products.get(pid)
        if not product or product['category'] != category:
            raise ValueError('Photo product identity mismatch')
        reported = product.get('reportedIdentity') or {}
        identity = e['packagingIdentity']
        for field in ('active', 'form', 'strength', 'manufacturer', 'pack'):
            value = identity.get(field)
            if not isinstance(value, str) or not value.strip() or value != reported.get(field):
                raise ValueError('Packaging identity missing or inconsistent: ' + field)
        origin = e.get('imageOrigin')
        if origin not in ('real_photograph', 'processed_photograph'):
            raise ValueError('Verified photo must declare real or processed photograph origin')
        if origin == 'processed_photograph':
            if not isinstance(e.get('sourceSha256'), str) or not re.fullmatch(r'[0-9a-f]{64}', e['sourceSha256']):
                raise ValueError('Processed photograph requires original checksum')
            if e['sourceSha256'] in blocked:
                raise ValueError('Known unsuitable original requires separate review')
            operations = e.get('processingOperations')
            if not isinstance(operations, list) or not operations or not all(isinstance(op, str) and op in ('crop', 'background_removal', 'lighting_normalization', 'format_conversion', 'resize') for op in operations):
                raise ValueError('Invalid non-destructive photo processing operations')
            if e.get('packageTextUnchanged') is not True:
                raise ValueError('Processed photograph requires unchanged package text attestation')
        image_source = urlparse(e.get('sourceImageUrl', ''))
        if image_source.scheme != 'https' or not image_source.hostname or image_source.username or image_source.password:
            raise ValueError('Missing source image provenance')
        evidence = e['identityReview']
        url = urlparse(evidence.get('sourceUrl', ''))
        if url.scheme != 'https' or not url.netloc or url.username or url.password or not evidence.get('reviewedBy', '').strip() or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', evidence.get('reviewedOn', '')) or evidence.get('status') != 'verified':
            raise ValueError('Missing identity review evidence')
        if e.get('reusePermission') != 'verified':
            raise ValueError('Image reuse permission is not verified')
        rel = f'family-photos/{category}/{pid}.webp'
        if rel in expected_files:
            raise ValueError('Duplicate photo key')
        expected_files.add(rel)
        b = (data / rel).read_bytes()
        digest = hashlib.sha256(b).hexdigest()
        if len(b) <= 20 or len(b) > 1024 * 1024 or b[:4] != b'RIFF' or b[8:12] != b'WEBP' or digest != e['sha256'] or digest in hashes:
            raise ValueError('Invalid or duplicate image bytes')
        if digest in blocked:
            raise ValueError('Known unsuitable photo must be replaced')
        hashes.add(digest)
        if category == 'medicine':
            group = tuple(identity[f] for f in ('active', 'form', 'strength'))
            if group in groups:
                raise ValueError('Multiple representative images for one medicine group')
            groups[group] = {'id': pid, 'name': product['name']}
    expected = {}
    for p in products.values():
        ident = p.get('reportedIdentity') or {}
        fields = tuple(ident.get(f) for f in ('active', 'form', 'strength'))
        if p['category'] == 'medicine' and all(isinstance(x, str) and x.strip() for x in fields) and fields in groups:
            expected[p['id']] = groups[fields]
    if library['representatives'] != expected:
        raise ValueError('Representative mapping does not match exact reported identity')
    folder = data / 'family-photos'
    actual = {str(p.relative_to(data)) for p in folder.rglob('*') if p.is_file()} if folder.exists() else set()
    if actual != expected_files:
        raise ValueError('Unregistered or missing family photos')
    print(f'Family photo library verified: {len(expected_files)} images, {len(expected)} mapped medicines')


if __name__ == '__main__':
    verify()
