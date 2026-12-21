# Owner shelf photo comparison — 2026-12-21

Scope: ten owner-supplied shelf photos. This is a review queue, not a clinical approval or a catalog import. Search was against main code and selected review registries; no result is not proof of absence across all branches or catalog data.

## Existing evidence on main
| Product | Evidence | Remaining work |
|---|---|---|
| Cerita Kids Fortifying 200 mL | owner-intake-package-references.json, pack:cerita-kids-fortifying-200 | Check published image bytes and mapping |
| Cerita Kids Anti Dandruff 200 mL | owner-intake-package-references.json, pack:cerita-kids-anti-dandruff-200 | Check published image bytes and mapping |
| Flutizox Jaber MDI 50 mcg/dose, 120 puffs | owner-catalog-scope-v71.json, family:flutizox-jaber-mdi-50 | Representative image previously references 250 mcg; verify exact 50 pack |
| Seroflo 25/125 | atlas-regional-photo-references.json, family:seroflo-koushan-mdi-25-125 | Manufacturer on photographed pack not legible; verify before exact mapping |

## Candidate gaps / identity checks
| Visible product | Pack / detail from photo | Status |
|---|---|---|
| Colda Maris Pro | nasal spray 20 mL, Carragelose | No matching indexed name found; check catalog |
| Colda Maris Plus | nasal spray 20 mL, Carragelose | No matching indexed name found; check catalog |
| Sivand baby soap Calendula Vitamin E | wheat germ oil | Sivand hygiene records exist; exact soap not established |
| Saponine Sapo-Zinc | shampoo 200 mL, pyrithione zinc 250 mg/100 mL | No matching indexed name found |
| FaceDoux Keratosome Urea 5% Eucerin | 75 mL | No matching indexed name found |
| FaceDoux Keratosome Urea 10% Eucerin | 75 mL | No matching indexed name found |
| FaceDoux Keratosome Urea 15% Eucerin | 75 mL | No matching indexed name found |
| FaceDoux Hydrasome Hand | partially visible | Verify full label and volume |
| FaceDoux Hydrasome cleansing water | partially visible | Verify exact variant and size |
| FaceDoux Hydrasome face wash gel | partially visible | Verify exact variant and size |
| FaceDoux Pigmasome face wash gel | partially visible | Verify exact variant and size |
| Evikids Eviderm shampoo head and body | tear free | Evikids occurs in review files; exact active record unconfirmed |
| Laminin (?) creamy cleanser for babies | 200 mL | Brand spelling and exact variant require verification |
| Flutizox Jaber MDI 125 mcg/dose | 120 puffs | 50 mcg exists; exact 125 record unconfirmed |
| Salmex Sina Darou | salmeterol 25 mcg/dose, 200 puffs | No matching indexed brand found; verify catalog |

Other cropped neighboring packs cannot be reliably identified. Check archive and open PR overlap before adding any product. Preserve distinct strengths, brands, routes and package sizes in recognition inventory. Locate clean authorized original images, retain source and hashes, normalize per MANO SOP, and keep clinical approval separate. No image bytes have been imported in this audit.

## Follow-up

Added 12 package-identification records and 1600px lossless derivatives on this branch: Colda Maris Pro and Plus, Sivand baby soap, Sapo-Zinc, three Keratosome strengths, Evikids, Hydrasome wash/hand/micellar and Pigmasome wash. Colda Maris Plus uses the foreign manufacturer pack; the Iranian pack is unverified. Micellar volume remains unverified. All records are visual identification only.

Flutizox 125 (120 puffs) and Salmex 25 (200 doses) have directory evidence but no independently verified clean matching photo acquired. Keep these pending. Sources: https://www.daroosazi.com/drug-brands/flutizox-125mcg-dose-inhaler/ and https://www.daroosazi.com/drug-brands/salmex-25mcg-dose-200dose-inhaler/ .

Seroflo 25/125 already has a regional reference on main. The photographed brand/manufacturer and exact pack should be checked against the existing reference before replacement. Cerita variants already have intake records. No merge or deployment performed. Focused intake tests passed 37/37 locally.
