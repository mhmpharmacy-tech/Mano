# Web home category navigation acceptance

PR #1154 exposes the four existing navigation groups beside the hero on wide screens and below it on narrow screens. Browser safety tests open each group by keyboard, confirm an accessible modal with real destinations and close it with Escape, restoring focus to the trigger. Existing family/pharmacist entry and emergency assertions remain in place.

After merge, verify the four entries and one destination on the production site on mobile and desktop. Confirm that the product atlas and urgent-care entry stay reachable. No clinical or catalog data is changed by these controls.
