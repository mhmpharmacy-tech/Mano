# Mobile pack display regression — 2027-01-01

Baseline: public checkout 95170cac767f535107452c93c09f5ace0dec4919, verified homepage digest, Chromium 390 × 844. Content-addressed JS/CSS reused; not a cold-load or network speed measurement. Some asset requests timed out. No patient data.

1. Open the NAN Comfort deep link (family:nan-comfort). Header and pack field both showed 400 گرم.
2. Start a new atlas comparison. Search نیستاتین twice, selecting family:nystatin-kimazi then family:nystat-jaber. Both titles showed 12 mL in Persian; the comparison showed no recorded difference and reported insufficient company data. Jaber's reference caption identified the Kimazi image as non-exact.
3. Guard against the old unknown-volume suffix returning in either title or the reference caption, and against treating equivalent unit spellings as different volumes. See verifyScopedCatalogNavigation in tests/catalog-navigation-browser.mjs.

UI regression only. This does not establish interchangeability, verify a label, approve an image, or authorize transferring preparation or storage between products.
