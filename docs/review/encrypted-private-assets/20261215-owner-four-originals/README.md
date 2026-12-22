# Four owner-approved private visual references

Exact archive bytes from the reviewed ten-image set. Encrypted before transfer to the public repository. No runtime imports, no public display approval, no label or clinical approval. The other six original files are already present in main and are not duplicated here.

AES-256-GCM: first 12 bytes are nonce, remaining bytes ciphertext and authentication tag. AAD is specified in manifest.json. Recovery key held separately in owner's private library, never commit the key. Verify SHA-256 of ciphertext, recovered ZIP and each extracted file against manifest. Existing clinical and photo gates remain unchanged.
