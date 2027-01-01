# Family home quick navigation: release checks

Scope: desktop family hero in #1306. The five existing routes are unchanged. The rail must not be confused with the separate family/pharmacist role switch.

## Browser evidence on cf4a9ce

The Chromium and Firefox browser checks passed. The automated desktop scenario at 1440 × 900 checks the navigation landmark, five buttons, 44 px targets, decorative glyphs, horizontal overflow and the atlas destination. At 360 × 800 it checks that the rail is hidden and compact care tiles remain available. This is branch evidence, not a deployment or real-device result.

## Checks for the deployed revision

- Compare the public revision and homepage hash with the released build before testing.
- At default zoom, check 1199 and 1200 CSS pixels on either side of 75rem. The quick rail should appear only at the wider size. Confirm no duplicate row or overlap with the mascot.
- On desktop, navigate by keyboard in Persian RTL. Verify visible focus on each action, then check fever-dose, supplements-hygiene, symptoms, product-atlas and vaccines. Use synthetic data only; do not submit a care request.
- At 390 px check compact tiles, search and access to family and pharmacist sign-in. No repeated desktop shortcuts. Check both light and dark themes.
- If the public revision is older, report deployment pending; do not count cached branch screenshots as a public pass.
