#!/usr/bin/env python3
"""Validate and recover an existing unverified photo-review archive, offline.

Recovery preserves the original audit and hashes outside the checkout. Optional
staging prepares an internal build without changing photo approvals.
"""
import argparse
import hashlib
import json
import re
import shutil
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / 'src/data/catalog-review/pediatric-products.json'
PREFIX = 'src/data/catalog-review/'
SAFE = re.compile(r'^[a-z0-9][a-z0-9_-]*$')


def reconstruction_reference(record, evidence):
    """Return the private source path; reject unlabeled or malformed reconstructions."""
    plain = {'category', 'id', 'sha256'}
    if set(record) == plain:
        if evidence.get('imageOrigin') is not None:
            raise ValueError('Reconstruction provenance missing from registry')
        return None
    required = plain | {'imageOrigin', 'referenceSha256', 'referenceUrl', 'visualReview'}
    if set(record) != required or record.get('imageOrigin') != 'reference_reconstruction' or record.get('visualReview') != 'candidate_only':
        raise ValueError('Invalid reconstruction candidate provenance')
    ref_hash = record['referenceSha256']
    if not isinstance(ref_hash, str) or not re.fullmatch(r'[0-9a-f]{64}', ref_hash) or ref_hash == record['sha256']:
        raise ValueError('Invalid reconstruction reference checksum')
    source = urlparse(record['referenceUrl'])
    if source.scheme != 'https' or not source.hostname or source.username or source.password or record['referenceUrl'] != evidence.get('source'):
        raise ValueError('Invalid reconstruction reference URL')
    if any(evidence.get(field) != record[field] for field in required):
        raise ValueError('Reconstruction audit does not match registry')
    if any(evidence.get(field) is not False for field in ('photoApproved', 'clinicalApproved', 'productionDisplayAllowed')):
        raise ValueError('Reconstruction cannot grant approval')
    return f"references/{record['category']}/{record['id']}.webp"


def verify_reference_bytes(data, digest):
    if not 20 < len(data) <= 1024 * 1024 or data[:4] != b'RIFF' or data[8:12] != b'WEBP' or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Reconstruction reference bytes do not match audit')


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
            ref_path = reconstruction_reference(item, evidence)
            if ref_path:
                info = z.getinfo(ref_path)
                if not 20 < info.file_size <= 1024 * 1024:
                    raise ValueError('Invalid reference size')
                ref_bytes = z.read(info)
                verify_reference_bytes(ref_bytes, item['referenceSha256'])
                recovered.append((ref_path, ref_bytes))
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
    print(f'Recovered {len(keys)} unverified candidates; {len(flagged)} known photo issues; no approvals granted.')
    return len(keys)


# Exact private archive metadata pinned after the 2026-12-03 visual screening.
# This does not certify the underlying third-party photo or its reuse permission.
REVIEWED_ARCHIVE_DIGESTS = {
    ('b2cc64a07881beb469c02cfc7984c0533ddf1084104db6a474bda5a9c65425bb',
     'fe7ab582d49112fa24bcb3ae37b0b7be3a922f6b7fd5b944fca7f1b9d24e841c'),
}


def stage_candidates(source, destination, evidence_path, allow_subset=False, reviewed_archive=False):
    """Populate an empty disposable checkout with current photo references."""
    manifest_bytes = (source / 'photo-candidates.json').read_bytes()
    audit_bytes = (source / 'audit.json').read_bytes()
    if reviewed_archive and (hashlib.sha256(audit_bytes).hexdigest(), hashlib.sha256(manifest_bytes).hexdigest()) not in REVIEWED_ARCHIVE_DIGESTS:
        raise ValueError('Private visual archive was not screened at this exact digest')
    manifest = json.loads(manifest_bytes)
    audit = json.loads(audit_bytes)
    evidence = json.loads(evidence_path.read_text(encoding='utf8'))
    products = {(p['categoryId'], p['id']): p for p in evidence['products']}
    blocked = json.loads((source / 'known-photo-issues.json').read_text(encoding='utf8'))['flagged']
    target_manifest = destination / 'photo-candidates.json'
    target_photos = destination / 'candidate-photos'
    if target_photos.exists() or json.loads(target_manifest.read_text(encoding='utf8'))['candidates']:
        raise ValueError('Stage in a checkout with no existing base photo candidates')
    if blocked and not allow_subset:
        raise ValueError('Archive contains photos marked for replacement')
    blocked_hashes = {item['sha256'] for item in blocked}
    exclusions = json.loads((ROOT / PREFIX / 'photo-exclusions.json').read_text(encoding='utf8'))
    blocked_hashes.update(item['sha256'] for item in exclusions['blocked'])
    approved = json.loads((destination / 'photo-approvals.json').read_text(encoding='utf8'))['approved']
    approved_ids = {(item['category'], item['id']) for item in approved}
    reserved_hashes = {item['sha256'] for item in approved}
    for filename, field in (
        ('family-photo-candidates.json', 'candidates'),
        ('family-photo-library.json', 'entries'),
    ):
        registry = json.loads((destination / filename).read_text(encoding='utf8'))
        reserved_hashes.update(item['sha256'] for item in registry[field])
    candidates = {(item['category'], item['id']): item for item in manifest['candidates']}
    if len(candidates) != len(manifest['candidates']) or len(audit) != len(candidates):
        raise ValueError('Invalid candidate/audit identity')
    selected, excluded, seen = [], [], set()
    for item in audit:
        key = (item['category'], item['id'])
        category, pid = key
        if not all(isinstance(part, str) and SAFE.fullmatch(part) for part in key):
            raise ValueError('Unsafe candidate identity')
        relative = f'candidate-photos/{category}/{pid}.webp'
        record = candidates.get(key)
        if key in seen or not record or item['path'] != relative or item['sha256'] != record['sha256'] or item['status'] != 'visual_candidate':
            raise ValueError('Candidate audit mismatch')
        seen.add(key)
        data = (source / relative).read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if not 20 < len(data) <= 1024 * 1024 or data[:4] != b'RIFF' or data[8:12] != b'WEBP' or digest != item['sha256']:
            raise ValueError('Invalid candidate bytes')
        ref_path = reconstruction_reference(record, item)
        if ref_path:
            verify_reference_bytes((source / ref_path).read_bytes(), record['referenceSha256'])
        product = products.get(key)
        # A screened archive can supply a private recognition candidate for a
        # product with no current photo reference, but never override a conflicting
        # product or an already recorded source. All approval flags stay false.
        archived_match = bool(reviewed_archive and product
            and product.get('status') in ('retail_reference', 'manufacturer_reference')
            and product.get('photoStatus') == 'not_matched'
            and product.get('photoReference') is None
            and all(item.get(field) is False for field in ('photoApproved', 'clinicalApproved', 'productionDisplayAllowed')))
        reason = None
        if digest in blocked_hashes or (ref_path and record['referenceSha256'] in blocked_hashes):
            reason = 'marked for replacement'
        elif not archived_match and (not product or product.get('photoStatus') != 'front_match_candidate'
                or product.get('photoReference') != item['source']):
            reason = 'Photo source does not match the current product reference'
        elif key in approved_ids or digest in reserved_hashes:
            reason = 'Candidate duplicates an existing catalog photo'
        if reason:
            if not allow_subset:
                raise ValueError(f'{reason}: {pid}')
            excluded.append(dict(category=category, id=pid, reason=reason))
            continue
        reserved_hashes.add(digest)
        selected.append((record, relative, data))
    if not selected:
        raise ValueError('No eligible visual candidates to stage')
    staged_manifest = dict(schemaVersion=1, status='visual_review_only',
                           candidates=[record for record, _, _ in selected])
    with tempfile.TemporaryDirectory(prefix='.mano-stage-', dir=destination) as folder:
        temporary = Path(folder)
        for _, relative, data in selected:
            path = temporary / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        (temporary / 'manifest.json').write_text(json.dumps(staged_manifest, indent=2) + '\n', encoding='utf8')
        (temporary / 'candidate-photos').rename(target_photos)
        try:
            (temporary / 'manifest.json').replace(target_manifest)
        except OSError:
            shutil.rmtree(target_photos)
            raise
    print(json.dumps(dict(staged=len(selected), excluded=excluded, approved=0), ensure_ascii=False))
    return dict(staged=len(selected), excluded=excluded, approved=0)



if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('output', type=Path, nargs='?')
    parser.add_argument('--stage-candidates', action='store_true',
                        help='stage matched photos in the current disposable checkout')
    parser.add_argument('--allow-subset', action='store_true',
                        help='explicitly quarantine blocked, unmatched or duplicate candidates; never approves photos')
    parser.add_argument('--reviewed-archive', action='store_true',
                        help='allow pinned private visual-review sources only for records without a current photo reference')
    args = parser.parse_args()
    if args.reviewed_archive and not args.stage_candidates:
        parser.error('--reviewed-archive requires --stage-candidates')
    if args.allow_subset and not args.stage_candidates:
        parser.error('--allow-subset requires --stage-candidates')
    if args.stage_candidates:
        if args.output:
            parser.error('omit output when staging a review checkout')
        with tempfile.TemporaryDirectory(prefix='mano-photo-review-') as folder:
            recovered = Path(folder) / 'recovered'
            recover(args.archive, recovered)
            stage_candidates(recovered, ROOT / PREFIX, ROOT / 'src/data/clinical-rules/iran-product-evidence.json', args.allow_subset, args.reviewed_archive)
    elif args.output:
        recover(args.archive, args.output)
    else:
        parser.error('specify an output directory or --stage-candidates')
