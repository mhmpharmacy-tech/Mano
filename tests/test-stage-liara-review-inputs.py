from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import unittest

spec = spec_from_file_location("stage_inputs", Path(__file__).resolve().parents[1] / "scripts" / "stage-liara-review-inputs.py")
gate = module_from_spec(spec)
spec.loader.exec_module(gate)


class StageAllowlist(unittest.TestCase):
    exact = {"app/src/main/res/drawable/img_mano_orbit_hero.png", "docs/review/source-originals/x.jpg"}

    def fixtures(self):
        names = gate.REQUIRED_ROOTS | self.exact | {
            "src/main.ts", "docs/private.yml", "src/.env", "server/service-account.json",
            "app/unrelated.png", "tests/unit.py", "public/test/sample.png", "preview/file.html",
            "public/.well-known/assetlinks.json", "public/.well-known/unrelated.json",
        }
        return {name: ("100644", "blob", "0" * 40) for name in names}

    def test_exact_exceptions_and_default_exclusions(self):
        selected = gate.select(self.fixtures(), self.exact)
        self.assertEqual(set(selected), gate.REQUIRED_ROOTS | self.exact | {"src/main.ts", "public/.well-known/assetlinks.json"})

    def test_only_exact_preview_entry_is_required(self):
        fixtures = self.fixtures()
        self.assertIn("preview/index.html", gate.select(fixtures, self.exact))
        self.assertNotIn("preview/file.html", gate.select(fixtures, self.exact))
        del fixtures["preview/index.html"]
        with self.assertRaisesRegex(ValueError, "preview/index.html"):
            gate.select(fixtures, self.exact)

    def test_reject_protected_required_input(self):
        with self.assertRaisesRegex(ValueError, "violates exclusions"):
            gate.select(self.fixtures(), self.exact | {"src/.env"})

    def test_offline_research_roots_are_excluded_without_globs(self):
        fixtures = self.fixtures()
        expected = {
            "scripts/mano-before-visit-lab/MANO-Before-Visit-Human-Trial.html",
            "scripts/mano-medicine-rescue-lab/MANO-Medicine-Rescue-Human-Trial.html",
            "scripts/mano-near-miss-lab/MANO-Near-Miss-Human-Trial.html",
            "scripts/mano-reconcile-lab/MANO-Reconcile-Human-Trial.html",
            "scripts/mano-supply-lab/MANO-Supply-Human-Trial.html",
        }
        still_needed = {
            "scripts/validate-published-product-photos.mjs",
            "scripts/mano-supply-lab-runtime/legitimate-build-input.mjs",
        }
        fixtures.update({path: ("100644", "blob", "0" * 40) for path in expected | still_needed})
        picked = set(gate.select(fixtures, self.exact))
        self.assertFalse(expected & picked)
        self.assertTrue(still_needed <= picked)
        for path in expected:
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, "violates exclusions"):
                gate.select(fixtures, self.exact | {path})

    def test_reject_untracked_required_input(self):
        with self.assertRaisesRegex(ValueError, "not tracked"):
            gate.select(self.fixtures(), self.exact | {"untracked.txt"})

    def test_reject_selected_symlink(self):
        fixtures = self.fixtures()
        fixtures["src/main.ts"] = ("120000", "blob", "0" * 40)
        with self.assertRaisesRegex(ValueError, "Non-regular input"):
            gate.select(fixtures, self.exact)


if __name__ == "__main__":
    unittest.main()
