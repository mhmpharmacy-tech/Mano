"""Read archived source images without treating reconstructed derivatives as original photos."""
import hashlib
import json
from pathlib import Path

PEDIATRIC = "20261221-pediatric-acetaminophen-reconstructions"

def archive_entries(manifest):
    manifest = Path(manifest)
    data = json.loads(manifest.read_text(encoding="utf-8"))
    if manifest.parent.name != PEDIATRIC:
        return data["entries"]
    if data["schemaVersion"] != 1:
        raise ValueError("Unsupported pediatric reconstruction manifest")
    root = Path(__file__).resolve().parents[2]
    result = []
    for row in data["entries"]:
        if (row.get("origin") != "reference_reconstruction"
                or row.get("status") != "published_as_reference_illustration"
                or row.get("clinicalApproval") is not False
                or row.get("labelTextVerified") is not False):
            raise ValueError("Invalid pediatric reconstruction scope")
        for field, digest in (("source", "sourceSha256"), ("generated", "generatedSha256"),
                              ("display", "displaySha256")):
            path = (root / row[field]).resolve()
            permitted = (root / "public/assets/images/products" if field == "display" else manifest.resolve().parent)
            if path.parent != permitted or not path.is_file():
                raise ValueError("Unsafe reconstruction path")
            if hashlib.sha256(path.read_bytes()).hexdigest() != row[digest]:
                raise ValueError("Reconstruction checksum mismatch")
        # These flags describe the archived source photograph. The separately
        # identified display derivative is a reference illustration.
        result.append({"productKey": row["key"], "file": Path(row["source"]).name,
                       "sha256": row["sourceSha256"], "photoApproved": False,
                       "clinicalApproved": False, "labelVerified": False,
                       "runtimeImported": False})
    return result
