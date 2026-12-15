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
    # The emulator is disposable and contains synthetic test data only.
    for suffix, command in [
        (".anr.txt", ("shell", "dumpsys", "activity", "lastanr")),
        (".focus.txt", ("shell", "dumpsys", "window", "windows")),
        (".connectivity.txt", ("shell", "dumpsys", "connectivity")),
        (".events.txt", ("logcat", "-d", "-b", "events", "-b", "crash",
                         "-s", "am_anr", "am_crash", "AndroidRuntime")),
    ]:
        try:
            (evidence / (path + suffix)).write_text(adb(*command, timeout=15), encoding="utf-8")
        except (subprocess.SubprocessError, OSError):
            pass


def system_anr_title(root):
    system_nodes = [n for n in root.iter("node") if n.get("package") == "android"]
    if not any(n.get("resource-id") in ("android:id/aerr_wait", "android:id/aerr_close")
               for n in system_nodes):
        return None
    return next((n.get("text") for n in system_nodes
                 if n.get("resource-id") == "android:id/alertTitle" and n.get("text")),
                "Android system error dialog")


def wait_for_device_ready():
    # A boot-completed property alone does not establish UI readiness.
    deadline = time.monotonic() + 90
    stable = 0
    launcher_anr_retries = 0
    while time.monotonic() < deadline:
        try:
            boot = adb("shell", "getprop", "sys.boot_completed", timeout=8).strip()
            animation = adb("shell", "getprop", "init.svc.bootanim", timeout=8).strip()
            package_manager = adb("shell", "pm", "path", "android", timeout=8)
            if boot != "1" or animation != "stopped" or "package:" not in package_manager:
                stable = 0
                time.sleep(2)
                continue
            adb("shell", "uiautomator", "dump", "/data/local/tmp/mano-screen.xml", timeout=15)
            root = ET.fromstring(adb("exec-out", "cat", "/data/local/tmp/mano-screen.xml", timeout=8))
        except (subprocess.SubprocessError, ET.ParseError):
            stable = 0
            time.sleep(2)
            continue
        title = system_anr_title(root)
        if title:
            # The disposable API 35 emulator can briefly surface a Pixel
            # Launcher ANR during first boot. This is an emulator-shell
            # startup fault, not an application failure. Tap only the
            # system-provided "Wait" action, with a strict retry budget;
            # every other system dialog remains fail-closed.
            wait_nodes = [n for n in root.iter("node")
                          if n.get("package") == "android"
                          and n.get("resource-id") == "android:id/aerr_wait"
                          and n.get("clickable") == "true"]
            if (title == "Pixel Launcher isn't responding" and wait_nodes
                    and launcher_anr_retries < 2):
                bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]",
                                      wait_nodes[0].get("bounds", ""))
                if bounds:
                    x1, y1, x2, y2 = map(int, bounds.groups())
                    adb("shell", "input", "tap", str((x1 + x2) // 2),
                        str((y1 + y2) // 2), timeout=8)
                    launcher_anr_retries += 1
                    print("Transient Pixel Launcher ANR: selected Android Wait; retrying readiness "
                          + str(launcher_anr_retries) + "/2", flush=True)
                    time.sleep(3)
                    stable = 0
                    continue
            capture_failure("device-readiness")
            raise RuntimeError("Android system dialog before APK install: " + title)
        if any(n.get("package") for n in root.iter("node")):
            stable += 1
            if stable >= 3:
                print("Android boot, package manager and UI readiness verified", flush=True)
                return
        else:
            stable = 0
        time.sleep(2)
    capture_failure("device-readiness")
    raise RuntimeError("Android UI readiness was not established before APK install")


def offline_state(airplane, wifi, connectivity):
    # mobile_data is a saved user preference, not proof of an active radio.
    # Airplane mode plus disabled Wi-Fi and no active default network is
    # required. Missing or ambiguous connectivity output is a failure.
    defaults = [line.partition(":")[2].strip()
                for line in connectivity.splitlines()
                if line.strip().lower().startswith("active default network:")]
    return (airplane.strip() == "1" and wifi.strip() == "0"
            and len(defaults) == 1 and defaults[0].strip().lower() == "none")


def disable_network():
    last_error = "network state not confirmed"
    for attempt in range(3):
        try:
            adb("shell", "cmd", "connectivity", "airplane-mode", "enable", timeout=15)
            adb("shell", "svc", "wifi", "disable", timeout=15)
            for _ in range(5):
                airplane = adb("shell", "settings", "get", "global", "airplane_mode_on", timeout=8)
                wifi = adb("shell", "settings", "get", "global", "wifi_on", timeout=8)
                connectivity = adb("shell", "dumpsys", "connectivity", timeout=15)
                if offline_state(airplane, wifi, connectivity):
                    print("Airplane mode, disabled Wi-Fi and no active default network verified", flush=True)
                    return
                last_error = ("Offline state unconfirmed: airplane=" + repr(airplane.strip())
                              + ", wifi=" + repr(wifi.strip()))
                time.sleep(2)
        except (subprocess.SubprocessError, OSError) as error:
            last_error = str(error)
        if attempt < 2:
            time.sleep(4)
    capture_failure("offline-network-readiness")
    raise RuntimeError("Cannot establish offline emulator: " + last_error)


def welcome_node(label, tap=False):
    for _ in range(12):
        try:
            adb("shell", "uiautomator", "dump", "/data/local/tmp/mano-screen.xml", timeout=15)
            root = ET.fromstring(adb("exec-out", "cat", "/data/local/tmp/mano-screen.xml"))
        except (subprocess.SubprocessError, ET.ParseError):
            time.sleep(1)
            continue
        if system_anr_title(root):
            break
        for node in root.iter("node"):
            if node.get("package") != PACKAGE:
                continue
            if node.get("text") != label and node.get("content-desc") != label:
                continue
            if tap:
                bounds = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
                if not bounds:
                    continue
                x1, y1, x2, y2 = map(int, bounds.groups())
                adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
            return
        time.sleep(1)
    capture_failure("role-welcome")
    raise RuntimeError("Role welcome missing: " + label)


def check_role_welcome():
    welcome_node("به مانو کید خوش آمدید")
    welcome_node("ورود داروساز", tap=True)
    welcome_node("مرجع تخصصی کودک")
    welcome_node("ادامه", tap=True)
    welcome_node("مراقبت داروسازمحور")
    welcome_node("ادامه", tap=True)
    welcome_node("تداوم و ایمنی")
    welcome_node("تغییر مسیر ورود", tap=True)
    welcome_node("ورود خانواده", tap=True)
    welcome_node("پرونده کودک")
    welcome_node("ادامه", tap=True)
    welcome_node("ایمنی دارو")
    welcome_node("ادامه", tap=True)
    welcome_node("مراقبت پیوسته")
    welcome_node("ورود خانواده", tap=True)
    print("Role welcome and all six introduction cards verified", flush=True)


def check_screen(path, label):
    adb("shell", "am", "start", "-W", "-a", "android.intent.action.VIEW", "-d",
        "https://manokid.ir/" + path, "-n", ACTIVITY)
    for _ in range(12):
        if not adb("shell", "pidof", PACKAGE).strip():
            capture_failure(path)
            raise RuntimeError("Application stopped while opening " + path)
        try:
            adb("shell", "uiautomator", "dump", "/data/local/tmp/mano-screen.xml", timeout=15)
            root = ET.fromstring(adb("exec-out", "cat", "/data/local/tmp/mano-screen.xml"))
        except (subprocess.SubprocessError, ET.ParseError):
            time.sleep(1)
            continue
        title = system_anr_title(root)
        if title:
            capture_failure(path)
            raise RuntimeError("Android system dialog while opening " + path + ": " + title)
        nodes = [n for n in root.iter("node") if n.get("package") == PACKAGE]
        for node in nodes:
            content = node.get("text", "") + " " + node.get("content-desc", "")
            if label in content:
                print("Opened " + path + " (" + ("review" if REVIEW else "standard") + "): " + label, flush=True)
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
    wait_for_device_ready()
    disable_network()
    adb("install", "-r", str(apk), timeout=120)
    adb("shell", "pm", "clear", PACKAGE)
    adb("shell", "am", "start", "-W", "-n", ACTIVITY)
    check_role_welcome()
    routes = [
        ("my-child", "حساب مستقل کودک در مرورگر" if REVIEW else "اطلاعات خصوصی، سوابق و وضعیت همگام‌سازی"),
        ("care-cards", "کارت مراقبت خصوصی در مرورگر" if REVIEW else "کارت مراقبت مانو"),
        ("pharmacist", "ارتباط خصوصی با داروساز در مرورگر" if REVIEW else "ثبت پرسش غیرفوری"),
    ]
    for path, label in routes:
        check_screen(path, label)
    adb("shell", "am", "force-stop", PACKAGE)
    check_screen(*routes[0])
