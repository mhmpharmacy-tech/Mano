from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import unittest
from unittest.mock import patch

spec = spec_from_file_location("verify_inputs", Path(__file__).resolve().parents[1] / "scripts" / "verify-liara-review-inputs.py")
gate = module_from_spec(spec)
spec.loader.exec_module(gate)


class PackageParity(unittest.TestCase):
    def proof(self, missing=(), changed=()):
        paths = ["docs/review/proof.json", "app/src/mascot.png"]
        with patch.object(gate, "inventory", return_value=paths), \
             patch.object(Path, "is_dir", return_value=True), \
             patch.object(Path, "is_file", lambda p: str(p).removeprefix("/bundle/") not in missing), \
             patch.object(gate, "digest", side_effect=lambda p: "other" if str(p).removeprefix("/bundle/") in changed else "same"):
            return gate.verify(Path("/checkout"), Path("/bundle"))

    def test_correct_bundle(self):
        result = self.proof()
        self.assertTrue(result["ok"])
        self.assertFalse(result["providerVerified"])

    def test_excluded_provenance_and_android_input(self):
        missing = ("docs/review/proof.json", "app/src/mascot.png")
        result = self.proof(missing=missing)
        self.assertEqual(result["missing"], list(missing))
        self.assertFalse(result["ok"])

    def test_modified_input(self):
        self.assertEqual(self.proof(changed=("app/src/mascot.png",))["mismatched"], ["app/src/mascot.png"])

    def test_reject_escape(self):
        for rel in ("../proof.json", "/outside", "a\\b"):
            with self.subTest(rel=rel), self.assertRaises(ValueError):
                gate.resolve_inside(Path("/checkout"), rel)


if __name__ == "__main__":
    unittest.main()
