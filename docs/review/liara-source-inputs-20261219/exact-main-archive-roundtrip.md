# Exact-main isolated archive round trip — 2026-12-19

- Source checkout: `e6cc37e1798114dfa7edf09250a8e97196cd7813`, clean tracked tree.
- Staging/verifier scripts: unchanged blobs `bd75d816910f3e59760ec11c98b0861dceceb7f4` and `4a41b34de1f3a771c199f2b1b6650f716092dfe6` from #636.
- Full ZIP: 1,729 regular paths, 324,442,136 bytes, SHA-256 `108c6c78860090b5f5f13b076fccea25b0e19e5030a9e6934a527d6a974388af`. All files matched extracted hashes and independently matched the pinned Git object IDs.
- Local split: code 1,345 paths / 105,547,058 bytes, SHA-256 `e5936d96a8cd9eaf486acf196f56d97174488ca1c7d75ea65345b02d3c7963d4`; display 384 paths / 218,782,250 bytes, SHA-256 `28034eb17e224798097bb2b26ab7495c6238bd5befb731fadad6bdec13d67aa7`. Restored set and SHA-256s match all 1,729 inputs. Source verifier on the full and reconstructed split ZIPs: 107 required paths, zero missing or mismatched.

## Release holds, not provider attestations

The full ZIP exceeds #665's internal 128,000,000-byte comparator. Local split restoration does not establish Liara support for multiple uploads. The pinned app display registry has 383 distinct display paths while the archived display directory has 384 files. A compact helper restoring registry entries alone would miss the intentionally retained unregistered audit file `public/assets/images/normalized-display/a535284ceba0609cf133655c5065b998b68fddc6988d433fc29267f595ed5194.webp`. Preserve its exact bytes and path in a reviewed compact design; do not make it public-facing through catalog mapping or delete it. Keep the existing workflow's historical pin and results distinct from this evidence. Do not waive #665's exact-source workflow requirements because a docs-only push does not trigger a mandatory workflow.

No dependencies built from this ZIP, provider archive accepted, service changed, or app deployed by this rehearsal. Physical handover and human pharmacist approval are separate.
