# MANO Iranian package review

The review covers all 80 pinned groups and 147 active members at main commit 5b4b068dec6cb2d716541a04d9818a10f0901c83. Each group has one outcome and source evidence in [the review register](catalog-photo-discovery/20261212-iran-package-review.json).

| Outcome | Groups |
| --- | ---: |
| Private reference acquired | 8 |
| Further verification required | 30 |
| Identity conflict retained | 4 |
| Recall hold retained | 1 |
| Candidate rejected | 8 |
| Exact photograph still required | 29 |

Eight is the number of acquired internal references. Coverage of the 80 groups is not complete photo approval. Five references depict photographed medicine packages. Three come from Kharazmi and Nestle Iran, with their capture method unverified. Every image remains outside the public asset library. Strength, volume, brand and source are recorded separately. Ciplex 10 mL is assigned only to that member. Actolukast package count still requires confirmation. NAN HA2 remains an internal reference while its canonical identity fields remain incomplete.

The initial source pass covered 112 distinct page requests and one official direct image lead. Exact medicine gallery CI supplied a further 88 page attempts across 55 groups. The latter run acquired zero IRC attachment bytes. This session independently retrieved the eight selected references from manufacturer and Iranian drug package pages, decoded them, inspected the actual images, verified dimensions and hashes, and compared their decoded pixels with the verified historical archives. Rejected watermarks, flattened print layouts, promotional compositions, mockups and variant mismatches remain documented holds. No watermarks were removed and no replacement imagery was generated.

The standalone V4 ZIP was unavailable in the searched connected sources. Existing V4 evidence, including archive hash 5e0fa66fccc1f545eb569f319f4677e60ca2f97f623af81d34644fcb3f212d2b, remains historical. The 242-image transfer ZIP was verified against its existing pin bca5c6c530e370c36905bfc7ae710cbf782849c608a902d2f6967f2a76f02a31. All 299 assets in the separate private handoff decoded and matched their manifest hashes. These archives provide no reference for any of the current 147 target members. Their duplicate CalciCare references share one file, with the held base record kept separate from the family record.

Twenty-four unreferenced UI asset copies were removed after byte comparison with their retained copies, saving 3,461,800 bytes. Necessary Android/Web pairs and package archive history were retained. [The duplicate register](catalog-photo-discovery/20261212-duplicate-asset-review.json) lists each retained path and hash. Discovery now deduplicates encoded Persian requests and the official direct lead while retaining both source reports. Historical group-only leads cannot become exact member leads.

## Internal installation

The archive MANO-iran-package-private-20261212.zip contains only a manifest and eight checksum-named original images. Its SHA-256 is cdcf5cca3f314af8425869af1f9fb8696482dcdeac4d6af087aba402ac4f8b0e. The private overlay is ignored by Git. Its attempted export to Drive was blocked by automatic approval review because export to that destination was not authorized. The archive remains local in this Cloud environment.

```sh
python3 scripts/photo-review/iran_references.py /path/to/MANO-iran-package-private-20261212.zip
python3 scripts/photo-review/iran_references.py /path/to/MANO-iran-package-private-20261212.zip --stage-local
VITE_MANO_CATALOG_REVIEW=true npm run build
```

The importer verifies the full archive, decoded pixels, current exact-member pins, exclusions, owner scope, conflicts and existing references before staging. Web and Android consume the same independent pin registry and reject changed bytes, aliases and opened publication gates. Normal builds exclude these private references. Standard Android verification also excludes the new pin registry and all dated private archive assets.

## Verification

Offline review validation and integrity regression tests run in photo-library CI. Web tests cover exact pins, missing/changed files, recall, owner exclusions, identity conflicts, aliases and opened gates. Android has four Robolectric tests using a synthetic image for the matching native checks. Existing browser, packaging and Android build workflows run on the pull request.

Local checks passed 456 application tests, 12 Web tests, Chromium browser checks, 48 Functions tests, 11 backend tests and synthetic PostgreSQL isolation/consent/revocation integration. Initial local Android tests ran 220 tests with three failures caused by an incomplete isolated copy missing public Web files. The repaired copy passed all 220 tests, with one skipped, and produced the debug APK. The regular Web build and standard APK excluded the private references. A real Chromium component check decoded all eight reference images, verified their hashes and dimensions, and confirmed that the Ciplex 10 mL image does not appear on the 5 mL product. Firefox ran outside the sandbox after an initial launch restriction and exposed horizontal overflow at 200% root text size. The hero now contains its decorative glows using overflow-hidden. The existing browser test covers this regression. Final CI results are attached to the pull request.

## Patient information

All tests use synthetic configuration and records. No real patient records were accessed or published. The production environment was not provided or security-verified. Existing production and clinical release gates remain closed. Successful development tests do not establish production authorization, consent, retention, backup or access-control evidence.

The Similac Total Comfort weights were concurrently corrected to 360 g on main in PR #350. Those changes are included here. Existing identity review holds remain closed pending complete label and image verification.
