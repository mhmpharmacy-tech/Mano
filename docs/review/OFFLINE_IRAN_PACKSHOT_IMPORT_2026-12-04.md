# Offline Iranian packshot import — 2026-12-04

This repository is public. Do not commit unverified third-party image assets. The four local WebP candidates (Liposofer Forte, Chymublock 5 and 10, NAN Comfort) remain a separate review ZIP; the archive is not embedded here. The NAN reference was obtained through web rendering, not a direct original-file download; AI reconstruction was not selected. All four remain unapproved.

In a disposable local checkout, install Pillow then run:
```
python scripts/photo-review/import-offline-iran-packshots.py /path/to/mano_iran_four_candidate_webp_20261204.zip
python scripts/photo-review/import-offline-iran-packshots.py /path/to/mano_iran_four_candidate_webp_20261204.zip --stage-local-review
```
Default is validation only. Staging writes existing review-only registry and WebP folder; it is not a public release or clinical approval. Never commit the resulting image files unless rights and exact product identity have been verified. The original photo workflow's 403 remains an acquisition limitation. Reconstruction candidates require explicit prohibition on label use and must have an inspected exact Iranian reference.
