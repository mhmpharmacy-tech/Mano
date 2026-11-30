"""Check the installed internal APK on a disposable offline Android emulator."""
import re
import os
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

REVIEW = "--review" in sys.argv
PACKAGE = "com.aistudio.manokids.rnkvpx" + (".review" if REVIEW else "")
ACTIVITY = PACKAGE + "/com.example.MainActivity"


def adb(*args, timeout=35):
    return subprocess.check_output(["adb", *args], text=True, stderr=subprocess.STDOUT, timeout=timeout)


def capture_failure(path):
    evidence = Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "mano-emulator-evidence"
    evidence.mkdir(parents=True, exist_ok=True)
    try:
        adb("shell", "uiautomator", "dump", "/data/local/tmp/mano-screen.xml", timeout=15)
        (evidence / (path + ".xml")).write_text(adb("exec-out", "cat", "/data/local/tmp/mano-screen.xml"), encoding="utf-8")
        (evidence / (path + ".png")).write_bytes(subprocess.check_output(["adb", "exec-out", "screencap", "-p"], timeout=15))
    except (subprocess.SubprocessError, OSError):
        pass


def check_screen(path, label):
    adb("shell", "am", "start", "-W", "-a", "android.intent.action.VIEW", "-d",
        "https://manokid.ir/" + path, "-n", ACTIVITY)
    for _ in range(12):
        if not adb("shell", "pidof", PACKAGE).strip():
            raise RuntimeError("Application stopped while opening " + path)
        try:
            adb("shell", "uiautomator", "dump", "/data/local/tmp/mano-screen.xml", timeout=15)
            root = ET.fromstring(adb("exec-out", "cat", "/data/local/tmp/mano-screen.xml"))
        except (subprocess.SubprocessError, ET.ParseError):
            time.sleep(1)
            continue
        nodes = [n for n in root.iter("node") if n.get("package") == PACKAGE]
        for node in nodes:
            content = node.get("text", "") + " " + node.get("content-desc", "")
            if label in content:
                print("Opened " + path, flush=True)
                return
            if "فعلاً رد کن" in content:
                match = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
                if match:
                    x1, y1, x2, y2 = map(int, match.groups())
                    adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
                    break
        time.sleep(1)
    capture_failure(path)
    raise RuntimeError("Expected screen did not appear for " + path)


if __name__ == "__main__":
    apk, = Path(sys.argv[1]).glob("*.apk")
    adb("shell", "svc", "wifi", "disable")
    adb("shell", "svc", "data", "disable")
    adb("install", "-r", str(apk), timeout=120)
    adb("shell", "pm", "clear", PACKAGE)
    adb("shell", "am", "start", "-W", "-n", ACTIVITY)
    for path, label in [
        ("my-child", "اطلاعات خصوصی، سوابق و وضعیت همگام‌سازی"),
        ("care-cards", "کارت مراقبت مانو"),
        ("pharmacist", "ثبت پرسش غیرفوری"),
    ]:
        check_screen(path, label)
    if REVIEW:
        for path, label in [
            ("my-child", "حساب مستقل کودک در مرورگر"),
            ("care-cards", "کارت مراقبت خصوصی در مرورگر"),
            ("pharmacist", "ارتباط خصوصی با داروساز در مرورگر"),
        ]:
            check_screen(path, label)
    adb("shell", "am", "force-stop", PACKAGE)
    check_screen("my-child", "اطلاعات خصوصی، سوابق و وضعیت همگام‌سازی")
