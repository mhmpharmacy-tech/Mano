#!/usr/bin/env python3
"""Read-only checks for a privately supplied, signed MANO release APK."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

PACKAGE = "com.aistudio.manokids.rnkvpx"
ANDROID = "{http://schemas.android.com/apk/res/android}"


def fingerprint(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"(?:[0-9a-fA-F]{64}|(?:[0-9a-fA-F]{2}:){31}[0-9a-fA-F]{2})", value
    ):
        raise ValueError("Invalid independently supplied SHA-256 certificate fingerprint.")
    result = value.replace(":", "").lower()
    if result == "0" * 64:
        raise ValueError("Zero fingerprint is not a release certificate.")
    return result


def verify_evidence(signers, manifest, expected, version_code):
    expected = fingerprint(expected)
    counts = re.findall(r"^Number of signers:\s*(\d+)\s*$", signers, re.M)
    digests = re.findall(r"^Signer #(\d+) certificate SHA-256 digest:\s*([0-9a-fA-F]{64})\s*$", signers, re.M)
    if counts != ["1"] or len(digests) != 1 or digests[0][0] != "1":
        raise ValueError("Exactly one verified APK signer is required.")
    if fingerprint(digests[0][1]) != expected:
        raise ValueError("APK signer does not match the independently verified certificate.")
    if re.search(r"^Signer #1 certificate DN:.*\bCN\s*=\s*Android Debug\b", signers, re.M | re.I):
        raise ValueError("Android debug certificate is not a release certificate.")
    root = ET.fromstring(manifest)
    if root.tag != "manifest" or root.get("package") != PACKAGE:
        raise ValueError("APK package is not the MANO production package.")
    if root.get(ANDROID + "versionCode") != str(version_code):
        raise ValueError("APK versionCode does not match the independently specified release.")
    apps = root.findall("application")
    if len(apps) != 1:
        raise ValueError("APK application manifest is missing or ambiguous.")
    for attribute in ("debuggable", "testOnly"):
        if apps[0].get(ANDROID + attribute, "false") not in ("false", "0"):
            raise ValueError("APK is debuggable, test-only, or cannot be confirmed non-debuggable.")
    return {"package": PACKAGE, "version_code": version_code, "certificate_sha256": expected}


def sdk_output(tool, arguments):
    if not tool.is_file():
        raise ValueError("Required Android SDK verification tool is unavailable.")
    try:
        return subprocess.run(
            [str(tool), *arguments], check=True, capture_output=True, text=True, timeout=120
        ).stdout
    except (OSError, subprocess.SubprocessError) as exc:
        raise ValueError("Android SDK verification failed; no APK approval.") from exc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--expected-sha256", required=True)
    parser.add_argument("--version-code", type=int, required=True)
    args = parser.parse_args()
    try:
        fingerprint(args.expected_sha256)
        if not args.apk.is_file() or args.apk.suffix.lower() != ".apk" or args.version_code < 1:
            raise ValueError("Supply an existing APK and a positive expected versionCode.")
        sdk = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
        if not sdk:
            raise ValueError("Android SDK is required.")
        sdk = Path(sdk)
        apk = args.apk.resolve()
        # Compute both hashes to detect a changed artifact during verification.
        def file_hash():
            with apk.open("rb") as source:
                return hashlib.file_digest(source, "sha256").hexdigest()
        before = file_hash()
        signers = sdk_output(sdk / "build-tools/36.0.0/apksigner", ["verify", "--verbose", "--print-certs", str(apk)])
        manifest = sdk_output(sdk / "cmdline-tools/latest/bin/apkanalyzer", ["manifest", "print", str(apk)])
        result = verify_evidence(signers, manifest, args.expected_sha256, args.version_code)
        if file_hash() != before:
            raise ValueError("APK changed during verification.")
    except (ValueError, ET.ParseError, OSError) as exc:
        parser.exit(1, f"FAIL: {exc}\n")
    print(f"PASS: package={result['package']} versionCode={result['version_code']}")
    print(f"Certificate SHA-256: {result['certificate_sha256']}")
    print(f"APK SHA-256: {before}")
    print("Identity/signature/manifest checks only. Not clinical or distribution approval.")


if __name__ == "__main__":
    main()
