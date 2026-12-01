# Icon and catalog design review — 2026-12-01

Scope: code review of current home, navigation and pediatric catalog review; not a new screenshot-based or caregiver usability audit. Preserve MANO brand crest, mascot, existing typefaces, routes and safety language.

Implemented: shared 24-unit category vector geometry (1.75 stroke) read by web and Android internal review. Icons are decorative and never replace names/selection semantics. Categories have distinct shapes (not color-only), no gradients or cartoon faces. Web category target minimum 56px, resilient wrapping. Web home and hub use more literal glyphs: droplets for supplements/hygiene, shield for skin, thermometer for devices, notebook for local draft, document for printable care cards. Do not imply real consultation or verified clinical safety. Existing Android home custom icon assets were not replaced in this patch.

Remaining issues:
- P0: catalog photos and product metadata are preliminary, not approved for clinical selection. Exact strength/size/IRC and source reuse review remain open; public repo must not be used as private review storage.
- P1: web category-only search clears query on category change; users who don't know the category can miss a product. Add all-catalog search with category label and explicit filter reset.
- P1: 80px package previews cannot reliably display fine strength/size text. Add full-size photo viewer and structured pack size/strength sourced from labels, with accessible keyboard/zoom behavior.
- P1: 16 home destinations, multiple navigation metaphors, multiple art systems (bitmap, line icons, custom canvas). Consolidate role-based navigation and harmonize Android/web rather than decorate every button.
- P1: actual pharmacist messaging is not implemented for the local-draft path. Test user comprehension; don't portray it as a live connection.
- P2: audit all dark mode, 200% zoom, mobile touch sizes, low-memory Android and device screenshots on the exact new build. UI tests and prior synthetic builds do not prove parent usability.

## Iteration: shared home glyphs and navigation hierarchy
The web home list and all-tools hub and the active Android home use shared 24-unit feature glyphs. Android keeps its existing routes and test tags, with three connected groups rather than separate cards and no truncation of tool descriptions. Copy distinguishes educational volume calculation, manual label entry, and local draft versus confirmed delivery. Mascot, fonts and other legacy screens unchanged. The bottom navigation art and legacy Android home are not yet unified; clinical approval, live delivery, and actual caregiver/device testing remain open. No deployment.


## Human package-photo review — 1 December 2026

- The 97 pediatric product packshots are staged only in the disposable review build; the repository candidate registry remains empty outside that build.
- Review decisions are local to the review browser and are keyed by category, product ID, and the exact candidate SHA-256. Replacing an image invalidates the prior decision for that product.
- A visual match requires explicit confirmation of product name/brand and a distinguishing form/strength detail. Reviewers can also mark mismatch or further review and add a short note.
- Exported JSON is a non-approving draft (approvedForProduction: false). It does not modify photo-approvals.json, product data, the public build, or the Android release package.
- Chromium and Firefox browser tests cover search, category filters, pagination, local image decoding, zoom, focus restoration, review decisions, local persistence, checksum invalidation, and the non-approving export.
- Clinical/product identity, IRC/TTAC, formulation/strength and legal image-use checks remain human review gates. No candidate is approved or released by this workflow.
