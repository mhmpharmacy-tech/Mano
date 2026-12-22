# Local package photo integration

Both opt-in review surfaces use the same path `src/data/catalog-review/photos/<category>/<id>.webp` and the same `photo-approvals.json`. This directory is already the Android internalReview asset source. Web uses Vite local URL imports only; no hotlinks, no third-party tracking, no generated or substituted packshots. Production default catalog review remains off. The UI displays "تصویر تأیید نشده" when an approved asset is missing or cannot decode. The approved registry is intentionally empty: no product photo bytes were obtained and licensed for publication at this point.

For local review, fetch the exact URLs in the supplied archive with the separately prepared acquisition kit; retain source, original hash, normalized hash, and exact product identity (manufacturer, formulation, strength, pack size/IRC as available). Candidate images must remain outside the repository. Review identity and reuse rights separately, then export only approved images and registry entries. The test verifies category/product identity, unique hashes, exact paths, WebP signature and checksum, and absence of unapproved files. It does NOT prove photo identity, permission, or clinical validity. Do not copy downloaded candidates wholesale into the public repo. No public deploy, change to backend, or clinical approval by this PR.

## Visual asset policy — approved product direction 2026-12-03

Visual coverage is not the same as verified photographic coverage. Use the following order: original product photograph, non-destructively processed photograph, reference-based reconstruction, then a clearly generic dosage-form illustration or a neutral placeholder. One representative for medicines is allowed only for exact reported active ingredient, form and strength. Other products retain their own packaging identity. No separate image per identical medicine brand is required.

- Processing may normalize lighting, crop, remove backgrounds and convert formats; do not alter package text, strength, stage, volume, composition or manufacturer. Preserve original source and checksum in the private audit.
- A reference-based reconstruction is acceptable as an illustration after visual identity review, but must never be classified as a real photograph or treated as label evidence. Preserve the reference in the audit; the reference need not be displayed in the app. Do not reproduce unverified ingredient tables, claims or instructions. Reject ambiguous or mismatched product variants.
- Where no packaging reference exists, show only a neutral category/form illustration with a truthful label. Do not invent a branded package, concentration, infant formula stage or dosage.
- Visual sign-off does not grant clinical approval, rights to reuse a third-party asset, or permission to publish. Real and processed-photo approvals remain separate from reconstructed visual candidates.
- Keep product image pixels clean: no MANO watermark, overlaid status badge, banner or warning. Preserve the actual package printing. If the visual is reconstructed or merely a representative, identify that briefly in accessible text outside the image and explain limitations in the enlarged detail view. This is intended to assist recognition, not confirm a medicine's identity, dose or suitability.
- Product-specific reconstructions may be staged only as review candidates with `imageOrigin: reference_reconstruction`, HTTPS `referenceUrl`, original `referenceSha256`, distinct asset SHA-256 and `visualReview: candidate_only`. They remain separate from photographic approvals. Do not publish or promote them to family-facing use until exact product variant and visual correspondence are checked. Generic illustrations are not branded packshots. The shared UI supports origin labels; candidate ingestion and exact-head tests remain required.

## Visual candidate review
97 images passed preliminary visual name/packaging screening. Five mismatched or incomplete originals (Biomil Soy, Guigoz 1, NAN Optipro 1, Bebelac 1 and Bebelac Comfort) were replaced with separately downloaded and visually inspected images. This is not complete strength/size/IRC or reuse approval. Candidate assets and registry are staged in a disposable build workspace or from the separately delivered local review ZIP, distinct from the approved registry. Both opt-in review surfaces show candidate labels. The dedicated workflow verifies checksums across web and Android artifacts and does not upload binaries or commit third-party images to the public repo. Rights, exact packaging identity and clinical verification remain pending. Never merge the one-time workflow to main.


## Shared verified family photo library
`family-photo-library.json` and `family-photos/<category>/<id>.webp` are the shared review library for web and Android. The committed registry starts empty. For each new entry, a human must inspect the exact package label and source and record `imageOrigin: real_photograph`, the HTTPS `sourceImageUrl`, `packagingIdentity` (active, form, strength, manufacturer, pack), `identityReview` (status `verified`, sourceUrl, reviewedBy, reviewedOn), verified reuse permission, and the SHA-256 of the WebP. These fields are claims of human review; the automated checks do not prove that the image is real, the source is genuine, or that the review occurred. Generated or reconstructed images must never be registered as real photographs. Match identity values to the reported catalog data; resolve missing or contradictory fields through evidence before adding a photo.

Non-medicine family entries may now use the same persistent library, but each must have its own verified photograph and exact reported active, form, strength, manufacturer and pack metadata. If any of those fields is absent, reconcile the catalog with the product label before adding the photograph. The verifier rejects known excluded image hashes independently of APK or web tests. IRC and GTIN are not required for photo registration; the legacy `needs_exact_irc_match` status in the unified review data is a review-only sentinel, not a photo acceptance rule. No human identity review, reuse permission or clinical approval is implied by these changes.

For medicines only, representatives map product IDs with exactly equal non-empty reported active ingredient, form, and strength to the representative entry's ID and name. The picture is labeled representative because manufacturer and pack can differ. The check rejects duplicate group photos, wrong mappings, mismatched source fields, missing provenance, altered bytes, and unregistered files. It does not infer equivalence, convert units, verify the label, or approve clinical use. Run `python3 scripts/test-family-photo-library.py` and `python3 scripts/verify-family-photo-library.py`; Android CI also compares review APK bytes with this shared source. The old disposable archives are not required by CI. Real photo recovery and identity review remain separate work; synthetic CI images never count as recovered or approved products.

The shared-library CI validates persistent real files; a separate job creates unmistakably labeled synthetic test images in its disposable checkout solely to exercise the review interface. Test images are never uploaded or promoted. The legacy 97-image archive and other temporary runs are no longer CI inputs; their contents are not automatically recovered by this change. A successful synthetic test does not mean real-image coverage is complete.


## Recover an existing review archive offline
`python3 scripts/photo-review/recover-review-archive.py /path/to/review.zip /new/external/review-folder` checks archive candidates against the current catalog, audit source, paths, SHA-256, uniqueness and WebP signature before writing any output. The destination must be a new directory outside the checkout; the preserved manifest and audit continue to mark every image as an unverified visual candidate. This optional recovery tool is not a CI dependency and never approves or publishes images. Image-byte checks do not prove package identity, image authenticity or permission; inspection remains necessary before a verified registry entry can be created.

Review-only photo byte imports are excluded from regular web builds by Vite module resolution; they are included only when `VITE_MANO_CATALOG_REVIEW=true`. The synthetic CI job builds both modes and compares the image hashes, including inlined WebP data URLs. This does not alter repository visibility or approve any image. Android continues to include review assets only in its `internalReview` source set.

Known unsuitable image bytes are recorded by SHA-256 in `photo-exclusions.json`. All image registries reject those exact bytes; a replacement with a new hash remains eligible for identity review. Archive recovery preserves original bytes and writes a separate `known-photo-issues.json` so the flagged originals are not mistaken for usable candidates. This list is not proof that other images are approved.

For a package made from current base catalog photo references, run
`python3 scripts/photo-review/recover-review-archive.py --stage-candidates /path/to/review.zip`
in a disposable checkout. Staging checks the product ID, category, source and file hash
and stops if a photo has been marked for replacement or already exists in the checkout.
Build the review web app with `VITE_MANO_CATALOG_REVIEW=true` or Android with
`assembleInternalReview`. Both read the staged candidate files. The archive's audit
preserves the photo source for review.


## Private visually screened batch — 2026-12-03

`MANO_visual_review_batch_20261203.zip` is a private review package prepared from 95 archived candidates. Preliminary visual screening retained 80 (including two reference-based reconstructions); 15 are listed as held in its visual-review report. No new overlay or watermark was added; some original retailer images still have marks. Exact label, Iranian-market variant, clinical approval and reuse rights remain unverified. Do not copy the archive or its third-party bytes into the repository.

In a disposable checkout, with the supplied private file available locally:

```sh
python3 scripts/photo-review/recover-review-archive.py --stage-candidates --reviewed-archive /path/to/MANO_visual_review_batch_20261203.zip
```

This opt-in path pins both audit and candidate-manifest SHA-256 digests, verifies each asset and private reconstruction reference, and permits archived visual sources only for existing products with no current photo reference and no source conflict. It never changes clinical evidence or approvals; a changed current reference still blocks staging. Use `--allow-subset` only when intentionally quarantining individual mismatches. Standard staging remains strict by default.

Batch categories: 18 formula, 12 probiotics, 8 iron, 8 multivitamin, 8 vitamins A+D, 7 baby care, 6 calcium/growth, 6 zinc, 5 omega-3, 2 sleep. This is coverage for private visual review only, not production coverage. The archive is not a CI dependency.

## Persistent accepted Iranian references — 2026-12-12

The seven visually accepted references in `docs/review/packshots/20261212-accepted-iran` are now committed source assets for both opt-in review builds. They are validated against the independent pins and visual decisions, so a fresh checkout does not need the optional private ZIP. The Actolukast hold is excluded. Four photographic references and three manufacturer visuals retain their distinct captions and closed clinical/publication gates. This folder contains publicly reviewable project source; enabling internal review does not make repository files private. See `docs/review/MANO_PERSISTENT_IMAGE_FIX_2026-12-12.md` for scope and checks.


## Iranian market reference policy — owner clarification 2026-12-13

For private visual review, a direct manufacturer photograph or manufacturer-hosted source is not mandatory. A credible Iranian pharmacy/market reference may establish the visual package identity when it shows the exact product name, formulation, strength, stage (if applicable), weight/volume and market variant. A source may be a genuine market photograph, independently corroborated retail package artwork, or a clear owner-provided photograph of an Iranian package. Text-only listings or foreign-market lookalikes do not establish artwork.

- Revisit holds caused solely by the lack of a manufacturer-hosted reference; do not override explicit owner rejections, wrong variants, unreadable specifications, or existing hash/URL exclusions. B-B Cold remains blocked until its 28/30 g conflict is resolved. Preserve all prior evidence and decisions.
- Exact reference-based reconstruction is eligible for private visual review. Retain the source URL or owner-file identifier, original reference hash where bytes are available, derived asset SHA-256, exact identity and limitations. Do not invent missing package text or composition. Require a clean white MANO presentation without changing actual package printing. Never register reconstruction as a real photograph.
- Previously owner-approved reconstructions retain their visual approval for those exact assets; new or modified assets require a separate visual decision. A reference link is not recovered image bytes; a reconstruction plan is not a completed image. Count distinct groups, not duplicate images. Medicines may share a representative only for exact active ingredient, form and strength; other brands are not implied equivalent. Distinct supplements retain distinct images.
- Visual approval, redistribution rights, clinical approval, and production display are independent gates. No blanket permission to publish third-party images or bypass existing tests is granted by this clarification. No third-party image binaries or private archives are added to the public repository by this change. Runtime import remains governed by the existing registries and safety checks.


## Text-first, neutral package guidance — 2026-12-14

The owner defines MANO as a written medication-information guide with supporting package visuals, not a visual prescribing or brand recommendation system. A missing package image is not a safety alert or evidence of lower product quality. In production, retain the available structured written identity and omit unavailable product images; generic illustrations remain review-only. Real identity/clinical safety gates and warnings are unchanged.

Use a consistent white background, comparable framing and neutral lighting. Reconstruct only from a visually inspected real Iranian-market package, preserving the actual brand, dosage form, strength, variant, printed layout and colors. Do not invent text, manufacture a package from a text-only listing, enhance a brand preferentially or hide clinical uncertainties. Where only the pack quantity differs, record the pictured quantity and disclose the representative status; never alter printed numbers or imply equivalence. A source link is not recovered image bytes. If an exact reference is unavailable after a bounded attempt, record the hold and proceed to the next eligible group rather than repeatedly retrying. Images assist recognition; written identity, instructions and independent clinical verification remain authoritative. Reuse and publication permission remain independent of visual matching.
