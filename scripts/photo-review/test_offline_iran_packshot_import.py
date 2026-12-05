#!/usr/bin/env python3
import hashlib
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

spec = importlib.util.spec_from_file_location("offline_import", Path(__file__).with_name("import-offline-iran-packshots.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class OfflineImportTest(unittest.TestCase):
    def test_validate_stage_and_reject_tampering(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            d = root / "src/data/catalog-review"
            d.mkdir(parents=True)
            def put(path, obj):
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(json.dumps(obj), encoding="utf-8")
            p = {"id":"test", "category":"medicine", "name":"Test", "reportedIdentity":{"active":"a","form":"f","strength":"5 mg"}}
            put(root / "src/data/clinical-rules/family-care-intake.json", {"products":[p]})
            url = "https://example.invalid/image.png"
            page = "https://example.invalid/product"
            put(root / "docs/review/iran-packshot-priority-20261204.json", {"items":[{"productKey":"family:test", "referenceImageInspected":True, "visualEvidence":{"imageUrl":url,"originalAcquired":True,"originalSha256":"a"*64}, "referenceCandidates":[page]}]})
            put(d / mod.MANIFEST, {"schemaVersion":1,"status":"visual_review_only","candidates":[]})
            for file,key in (("photo-exclusions.json","blocked"),("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-library.json","entries")):
                put(d / file, {key:[]})
            b = io.BytesIO()
            Image.new("RGB",(160,160),"red").save(b,format="WEBP")
            content = b.getvalue()
            row = {"id":"test","category":"medicine","sha256":hashlib.sha256(content).hexdigest(),"sourceSha256":"a"*64,"sourceImageUrl":url,"sourcePageUrl":page,"imageOrigin":"processed_photograph","processingOperations":["format_conversion"],"width":160,"height":160,"photoApproved":False,"clinicalApproved":False,"labelVerified":False,"reusePermission":"not_verified"}
            manifest = {"schemaVersion":1,"status":"visual_review_only","candidates":[row],"representatives":{"test":{"id":"test","name":"Test"}}}
            archive = root / "package.zip"
            def write(extra=False, corrupt=False):
                with ZipFile(archive,"w") as z:
                    z.writestr(mod.MANIFEST,json.dumps(manifest))
                    z.writestr("README.txt","review only")
                    z.writestr("family-candidate-photos/medicine/test.webp",content+b"x" if corrupt else content)
                    if extra: z.writestr("../unexpected","x")
            row["sourceSha256"] = "b"*64
            write()
            with self.assertRaisesRegex(ValueError, "source checksum does not match"):
                mod.stage(root,archive)
            row["sourceSha256"] = "a"*64
            write(corrupt=True)
            with self.assertRaises(ValueError): mod.stage(root,archive)
            write(extra=True)
            with self.assertRaises(ValueError): mod.stage(root,archive)
            row["photoApproved"] = True
            write()
            with self.assertRaises(ValueError): mod.stage(root,archive)
            row["photoApproved"] = False
            write()
            self.assertEqual(mod.stage(root,archive),1)
            self.assertFalse((d/"family-candidate-photos").exists())
            self.assertEqual(mod.stage(root,archive,True),1)
            self.assertEqual((d/"family-candidate-photos/medicine/test.webp").read_bytes(),content)
            with self.assertRaises(ValueError): mod.stage(root,archive,True)

if __name__ == "__main__":
    unittest.main()
