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

    def test_reject_untracked_required_input(self):
        with self.assertRaisesRegex(ValueError, "not tracked"):
            gate.select(self.fixtures(), self.exact | {"untracked.txt"})

    def test_offline_labs_are_excluded_without_blocking_normal_scripts(self):
        tracked = self.fixtures()
        labs = (
            "mano-before-visit-lab", "mano-medicine-rescue-lab", "mano-near-miss-lab",
            "mano-reconcile-lab", "mano-supply-lab",
        )
        denied = {f"scripts/{lab}/nested/review.py" for lab in labs}
        kept = {"scripts/main.py", "scripts/mano-supply-lab-helper.py", "scripts/mano-supply-lab-export/run.py"}
        tracked.update({path: ("100644", "blob", "0" * 40) for path in denied | kept})
        chosen = set(gate.select(tracked, self.exact))
        self.assertTrue(kept <= chosen)
        self.assertFalse(denied & chosen)
        with self.assertRaisesRegex(ValueError, "violates exclusions"):
            gate.select(tracked, self.exact | {min(denied)})

    def test_reject_selected_symlink(self):
        fixtures = self.fixtures()
        fixtures["src/main.ts"] = ("120000", "blob", "0" * 40)
        with self.assertRaisesRegex(ValueError, "Non-regular input"):
            gate.select(fixtures, self.exact)


if __name__ == "__main__":
    unittest.main()
