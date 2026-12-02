"""Network-free regression tests for private photo acquisition coverage."""
import importlib.util
from pathlib import Path
import unittest

path = Path(__file__).with_name("acquire-family-packshots.py")
spec = importlib.util.spec_from_file_location("acquire_family_packshots", path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CoverageTest(unittest.TestCase):
    def test_complete_denominator_and_both_duplicate_hash_types(self):
        def product(pid, linked=True):
            return dict(id=pid, name=pid, category="medicine",
                        source="https://example.invalid/product",
                        photoReference={"image": "https://example.invalid/" + pid} if linked else None)

        registry = dict(revision="synthetic", products=[
            product("a"), product("b"), product("c"), product("d"),
            product("e", False), product("f")])
        def acquired(pid, original, display):
            return dict(id=pid, status="candidate_unreviewed",
                        originalSha256=original, sha256=display)
        report = [acquired("a", "o1", "d1"), acquired("b", "o1", "d2"),
                  acquired("c", "o3", "d2"), dict(id="d", status="not_acquired"),
                  acquired("f", "o4", "d4")]
        module.mark_duplicate_images(report)
        self.assertEqual(report[0]["sameImageAs"], ["b"])
        self.assertEqual(report[1]["sameImageAs"], ["a", "c"])
        self.assertEqual(report[2]["sameImageAs"], ["b"])
        self.assertEqual(report[4]["status"], "candidate_unreviewed")
        result = module.build_coverage(registry, report)
        self.assertEqual(result["counts"], dict(total_products=6, source_links=5,
            missing_reference=1, not_acquired=1, candidate_unreviewed=1,
            duplicate_needs_identity_review=3, approved_images=0))
        self.assertEqual(len(result["items"]), 6)
        self.assertTrue(all(r["photoApproval"] is None for r in result["items"]))
        with self.assertRaises(ValueError):
            module.build_coverage(registry, report[:-1])
        with self.assertRaises(ValueError):
            module.build_coverage(registry, report + [report[0]])


if __name__ == "__main__":
    unittest.main()
