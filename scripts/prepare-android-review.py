#!/usr/bin/env python3
"""Generate only the disposable synthetic Firebase config for the isolated review APK."""
import json
from pathlib import Path

path = Path("app/src/internalReview/google-services.json")
path.parent.mkdir(parents=True, exist_ok=True)
if path.exists():
    current = json.loads(path.read_text())
    if current.get("project_info", {}).get("project_id") != "demo-mano-local":
        raise SystemExit("Refusing to overwrite non-synthetic configuration")
data = {
    "project_info": {"project_number":"100000000001","project_id":"demo-mano-local","storage_bucket":"demo-mano-local.invalid"},
    "client": [{"client_info":{"mobilesdk_app_id":"1:100000000001:android:0000000000000000000000","android_client_info":{"package_name":"com.aistudio.manokids.rnkvpx.review"}},"api_key":[{"current_key":"synthetic-review-only"}]}],
    "configuration_version":"1"
}
path.write_text(json.dumps(data)+"\n")
