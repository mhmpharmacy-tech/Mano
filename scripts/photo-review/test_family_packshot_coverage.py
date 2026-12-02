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
            duplicate_needs_identity_review=3, shared_reference_not_downloaded=0, approved_images=0))
        self.assertEqual(len(result["items"]), 6)
        self.assertTrue(all(r["photoApproval"] is None for r in result["items"]))
        with self.assertRaises(ValueError):
            module.build_coverage(registry, report[:-1])
        with self.assertRaises(ValueError):
            module.build_coverage(registry, report + [report[0]])


    def test_group_queue_prefers_screened_then_manufacturer_and_falls_back(self):
        def product(pid, strength="120 mg/5mL", form="suspension", category="medicine", source_type="retailer"):
            return dict(id=pid, name=pid, category=category, source="https://example.invalid/"+pid,
                        reportedIdentity=dict(active="acetaminophen", form=form, strength=strength),
                        photoReference=dict(page="https://example.invalid/"+pid,
                                            image="https://example.invalid/"+pid+".webp", type=source_type))
        a=product("a", source_type="manufacturer")
        b=product("b")
        c=product("c")
        d=product("d", strength="250 mg/5mL")
        e=product("e", form="solution")
        f=product("f", category="supplement")
        g=product("g", category="supplement")
        h=product("h"); h["photoReference"]=None
        registry=dict(revision="synthetic",products=[a,b,c,d,e,f,g,h])
        queue=module.build_photo_queue(registry,{"b":b["photoReference"]["image"]})
        self.assertEqual(len(queue),5)
        self.assertEqual(queue[0]["candidates"],["b","a","c"])
        self.assertEqual(queue[0]["members"],["a","b","c","h"])
        self.assertEqual(queue[1]["members"],["d"])
        self.assertEqual(queue[2]["members"],["e"])
        missing=product("missing", strength="500 mg/5mL"); missing["photoReference"]=None
        ranked=module.build_photo_queue(dict(products=[a,missing]),{})
        self.assertEqual(ranked[0]["members"],["missing"])
        calls=[]
        def fake_download(p,out):
            calls.append(p["id"])
            return dict(id=p["id"], status="not_acquired" if p["id"]=="b" else "candidate_unreviewed")
        report=module.acquire_group([b,a,c],None,downloader=fake_download)
        self.assertEqual(calls,["b","a"])
        self.assertEqual(report[2]["status"],"shared_reference_not_downloaded")
        self.assertEqual(report[2]["representative"],"a")
        coverage=module.build_coverage(dict(revision="synthetic",products=[a,b,c,h]),report)
        self.assertEqual(coverage["counts"]["shared_reference_not_downloaded"],1)
        self.assertEqual(coverage["counts"]["missing_reference"],1)
        self.assertEqual(coverage["counts"]["approved_images"],0)


    def test_generic_image_urls_are_not_packshots(self):
        for url in ("https://pillix.ir/images/medicine/molecule.jpg",
                    "https://example.invalid/banner.png",
                    "https://example.invalid/no-image.webp",
                    "https://example.invalid/logo.svg"):
            self.assertTrue(module.is_placeholder_url(url))
        self.assertFalse(module.is_placeholder_url("https://example.invalid/ibuprofen-100mg.webp"))
        self.assertFalse(module.is_placeholder_url("https://example.invalid/AttachmentApi/LoadAttachment?id=123"))


    def test_group_coverage_never_counts_unverified_download_as_ready(self):
        def group(n, candidates):
            return dict(group=["individual",n], members=[n], candidates=candidates)
        queue=[group("a",[]),group("b",["b"]),group("c",["c"]),
               group("d",["d"]),group("e",["e"]),group("f",["f","g"])]
        report=[dict(id="b",status="candidate_unreviewed"),
                dict(id="c",status="not_acquired"),
                dict(id="d",status="duplicate_needs_identity_review"),
                dict(id="e",status="candidate_unreviewed"),
                dict(id="f",status="not_acquired"),dict(id="g",status="candidate_unreviewed")]
        result=module.build_group_coverage(queue,report,{"c":"url","d":"url","e":"url","f":"url"})
        self.assertEqual(result["counts"],dict(total_groups=6,missing_reference=1,
            needs_visual_screen=1,screened_not_acquired=2,duplicate_needs_identity_review=1,
            ready_for_staging=1,approved=0))
        self.assertEqual(result["items"][4]["candidate"],"e")
        self.assertIsNone(result["items"][5]["candidate"])


if __name__ == "__main__":
    unittest.main()
