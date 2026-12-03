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


    def test_subset_quarantines_without_promoting_or_copying_extra_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source, dest = root / 'source', root / 'checkout'
            source.mkdir(); dest.mkdir()
            rows, audit, products = [], [], []
            for pid in ('valid', 'blocked', 'stale'):
                data = b'RIFF' + b'0'*4 + b'WEBP' + pid.encode()*10
                relative = f'candidate-photos/medicine/{pid}.webp'
                path = source / relative
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
                row = dict(category='medicine', id=pid, sha256=hashlib.sha256(data).hexdigest())
                rows.append(row)
                audit.append(dict(row, status='visual_candidate', path=relative, source='https://example.org/'+pid))
                products.append(dict(categoryId='medicine', id=pid, photoStatus='front_match_candidate',
                                     photoReference='https://example.org/'+('changed' if pid=='stale' else pid)))
            (source/'photo-candidates.json').write_text(json.dumps(dict(schemaVersion=1,status='visual_review_only',candidates=rows)))
            (source/'audit.json').write_text(json.dumps(audit))
            (source/'known-photo-issues.json').write_text(json.dumps(dict(flagged=[rows[1]])))
            (source/'candidate-photos/medicine/extra.webp').write_bytes(b'extra')
            for name, field in (('photo-candidates.json','candidates'),('photo-approvals.json','approved'),
                                ('family-photo-candidates.json','candidates'),('family-photo-library.json','entries')):
                (dest/name).write_text(json.dumps({field:[]}))
            evidence = root/'evidence.json'
            evidence.write_text(json.dumps(dict(products=products)))
            with self.assertRaisesRegex(ValueError,'marked for replacement'):
                m.stage_candidates(source,dest,evidence)
            self.assertFalse((dest/'candidate-photos').exists())
            result = m.stage_candidates(source,dest,evidence,allow_subset=True)
            self.assertEqual(result['staged'],1)
            self.assertEqual(result['approved'],0)
            self.assertEqual({x['id'] for x in result['excluded']},{'blocked','stale'})
            self.assertEqual(list((dest/'candidate-photos/medicine').iterdir()),[dest/'candidate-photos/medicine/valid.webp'])
            self.assertEqual(json.loads((dest/'photo-candidates.json').read_text())['candidates'],[rows[0]])
            self.assertEqual(json.loads((dest/'photo-approvals.json').read_text())['approved'],[])


    def test_reconstruction_reference_bytes_and_approval_flags(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            catalog = root/'catalog.json'
            catalog.write_text(json.dumps(dict(categories=[dict(id='medicine',products=[dict(id='sample')])])))
            data = b'RIFF' + b'0'*4 + b'WEBP' + b'image'*10
            reference = b'RIFF' + b'0'*4 + b'WEBP' + b'reference'*10
            row = dict(category='medicine',id='sample',sha256=hashlib.sha256(data).hexdigest(),
                       imageOrigin='reference_reconstruction',referenceSha256=hashlib.sha256(reference).hexdigest(),
                       referenceUrl='https://example.org/photo',visualReview='candidate_only')
            audit = dict(row,status='visual_candidate',source=row['referenceUrl'],
                         path='candidate-photos/medicine/sample.webp',photoApproved=False,
                         clinicalApproved=False,productionDisplayAllowed=False)
            archive = root/'review.zip'
            ref_path = 'references/medicine/sample.webp'
            def write(ref):
                with zipfile.ZipFile(archive,'w') as z:
                    z.writestr(m.PREFIX+'photo-candidates.json',json.dumps(dict(schemaVersion=1,status='visual_review_only',candidates=[row])))
                    z.writestr('audit.json',json.dumps([audit]))
                    z.writestr(m.PREFIX+audit['path'],data)
                    z.writestr(ref_path,ref)
            write(reference)
            output=root/'valid'
            self.assertEqual(m.recover(archive,output,catalog),1)
            self.assertEqual((output/ref_path).read_bytes(),reference)
            dest=root/'checkout';dest.mkdir()
            for filename,field in (('photo-candidates.json','candidates'),('photo-approvals.json','approved'),
                                   ('family-photo-candidates.json','candidates'),('family-photo-library.json','entries')):
                (dest/filename).write_text(json.dumps({field:[]}))
            evidence=root/'evidence.json'
            evidence.write_text(json.dumps(dict(products=[dict(id='sample',categoryId='medicine',
                        photoStatus='front_match_candidate',photoReference=row['referenceUrl'])])))
            self.assertEqual(m.stage_candidates(output,dest,evidence)['approved'],0)
            self.assertFalse((dest/'references').exists())
            self.assertEqual(json.loads((dest/'photo-candidates.json').read_text())['candidates'],[row])
            write(reference+b'bad')
            with self.assertRaisesRegex(ValueError,'reference bytes'):
                m.recover(archive,root/'tampered',catalog)
            audit['clinicalApproved']=True;write(reference)
            with self.assertRaisesRegex(ValueError,'cannot grant approval'):
                m.recover(archive,root/'approved',catalog)
            self.assertFalse((root/'approved').exists())


    def test_digest_pinned_archive_never_overrides_current_conflict_or_reference(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);source=root/'source';source.mkdir()
            rows=[];audit=[];products=[]
            for pid in ('unlinked','conflict','changed'):
                data=b'RIFF'+b'0'*4+b'WEBP'+pid.encode()*10
                relative=f'candidate-photos/medicine/{pid}.webp'
                path=source/relative;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
                row=dict(category='medicine',id=pid,sha256=hashlib.sha256(data).hexdigest())
                rows.append(row)
                audit.append(dict(row,status='visual_candidate',path=relative,source='https://example.org/'+pid,
                    photoApproved=False,clinicalApproved=False,productionDisplayAllowed=False))
                products.append(dict(id=pid,categoryId='medicine',status='conflict' if pid=='conflict' else 'retail_reference',
                    photoStatus='front_match_candidate' if pid=='changed' else 'not_matched',
                    photoReference='https://example.org/different' if pid=='changed' else None))
            mb=json.dumps(dict(schemaVersion=1,status='visual_review_only',candidates=rows)).encode()
            ab=json.dumps(audit).encode()
            (source/'photo-candidates.json').write_bytes(mb);(source/'audit.json').write_bytes(ab)
            (source/'known-photo-issues.json').write_text(json.dumps(dict(flagged=[])))
            dest=root/'checkout';dest.mkdir()
            for filename,field in (('photo-candidates.json','candidates'),('photo-approvals.json','approved'),
                                   ('family-photo-candidates.json','candidates'),('family-photo-library.json','entries')):
                (dest/filename).write_text(json.dumps({field:[]}))
            evidence=root/'evidence.json';evidence.write_text(json.dumps(dict(products=products)))
            with self.assertRaisesRegex(ValueError,'exact digest'):
                m.stage_candidates(source,dest,evidence,reviewed_archive=True)
            from unittest.mock import patch
            with patch.object(m,'REVIEWED_ARCHIVE_DIGESTS',{(hashlib.sha256(ab).hexdigest(),hashlib.sha256(mb).hexdigest())}):
                with self.assertRaisesRegex(ValueError,'does not match'):
                    m.stage_candidates(source,dest,evidence)
                result=m.stage_candidates(source,dest,evidence,allow_subset=True,reviewed_archive=True)
                self.assertEqual(result['staged'],1)
                self.assertEqual(result['approved'],0)
                self.assertEqual({x['id'] for x in result['excluded']},{'conflict','changed'})
                self.assertEqual(json.loads((dest/'photo-candidates.json').read_text())['candidates'],[rows[0]])


if __name__ == '__main__': unittest.main()
