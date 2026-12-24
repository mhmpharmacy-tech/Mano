from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import tempfile
import json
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

    def test_pins_manifest_adjacent_to_validator_archive_photo(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def write(rel, data):
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(data, encoding="utf-8")
            write("src/data/catalog-review/published-product-photos.json", '{"entries":[]}')
            archive = "docs/review/packshots/synthetic-family"
            write("scripts/validate-published-product-photos.mjs", f'const photo = "{archive}/pack.webp";')
            write(f"{archive}/pack.webp", "fixture")
            write(f"{archive}/manifest.json", '{"entries":[]}')
            for name in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
                write(f"docs/review/packshots/{name}/manifest.json", '{"entries":[]}')
            self.assertIn(f"{archive}/manifest.json", gate.inventory(root))

    def test_pins_flubaan_original_and_rejects_substitution(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def write(rel, data):
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(data, encoding="utf-8")
            manifest = "docs/review/catalog-photo-discovery/20261221-flubaan-30-photo.json"
            expected = "docs/review/source-originals/20261221-flubaan/1c1031b93cb416133c14aca1aadc93c1277851c3da37db1542a7f42ab096b888.webp"
            write("src/data/catalog-review/published-product-photos.json", '{"entries":[]}')
            write("scripts/validate-published-product-photos.mjs", f'const proof = "{manifest}";')
            for name in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
                write(f"docs/review/packshots/{name}/manifest.json", '{"entries":[]}')
            write(manifest, json.dumps({"sourceOriginal": expected}))
            self.assertIn(expected, gate.inventory(root))
            shelf = "docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json"
            market = "docs/review/catalog-photo-discovery/20261222-public-market-photo-provenance.json"
            unrelated = market.replace(".json", "-unrelated.json")
            write("src/domain/atlasOwnerPackageIntake.ts", f'import source from "../../{shelf}";\nimport market from "../../{market}";\nimport excluded from "../../{unrelated}";')
            self.assertIn(shelf, gate.inventory(root))
            self.assertIn(market, gate.inventory(root))
            self.assertNotIn(unrelated, gate.inventory(root))
            for unsafe in ("../outside.webp", expected.replace("1c1031", "ac1031")):
                with self.subTest(unsafe=unsafe):
                    write(manifest, json.dumps({"sourceOriginal": unsafe}))
                    with self.assertRaisesRegex(ValueError, "Unexpected sourceOriginal"):
                        gate.inventory(root)

    def test_reject_escape(self):
        for rel in ("../proof.json", "/outside", "a\\b"):
            with self.subTest(rel=rel), self.assertRaises(ValueError):
                gate.resolve_inside(Path("/checkout"), rel)


if __name__ == "__main__":
    unittest.main()
