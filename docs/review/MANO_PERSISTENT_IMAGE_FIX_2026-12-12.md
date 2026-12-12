# Persistent Iranian packaging references

A clean checkout previously had seven accepted visual decisions but none of their image files. The only copy was an ignored, optional eight-image import. Web and Android therefore displayed no accepted Iranian references on a fresh install.

The seven accepted original files now live in `docs/review/packshots/20261212-accepted-iran`. They retain their exact source checksums and dimensions. Four are photographic references and three are manufacturer visuals with unknown capture method. The held Actolukast file remains outside this bank. Source URLs, visual findings and limitations remain in `src/data/catalog-review/iran-visual-decisions.json`. No package text or pixels were edited.

Both review surfaces prefer the persistent files and deduplicate matching optional imports. The strict loader checks the independent pins and decisions before exposing each member. A missing, changed, held or extra file fails validation. The seven files total 597,237 bytes. This fixes reproducibility of the accepted references and does not claim that all 80 outstanding groups have verified photographs.

The owner previously attested project reuse in `docs/review/packshot-owner-permission-20261206.json`. Underlying rights documentation has not been independently inspected. These files are committed project source, so the review-only build setting is not a storage privacy control. Every clinical, label, photographic, runtime import and production-display approval remains false. Ordinary Web and Android builds exclude the review library. No service was deployed and no real patient information was accessed or published.

Validation includes decoded original dimensions, SHA-256 and pixel deduplication, a clean snapshot without ignored overlays, actual Chromium and Firefox image decoding, ordinary Web exclusion and review inclusion, Android unit tests and APK byte comparisons. The shared-library CI now checks the actual persistent bytes. Synthetic UI fixtures remain a separate check and do not count as acquired photos.
