import importlib.util
import tempfile
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("overlay",Path(__file__).with_name("import-v8-private-review.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class OverlayTests(unittest.TestCase):
    def test_held_not_staged(self):
        self.assertEqual(m.eligible({"productKey":"base:a","triageStatus":"hold"},{"base:a"},set()),"held")
    def test_unmapped_not_staged(self):
        self.assertEqual(m.eligible({"productKey":"hyg_sivand_cz_cream","triageStatus":"candidate_review_only"},set(),set()),"unmapped_hygiene")
    def test_existing_not_overwritten(self):
        r={"productKey":"base:a","triageStatus":"candidate_review_only"}
        self.assertEqual(m.eligible(r,{"base:a"},{"base:a"}),"already_registered")
        self.assertEqual(m.eligible(r,{"base:a"},set()),"stage")
        with self.assertRaises(ValueError):m.eligible(r,set(),set())
    def test_unpinned_archive_rejected_before_read(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"fake.zip";p.write_bytes(b"wrong")
            with self.assertRaisesRegex(ValueError,"checksum"):m.verify(p,Path(d))
    def test_aliases_only_exact_medicine_group_and_no_override(self):
        def item(key,active="x",form="syrup",strength="1 mg/mL",group="medicine"):
            return {"key":key,"name":key,"origin":"family","group":group,"reportedIdentity":{"active":active,"form":form,"strength":strength}}
        items=[item("family:a"),item("family:b"),item("family:c"),item("family:d",strength="2 mg/mL"),item("family:e",form="drops"),item("family:f",group="supplement"),item("family:g")]
        rows=[{"productKey":"family:a"},{"productKey":"family:g"}]
        self.assertEqual(m.add_representatives(rows,items,{"family:c"}),1)
        self.assertEqual(rows[0]["representativeFor"],["family:b"])
        self.assertNotIn("representativeFor",rows[1])
        self.assertEqual(rows[0]["representativeName"],"family:a")
    def test_incomplete_medicine_identity_does_not_alias(self):
        p={"key":"family:a","name":"a","origin":"family","group":"medicine","reportedIdentity":{"active":"x","form":"syrup","strength":""}}
        q=dict(p,key="family:b")
        rows=[{"productKey":"family:a"}]
        self.assertEqual(m.add_representatives(rows,[p,q],set()),0)
        self.assertNotIn("representativeFor",rows[0])
if __name__=="__main__":unittest.main()
