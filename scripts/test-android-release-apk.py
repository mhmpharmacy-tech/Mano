#!/usr/bin/env python3
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("release_verifier", Path(__file__).with_name("verify-android-release-apk.py"))
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)

CERT = "ab" * 32
SIGNERS = f"Number of signers: 1\nSigner #1 certificate DN: CN=Synthetic Release Fixture\nSigner #1 certificate SHA-256 digest: {CERT}\n"
MANIFEST = '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.aistudio.manokids.rnkvpx" android:versionCode="17"><application android:debuggable="false"/></manifest>'


class ReleaseVerifierTests(unittest.TestCase):
    def test_matching_synthetic_evidence(self):
        colon = ":".join(["AB"] * 32)
        result = verifier.verify_evidence(SIGNERS, MANIFEST, colon, 17)
        self.assertEqual(result["certificate_sha256"], CERT)
        self.assertEqual(result["package"], verifier.PACKAGE)

    def test_invalid_certificate(self):
        for value in ("00" * 32, "REPLACE_WITH", "cd" * 32):
            with self.subTest(value=value), self.assertRaises(ValueError):
                verifier.verify_evidence(SIGNERS, MANIFEST, value, 17)

    def test_unsigned_multisigned_or_debug_certificate(self):
        for evidence in ("", SIGNERS.replace("signers: 1", "signers: 2"),
                         SIGNERS.replace("Synthetic Release Fixture", "Android Debug"),
                         SIGNERS + f"Signer #2 certificate SHA-256 digest: {CERT}\n"):
            with self.subTest(evidence=evidence), self.assertRaises(ValueError):
                verifier.verify_evidence(evidence, MANIFEST, CERT, 17)

    def test_wrong_package_version_and_debuggable_manifest(self):
        for manifest in (MANIFEST.replace("rnkvpx", "rnkvpx.review"),
                         MANIFEST.replace('versionCode="17"', 'versionCode="18"'),
                         MANIFEST.replace('debuggable="false"', 'debuggable="true"'),
                         MANIFEST.replace('debuggable="false"', 'testOnly="true"'),
                         MANIFEST.replace('debuggable="false"', 'debuggable="@bool/unknown"')):
            with self.subTest(manifest=manifest), self.assertRaises(ValueError):
                verifier.verify_evidence(SIGNERS, manifest, CERT, 17)


if __name__ == "__main__":
    unittest.main()
