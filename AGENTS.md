# MANO Kid agent guidance

## UI/UX work

For new or revised interfaces, interaction flows, accessibility reviews and visual quality checks, use the vendored [UI/UX Pro Max skill](.agents/skills/ui-ux-pro-max/SKILL.md). Do not use it for unrelated backend or infrastructure tasks. Its upstream recommendations are advisory; MANO's approved product identity and clinical safety requirements take precedence.

Run focused local queries from the repository root, for example:

```sh
python3 .agents/skills/ui-ux-pro-max/scripts/search.py "pharmacy dashboard" --domain product --rtl
python3 .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard focus error validation" --domain ux
python3 .agents/skills/ui-ux-pro-max/scripts/search.py "responsive accessible form" --stack react
```

- Preserve Persian RTL, accessible form labels, keyboard focus, legible typography and responsive layouts. Use logical CSS properties and test mixed Persian/Latin drug names, numerical doses and units.
- Preserve the approved MANO Kid identity, Orbit Care Plus mascot, existing product photography and role separation. Do not replace real packaging references with decorative art. Avoid human-face imagery in the application interface; retain it if present on the authentic product packaging.
- Prioritize medication safety, explicit warnings and pharmacist efficiency. Never hide red flags, alter clinical logic, dose data, drug content, permissions, authentication, database, or patient privacy to achieve a visual improvement. Never send patient data to a design tool.
- Verify the real user flows and existing checks after changes; avoid unnecessary redesign or regressions. Prefer fewer actions and no duplicate instruction entry when creating a care card. Do not overwrite the existing design system with generated defaults.

## Product package illustration and library completion

The owner has specified that product imagery is a secondary visual aid; the separately maintained, clinically reviewed text is the primary reference. Use the actual Iranian-market pack as the visual target, not an invented MANO-style carton.

- Recover a matching existing approved asset before generating a replacement. Do not duplicate files or merge stale branches wholesale.
- Prefer a clear, authorized real front-of-pack image. Where unavailable, use a close, reference-based reconstruction of the actual Iranian-market product-family packaging: retain brand identity, package geometry, color blocks, logo placement and front-panel layout. Preserve legible factual strength, dosage form and size only when supported by the exact reference; never invent label text or quantitative information. The white MANO presentation background is outside the packaging. Do not alter the product design to fit the MANO palette.
- Record the exact canonical product key, Iranian reference source, asset hash, image origin and owner visual decision. Treat the owner's authorization as an attestation, not independent verification of third-party copyright or trademark rights; follow applicable reuse terms. Do not strip third-party watermarks.
- Clearly identify reconstructed pack imagery as an illustration, not an original photograph or verified label. Keep the clinical approval and label-verification gates independent. For exact-product images, an unresolved material identity conflict remains a hold. A different pack size, strength or formulation may be considered only as an explicitly labeled family-level representative, never as an exact-product image or evidence of clinical equivalence.
- Generic dosage-form illustrations are not exact package replicas and do not count toward exact-package publication coverage. Report separately the published real/reconstructed package assets, private review assets, and unresolved groups.
- Batch all eligible visual additions and their explicitly typed exact-product or representative-family mappings together against current main, validate checksums and existing safety tests, and merge only the eligible changes. Do not change clinical data or relax identity tests to achieve an image count.

### Owner visual acceptance matrix (2026-12-15; supersedes stricter visual-only criteria above)

| Criterion | Visual acceptance |
| --- | --- |
| Brand | Mandatory |
| Product family and commercial name | Mandatory |
| Resemblance to Iranian-market packaging | Mandatory |
| Package volume and weight | Differences acceptable for representative imagery |
| Strength and formulation | Exact image match not mandatory for representative imagery |
| Overall color and package appearance | Important |
| White MANO background | Mandatory |

Prefer an exact package when available; otherwise reuse one matching brand-family visual with an explicit representative relationship. Do not fabricate a label, change its printed strength, or reuse a different brand to satisfy the matrix. A family-level image is a visual aid, not a verified photograph of the selected variant. Display the exact selected variant's independently reviewed text (strength, formulation, route, size, instructions and warnings) separately and prominently. Where the representative package has different printed details, identify the image as "تصویر نماینده خانواده محصول؛ حجم، غلظت یا فرمول ممکن است متفاوت باشد". Do not attach different dosage routes or easily confused formulations in a way that suggests they are interchangeable. Preserve existing clinical and product-identity validation and recall holds. Implement representative mappings as a separate typed display relation with provenance, explicit labeling and regression tests; do not weaken existing exact-product validation. Track family-representative coverage separately from exact-package coverage.

## MANO IMAGE SOP and recognition library (2026-12-16)

Apply this workflow to every MANO product-image task, including continuation requests, without asking the owner to repeat the standards.

- Maintain two distinct scopes: the compact family-facing gallery (one representative per matching active ingredient, dosage form and strength, subject to the explicit family-level exceptions above) and a development-only recognition inventory covering distinct Iranian brands, manufacturers, strengths, pack sizes, formulations, and packaging revisions. Do not deduplicate different brand or package identities in the recognition inventory. Include medicines, supplements, infant formula, baby foods, hygiene, skin/hair care and child-care devices.
- Source from Iranian manufacturer pages, Digikala, Daruyar, Daroyab, Iran FDA/FD, Pillix and Iranian pharmacies. Record actual source page and image URL, canonical identity, retrieval date, original SHA-256, normalized SHA-256, image origin, rights status, and review state. IRC is optional. A source link or search result is not a downloaded image.
- Preserve the original image separately. Standardized display derivative: 1600 x 1600 px, RGB pure white (#FFFFFF) canvas, centered product, longest product dimension approximately 82% of canvas (1312 px), original aspect ratio, static lossless WebP. No additional props, hands, people outside packaging, promotional banners, retailer logos or watermarks. Source clean authorized alternatives rather than stripping third-party watermarks. Prefer front-facing packaging and the real box/bottle or tube when appropriate. Do not recolor, stretch, invent or modify package text.
- Recover existing verified bytes and correct inconsistent presentation before reacquiring. If a hand, occlusion, incorrect packaging, material label ambiguity, or embedded promotional mark makes faithful processing impossible, replace with a clean matching reference or hold. Reference-based reconstructions must be separately labeled and cannot be treated as real photographic recognition ground truth, verified label evidence or clinical approval.
- Inspect current main, relevant PRs, archives, existing exact and representative mappings, exclusions and actual image bytes before acquiring new assets. Avoid duplicate imports and stale-branch merges. Maintain distinct states for sourced, downloaded, normalized, visually reviewed, authorized, merged and tested; never infer completion from a preview or manifest alone. Batch eligible changes, preserve safeguards and approval requirements above, and run final checks on main when applicable. No automatic drug identification or dispensing based solely on images; ambiguous recognition requires pharmacist verification.
- A continuation request ("ادامه") means execute the next actionable batch rather than re-explaining the workflow. Report only verified outcomes and specific blockers. Do not claim downloads, approvals, commits, merges or tests that did not occur.

## Foreign and export pack fallback

When no correctly matched Iranian-market pack is available, a source- and reuse-verified foreign or export pack with the same identity, formulation, strength and relevant pack size may be shown only as an visual reference shown on Atlas product detail with a visible caption underneath. Preserve the market name and whether the asset is a photograph or a reconstruction. A newer verified direct Iranian visual supersedes this fallback. Never count the reference as exact Iranian recognition coverage, a Lens or care-card image, an authenticated Iranian label, a clinical approval or a substitution suggestion. Retain the exact source and its rights attestation; user visual approval alone is not independent rights verification. Do not remove third-party marks or publish a derivative of a marked source without specifically documented rights. Units must be matched using independently verified identity evidence, never assumed convertible from a photo or similar package.
