"""Regression: public visual aliases must never imply new assets or clinical approval."""
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("image_queue", Path(__file__).with_name("build-complete-image-queue.py"))
queue = importlib.util.module_from_spec(spec)
spec.loader.exec_module(queue)

class VisualAliasesTest(unittest.TestCase):
    def fixtures(self):
        entries = {}
        for key, (target, digest, kind, path, date) in queue.PUBLISHED_VISUAL_ALIAS_PINS.items():
            entries[target] = dict(productKey=target, sha256=digest, visualKind=kind, path=path,
                                   publicationAuthorizedOn=date or "2026-12-13",
                                   clinicalApprovalGranted=False, name="test package")
        return entries

    def test_four_exact_pins(self):
        entries = self.fixtures()
        keys = set(queue.PUBLISHED_VISUAL_ALIAS_PINS)
        self.assertEqual(queue.published_visual_aliases(entries, keys),
                         {key: pin[0] for key, pin in queue.PUBLISHED_VISUAL_ALIAS_PINS.items()})
        self.assertEqual(len(entries), 4)

    def test_fail_closed(self):
        key = "family:dayonix-irofix-syrup-150"
        target = queue.PUBLISHED_VISUAL_ALIAS_PINS[key][0]
        for field, invalid in (("sha256", "0"*64), ("visualKind", "reference_reconstruction"),
                               ("path", "/wrong.webp"), ("publicationAuthorizedOn", "2026-12-14"),
                               ("clinicalApprovalGranted", True), ("labelTextVerified", True), ("name", "")):
            with self.subTest(field=field):
                entries = self.fixtures()
                entries[target][field] = invalid
                self.assertEqual(queue.published_visual_aliases(entries, {key}), {})

    def test_missing_or_noncanonical_or_direct(self):
        key = "family:dayonix-irofix-syrup-150"
        entries = self.fixtures()
        self.assertEqual(queue.published_visual_aliases({}, {key}), {})
        self.assertEqual(queue.published_visual_aliases(entries, {"family:other"}), {})
        entries[key] = {}
        self.assertEqual(queue.published_visual_aliases(entries, {key}), {})

if __name__ == "__main__":
    unittest.main()
