"""Verify the offline pharmacist preview stays review-only. No network or clinical approval."""
import json
import re
from pathlib import Path
from unittest import TestCase, main

HERE = Path(__file__).resolve().parent
IDS = ("eye-drops", "ear-drops", "oral-suspension-preparation")
WARNINGS = ("تکرار خودکار", "سوراخ پرده", "مقدار آب نمایش داده نمی‌شود")


def validate(lessons, preview):
    if (lessons.get("reviewStatus") != "PHARMACIST_REVIEW_REQUIRED"
            or lessons.get("familyPublicationAllowed") is not False
            or lessons.get("clinicalApprovalGranted") is not False):
        raise ValueError("review-only metadata required")
    entries = lessons["lessons"]
    if tuple(item["id"] for item in entries) != IDS or any(len(i["steps"]) != 4 for i in entries):
        raise ValueError("unexpected review coverage")
    fields = entries[-1]["productSpecificFields"]
    required = {"waterVolumeMl", "waterType", "mixingInstructions", "iranianLabelSource", "pharmacistApproval"}
    if not required.issubset(fields) or any(v is not None for v in fields.values()):
        raise ValueError("unapproved formulation-specific field")
    sections = re.findall(r'<section class="lesson">(.*?)</section>', preview, re.S)
    if len(sections) != len(entries) or '<meta name="robots" content="noindex,nofollow">' not in preview:
        raise ValueError("review preview structure")
    if "<script" in preview.lower() or "<form" in preview.lower():
        raise ValueError("review preview must be static")
    if "برای خانواده منتشر نشده" not in preview.partition("</header>")[0]:
        raise ValueError("missing review notice")
    for item, section, warning in zip(entries, sections, WARNINGS):
        visible = section.split('<div class="steps">', 1)[0]
        if (f"<h2>{item['titleFa']}</h2>" not in visible
                or 'class="warn review-hold"' not in visible or warning not in visible
                or "<details" in visible or "hidden" in visible):
            raise ValueError("review hold must be visible before the steps")
        if section.count('<article class="step">') != 4:
            raise ValueError("preview steps diverged")


class ReviewGuardTests(TestCase):
    def setUp(self):
        self.data = json.loads((HERE / "lessons.json").read_text(encoding="utf-8"))
        self.html = (HERE / "review-preview.html").read_text(encoding="utf-8")

    def test_exact_draft(self):
        validate(self.data, self.html)

    def test_rejects_release_flags(self):
        for flag in ("familyPublicationAllowed", "clinicalApprovalGranted"):
            with self.subTest(flag=flag), self.assertRaises(ValueError):
                validate({**self.data, flag: True}, self.html)

    def test_rejects_injected_mixing_amount(self):
        self.data["lessons"][-1]["productSpecificFields"]["waterVolumeMl"] = "synthetic input"
        with self.assertRaises(ValueError):
            validate(self.data, self.html)

    def test_rejects_hidden_hold(self):
        html = self.html.replace('<p class="warn review-hold">', '<p hidden class="warn review-hold">', 1)
        with self.assertRaises(ValueError):
            validate(self.data, html)


if __name__ == "__main__":
    main(verbosity=2)
