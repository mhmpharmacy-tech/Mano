# MANO Kid — Family comprehension pilot (not yet performed)

Purpose: test whether caregivers can correctly understand a pharmacist-authored care card and know what action to take when care is uncertain. No real patient data or real treatment decisions. Only fictional child aliases and simulated instructions reviewed for the test by a pharmacist. Do not recruit or record children.

## Proposed sessions
Recruit 12 consenting adult caregivers for an initial formative round (include mothers, fathers, other caregivers, differing health literacy and older/low-end mobile devices; include at least four participants with self-reported difficulty reading medication instructions). This convenience sample cannot establish population-level safety. Use a facilitator and an observer. Do not coach before first attempt. Ask participants to speak back the meaning in their own words. No recording of names, phones, prescriptions, medical history or identifying details.

| Task | Objective pass condition | Critical error |
|---|---|---|
| Locate the current child's care card | Finds correct child and card without hints | Uses another child's card |
| Find original instruction | Locates exact amount, unit, timing and route from synthetic fixture and explains them without guessing | Wrong amount/unit, timing or route |
| Explain how to ask a question | Uses question action and knows a reply is not immediate | Assumes emergency response |
| Pending case | Explains that a request is not a treatment order | Treats pending request as a prescription |
| Interrupted internet | Notices card is unavailable and identifies contact/reconnect path | Relies on cached directions as current |
| Recalled card | Identifies old card as invalid, seeks replacement/contact and does not infer abrupt discontinuation | Uses old card as authoritative or independently changes therapy |
| Sharing ended | Explains previous card exists but follow-up channel is closed | Believes pharmacy is still monitoring the case |
| Replacement card | Distinguishes original recall from new pharmacist-issued card | Confuses old and new instructions |

## Measurements and gate
Capture only participant code, device class, task, first-attempt success, elapsed seconds, observed error type, assistance, suggested wording. No patient data. Report counts and denominators, not invented percentages. Proposed gate: zero critical misunderstandings in the formative sample; every critical error requires design revision and repeat testing. Aim for median <5 seconds to locate instructions and one tap to question input; record both rather than claim achieved. A larger representative validation study is required before claiming 95% comprehension or real-world safety. Keep digital accessibility and offline tests separate from human comprehension.

## Handoff
Pharmacist verifies synthetic fixture and wording; product lead records friction; engineering fixes high-risk issues; independent reviewer checks revised test results. Preserve established MANO visual identity and exact pharmacist-entered content. Do not use human testing as approval for unsourced dosing rules, production migration or public rollout.

## Additional medication-report scenarios (not yet performed)
Test a caregiver finding the latest report and correctly explaining that no report does not prove that medicine was not given. Test stale history on two authorized sessions, loss of connection during submit, and correction of an erroneous last report. The participant must not infer a next dose, repeat administration because a report failed, or treat correction as a reversal of actual administration. Use fictional, single-medication cards only. The current private candidate implements a single family account with phone/password registration and invitation binding. Separate parent identities and verified medicine identity remain future work. Do not ask caregivers to share passkeys or use real credentials. Test two authorized sessions of the same synthetic family, and a separate unrelated synthetic family for isolation. Zero such critical misunderstandings is a proposed formative gate, not a measured outcome.

## Integrated candidate: additional acceptance tasks (not performed)
- Register with a fictional Iranian mobile number and invitation; test Persian digits, wrong password, reused invitation, and unrelated-family denial. Use synthetic credentials only.
- On two authorized sessions of one family, switch between two fictional children; verify the displayed child before opening a card. Test logout and revocation without assuming individual caregiver attribution.
- Verify the exact candidate commit on Web, PostgreSQL and Android before any human session. Record run URLs, device class and observed failures; do not infer success from earlier commits.
- Stop on cross-family disclosure, wrong-child instructions, misleading save confirmation, or an invalid card presented as current. No real patient use or public deployment.
