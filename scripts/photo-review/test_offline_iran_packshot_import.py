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
            family_path = root / "src/data/clinical-rules/family-care-intake.json"
            unified_path = root / "src/data/clinical-rules/unified-product-review.json"
            conflict_path = root / "src/data/clinical-rules/catalog-storage-brand-review.json"
            put(family_path, {"products":[p]})
            items = [{"key":"family:test","sourceStatus":"market_reference"},{"key":"base:other","sourceStatus":"market_reference"}]
            conflict = {"key":"base:other","status":"unresolved","clinicalApproved":False,"reason":"synthetic conflict","sources":["https://example.invalid/ref"]}
            registry = {"schemaVersion":1,"mode":"review_only","identityConflicts":[conflict]}
            put(unified_path, {"items":items})
            put(conflict_path,registry)
            url = "https://example.invalid/image.png"
            page = "https://example.invalid/product"
            priority_path = root / "docs/review/iran-packshot-priority-20261204.json"
            priority = {"items":[{"productKey":"family:test", "referenceImageInspected":True, "visualEvidence":{"imageUrl":url,"originalAcquired":True,"originalVisuallyInspected":True,"originalSha256":"a"*64}, "referenceCandidates":[page]}]}
            put(priority_path,priority)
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
            # A URL or an arbitrary checksum cannot stand in for acquired reference bytes.
            evidence = priority["items"][0]["visualEvidence"]
            evidence["originalAcquired"] = False
            put(priority_path,priority)
            write()
            with self.assertRaisesRegex(ValueError, "original bytes"):
                mod.stage(root,archive)
            evidence["originalAcquired"] = True
            put(priority_path,priority)
            # A missing or empty conflict registry cannot be treated as clear.
            put(conflict_path,{"schemaVersion":1,"mode":"review_only","identityConflicts":[]})
            with self.assertRaisesRegex(ValueError,"identity conflict registry"):
                mod.stage(root,archive)
            # An equal-strength record with an unresolved identity blocks automatic sharing.
            q = {**p,"id":"second","name":"Second"}
            put(family_path,{"products":[p,q]})
            put(unified_path,{"items":items+[{"key":"family:second","sourceStatus":"market_reference"}]})
            put(conflict_path,{**registry,"identityConflicts":[{**conflict,"key":"family:second"}]})
            with self.assertRaisesRegex(ValueError,"identity conflict in medicine representative group"):
                mod.stage(root,archive)
            # Special versions remain independent even if reported fields coincide.
            put(family_path,{"products":[p,{**q,"name":"Second Plus"}]})
            put(conflict_path,registry)
            with self.assertRaisesRegex(ValueError,"special formulation"):
                mod.stage(root,archive)
            put(family_path,{"products":[p]})
            put(unified_path,{"items":items})
            row["imageOrigin"] = "real_photograph"
            write()
            with self.assertRaisesRegex(ValueError,"unchanged photograph"):
                mod.stage(root,archive)
            row["imageOrigin"] = "processed_photograph"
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
