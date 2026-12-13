"""Offline regression: a substituted archive never writes private files."""
import importlib.util
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
spec=importlib.util.spec_from_file_location("installer",Path(__file__).with_name("install-v16-display-archive.py"))
installer=importlib.util.module_from_spec(spec);spec.loader.exec_module(installer)
class ArchiveTest(unittest.TestCase):
    def test_bad_archive(self):
        with tempfile.TemporaryDirectory() as d:
            archive=Path(d)/"bad.zip"
            with ZipFile(archive,"w") as z:
                z.writestr(installer.PREFIX+"/manifest.json","{}")
            with self.assertRaises(ValueError):
                installer.verify(archive)
    def test_substituted_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            archive=Path(d)/"bad.zip"
            with ZipFile(archive,"w") as z:
                z.writestr(installer.PREFIX+"/manifest.json","{}")
                for i in range(280):z.writestr("fake"+str(i),"x")
            with self.assertRaisesRegex(ValueError,"manifest checksum"):
                installer.verify(archive)
if __name__=="__main__":unittest.main()
