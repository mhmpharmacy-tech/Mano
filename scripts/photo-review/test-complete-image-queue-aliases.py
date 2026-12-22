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

    def test_five_brand_representative_aliases_do_not_create_exact_product_assets(self):
        item = lambda key, active, form: {"key": key, "group": "medicine", "reportedIdentity": {"active": active, "form": form, "strength": "varies"}}
        source = "family:salbutamol-daroupakhsh-120"
        target = "family:salbutamol-kharazmi-120"
        records = {source: item(source, "salbutamol", "syrup"), target: item(target, "salbutamol", "syrup")}
        ref = {source: dict(productKey=source, representedProductKeys=[target],
                            clinicalApprovalGranted=False, labelTextVerified=False)}
        self.assertEqual(queue.family_gallery_aliases(ref,records,{}),{target:source})
        self.assertEqual(queue.family_gallery_aliases(ref,records,{target:{}}),{})
        records[target]["reportedIdentity"]["form"]="nebulizer"
        self.assertEqual(queue.family_gallery_aliases(ref,records,{}),{})

    def test_five_exact_pins(self):
        entries = self.fixtures()
        keys = set(queue.PUBLISHED_VISUAL_ALIAS_PINS)
        self.assertEqual(queue.published_visual_aliases(entries, keys),
                         {key: pin[0] for key, pin in queue.PUBLISHED_VISUAL_ALIAS_PINS.items()})
        self.assertEqual(len(entries), 5)
        self.assertEqual(keys, {"base:nan-al110", "base:pharmanutra-sideral-gocce", "family:vivakids-multivitamin-drops-30", "family:dayonix-irofix-syrup-150", "base:kharazmi-calcicare"})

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

    def test_regional_reference_is_not_an_exact_photo(self):
        key = "family:test"
        row = {"activeReviewKeys": [key]}
        self.assertEqual(queue.residual_gallery_status(row, set()), "unresolved")
        self.assertIsNone(queue.residual_gallery_status({**row, "activeRegionalRepresentativeKeys": [key]}, set()))
        self.assertEqual(queue.regional_gallery_keys([{"productKey": key}], {key: {}}, Path(".")), set())

    def test_atlas_only_mucolin_requires_pinned_owner_photo(self):
        import json
        root = Path(__file__).resolve().parents[2]
        registry = json.loads((root / "src/data/catalog-review/published-product-photos.json").read_text())
        entry = next(e for e in registry["entries"] if e["productKey"] == "pack:shelf-mucolin-toliddaru-8-tablet")
        self.assertTrue(queue.is_atlas_only_published(entry, root))
        for field in ("sha256", "sourceManifest", "productKey", "clinicalApprovalGranted", "labelTextVerified"):
            with self.subTest(field=field):
                self.assertFalse(queue.is_atlas_only_published({**entry, field: "invalid"}, root))

    def test_gallery_queue_distinguishes_unresolved_from_reference_only(self):
        report = queue.build()
        coverage = report["publishedVisualCoverage"]
        unresolved = [r for r in report["units"] if r["activeNeedsSourceAfterGalleryReferences"]]
        self.assertEqual(coverage["activeUnresolvedGalleryUnits"], len(unresolved))
        self.assertEqual(coverage["activeUnresolvedGalleryKeys"],
                         sorted(k for r in unresolved for k in r["activeReviewKeys"]))
        for row in report["units"]:
            self.assertEqual(row["activeNeedsSourceAfterGalleryReferences"],
                             row["residualGalleryStatus"] == "unresolved")
            if row["residualGalleryStatus"] in {"general_reference_only", "recall_identification_only", "retired_from_public_atlas"}:
                self.assertFalse(row["activeNeedsSourceAfterGalleryReferences"])

    def test_residual_references_do_not_inflate_coverage(self):
        keys=frozenset({"family:oseltamivir-mahhakim-60"})
        row={"activeReviewKeys":list(keys)}
        self.assertEqual(queue.residual_gallery_status(row,set()),"retired_from_public_atlas")
        self.assertEqual(queue.residual_gallery_status(row,{keys}),"retired_from_public_atlas")
        self.assertEqual(queue.residual_gallery_status({**row,"activePublishedVisualKeys":list(keys)},{keys}),None)
        self.assertEqual(queue.residual_gallery_status({**row,"activeReviewKeys":[]},{keys}),None)
        general={"activeReviewKeys":["family:general"],"activeGeneralReferenceKeys":["family:general"]}
        self.assertEqual(queue.residual_gallery_status(general,set()),"general_reference_only")
        self.assertEqual(queue.residual_gallery_status({**row,"activeReviewKeys":[*keys,"other"]},{keys}),"unresolved")
        ointment=frozenset({"family:triamcinolone-irandarou-oint-15","family:trimizan-behvazan-oint-15"})
        self.assertEqual(queue.residual_gallery_status({"activeReviewKeys":list(ointment)},{ointment}),"same_form_strength_other_brand_reference")

if __name__ == "__main__":
    unittest.main()
