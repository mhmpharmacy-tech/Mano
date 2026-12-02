# MANO — versioned clinical approval register (template)

The project pharmacist has stated willingness to serve as clinical approver. **This does not constitute an item-level signed review of every existing monograph, symptom flow or generated AI claim.** Until concrete evidence is recorded below, items remain `NEEDS_CLINICAL_REVIEW`.

Record for each item:
| Item ID / type | Git commit and content hash | Versioned primary clinical references (edition/date/page) | Age/dose/regulatory check | Off-label designation | Reviewer sign-off & date | Next review due | Status |
|---|---|---|---|---|---|---|---|
| Example: `fever` / symptom | TODO | TODO | TODO | N/A | TODO | TODO | NEEDS_CLINICAL_REVIEW |
| Example: `acetaminophen` / dose monograph | TODO | TODO | TODO | TODO | TODO | TODO | NEEDS_CLINICAL_REVIEW |
| Example: WHO growth LMS / chart | TODO | WHO 2006 standards, verify source tables and method | TODO | N/A | TODO | TODO | NEEDS_CLINICAL_REVIEW |
| Example: complementary feeding / age thresholds | TODO | WHO infant and young-child feeding, current edition | TODO | N/A | TODO | TODO | NEEDS_CLINICAL_REVIEW |

## Approval protocol
1. Freeze the exact content version and source pages; check actual local Iranian formulation labels where relevant.
2. Pharmacist checks medication dose, minimum age, weight, maximum daily mg, concentration, interactions, contraindications, renal/hepatic cautions, pregnancy/lactation when applicable, triage exclusions and patient counseling.
3. Pharmacist explicitly marks `APPROVED` or `REJECTED` for **that item** with date and reason. Do not infer item approval from general permission in chat.
4. Require at least one second reviewer for life-critical dose rules and high-severity red flags before activation; document reviewer role and exceptions.
5. Automatic source change or material clinical content change invalidates the sign-off; set status back to `NEEDS_CLINICAL_REVIEW`.
6. Generative AI output cannot inherit approval solely because its prompt references reviewed material.

Use redacted references where personal reviewer registration details are private. Do not publish a government license number or identification record without explicit approval.

## 2026-12-02 — reported liquid-label evidence (engineering only)
New web dose records may carry an explicit caregiver-reported ingredient and two concentration numbers. A null evidence field means unknown; missing means legacy. Neither proves product identity, complete 24h exposure, or a safe next dose. Backup validation preserves the distinction. Android existing free-text records remain provisional; native structured entry, reconciliation and approved mg/kg rules are still release gates. No new clinical thresholds or item-level approvals are introduced.

## 2026-12-02 — native label transcription and actual administration time
Android candidate adds explicit reported or unknown liquid-label evidence with local serialization, scoped offline queue and candidate additive Firestore rules. The native educational calculator no longer copies a suggested volume or current time as actual administration. The logbook requires user-entered amount/unit and an explicit local date/time. Old deployed rules do not accept the new field; validate staged rule/client compatibility and queue behavior before rollout. No production rule changes, data migration, deployment, clinical approval, or new dose thresholds. Real-device and clinical sign-off remain mandatory.

## 2026-12-02 — weight-normalized recorded arithmetic
Candidate web and Android support optional caregiver-reported measured weight associated with actual administration, within the calculator input range 3–40 kg. No current-profile substitution. Per-record mg/kg is descriptive; cumulative ratio only when all matching records have computable masses and the same explicit recorded weight. This is not an exposure completeness assessment, dose ceiling, clinical validation or treatment decision. Do not activate dosing rules without reviewed sources and signed clinical approval. Native cloud field remains candidate-only and needs staged rollout validation.

## 2026-12-02 — rule registry draft v1 (review-only)
Shared registry: `src/data/clinical-rules/fever-rule-review.json`. Eight candidate reviews cover single and cumulative dose limits, age/indication, ingredient overlap, alternation, and contraindications. External references were identified on 2026-12-02; they are not frozen source editions or Iranian product label approvals. Required data is described, not deemed sufficient. All thresholds, local labels, evidence hashes, review dates and reviewer approvals remain empty. The web and Android readers reject attempts to activate or prematurely mark this draft approved. There is no executable threshold evaluator in this release. A separately reviewed activation implementation, independent second reviewer and staging validation are required; existing timing and triage logic is not certified by this register.

## 2026-12-02 — clinical pharmacist review desk
Read-only dossier preparation is available in the existing verified pharmacist workspace in the online web and native portal. Each rule exposes its version, required inputs, candidate references and outstanding evidence/reviewer gates, and produces a copyable unsigned worksheet. The worksheet is not a persistent review, signature, case reply, source verification, or approval; no patient data is requested or included. Only the existing role-gated UI is reused; the bundled public draft manifest is not confidential. No approval endpoint, writes, or activation path is implemented. Private independent review builds have not been wired to this desk. A server-authorized, audited item-level approval workflow remains a separate release requirement.

## 2026-12-02 — expanded owner clinical scope
See [expanded clinical work register](CLINICAL_SCOPE_EXPANSION_2026-12-02.md). The new work packages are unreviewed and do not add executable clinical rules or approve existing content.
