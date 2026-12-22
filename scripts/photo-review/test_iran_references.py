"""Offline regression tests for exact-member identity and private package integrity."""
import copy
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

spec = importlib.util.spec_from_file_location('iran', Path(__file__).with_name('iran_references.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class PrivateReferencesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = m.read(m.REPORTS / '20261212-iran-package-review.json')
        cls.pins = m.read(m.REVIEW / 'iran-packshot-pins.json')
        cls.queue = m.inventory['build']()

    def check(self, report=None, pins=None):
        return m.validate_review(report or self.report, pins or self.pins, self.queue)

    def test_entire_80_groups(self):
        self.assertEqual(len(self.check()), 8)
        self.assertEqual(sum(self.report['counts'].values()), 80)

    def test_missing_group_and_recall_never_pass(self):
        for mutate in ('missing', 'recall', 'alias', 'conflict'):
            r = copy.deepcopy(self.report)
            if mutate == 'missing':
                r['rows'].pop()
            elif mutate == 'recall':
                next(x for x in r['rows'] if x['decision'] == 'recall_hold')['probes'] = [{}]
            elif mutate == 'alias':
                next(x for x in r['rows'] if x['decision'] == 'private_reference')['productKey'] = 'base:nan-al110'
            else:
                next(x for x in r['rows'] if x['decision'] == 'identity_conflict')['decision'] = 'source_required'
                r['counts'] = dict(m.Counter(x['decision'] for x in r['rows']))
            with self.subTest(mutate=mutate), self.assertRaises((ValueError, KeyError)):
                self.check(r)

    def test_excluded_historical_rows_cannot_be_promoted(self):
        for key in ('family:flutizox-jaber-mdi-50', 'family:carbomer-sina-gel-10',
                    'family:picolaxin-behsa-15'):
            row = next(x for x in self.report['rows'] if x['targetKey'] == key)
            self.assertNotIn(row['decision'], ('private_reference',))
            for field in ('sourceImage', 'sha256'):
                report = copy.deepcopy(self.report)
                next(x for x in report['rows'] if x['targetKey'] == key)[field] = 'unexpected'
                with self.subTest(key=key, field=field), self.assertRaises(ValueError):
                    self.check(report)

    def test_approval_and_pins_tampering(self):
        for field in m.FLAGS:
            r = copy.deepcopy(self.report)
            next(x for x in r['rows'] if x['decision'] == 'private_reference')[field] = True
            with self.subTest(flag=field), self.assertRaises(ValueError):
                self.check(r)
        p = copy.deepcopy(self.pins)
        p['entries'][0]['sha256'] = '0' * 64
        with self.assertRaises(ValueError):
            self.check(pins=p)

    def test_archive_rechecks_decoded_pixels_and_forbids_extra_members(self):
        b = io.BytesIO()
        Image.new('RGB', (250, 250), 'blue').save(b, 'PNG')
        raw = b.getvalue()
        info, pixels = m.describe(raw)
        pin = dict(productKey='base:kharazmi-adsol', **info)
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'fixture.zip'
            def write(data=raw, extra=False):
                with ZipFile(path, 'w') as z:
                    z.writestr('manifest.json', json.dumps(m.manifest([pin])))
                    z.writestr(pin['file'], data)
                    if extra:
                        z.writestr('../unexpected', b'x')
            write()
            self.assertEqual(list(m.check_archive(path, [pin], {pin['sha256']: pixels})), [(pin['file'], raw)])
            for kwargs in (dict(data=raw+b'x'), dict(extra=True)):
                write(**kwargs)
                with self.assertRaises(ValueError):
                    list(m.check_archive(path, [pin], {pin['sha256']: pixels}))
            write()
            with self.assertRaises(ValueError):
                list(m.check_archive(path, [pin], {pin['sha256']: '0'*64}))


if __name__ == '__main__':
    unittest.main()
