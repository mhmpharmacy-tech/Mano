#!/usr/bin/env python3
"""Read-only MANO image SOP audit; never grants identity or clinical approval."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops

SIDE = 1600
TARGET = 1312
TOLERANCE = 16
REGISTRIES = ('published-product-photos.json', 'family-representative-visuals.json')


def inspect(path, expected_hash=None):
    result = {'path': str(path), 'issues': [], 'manual_review_required': True}
    issues = result['issues']
    try:
        raw = path.read_bytes()
        result['sha256'] = hashlib.sha256(raw).hexdigest()
        if expected_hash and result['sha256'] != expected_hash:
            issues.append('hash_mismatch')
        with Image.open(path) as im:
            result.update(format=im.format, size=list(im.size))
            if im.format != 'WEBP':
                issues.append('not_webp')
            elif raw[12:16] != b'VP8L':
                offset, lossless = 12, False
                while offset + 8 <= len(raw):
                    tag = raw[offset:offset+4]
                    length = int.from_bytes(raw[offset+4:offset+8], 'little')
                    if tag == b'VP8L':
                        lossless = True
                    offset += 8 + length + (length & 1)
                if not lossless:
                    issues.append('not_lossless_webp')
            if im.size != (SIDE, SIDE):
                issues.append('wrong_canvas')
            if getattr(im, 'n_frames', 1) != 1:
                issues.append('animated')
            if im.mode != 'RGB':
                issues.append('not_rgb')
            rgb = im.convert('RGB')
            w, h = rgb.size
            strips = [rgb.crop(b) for b in ((0,0,w,1),(0,h-1,w,h),(0,0,1,h),(w-1,0,w,h))]
            if any(s.getextrema() != ((255,255),(255,255),(255,255)) for s in strips):
                issues.append('nonwhite_outer_border')
            diff = ImageChops.difference(rgb, Image.new('RGB', rgb.size, 'white'))
            bbox = diff.point(lambda x: 255 if x > 7 else 0).getbbox()
            result['estimated_content_bbox'] = bbox
            if not bbox:
                issues.append('empty_image')
            elif im.size == (SIDE, SIDE):
                l,t,r,b = bbox
                result['estimated_occupancy'] = round(max(r-l,b-t)/SIDE, 4)
                if abs(max(r-l,b-t)-TARGET) > TOLERANCE:
                    issues.append('estimated_scale_outside_tolerance')
                if max(abs((l+r)/2-SIDE/2),abs((t+b)/2-SIDE/2)) > TOLERANCE:
                    issues.append('estimated_center_outside_tolerance')
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        issues.append('unreadable_image')
        result['error'] = str(error)
    return result


def audit_display(root):
    """Audit presentation derivatives independently of preserved source originals."""
    root = Path(root)
    public = (root / 'public').resolve()
    data = root / 'src/data/catalog-review'
    manifest = json.loads((data / 'normalized-display-photos.json').read_text(encoding='utf-8'))
    rows = []
    seen = set()
    for entry in manifest['entries']:
        source = entry['sourcePath']
        display = entry['displayPath']
        if not source.startswith('/assets/images/') or not display.startswith('/assets/images/normalized-display/'):
            raise ValueError('invalid display registry path')
        src = (public / source.lstrip('/')).resolve()
        dst = (public / display.lstrip('/')).resolve()
        if not src.is_relative_to(public) or not dst.is_relative_to(public):
            raise ValueError('invalid display registry path')
        row = inspect(dst, entry['displaySha256'])
        row.update(source_path=source, product_keys=entry['productKeys'],
                   display_allowed=entry['displayAllowed'], registry='normalized-display-photos.json')
        if source in seen:
            row['issues'].append('duplicate_source_path')
        seen.add(source)
        try:
            if hashlib.sha256(src.read_bytes()).hexdigest() != entry['sourceSha256']:
                row['issues'].append('source_hash_mismatch')
        except OSError:
            row['issues'].append('source_unreadable')
        if entry['displayAllowed'] is not True:
            row['issues'].append('display_held')
        if entry.get('clinicalApprovalGranted') is not False:
            row['issues'].append('invalid_clinical_boundary')
        rows.append(row)
    # Every currently registered display source must have a derivative mapping.
    expected = {e['path'] for name in REGISTRIES
                for e in json.loads((data / name).read_text(encoding='utf-8'))['entries']}
    for source in sorted(expected - seen):
        rows.append({'path': source, 'issues': ['missing_display_mapping'],
                     'manual_review_required': True, 'registry': 'normalized-display-photos.json'})
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('.'))
    parser.add_argument('--images', type=Path, nargs='+')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--strict', action='store_true')
    parser.add_argument('--display', action='store_true', help='audit normalized display derivatives and preserved source hashes')
    args = parser.parse_args()
    if args.display and args.images:
        parser.error('--display and --images are mutually exclusive')
    if args.display:
        rows = audit_display(args.root)
    elif args.images:
        rows = [inspect(p) for p in args.images]
    else:
        rows = []
        for name in REGISTRIES:
            registry = args.root/'src/data/catalog-review'/name
            for entry in json.loads(registry.read_text(encoding='utf-8'))['entries']:
                path = args.root/'public'/entry['path'].lstrip('/')
                if not path.resolve().is_relative_to((args.root/'public').resolve()):
                    raise ValueError('invalid registry path')
                row = inspect(path, entry.get('sha256'))
                row.update(product_key=entry.get('productKey'), registry=name)
                rows.append(row)
    summary = {'scope': 'technical_display_only' if args.display else 'technical_only', 'count': len(rows), 'technical_pass': sum(not r['issues'] for r in rows), 'needs_correction': sum(bool(r['issues']) for r in rows), 'items': rows}
    report = json.dumps(summary, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(report+'\n', encoding='utf-8')
    else:
        print(report)
    return int(args.strict and summary['needs_correction'] > 0)


if __name__ == '__main__':
    raise SystemExit(main())
