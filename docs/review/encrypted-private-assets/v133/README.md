# V133 encrypted private package references

Eight exact source image files are preserved in the authenticated encrypted archive. This is storage and private recovery, not public display or a clinical or label approval. The original archive entries and hashes are recorded in manifest.json. The key is held separately by the owner in their private library. Never commit the key, decrypted archive, or decrypted images. No changes to public image registry or dose engine.

Verify integrity (no key required):
```sh
node scripts/photo-review/recover-v133-private-bundle.mjs --verify
```

Recover the exact ZIP locally, using the owner-held hexadecimal key file and an output path outside the checkout:
```sh
node scripts/photo-review/recover-v133-private-bundle.mjs /path/outside/repo/private-key.txt /path/outside/repo/V133-private.zip
```

Recovery uses AES-256-GCM authentication and checks the original ZIP SHA-256 before writing. The decrypted ZIP includes the eight image bytes and detailed private evidence. Keep it outside the repository and public deployment paths. The eight references are not counted as publicly displayed assets. Product-strength/formula ambiguities and rights holds remain unchanged.
