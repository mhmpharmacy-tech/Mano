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
- Prefer a clear, authorized real front-of-pack image. Where unavailable, use a close, reference-based reconstruction of that exact product: retain brand identity, package geometry, color blocks, logo placement and front-panel layout. Preserve legible factual strength, dosage form and size only when supported by the exact reference; never invent label text or quantitative information. The white MANO presentation background is outside the packaging. Do not alter the product design to fit the MANO palette.
- Record the exact canonical product key, Iranian reference source, asset hash, image origin and owner visual decision. Treat the owner's authorization as an attestation, not independent verification of third-party copyright or trademark rights; follow applicable reuse terms. Do not strip third-party watermarks.
- Clearly identify reconstructed pack imagery as an illustration, not an original photograph or verified label. Keep the clinical approval and label-verification gates independent. If active ingredient, route, strength, formula variant or other material package identity remains uncertain, do not associate a misleading branded image with that record; keep the reference in review and continue working on other records.
- Generic dosage-form illustrations are not exact package replicas and do not count toward exact-package publication coverage. Report separately the published real/reconstructed package assets, private review assets, and unresolved groups.
- Batch all eligible visual additions and their exact-key mappings together against current main, validate checksums and existing safety tests, and merge only the eligible changes. Do not change clinical data or relax identity tests to achieve an image count.
