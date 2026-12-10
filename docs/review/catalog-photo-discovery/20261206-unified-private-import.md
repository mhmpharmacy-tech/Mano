# Unified private image overlay

Use the checksum-pinned MANO-232-static-webp-unified-review.zip. Run `python scripts/photo-review/import-unified-private-packshots.py /path/to/archive.zip` first. Add `--stage-local` only for an explicitly private review checkout with no existing overlay. Never publish this review build.

The 226 prior display files are preserved unchanged, six nonmedicine candidates added. No approvals are granted. The six new original bytes are not embedded in this archive; their recorded digests and provenance are retained. The actual archive was tested in an isolated fixture checkout, not a live MANO Web or Android build. Catalog and existing-reference checks run again in the real checkout. No binary assets or medication module changes are committed.
