# Product photo import and approval

1. Extract the supplied MANO-product-assets.zip locally. Use only its public/assets/images/products folder. Do not import design-previews-not-for-clinical-use.
2. On this branch, run `npm run photos:import -- /absolute/path/to/extracted/folder`. The script checks all three mappings, WebP container and size, then writes the real files and prints their SHA-256 values. It cannot grant clinical approval.
3. For each file verify original label, manufacturer, exact variant and reuse permission. Record approval and the actual SHA-256 in docs/product-photo-review.json only after review. The UI otherwise shows an honest placeholder. Do not approve the wrong product or a reconstructed medical label.
4. Commit the actual files and review manifest. Run npm run check, npm run build, npm run verify:web-build and the browser suite. The existing required-image test must pass with real files, not a bypass.
5. Seven candidate products are staged in docs/product-candidates.json only. Do not add them to runtime dosing or comparison records before primary-source and pharmacist review. Multi-brand records need exact variant selection. Do not hotlink retailer images or repurpose disinfectant instructions as detergent instructions.

## Direct upload or Git patch

A minimal three-image archive (`MANO-PR59-ready-assets.zip`) and a binary Git patch (`MANO-PR59-photo-import.patch`) were prepared outside the repository. Extract the archive and upload the three WebP files to `public/assets/images/products/` on the existing PR branch, or apply the patch locally with `git apply --check` followed by `git apply`. The exact SHA-256 values are recorded as `expectedImportSha256`. These hashes are provenance only; `approvedSha256` and approval status must remain unset until review. No clinical data changes or automatically approved assets are included.
