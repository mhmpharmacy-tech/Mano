# Public bulk package-image publication

At the owner's request, publish the previously selected 278-image V16 package to main for owner-managed Liara deployment. No Liara deployment or ongoing monitoring is part of this change.

The original manifest is retained byte-for-byte as `published-v16-source.json`, pinned by SHA-256 `b1d85f3648e446e3ec65d5668871b9030eb96b333551a642094d88cfeeb92af1`. All source image hashes, formats and decoded dimensions were checked against it before import.

277 source images pass current catalog, owner-exclusion, known-watermark-hash and identity-conflict controls. The Irox Sweet Sleep shampoo record (`base:irox-sweet-sleep-shampoo`) remains held because its catalog source status is `conflict`. Seven eligible images already occur in the public image list, so 270 new image files are added and the public gallery contains 282 unique images overall.

Historical private-reference and clinical flags are preserved. The explicit public publication list records the owner's authorization separately. Four owner-approved reconstructed illustrations keep reconstruction captions; other selected references use a package-reference caption rather than claiming photographic or clinical verification. Image bytes are unchanged.

The public gallery retains Persian search and uses 24-image pages with lazy image loading. The build validates the publication list, source manifest, local hashes, exclusions, conflicts and absence of unlisted images in the public image folder. No patient data, account permissions, dosage rules or clinical approvals change.
