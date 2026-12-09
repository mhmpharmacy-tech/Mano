"""Regression tests for fail-closed synthetic emulator network setup."""
import importlib.util
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "smoke", Path(__file__).with_name("android-review-smoke.py"))
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)


class NetworkReadinessTests(unittest.TestCase):
    def run_case(self, side_effect, expected_failure=False):
        with patch.object(smoke, "adb", side_effect=side_effect) as adb, \
             patch.object(smoke.time, "sleep"), \
             patch.object(smoke, "capture_failure") as evidence:
            if expected_failure:
                with self.assertRaisesRegex(RuntimeError, "Cannot establish offline emulator"):
                    smoke.disable_network()
                evidence.assert_called_once_with("offline-network-readiness")
            else:
                smoke.disable_network()
                evidence.assert_not_called()
            return adb

    def test_confirms_both_disabled(self):
        adb = self.run_case(["", "", "0", "0"])
        self.assertEqual(adb.call_count, 4)

    def test_retries_unavailable_telephony_service(self):
        error = subprocess.CalledProcessError(20, ["adb", "shell", "svc", "data", "disable"])
        adb = self.run_case(["", error, "", "", "0", "0"])
        self.assertEqual(adb.call_count, 6)

    def test_rejects_unconfirmed_mobile_data(self):
        def respond(*args, **kwargs):
            return "null" if args[-1] == "mobile_data" else "0"
        adb = self.run_case(respond, expected_failure=True)
        self.assertEqual(adb.call_count, 36)

    def test_rejects_repeated_command_failure(self):
        def respond(*args, **kwargs):
            if args == ("shell", "svc", "data", "disable"):
                raise subprocess.CalledProcessError(20, ["adb"])
            return ""
        adb = self.run_case(respond, expected_failure=True)
        self.assertEqual(adb.call_count, 6)


if __name__ == "__main__":
    unittest.main()
