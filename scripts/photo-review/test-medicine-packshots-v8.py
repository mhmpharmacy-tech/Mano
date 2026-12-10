"""Offline regression checks for direct-source image isolation."""
import importlib.util
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

spec=importlib.util.spec_from_file_location("medicine",Path(__file__).with_name("acquire-medicine-packshots-v8.py"))
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class CandidateTests(unittest.TestCase):
    def test_direct_source_never_falls_back(self):
        exact="https://boroshor.ir/assets/registry/48242.png"
        icon="https://boroshor.ir/icon-512.png"
        self.assertEqual(m.select_candidates({"directImage":exact},[{"url":icon}]),[{"url":exact}])
    def test_nonproduct_icons_rejected(self):
        for path in ("/icon-512.png","/favicon.ico","/apple-touch-icon.png","/assets/site-icon.webp","/assets/logo.png"):
            with self.subTest(path=path):
                with self.assertRaises(ValueError):
                    m.acquisition.normalized("https://boroshor.ir"+path,{"boroshor.ir"})
    def test_product_asset_not_blocked(self):
        url="https://boroshor.ir/assets/registry/48242.png"
        self.assertEqual(m.acquisition.normalized(url,{"boroshor.ir"}),url)
        self.assertEqual(m.select_candidates({},[{"url":"https://boroshor.ir/icon-512.png"},{"url":url}]),[{"url":url}])

if __name__=="__main__":
    unittest.main()
