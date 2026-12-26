# G6PD ingredient lookup: evidence and release hold

Draft on `f1930c10d7d6ac9db0b378575fae68deeb2c0e3e`, 25 December 2026. The two received MIMS files (2006, p. 1) are exact duplicates. Their 'definite' category differs from [CPIC Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10281211/) for some exact drugs, including oral ciprofloxacin and nitrofurantoin. Do not transfer the older classifications as blanket pediatric contraindications. No clinical risk tier or drug advice is changed by this draft.

A broader technical problem exists on Web and Android: bidirectional substring matching can assign the reviewed tier to a fragment, unreviewed brand, or multiple ingredients. The original Web path returned standard for a partial acetaminophen query and a combination containing an unknown agent; an unrelated brand keyword matched aspirin. The replacement uses an exact reviewed name or alias (optionally preceded by one recognized dosage form) and requires one unambiguous match. Any other input requires pharmacist review.

Release hold: verify unknown label visibility across the compact cabinet and full audit on both platforms; test named and combination products and ensure there is no new silent false reassurance or disappearance of a relevant warning. Check native CI and clinical review; no automatic clearance or new tier should be added.

Second review: the compact cabinet originally emitted no notice for arbitrary unmatched names while the full audit did. This draft now emits a non-critical name-review notice for unmatched names when the shield is enabled, preserves the combined cold-product warning, and leaves the disabled path unchanged. It neither labels those products hazardous nor certifies them safe. Verify screen behavior and alert load before release.
