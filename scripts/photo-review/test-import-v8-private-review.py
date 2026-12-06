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
if __name__=="__main__":unittest.main()
