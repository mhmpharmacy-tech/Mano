"""Normalize independently retrieved public package references without altering label text."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ORIGINALS = ROOT / 'docs/review/source-originals/20261221-pediatric-market'
OUTPUT = ROOT / 'public/assets/images/products'
SOURCES = {
    'salbutamol-exir-120': 'salbutamol-exir.jpg',
    'salbutamol-raha-120': 'salbutamol-raha.webp',
    'lorextadin-kharazmi-120': 'lorextadin.jpg',
    'firooz-glycerin-soap-100': 'firooz-glycerin.png',
}


def extract_exir_bottle(image):
    # The manufacturer's original is a promotional scene. Isolate only its
    # unobstructed front bottle; the printed package is left unchanged.
    outline = [(261,185),(270,177),(286,174),(348,174),(369,178),(376,185),
               (377,204),(375,229),(375,246),(372,258),(380,270),(392,282),
               (402,300),(411,322),(416,345),(417,549),(414,578),(409,602),
               (397,621),(377,634),(353,640),(282,641),(258,634),(240,619),
               (229,599),(224,576),(221,549),(221,350),(225,328),(233,306),
               (244,286),(259,269),(265,257),(263,243),(260,223),(260,197)]
    width, height = image.size
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon([(round(x * width / 1000), round(y * height / 705))
                                  for x, y in outline], fill=255)
    result = image.convert('RGBA')
    result.putalpha(mask)
    return result


for slug, filename in SOURCES.items():
    with Image.open(ORIGINALS / filename) as source:
        image = source.convert('RGBA')
    if slug == 'salbutamol-exir-120':
        image = extract_exir_bottle(image)
    white = Image.new('RGBA', image.size, 'white')
    white.alpha_composite(image)
    rgb = white.convert('RGB')
    difference = ImageChops.difference(rgb, Image.new('RGB', rgb.size, 'white'))
    mask = difference.convert('L').point(lambda value: 255 if value > 24 else 0)
    box = mask.getbbox()
    if not box:
        raise ValueError(f'Empty image: {slug}')
    product = rgb.crop(box)
    scale = 1312 / max(product.size)
    product = product.resize(tuple(round(d * scale) for d in product.size), Image.Resampling.LANCZOS)
    canvas = Image.new('RGB', (1600, 1600), 'white')
    canvas.paste(product, ((1600-product.width)//2, (1600-product.height)//2))
    canvas.save(OUTPUT / f'mano-intake-{slug}.webp', lossless=True, method=6)
