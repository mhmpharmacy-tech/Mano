"""Regression test for three visually rejected retail paths (no network)."""
import importlib.util
import unittest
from pathlib import Path
from urllib.parse import quote
spec=importlib.util.spec_from_file_location("acquire",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
class RejectedSourceTests(unittest.TestCase):
    def test_literal_and_encoded_paths(self):
        for host,path in a.REJECTED_SOURCE_PATHS:
            for url in ("https://"+host+path,"https://"+host+quote(path), "https://"+host+quote(path)+"?v=2"):
                with self.subTest(url=url),self.assertRaisesRegex(ValueError,"misleading source"):
                    a.normalized(url,{host})
    def test_unrelated_source_unaffected(self):
        url="https://darunet.com/wp-content/uploads/2024/04/other-product.jpg"
        self.assertEqual(a.normalized(url,{"darunet.com"}),url)
    def test_other_host_not_added_to_allowlist(self):
        with self.assertRaisesRegex(ValueError,"allowlist"):
            a.normalized("https://other.example/a.jpg",{"darunet.com"})
    def test_redirect_rejected(self):
        for host,path in a.REJECTED_SOURCE_PATHS:
            with self.assertRaisesRegex(ValueError,"misleading source"):
                a.RestrictedRedirect({host}).redirect_request(None,None,302,"",{}, "https://"+host+quote(path))
if __name__=="__main__":unittest.main()
