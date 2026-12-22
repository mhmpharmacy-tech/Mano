import importlib.util
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path

spec = importlib.util.spec_from_file_location('clinical_assets', Path(__file__).with_name('verify-android-clinical-assets.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class ClinicalAssetsTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.apk = self.root / 'synthetic.apk'
        for name in m.REQUIRED:
            (self.root / name).write_bytes(('synthetic:' + name).encode())

    def build(self, missing=None, changed=None, duplicate=None):
        with zipfile.ZipFile(self.apk, 'w') as archive:
            for name in m.REQUIRED:
                if name == missing:
                    continue
                data = (self.root / name).read_bytes()
                archive.writestr('assets/' + name, data + b'changed' if name == changed else data)
                if name == duplicate:
                    with warnings.catch_warnings():
                        warnings.simplefilter('ignore', UserWarning)
                        archive.writestr('assets/' + name, data)

    def test_exact_bytes(self):
        self.build()
        m.verify(self.apk, self.root)

    def test_missing_asset(self):
        self.build(missing=m.REQUIRED[-1])
        with self.assertRaisesRegex(ValueError, 'missing or duplicated'):
            m.verify(self.apk, self.root)

    def test_changed_asset(self):
        self.build(changed=m.REQUIRED[-2])
        with self.assertRaisesRegex(ValueError, 'bytes differ'):
            m.verify(self.apk, self.root)

    def test_duplicate_asset(self):
        self.build(duplicate=m.REQUIRED[-3])
        with self.assertRaisesRegex(ValueError, 'missing or duplicated'):
            m.verify(self.apk, self.root)


if __name__ == '__main__':
    unittest.main()
