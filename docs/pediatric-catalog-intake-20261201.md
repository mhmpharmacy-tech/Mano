# Pediatric catalog intake — 2026-12-01

Source: user-supplied archive identified by SHA-256 in the shared JSON.
97 unique product IDs, 10 categories, 97 unique primary image URLs and source URLs.
All 97 primary image URLs matched the supplied manifest; no actual photos were included.
7 records supplied warnings; no IRC identifiers were present. 69 of 97 source pages were Darukade.
A URL match is not product identity, label, image, availability, rights or clinical validation.

The shared index deliberately retains only original category labels, product IDs and Persian names, including unverified strengths or pack sizes within names. No doses, clinical claims, links, photos, age-based eligibility, formula substitution or treatment selection are imported. Existing comparison content is not revalidated by this work. Potential overlap with existing generic/grouped variants must be resolved by exact IRC, manufacturer, form, strength and pack size; never merge by brand alone.

Web: opt in at build with VITE_MANO_CATALOG_REVIEW=true (private testing only).
Android: internalReview build only; Gradle packages this same JSON as an asset. Standard Android does not include the asset. Both surfaces provide category/search review and no recommendation actions. Build flags are not authentication; do not deploy opt-in web to a public audience.
Clinical publication requires per-SKU identity/official manufacturer label and IRC verification, normalized quantities and units, age/indication, contraindications/warnings, references and human signoff. Actual packaging photo identity and reuse rights must be checked before any image is bundled. No automatic remote image fetch or third-party script execution.

Priority: elemental iron/zinc per mL and vitamin A/D per drop vs mL; probiotic strain/CFU/storage; avoid unsupported height-growth claims; pediatric sleep products require clinician review (AAP: https://www.healthychildren.org/English/healthy-living/sleep/Pages/Melatonin-and-Childrens-Sleep.aspx); formula preparation requires age/risk-specific review (CDC: https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html). Review names for formula stage and pack size. No claim that generic guidance establishes any product's specific label.

## UI parity
Both review surfaces use existing MANO theme typography and colors; 10 source categories retain their order, independent counts and original labels. Category changes clear the previous search; normalized Persian search is confined to the chosen category. No new font or icon package. No exposure of the intake to the normal Android build or default web UI. Tests cover category counts, identity-only schema and localized search. Visual/device review and per-SKU clinical and photo approval remain separate.
