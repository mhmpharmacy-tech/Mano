import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('photo_library', Path(__file__).with_name('verify-family-photo-library.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class LibraryTest(unittest.TestCase):
    def test_exact_identity_hash_and_unregistered_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ident = dict(active='drug', form='syrup', strength='5 mg/ml', manufacturer='maker', pack='100 ml')
            products = [dict(id='first', category='medicine', name='First', reportedIdentity=ident),
                        dict(id='same', category='medicine', name='Other', reportedIdentity={**ident, 'manufacturer':'other'}),
                        dict(id='different', category='medicine', name='Different', reportedIdentity={**ident, 'strength':'10 mg/ml'})]
            catalog = root / 'catalog.json'
            catalog.write_text(json.dumps(dict(products=products)))
            data = b'RIFF' + b'0'*4 + b'WEBP' + b'x'*30
            image = root / 'family-photos/medicine/first.webp'
            image.parent.mkdir(parents=True)
            image.write_bytes(data)
            entry = dict(category='medicine', id='first', sha256=hashlib.sha256(data).hexdigest(), packagingIdentity=ident,
                         imageOrigin='real_photograph', sourceImageUrl='https://example.org/photo.webp',
                         identityReview=dict(status='verified', sourceUrl='https://example.org/label', reviewedBy='reviewer', reviewedOn='2026-12-03'), reusePermission='verified')
            lib = dict(schemaVersion=1, entries=[entry], representatives={p['id']:dict(id='first', name='First') for p in products[:2]})
            path = root / 'family-photo-library.json'
            def write(): path.write_text(json.dumps(lib))
            write(); m.verify(root, catalog)
            lib['representatives']['different'] = dict(id='first', name='First')
            write()
            with self.assertRaises(ValueError): m.verify(root, catalog)
            del lib['representatives']['different']; write()
            image.write_bytes(data+b'changed')
            with self.assertRaises(ValueError): m.verify(root, catalog)
            image.write_bytes(data)
            entry['packagingIdentity'] = {**ident, 'pack':'200 ml'}; write()
            with self.assertRaises(ValueError): m.verify(root, catalog)
            entry['packagingIdentity'] = ident; write()
            entry['imageOrigin'] = 'generated'; write()
            with self.assertRaises(ValueError): m.verify(root, catalog)
            entry['imageOrigin'] = 'processed_photograph'; write()
            with self.assertRaisesRegex(ValueError, 'original checksum'): m.verify(root, catalog)
            entry['sourceSha256'] = 'a'*64
            entry['processingOperations'] = ['crop', 'format_conversion']
            entry['packageTextUnchanged'] = True; write()
            m.verify(root, catalog)
            entry['processingOperations'] = ['rewrite_label']; write()
            with self.assertRaisesRegex(ValueError, 'processing operations'): m.verify(root, catalog)
            entry['processingOperations'] = ['crop']
            entry['packageTextUnchanged'] = False; write()
            with self.assertRaisesRegex(ValueError, 'unchanged package text'): m.verify(root, catalog)
            for field in ('sourceSha256', 'processingOperations', 'packageTextUnchanged'):
                del entry[field]
            entry['imageOrigin'] = 'real_photograph'; entry['sourceImageUrl'] = ''; write()
            with self.assertRaises(ValueError): m.verify(root, catalog)
            entry['sourceImageUrl'] = 'https://example.org/photo.webp'; write()
            (image.parent/'unexpected.webp').write_bytes(data)
            with self.assertRaises(ValueError): m.verify(root, catalog)


    def test_non_medicine_exact_identity_and_exclusion(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ident = dict(active='nutrient', form='drops', strength='1 mg/ml', manufacturer='maker', pack='30 ml')
            products = [dict(id=pid, category='supplement', name=pid, reportedIdentity=ident)
                        for pid in ('first', 'second')]
            catalog = root / 'catalog.json'
            catalog.write_text(json.dumps(dict(products=products)))
            exclusions = root / 'exclusions.json'
            exclusions.write_text(json.dumps(dict(schemaVersion=1, blocked=[])))
            entries = []
            for p in products:
                data = b'RIFF' + b'0'*4 + b'WEBP' + p['id'].encode()*8
                image = root / 'family-photos/supplement' / (p['id'] + '.webp')
                image.parent.mkdir(parents=True, exist_ok=True)
                image.write_bytes(data)
                entries.append(dict(category='supplement', id=p['id'], sha256=hashlib.sha256(data).hexdigest(),
                    packagingIdentity=ident.copy(), imageOrigin='real_photograph', sourceImageUrl='https://example.org/'+p['id'],
                    identityReview=dict(status='verified', sourceUrl='https://example.org/label', reviewedBy='reviewer', reviewedOn='2026-12-03'),
                    reusePermission='verified'))
            lib = dict(schemaVersion=1, entries=entries, representatives={})
            manifest = root / 'family-photo-library.json'
            def write(): manifest.write_text(json.dumps(lib))
            write(); m.verify(root, catalog, exclusions)
            # Supplement photos must not be shared merely because composition matches.
            lib['representatives']['second'] = dict(id='first', name='first'); write()
            with self.assertRaises(ValueError): m.verify(root, catalog, exclusions)
            lib['representatives'] = {}; write()
            exclusions.write_text(json.dumps(dict(schemaVersion=1, blocked=[dict(sha256=entries[0]['sha256'])])))
            with self.assertRaisesRegex(ValueError, 'Known unsuitable'): m.verify(root, catalog, exclusions)
            exclusions.write_text(json.dumps(dict(schemaVersion=1, blocked=[])))
            entries[0]['packagingIdentity']['strength'] = '2 mg/ml'; write()
            with self.assertRaisesRegex(ValueError, 'Packaging identity'): m.verify(root, catalog, exclusions)


if __name__ == '__main__': unittest.main()
