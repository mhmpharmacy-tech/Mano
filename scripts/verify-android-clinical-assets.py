#!/usr/bin/env python3
"""Verify the exact shared clinical-review asset bytes inside a synthetic review APK."""
import sys
import zipfile
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / 'src/data/clinical-rules'
REQUIRED = (
    'unified-product-review.json',
    'ingredient-clinical-review.json',
    'iran-product-evidence.json',
    'family-care-intake.json',
    'quantitative-evidence-display.json',
    'quantitative-comparison-review.json',
    'ingredient-overlap-review.json',
    'pediatric-pharmacotherapy-kb.json',
    'pediatric-lab-review-index.json',
)


def verify(apk, source=SOURCE):
    with zipfile.ZipFile(apk) as archive:
        names = archive.namelist()
        for relative in REQUIRED:
            name = 'assets/' + relative
            if names.count(name) != 1:
                raise ValueError(f'Clinical asset missing or duplicated: {name}')
            if archive.read(name) != (source / relative).read_bytes():
                raise ValueError(f'Clinical asset bytes differ: {name}')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: verify-android-clinical-assets.py <review.apk>')
    verify(sys.argv[1])
    print(f'{len(REQUIRED)} shared clinical assets match exact source bytes.')
