from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import tempfile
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

            residual = "docs/review/packshots/20261220-owner-authorized-residual-photos"
            manifest = f"{residual}/manifest.json"
            retired_source = f"{residual}/retired-public/related-form-references/" + "a" * 64 + ".webp"
            retired_display = f"{residual}/retired-public/normalized-display/" + "a" * 64 + ".webp"
            write("scripts/validate-published-product-photos.mjs", f'const manifest = "{manifest}";')
            import json
            fixture = {"entries": [{"originalFile": "source.webp", "file": "normalized.webp"}],
                       "retiredPublicAssets": [{"archiveSource": retired_source, "archiveDisplay": retired_display}]}
            write(manifest, json.dumps(fixture))
            expected_paths = {manifest, f"{residual}/source.webp", f"{residual}/normalized.webp", retired_source, retired_display}
            self.assertTrue(expected_paths.issubset(gate.inventory(root)))
            fixture["entries"][0]["originalFile"] = "../outside.webp"
            write(manifest, json.dumps(fixture))
            with self.assertRaisesRegex(ValueError, "Invalid reviewed photo filename"):
                gate.inventory(root)
            fixture["entries"][0]["originalFile"] = "source.webp"
            fixture["retiredPublicAssets"][0]["archiveSource"] = f"{residual}/retired-public/../outside.webp"
            write(manifest, json.dumps(fixture))
            with self.assertRaisesRegex(ValueError, "Invalid retired photo archive path"):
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
            inputs["original"] = extra
            write(manifest, json.dumps(inputs))
            with self.assertRaisesRegex(ValueError, "Unexpected original path"):
                gate.inventory(root)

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
            original = rows[0]["sourceOriginal"]
            rows[0]["sourceOriginal"] = f"{folder}/../outside.png"
            write(manifest, json.dumps(fixture))
            with self.assertRaisesRegex(ValueError, "Unexpected sourceOriginal path"):
                gate.inventory(root)
            rows[0]["sourceOriginal"] = original
            rows.append(rows[0].copy())
            write(manifest, json.dumps(fixture))
            with self.assertRaisesRegex(ValueError, "duplicate entry"):
                gate.inventory(root)
            rows.pop()
            rows.pop()
            write(manifest, json.dumps(fixture))
            with self.assertRaisesRegex(ValueError, "Missing published entry"):
                gate.inventory(root)

    def test_reject_escape(self):
        for rel in ("../proof.json", "/outside", "a\\b"):
            with self.subTest(rel=rel), self.assertRaises(ValueError):
                gate.resolve_inside(Path("/checkout"), rel)


if __name__ == "__main__":
    unittest.main()
