#!/usr/bin/env python3
"""Prepare private white-background packshots from original local files, never redraw.
Requires Pillow. Output is lossless PNG; no resampling, color edits, or inferred pixels.
Opaque backgrounds are retained. Crop only through a user-specified rectangle.
No runtime publication or clinical approval is granted by this tool.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops


def prepare(source, destination, crop=None, pad=24):
    if pad < 0 or pad > 2048:
        raise ValueError('Padding must be between 0 and 2048 pixels')
    if destination.exists() or destination.with_suffix('.json').exists():
        raise FileExistsError('Refusing to overwrite an existing review asset')
    raw = source.read_bytes()
    with Image.open(source) as image:
        if getattr(image, 'n_frames', 1) != 1:
            raise ValueError('Animated images are not supported')
        original = image.convert('RGBA')
    if crop is not None:
        l, t, r, b = crop
        if not (0 <= l < r <= original.width and 0 <= t < b <= original.height):
            raise ValueError('Crop must be inside original image')
        original = original.crop(crop)
    white = Image.new('RGBA', original.size, (255, 255, 255, 255))
    product = Image.alpha_composite(white, original).convert('RGB')
    canvas = Image.new('RGB', (product.width + 2*pad, product.height + 2*pad), 'white')
    canvas.paste(product, (pad, pad))
    destination.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(destination, format='PNG')
    with Image.open(destination) as check:
        region = check.convert('RGB').crop((pad, pad, pad+product.width, pad+product.height))
        if ImageChops.difference(region, product).getbbox() is not None:
            raise ValueError('Output pixels differ from source composite')
    evidence = {'source': source.name, 'sourceSha256': hashlib.sha256(raw).hexdigest(),
                'outputSha256': hashlib.sha256(destination.read_bytes()).hexdigest(),
                'width': canvas.width, 'height': canvas.height, 'crop': crop, 'padding': pad,
                'processing': 'lossless crop/pad/alpha-to-white only', 'sourceCompositePixelsVerified': True,
                'identityVerified': False, 'ownerVisualApproved': False,
                'labelTextVerified': False, 'clinicalApprovalGranted': False,
                'publicationAuthorized': False}
    destination.with_suffix('.json').write_text(json.dumps(evidence, indent=2)+'\n')
    return evidence


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    parser.add_argument('--crop', nargs=4, type=int)
    parser.add_argument('--pad', type=int, default=24)
    args = parser.parse_args()
    print(json.dumps(prepare(args.source, args.destination, args.crop, args.pad), indent=2))
