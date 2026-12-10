"""Synthetic installer regression; never stage real product images in CI."""
import hashlib
import importlib.util
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, PngImagePlugin

SCRIPT = Path(__file__).with_name("install-selected-private-review.py")
SPEC = importlib.util.spec_from_file_location("selected_private_review", SCRIPT)
installer = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(installer)

class SelectedPrivateReviewTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base = Path(self.tmp.name)
        self.root = self.base / "repo"
        self.root.mkdir()
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        self.flags = dict.fromkeys(installer.FLAGS, False)
        rows, items = [], []
        for i in range(393):
            keys = [f"family:fixture-{i}-a"] + ([f"family:fixture-{i}-b"] if i < 145 else [])
            for key in keys:
                items.append(dict(key=key, group="medicine", sourceStatus="market_reference",
                    reportedIdentity=dict(active=f"fixture-{i}", form="synthetic", strength="1")))
            rows.append(dict(recordKeys=keys, selectedRepresentative=None, **self.flags))
        self.rows = rows
        def write(rel, obj):
            p = self.root / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(json.dumps(obj), encoding="utf-8")
            return installer.git(self.root, "hash-object", rel)
        self.addCleanup(setattr, installer, "CATALOG", installer.CATALOG)
        self.addCleanup(setattr, installer, "SCOPE", installer.SCOPE)
        self.addCleanup(setattr, installer, "PIN", installer.PIN)
        installer.CATALOG = write("src/data/clinical-rules/unified-product-review.json", {"items":items})
        installer.SCOPE = write("src/data/clinical-rules/owner-catalog-scope-v71.json", {"excludedKeys":[]})
        write("src/data/clinical-rules/catalog-storage-brand-review.json", {"identityConflicts":[
            {"key":rows[0]["recordKeys"][0], "status":"unresolved"}]})

    def archive(self, duplicate_pixels=False, bad_flag=False):
        assets = {}
        for i in range(250):
            im = Image.new("RGB", (8,8), (0,0 if duplicate_pixels and i == 1 else i,0))
            meta = PngImagePlugin.PngInfo()
            meta.add_text("synthetic-index", str(i))
            buf = io.BytesIO()
            im.save(buf,format="PNG",pnginfo=meta)
            raw = buf.getvalue()
            digest = hashlib.sha256(raw).hexdigest()
            asset = "assets/" + digest + ".png"
            assets[asset] = raw
            self.rows[i]["selectedRepresentative"] = dict(
                key=self.rows[i]["recordKeys"][0], asset=asset, sha256=digest, size=[8,8],
                status="reconstruction_preview_only" if i == 2 else "synthetic_reference",
                **self.flags)
        if bad_flag:
            self.rows[3]["selectedRepresentative"]["clinicalApproved"] = True
        archive = self.base / "fixture.zip"
        manifest = dict(mode="private_selection_only", catalogBlob=installer.CATALOG,
                        ownerScopeBlob=installer.SCOPE, rows=self.rows, **self.flags)
        with ZipFile(archive,"w") as z:
            z.writestr("index.html", "synthetic fixture")
            z.writestr("manifest.json", json.dumps(manifest))
            for name,raw in assets.items():
                z.writestr(name,raw)
        installer.PIN = hashlib.sha256(archive.read_bytes()).hexdigest()
        return archive

    def test_stage_exact_private_refs_and_hold_conflict_and_reconstruction(self):
        package = self.archive()
        result = installer.install(package,self.root)
        self.assertEqual(result["validatedSelectedImages"],250)
        self.assertEqual(result["eligiblePrivateReferences"],248)
        self.assertEqual(len(result["heldReferences"]),2)
        self.assertEqual(result["unselectedHistoricalUnits"],143)
        self.assertTrue(all(not result[f] for f in installer.FLAGS))
        out = self.base / "private-output"
        installer.install(package,self.root,out)
        self.assertEqual(len(list((out/"assets").glob("*.png"))),248)
        self.assertEqual(json.loads((out/"manifest.json").read_text()),result)
        with self.assertRaisesRegex(ValueError,"destination exists"):
            installer.install(package,self.root,out)
        with self.assertRaisesRegex(ValueError,"outside repository"):
            installer.install(package,self.root,self.root/"public")
        self.assertFalse((self.root/"public").exists())

    def test_decoded_duplicate_rejected(self):
        with self.assertRaisesRegex(ValueError,"duplicate decoded image"):
            installer.install(self.archive(duplicate_pixels=True),self.root)

    def test_approval_flag_rejected(self):
        with self.assertRaisesRegex(ValueError,"invalid selected representative"):
            installer.install(self.archive(bad_flag=True),self.root)

    def test_archive_hash_rejected(self):
        package = self.archive()
        installer.PIN = "0" * 64
        with self.assertRaisesRegex(ValueError,"archive checksum mismatch"):
            installer.install(package,self.root)

if __name__ == "__main__":
    unittest.main()
