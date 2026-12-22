# V16 final private display

Owner-approved illustrations and prior selected private references are separate origins, not authenticated product labels. The delivered private ZIP contains 278 exact-member files (274 prior selected references and four owner-approved generated previews). Eight unresolved identity/historical group references were withheld. The live catalog, owner exclusions, recall and blocked hashes may further reduce displayed counts; the unresolved Sweet Sleep hair shampoo source conflict remains blocked until reconciled.

No image bytes are committed to this public repository by this change. Do not copy the package or images to public storage. The optional ignored folder is `docs/review/packshots/20261212-v16display/`. Extract that folder from the privately delivered ZIP, copy it into a trusted local checkout, and check its manifest SHA-256:

`b1d85f3648e446e3ec65d5668871b9030eb96b333551a642094d88cfeeb92af1`

Web: `VITE_MANO_CATALOG_REVIEW=true npm run build` (internal only). Android: `./gradlew :app:assembleInternalReview` (internal only). The regular Web and standard Android builds remain unchanged and exclude the private payload. Both review viewers prioritize a verified exact-member image and label reconstructed art separately; absent or disallowed references do not receive a V16 image. The local offline HTML can be opened without building either application.

No clinical, label, runtime publication or production-display flag is opened. Do not publish patient-facing assets or activate real data based on this visual approval. CI does not contain the private archive, so a private-overlay build and device/browser visual test are separate release gates. The private zip is not a deployment artifact.

## One-pass offline installation
For the separately delivered `MANO_Kid_private_image_install_20261213.zip` wrapper, run `python scripts/photo-review/install-v16-display-archive.py PATH_TO_ZIP` to verify without writing; add `--apply` to install into the Git-ignored local directory. Requires Pillow. The tool pins the manifest, verifies every image, rejects duplicates, symlinks, extra members, tracked targets and overwrites. It does not publish images, modify approval metadata or alter deployment. The existing private build and runtime conflict gates remain authoritative.
