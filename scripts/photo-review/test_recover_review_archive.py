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
            destination = root / 'checkout'
            destination.mkdir()
            for filename, field in (
                ('photo-candidates.json', 'candidates'),
                ('photo-approvals.json', 'approved'),
                ('family-photo-candidates.json', 'candidates'),
                ('family-photo-library.json', 'entries'),
            ):
                (destination / filename).write_text(json.dumps({field: []}))
            evidence = root / 'evidence.json'
            product = dict(id='sample', categoryId='medicine', photoStatus='front_match_candidate',
                           photoReference='https://example.org/other')
            evidence.write_text(json.dumps({'products': [product]}))
            with self.assertRaisesRegex(ValueError, 'does not match'):
                m.stage_candidates(out, destination, evidence)
            self.assertFalse((destination / 'candidate-photos').exists())
            product['photoReference'] = audit[0]['source']
            evidence.write_text(json.dumps({'products': [product]}))
            m.stage_candidates(out, destination, evidence)
            self.assertEqual((destination / audit[0]['path']).read_bytes(), image)
            with self.assertRaisesRegex(ValueError, 'existing'):
                m.stage_candidates(out, destination, evidence)
            with self.assertRaises(ValueError): m.recover(archive,out,catalog)
            write(image+b'tamper')
            with self.assertRaises(ValueError): m.recover(archive,root/'invalid',catalog)
            self.assertFalse((root/'invalid').exists())
            write(image); audit[0]['source']='http://example.org/source'; write(image)
            with self.assertRaises(ValueError): m.recover(archive,root/'no-source',catalog)
            self.assertFalse((root/'no-source').exists())


if __name__ == '__main__': unittest.main()
