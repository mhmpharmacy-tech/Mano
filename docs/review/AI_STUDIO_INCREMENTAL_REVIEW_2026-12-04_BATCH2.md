# Incremental Google AI push review — 2026-12-04

Reviewed main snapshot d139294e49ab8330cbace96cf897736143b85469; working PR #75 snapshot 40118a1be2318fd20ec9ae7ca987bfd631235d39. Four new main commits after 21afc059:
- 9f74eb0: suspension discard tracker, ingredient overlap and inline dosing.
- 26cc42f: medicine cabinet, ORS assessment, active alerts and clinic sheet.
- 00ccb33: G6PD active shield.
- d139294: Orbit Care responsive dashboard and two public AI Studio images.

## Integration gates (not approved for merge)
- P0: new trackers use global browser localStorage and Android shared preferences; ensure child/account scoping, migration, sign-out isolation, deletion and stale-state controls before linking to clinical summaries.
- P0: ORS engine assigns dehydration tiers from simplified inputs and labels 50–75 mL/kg as WHO plan B. Independently validate triage, missing/invalid input, infant age gates, severe red flags and exact guideline attribution; no clinical release approval.
- P0: G6PD engine uses substring search in both directions; short or ambiguous names and combination products require fail-closed exact ingredient matching. Toggle is not diagnosis confirmation; scope to selected child before clinic export. Audit source claims against CPIC and exact product labels.
- P0: previously added standard dosing match remains withheld; unverified product strength cannot approve clinical use.
- P1: suspension tracker limits allowed in-use durations to 5/7/10/14 days and defaults to fridge; must not substitute for exact product leaflet or omit other validated durations. Require explicit storage/duration input, preserve actual discard timestamp and account for temperature excursions.
- P1: new Orbit dashboard depends on unreviewed safety cards; check actual data/status versus presentation and preserve brand. Inspect uploaded public AI Studio images for privacy before integration.
- Preserve existing 540-product branch; no new clinical approvals, source claims, deployment or main changes.

## Exact Iranian packshot work
Manufacturer reference images visually inspected for four product records: BSK Liposofer Forte, Chymublock 5 mg and 10 mg (separate cartons within one image), NAN Expertpro Comfort 400 g. Fefol Kids Immunity manufacturer page reviewed; direct image inaccessible. Source image links and observed distinguishing visual features recorded in iran-packshot-priority-20261204.json. No asset bytes imported or final photo approval granted.
