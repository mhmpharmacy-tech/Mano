# Formula photo drafts #746 and #728: evidence disposition

Scope: review only. No new or replacement photo, product record, label verification, clinical approval, or runtime mapping.

Compared each PR's changed paths against the complete recursive Git tree of [main at 328c91a2](https://github.com/mhmpharmacy-tech/Mano/tree/328c91a236869beb59ddaf737a3c7015aa4da051) by exact Git blob identity. The comparison speaks only to these file paths at this revision, not product coverage.

| Draft | Changed paths | Byte-identical on main | Present with newer provenance on main | Absent on main |
| --- | ---: | ---: | ---: | ---: |
| #746 | 35 | 20 | 10 | 5 |
| #728 | 8 | 3 | 1 | 4 |

Keep the current main bytes and provenance for every existing path. Do not copy approval/status fields or restore older candidate placement. Keep the two original heads for the unresolved materials below.

## Review evidence and what is missing

- **Bebevit and Lactomil:** The historical crosswalk records six stage identities and 11 potential coding variants. The cited Qazvin-hosted historical coding PDF could not be independently retrieved for this check; leave the crosswalk as a historical lead, not proof of present authorization, physical GTIN, package identity, or rights. Do not conflate distinct GTIN variants.
- **Kendamil Medi Anti Reflux 1/2:** Preserve the research lead. Do not use packages marked Anti-Colic or Lactose-Free as exact or representative matches without independent identity evidence.
- **Majan:** [Solico's first-party Majan brand page](https://solico-group.com/brand/%D9%85%D8%A7%D8%AC%D8%A7%D9%86/) is accessible. The brand page alone does not establish exact weight or current market packaging; candidate renders and retailer listings do not clear those checks.
- **Culic Pediatric 120 mL:** The draft provenance says `rightsStatus: not_reviewed`. Keep the retailer source/derivative and provenance on the original draft; this disposition neither copies the binaries nor approves a catalog match. Before considering a transfer, verify the physical label/manufacturer and obtain reuse permission for these bytes.
- **Darooyab discovery:** The older 24-row candidate queue is a dated observation only; do not copy old coverage, rights or availability claims into current status. Reconcile aliases, package variants and existing catalog records separately.

## Unique evidence retained at the original heads

These links pin review artifacts to their exact original revisions. Binary objects are deliberately not imported.

- [docs/review/assets/formula-pr746-contact-sheet.png](https://github.com/mhmpharmacy-tech/Mano/blob/cb7b8560ec58c865c1dc7c13e3f1d3f39d3c324d/docs/review/assets/formula-pr746-contact-sheet.png) (#746, Git blob `a0bbf29408a19e2997b4993be40ca81170996561`)
- [docs/review/catalog-photo-discovery/20261219-formula-pr746-technical-visual-audit.json](https://github.com/mhmpharmacy-tech/Mano/blob/cb7b8560ec58c865c1dc7c13e3f1d3f39d3c324d/docs/review/catalog-photo-discovery/20261219-formula-pr746-technical-visual-audit.json) (#746, Git blob `d74ccc83eb803e3f95b6038731f34051fbcd579c`)
- [docs/review/catalog-photo-discovery/20261220-iran-formula-coding-crosswalk.json](https://github.com/mhmpharmacy-tech/Mano/blob/cb7b8560ec58c865c1dc7c13e3f1d3f39d3c324d/docs/review/catalog-photo-discovery/20261220-iran-formula-coding-crosswalk.json) (#746, Git blob `ad1f2fcf152b170f26d4654720efc3bc3f901f26`)
- [docs/review/kendamil-medi-antireflux-source-review-20261219.md](https://github.com/mhmpharmacy-tech/Mano/blob/cb7b8560ec58c865c1dc7c13e3f1d3f39d3c324d/docs/review/kendamil-medi-antireflux-source-review-20261219.md) (#746, Git blob `b8ff6369256e595f0aafa7d5d8e7eefd1f222451`)
- [docs/review/majan-formula-image-crosscheck-20261219.md](https://github.com/mhmpharmacy-tech/Mano/blob/cb7b8560ec58c865c1dc7c13e3f1d3f39d3c324d/docs/review/majan-formula-image-crosscheck-20261219.md) (#746, Git blob `25ee0c5034e8b5d5778c926aa369022b1f33be25`)
- [docs/review/assets/culic-pediatric-120ml/normalized-candidate.webp](https://github.com/mhmpharmacy-tech/Mano/blob/674d076bf4c63b375ae1ad1644687599674528f2/docs/review/assets/culic-pediatric-120ml/normalized-candidate.webp) (#728, Git blob `4952f1df94e47ab63686e2c3ec5276f7de0db612`)
- [docs/review/assets/culic-pediatric-120ml/provenance.json](https://github.com/mhmpharmacy-tech/Mano/blob/674d076bf4c63b375ae1ad1644687599674528f2/docs/review/assets/culic-pediatric-120ml/provenance.json) (#728, Git blob `29ef4e9e0d67bbc1b865281b73462eb66eb6aa7a`)
- [docs/review/assets/culic-pediatric-120ml/source.webp](https://github.com/mhmpharmacy-tech/Mano/blob/674d076bf4c63b375ae1ad1644687599674528f2/docs/review/assets/culic-pediatric-120ml/source.webp) (#728, Git blob `dbd32657c7c930f3c550db520097666683fc9f9e`)
- [docs/review/darooyab-pediatric-discovery-20261218.json](https://github.com/mhmpharmacy-tech/Mano/blob/674d076bf4c63b375ae1ad1644687599674528f2/docs/review/darooyab-pediatric-discovery-20261218.json) (#728, Git blob `fe2a3aa4e1d47ff8fe18bde3a173e999b6f2d018`)

The comparison does not certify either original branch for closure or deletion.
