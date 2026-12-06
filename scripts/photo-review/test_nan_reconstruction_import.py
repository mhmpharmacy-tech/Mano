"""Offline synthetic regression tests for the checksum-pinned NAN draft importer."""
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

SPEC = importlib.util.spec_from_file_location("nan_importer", Path(__file__).with_name("import-nan-reconstruction-drafts-20261206.py"))
mod = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(mod)

class NanDraftImporterTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "synthetic.zip"
        self.payload = {}
        self.expected = {}
        self.rows = []
        for i, (name, (key, _, source)) in enumerate(mod.EXPECTED_V2.items()):
            size = (1254, 1254) if name == "nan-expertpro-lf.png" else (1024, 1024)
            buf = io.BytesIO()
            img = Image.new("RGBA", size, (0, 0, 0, 0))
            img.putpixel((0, 0), (i + 1, 0, 0, 255))
            img.save(buf, format="PNG")
            data = buf.getvalue()
            self.payload[name] = data
            self.expected[name] = (key, mod.sha(data), source)
            row = dict(productKey=key, file=name, sha256=mod.sha(data), sourcePage=source,
                       kind="ai_reconstruction", width=size[0], height=size[1],
                       **{flag: False for flag in mod.FLAGS})
            if name == "nan-expertpro-lf.png":
                row["sourceLibraryFilename"] = "NAN Lactose Free Formula Tin Render.png"
            else:
                row["sourceGeneration"] = "819ae53a-ffce-446a-ba0a-62f7adbbbf59"
            self.rows.append(row)

    def write(self, version=2, extra=None):
        rows = self.rows if version == 2 else self.rows[:2]
        with ZipFile(self.path, "w", ZIP_DEFLATED) as z:
            z.writestr("manifest.json", json.dumps(dict(schemaVersion=version, mode="reconstructed_draft_review_only", entries=rows)))
            for row in rows:
                z.writestr(row["file"], self.payload[row["file"]])
            if extra:
                z.writestr(extra, b"unexpected")

    def validate_fixture(self, version=2):
        # Patch pins for synthetic bytes only. Production pins stay immutable.
        with patch.object(mod, "EXPECTED", dict(list(self.expected.items())[:2])), \
             patch.object(mod, "EXPECTED_V2", self.expected), \
             patch.object(mod, "V2_ARCHIVE_SHA256", mod.sha(self.path.read_bytes())):
            return mod.validate(self.path)

    def test_exact_v1_and_v2_review_archives(self):
        for version in (1, 2):
            self.write(version)
            manifest, payload = self.validate_fixture(version)
            self.assertEqual(len(payload), version + 1)
            self.assertEqual(manifest["schemaVersion"], version)
            self.assertTrue(all(not row[flag] for row in manifest["entries"] for flag in mod.FLAGS))

    def test_production_archive_pin_rejects_unrecognized_zip(self):
        self.write()
        with self.assertRaisesRegex(ValueError, "archive checksum mismatch"):
            mod.validate(self.path)

    def test_all_approval_flags_rejected(self):
        for flag in mod.FLAGS:
            self.rows[0][flag] = True
            self.write()
            with self.assertRaisesRegex(ValueError, "approval boundary violated"):
                self.validate_fixture()
            self.rows[0][flag] = False

    def test_variant_and_provenance_mismatch_rejected(self):
        self.rows[0]["productKey"] = self.rows[1]["productKey"]
        self.write()
        with self.assertRaisesRegex(ValueError, "provenance mismatch"):
            self.validate_fixture()

    def test_changed_bytes_rejected(self):
        self.payload[self.rows[0]["file"]] = self.payload[self.rows[1]["file"]]
        self.write()
        with self.assertRaisesRegex(ValueError, "image hash or size mismatch"):
            self.validate_fixture()

    def test_unexpected_path_rejected(self):
        self.write(extra="../outside.png")
        with self.assertRaisesRegex(ValueError, "unexpected ZIP members"):
            self.validate_fixture()

if __name__ == "__main__":
    unittest.main()
