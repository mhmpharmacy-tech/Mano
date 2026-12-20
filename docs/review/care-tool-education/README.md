# MANO Care: review-only tool education and release gates

Owner scope: the recent three clinical and operational status messages plus the screenshot. No production route or feature flag is added here. This is a navigable seven-module review prototype, not finished patient education.

## Devices education
- The preview is `index.html`. Seven devices: oral syringe, dropper, spoon/cup, spacer, child equipment, suspension, thermometer. Each has a separate model/product hold and a symbolic SVG. An unselected or unverified model never shows model-specific instructions. Keep exact Iranian packaging and last-updated evidence distinct from public graphics.
- [AAP's home medication safety policy summary](https://www.healthychildren.org/English/news/Pages/ways-to-prevent-home-medication-errors.aspx) supports consistent calibrated tools and metric units. [FDA delivery-device guidance](https://www.fda.gov/files/drugs/published/Dosage-Delivery-Devices-for-Orally-Ingested-OTC-Liquid-Drug-Products.pdf) distinguishes device markings and package directions. Neither source verifies a specific Iranian device, label, drop size or suspension preparation.
- Treat oral syringe meniscus, position of the plunger reading edge, and the spacer puff/mask sequence as model-specific review targets until accepted evidence is attached. Do not reuse one figure for a materially different device. Clinical domain sign-off remains separate from visual and release approval.
- #582 remains a separate pharmacist-review-only preparation item pending the current leaflet of the exact Iranian package. #815 is a separate clinical data change; #816 is search, not approval for #815 or these devices. #817 remains review/hold-only; no dosing is activated by this prototype.
- Before exposing any guide to a family: independently inspect every frame for the exact device, test narrow RTL and large text, verify active gestures/text alternatives, and obtain written pharmacist sign-off. Use only fictional practice examples; no real child records.

## Care 503, independent of the education prototype
- Observed at the public origin: `https://care.manokid.com/` and `/api/care/ready` both returned HTTP 503; `https://manokid.com/api/health` returned HTTP 200. The public web marker reported `care-review`, not public activation.
- The checked Liara account view showed `manokid` and `manokid-public`, but not the repo-documented independent `manokid-care`. This is evidence about that selected account view, not proof that no other team owns a service; first resolve which existing app/team or ingress target owns the Care domain. Do not create or purchase a service based on this observation.
- On a verified, approved review-only instance, compare the independent app's origin and trusted ingress, back up and validate restore separately, verify exact build revision plus HTTPS and authenticated database TLS, verify disabled real-patient access, then run synthetic fixtures. No secret, DSN, personal inbox, or real user information goes into logs or GitHub. Use `DEPLOYMENT_LIARA.md` for the existing release gate.

## Operational rehearsal order
1. Restore documented readiness in an existing authorized review environment; require evidence from the exact target and exact revision. A web marker alone is not Care readiness.
2. Confirm separate queues for consultation and family reminders; validate a single synthetic consultation and an explicitly consented soon-due synthetic reminder to an approved owner-controlled inbox. Check actual delivery, timing and duplicate behavior after restart; do not equate SMTP acceptance with inbox arrival. Record redacted evidence only and turn rehearsal flags off when done.
3. Rehearse on an actual phone: exact build SHA, model/OS, RTL and large text, keyboard/readability, offline return, permission/consent, consultation and reminder receipt. Record reproducible steps and pass/fail without PII. An emulator does not clear this gate.
4. Keep release blocked until the exact clinical label/device and operations evidence is complete. No known observation here is authorizing public patient access.

## Reproducible static safety check

Run `python3 docs/review/care-tool-education/check-preview.py`. The check rejects seven mutations: missing noindex, a missing hold, duplicate topic, an input form, a dose quantity, an inline event handler, and a missing not-for-family warning. This is a static review check, not validation of device instructions, human usability, or delivery.
