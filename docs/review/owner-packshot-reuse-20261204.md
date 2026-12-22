# Reuse of existing owner-approved package image — 2026-12-04

Scope: reuse the already owner-approved SiderAL Gocce INT. packaging image in the internal catalog review, with unchanged bytes. The existing photo review record `var_iron_sideral` in `docs/product-photo-review.json` records the owner's approval of supplied packaging for transfer on 2026-12-01. Current visual check of the repository image shows SiderAL Gocce INT., 30 mL bottle and 1.9 g stick; corresponds to the reported base identity `pharmanutra-sideral-gocce`. No new licensing claim, label verification, clinical approval, or new public release. This is not a representative for other iron products.

- Existing asset: `public/assets/images/products/sideral-gocce.webp`.
- Reused Git blob: `df9da6b3fb7a690a24b25179bd107d7cc5e9e482`.
- Expected SHA-256: `f00d3c3c9b9d05c64fbbac251f0950f7562ca7abbdbf926e99916bce946ea324`; CI verifies exact bytes in both builds.
- Shared review path: `src/data/catalog-review/photos/iron/pharmanutra-sideral-gocce.webp`.
- Existing Ferro Fort Children image is excluded from this import because the image visibly contains a third-party watermark; preserve the original unchanged pending a clean authorized replacement. PediaBest Iron is not mapped: exact identity and compatible file need review. No family photos newly approved.

The synthetic review test now compares the approval manifest with its initial baseline, and explicitly prohibits approving the synthetic product; its safety assertions are retained. Existing product catalog metadata and storage evidence are not changed.
