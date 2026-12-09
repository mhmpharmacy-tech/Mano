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

    def test_confirms_offline_state(self):
        adb = self.run_case(["", "", "1", "0", "Active default network: none\n"])
        self.assertEqual(adb.call_count, 5)

    def test_retries_unavailable_service(self):
        error = subprocess.CalledProcessError(20, ["adb"])
        adb = self.run_case([error, "", "", "1", "0", "Active default network: none"])
        self.assertEqual(adb.call_count, 6)

    def test_rejects_active_default(self):
        self.assertFalse(smoke.offline_state("1", "0", "Active default network: 100"))

    def test_rejects_missing_or_ambiguous_connectivity(self):
        for output in ["", "Permission Denial", "Active default network: none\nActive default network: 100"]:
            self.assertFalse(smoke.offline_state("1", "0", output))

    def test_rejects_enabled_wifi_or_unconfirmed_airplane_mode(self):
        for airplane, wifi in [("1", "1"), ("0", "0"), ("null", "0"), ("1", "null")]:
            self.assertFalse(smoke.offline_state(airplane, wifi, "Active default network: none"))

    def test_rejects_persistent_active_default(self):
        def respond(*args, **kwargs):
            if args[-1] == "airplane_mode_on":
                return "1"
            if args[-1] == "wifi_on":
                return "0"
            if args[-2:] == ("dumpsys", "connectivity"):
                return "Active default network: 100"
            return ""
        adb = self.run_case(respond, expected_failure=True)
        self.assertEqual(adb.call_count, 51)

    def test_rejects_repeated_command_failure(self):
        def respond(*args, **kwargs):
            raise subprocess.CalledProcessError(20, ["adb"])
        adb = self.run_case(respond, expected_failure=True)
        self.assertEqual(adb.call_count, 3)


if __name__ == "__main__":
    unittest.main()
