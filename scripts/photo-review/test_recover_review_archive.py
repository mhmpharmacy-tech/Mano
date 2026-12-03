import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location('recover', Path(__file__).with_name('recover-review-archive.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class RecoverTest(unittest.TestCase):
    def test_hash_identity_provenance_and_no_partial_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            catalog = root / 'catalog.json'
            catalog.write_text(json.dumps({'categories':[{'id':'medicine','products':[{'id':'sample'}]}]}))
            image = b'RIFF' + b'0'*4 + b'WEBP' + b'0'*30
            digest = hashlib.sha256(image).hexdigest()
            row = {'category':'medicine','id':'sample','sha256':digest}
            manifest = {'schemaVersion':1,'status':'visual_review_only','candidates':[row]}
            audit = [dict(row, status='visual_candidate', path='candidate-photos/medicine/sample.webp', source='https://example.org/source')]
            archive = root / 'photos.zip'
            def write(data):
                with zipfile.ZipFile(archive, 'w') as z:
                    z.writestr(m.PREFIX+'photo-candidates.json', json.dumps(manifest))
                    z.writestr('audit.json', json.dumps(audit))
                    z.writestr(m.PREFIX+'candidate-photos/medicine/sample.webp', data)
            write(image)
            out = root / 'valid'
            self.assertEqual(m.recover(archive,out,catalog),1)
            self.assertEqual((out/'candidate-photos/medicine/sample.webp').read_bytes(),image)
            self.assertEqual(json.loads((out/'photo-candidates.json').read_text())['status'],'visual_review_only')
            with self.assertRaises(ValueError): m.recover(archive,out,catalog)
            write(image+b'tamper')
            with self.assertRaises(ValueError): m.recover(archive,root/'invalid',catalog)
            self.assertFalse((root/'invalid').exists())
            write(image); audit[0]['source']='http://example.org/source'; write(image)
            with self.assertRaises(ValueError): m.recover(archive,root/'no-source',catalog)
            self.assertFalse((root/'no-source').exists())


if __name__ == '__main__': unittest.main()
