#!/usr/bin/env python3
"""Verify the committed seven-image bank without any optional ZIP or downloaded overlay."""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BANK = ROOT / 'docs/review/packshots/20261212-accepted-iran'
DATA = ROOT / 'src/data/catalog-review'
FLAGS = ('photoApproved', 'labelVerified', 'clinicalApproved', 'runtimeImported', 'productionDisplayAllowed')

def verify():
    pins = {r['productKey']: r for r in json.loads((DATA / 'iran-packshot-pins.json').read_text())['entries']}
    accepted = {r['productKey']: r for r in json.loads((DATA / 'iran-visual-decisions.json').read_text())['entries'] if r['visualMatchApproved'] is True}
    manifest = json.loads((BANK / 'manifest.json').read_text())
    assert manifest['schemaVersion'] == 1 and manifest['mode'] == 'private_iran_reference_review_only'
    assert all(manifest.get(f) is False for f in FLAGS)
    assert len(manifest['entries']) == len(accepted) == 7
    expected = {'manifest.json'}
    pixels = set()
    keys = set()
    for r in manifest['entries']:
        key = r['productKey']
        assert key in accepted and key not in keys
        keys.add(key)
        pin = pins[key]
        assert all(r[k] == pin[k] for k in ('productKey', 'sha256', 'file', 'width', 'height'))
        assert r['sha256'] == accepted[key]['sha256']
        assert r['origin'] == 'iran_package_reference' and all(r.get(f) is False for f in FLAGS)
        assert 'representativeFor' not in r and r['file'] == Path(r['file']).name
        path = BANK / r['file']
        assert not path.is_symlink() and path.is_file()
        assert hashlib.sha256(path.read_bytes()).hexdigest() == r['sha256']
        with Image.open(path) as im:
            im.load()
            assert im.size == (r['width'], r['height']) and getattr(im, 'n_frames', 1) == 1
            assert im.format in {'JPEG', 'PNG', 'WEBP'}
            digest = hashlib.sha256(str(im.size).encode() + im.convert('RGBA').tobytes()).hexdigest()
            assert digest not in pixels
            pixels.add(digest)
        expected.add(r['file'])
    assert {p.name for p in BANK.iterdir()} == expected
    print('Seven persistent original image files match visual decisions, exact pins and decoded dimensions')

if __name__ == '__main__':
    verify()
