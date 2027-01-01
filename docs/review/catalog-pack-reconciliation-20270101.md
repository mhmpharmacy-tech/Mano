# MANO Kid package reconciliation — 2027-01-01

Scope: evidence ledger only; not clinical approval. Main baseline de5bc23c12b5ddf8c379e0a12249aa850e20ebe6.

## Already recorded sizes; stale missingFields.pack to reconcile after exact-variant check
- pack:darou-afshan-pedia-ad-plus-k — 30 mL
- family:majan-grains-date — 135 g
- family:proderma-cicavest — 100 mL

## Newly sourced reported market sizes (not physical-pack verified)
- family:trulac-wheat-milk — 400 g; https://daroomaroo.com/product/غذای-کودک-گندم-و-شیر-ترولاک-400-گرم/ ; mark market listing evidence, not clinical label approval.
- family:aptamil-fms — 200 g; https://daroomaroo.com/product/milk-aptamil-fms-200g-powder/ ; human-milk fortifier, specialist supervised only; do not enable family dose calculation.

## Exact variant still unverified despite reported size
- base:biomil-soy 400 g
- family:nan-comfort 400 g
- family:nan-expertpro-lf 400 g (not AL110)
- family:cerelac-wheat-date-pieces 400 g
- family:matilda-atopic-cleanser 200 mL
- family:matilda-kids-roll-spf50plus 50 mL
- family:firooz-soap-aloe 120 g
- family:firooz-shampoo-tropical 300 mL
- family:irox-kids-dental-strawberry 80 g
- family:irox-kids-dental-banana 80 g

## Exact package unresolved
- family:nystatin-kimazi — manufacturer verifies 100000 IU/mL but not pack volume: https://kimiakalarazi.com/nistatin/
- base:aptamil-pepti-2
- family:truvital-ar
- family:nan-althera

## Distinct identity hold
- base:irox-sweet-sleep-shampoo (hair only) distinct from base:irox-sweet-sleep-hair-body (200 g)
- Frice cola versus watermelon package imagery must be matched to the exact SKU.

Never clear clinical age/dose/storage approval flags based only on package-size listings. IRC optional. Preserve originals and exact Iranian SKU identities.

## Additional Iran-market corroboration (2027-01-01)
- family:truvital-ar — 400 g reported independently by https://daroosanj.com/formula/trouvital/tro-004 and https://pharmaweb.doctor/item/truevitalar/ ; keep as market-listed, not physical-label verified. The former explicitly states 400 g can.
- base:aptamil-pepti-2 — existence as distinct Pepti 2 confirmed by https://payadaroo.com/product-category/مکملهای-غذایی/مکمل-کودکان/غذای-کمکی-و-شیر-خشک/شیر-خشک/شیر-خشک-از-6-ماهگی-تا-یکسـال/ (category listing; URL may be noncanonical). Weight not verified; do NOT borrow 400 g from ordinary Aptamil 2, Pepti Junior, HA2 or Prosyneo 2.
- family:nystatin-kimazi — manufacturer https://kimiakalarazi.com/nistatin/ confirms 100000 IU/mL but not finished pack volume. Remains blocked.
- family:nan-althera — no exact Iranian-version weight confirmed in this pass. Remains blocked; distinguish extensively hydrolyzed Althéra from amino-acid formula.

## Release gate
Market listing evidence can populate a reported pack size only with provenance and a visible unverified-variant state; it must never silently set labelVerificationGranted or clinicalApprovalGranted. All unresolved product-specific preparation, storage and dosing fields remain restricted.

## Owner-confirmed exact package sizes — 2027-01-01
The pharmacist/owner explicitly confirmed having already checked these three package sizes. Treat these as owner-confirmed package evidence, not newly manufacturer-verified facts. Do not reopen package-size ambiguity without contradictory evidence:
- family:truvital-ar — 400 g (owner confirmed; previously market corroborated)
- base:aptamil-pepti-2 — 400 g (owner confirmed; keep distinct from Pepti 1, Pepti Junior, ordinary Aptamil)
- family:nystatin-kimazi — 12 mL (owner confirmed; concentration 100000 IU/mL already documented; confirm whether 12 mL denotes final reconstituted volume before deriving preparation instructions)

These three are resolved for the package-size review queue. Preserve separate clinical/label/reconstitution safety gates. No duplicate product or image entries.
