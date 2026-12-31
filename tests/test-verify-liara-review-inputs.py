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

    def test_pins_only_the_jaber_validator_source_files(self):
        import json
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def write(rel, data):
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(data, encoding="utf-8")
            write("src/data/catalog-review/published-product-photos.json", '{"entries":[]}')
            for name in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
                write(f"docs/review/packshots/{name}/manifest.json", '{"entries":[]}')
            manifest = "docs/review/catalog-photo-discovery/20261220-jaber-250-owner-approved-reconstruction.json"
            folder = "docs/review/assets/kephalex-jaber-250-reconstruction"
            write("scripts/validate-published-product-photos.mjs", f'const proof = "{manifest}";')
            inputs = {"original": f"{folder}/source-original-watermarked.jpeg",
                      "generatedOriginal": f"{folder}/generated-original.png",
                      "normalized": f"{folder}/normalized-candidate.webp"}
            write(manifest, json.dumps(inputs))
            extra = f"{folder}/unrelated.png"
            write(extra, "ignored")
            self.assertTrue(set(inputs.values()).issubset(gate.inventory(root)))
            self.assertNotIn(extra, gate.inventory(root))

    def test_pins_only_three_domestic_owner_four_packshots(self):
        import json
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def write(rel, data):
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(data, encoding="utf-8")
            write("src/data/catalog-review/published-product-photos.json", '{"entries":[]}')
            for name in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
                write(f"docs/review/packshots/{name}/manifest.json", '{"entries":[]}')
            manifest = "docs/review/catalog-photo-discovery/20261220-owner-four-packshots.json"
            folder = "docs/review/assets/20261220-owner-four-packshots"
            write("scripts/validate-published-product-photos.mjs", f'const proof = "{manifest}";')
            rows = []
            for slug, key, ext in (
                ("tehranchemie", "family:coamoxiclav-tehranchemie-125", "png"),
                ("kowsar", "family:cephalexin-kowsar-250", "jpeg"),
                ("loghman", "family:cephalexin-loghman-250", "webp"),
            ):
                rows.append({"slug": slug, "productKey": key,
                             "sourceOriginal": f"{folder}/{slug}-source.{ext}",
                             "generatedOriginal": f"{folder}/{slug}-generated.png",
                             "normalized": f"{folder}/{slug}-normalized.webp"})
            foreign = f"{folder}/flixotide-turkish-source.jpeg"
            fixture = {"entries": rows, "foreignReference": {"sourceOriginal": foreign}}
            write(manifest, json.dumps(fixture))
            write(foreign, "ignored")
            inputs = {r[k] for r in rows for k in ("sourceOriginal", "generatedOriginal", "normalized")}
            self.assertEqual(len(inputs), 9)
            self.assertTrue(inputs.issubset(gate.inventory(root)))
            self.assertNotIn(foreign, gate.inventory(root))

    def test_pins_named_residual_inputs_not_the_entire_archive(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def write(rel, data):
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(data, encoding="utf-8")
            write("src/data/catalog-review/published-product-photos.json", '{"entries":[]}')
            for name in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
                write(f"docs/review/packshots/{name}/manifest.json", '{"entries":[]}')
            folder = "docs/review/packshots/20261220-owner-authorized-residual-photos"
            manifest = f"{folder}/manifest.json"
            original, normalized = f"{folder}/source.webp", f"{folder}/normalized.webp"
            retired = f"{folder}/retired-public/related-form-references/" + "a" * 64 + ".webp"
            display = f"{folder}/retired-public/normalized-display/" + "a" * 64 + ".webp"
            extra = f"{folder}/unrelated.webp"
            write("scripts/validate-published-product-photos.mjs", f'const proof = "{manifest}";')
            write(manifest, json.dumps({
                "entries": [{"originalFile": "source.webp", "file": "normalized.webp"}],
                "retiredPublicAssets": [{"archiveSource": retired, "archiveDisplay": display}],
            }))
            write(extra, "ignored")
            required = set(gate.inventory(root))
            self.assertTrue({manifest, original, normalized, retired, display} <= required)
            self.assertNotIn(extra, required)

    def test_pins_current_dynamic_sources_and_atopix_production_receipt(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def write(rel, data):
                p = root / rel
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(data, encoding="utf-8")
            write("src/data/catalog-review/published-product-photos.json", '{"entries":[]}')
            for name in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
                write(f"docs/review/packshots/{name}/manifest.json", '{"entries":[]}')
            amox = "docs/review/catalog-photo-discovery/20261222-owner-amoxicillin-250-photo.json"
            atopix = "docs/review/catalog-photo-discovery/20261224-atopic-irox-intake.json"
            write(amox, '{"entries":[]}')
            write("scripts/validate-published-product-photos.mjs", f'const proof = "{amox}";')
            write("src/domain/supplementPublishedVisual.ts", f'import source from "../../{atopix}";')
            required = set(gate.inventory(root))
            self.assertIn("docs/review/source-originals/20261222-amoxicillin/IMG_6711.webp", required)
            self.assertIn("docs/review/catalog-photo-discovery/20261222-owner-mucolin-8-photo.json", required)
            self.assertIn("docs/review/assets/picodrop-nona-30-representative/source.jpg", required)
            self.assertIn(atopix, required)
            self.assertNotIn("docs/review/source-originals/20261222-amoxicillin/unrelated.webp", required)

    def test_reject_escape(self):
        for rel in ("../proof.json", "/outside", "a\\b"):
            with self.subTest(rel=rel), self.assertRaises(ValueError):
                gate.resolve_inside(Path("/checkout"), rel)


if __name__ == "__main__":
    unittest.main()
