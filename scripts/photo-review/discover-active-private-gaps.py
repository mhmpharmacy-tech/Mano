"""Single pass over the active subset of MANO’s historical private-gap targets.
Metadata only. No approval, runtime import, remote binary download or public image upload.
"""
import argparse
import importlib.util
import json
import re
from pathlib import Path
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[2]
REPORTS = ROOT / "docs/review/catalog-photo-discovery"
OWNER_SCOPE = ROOT / "src/data/clinical-rules/owner-catalog-scope-v71.json"
TARGETS = REPORTS / "20261212-active-private-gap-targets.json"
spec = importlib.util.spec_from_file_location("discovery", Path(__file__).with_name("discover-catalog-image-links.py"))
discovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(discovery)
OFFICIAL = {"www.nestle.ir", "dppharma.com", "www.dppharma.com", "kimiakalarazi.com",
            "www.alhavipharma.com", "alhavipharma.com", "iranavandfarpharma.com",
            "www.tehrandarou.com", "bsk.ir"}
discovery.HOSTS.update(OFFICIAL | {"witalife.com", "www.darooha.com"})
NONPRODUCT = re.compile(r"/(?:product-category|category|brand)/|(?:^|/)(?:news|search)(?:/|$)", re.I)
REJECTED = re.compile(r"reject|mismatch|wrong|placeholder|generic.icon|watermark", re.I)

def load(p):
    return json.loads(p.read_text(encoding="utf-8"))

def safe_page(url):
    return (isinstance(url, str) and discovery.valid_url(url)
            and urlparse(url).hostname in discovery.HOSTS
            and urlparse(url).path not in ("", "/")
            and not NONPRODUCT.search(urlparse(url).path))

def source_evidence():
    """Only explicit, exact-key source leads. Never import historical decision flags."""
    out = {}
    files = [
        ("20261207-v12-manufacturer-formula-direct.json", "rows"),
        ("20261207-v12-nutrition-hygiene-sources.json", "rows"),
        ("20261207-v16-medicine-packshots.json", "rows"),
        ("20261207-v26-official-medication-batch.json", "rows"),
        ("20261207-v26-all-medication-groups.json", "explicitSources"),
        ("20261207-v36-special-formula-source-notes.json", "rows"),
        ("20261207-v61-held-official-evidence.json", "rows"),
    ]
    for filename, field in files:
        for row in load(REPORTS / filename)[field]:
            key = row.get("productKey") or row.get("key")
            if not key or REJECTED.search(str(row.get("decision", ""))): continue
            scope = str(row.get("scope", ""))
            if filename.startswith("20261207-v26-") and scope not in {"exact_member", "catalog_member"}:
                continue
            if "group_only" in scope or "not_catalog_member" in scope: continue
            pages = row.get("pages") or row.get("sources") or [row.get("page") or row.get("sourcePage")]
            direct = row.get("directImage") or row.get("sourceImageUrl") or row.get("url")
            out.setdefault(key, []).append({"report": filename,
                "pages": [p for p in pages if safe_page(p)],
                "direct": direct if isinstance(direct, str) and discovery.valid_url(direct)
                    and urlparse(direct).hostname in OFFICIAL
                    and not discovery.PLACEHOLDER.search(urlparse(direct).path) else None})
    return out

RETIRED_TARGETS = {
    "family:tobradex-reza-5": "tobradexOwnerDecision",
    "base:nan-al110": "nanAl110OwnerDecision",
}
RETIRED_REASON = "owner_excluded_no_active_group"


def active_targets(queue, targets, scope):
    keys = targets["groupRepresentativeKeys"]
    assert len(keys) == targets["expectedGroups"] == len(set(keys)) == 79
    by_key = {}
    for unit in queue["units"]:
        for member in unit["members"]:
            key = member["key"]
            assert key not in by_key, "duplicate catalog membership"
            by_key[key] = unit
    missing = [key for key in keys if key not in by_key or key not in by_key[key]["activeReviewKeys"]]
    assert set(RETIRED_TARGETS) <= set(missing)
    assert all(key in scope["excludedKeys"] and key in by_key and key in by_key[key]["ownerExcludedKeys"]
               for key in missing), f"unexpected inactive targets: {missing}"
    for key, decision_key in RETIRED_TARGETS.items():
        unit = by_key.get(key)
        assert unit is not None, "excluded source record must still exist"
        decision = scope[decision_key]
        assert decision["productKey"] == key
        assert decision["decision"] == "exclude_from_active_catalog_and_image_acquisition"
        assert decision["clinicalSourceRecordRetained"] is True
        assert key in scope["excludedKeys"]
        assert key in unit["ownerExcludedKeys"] and not unit["activeReviewKeys"]
    nan_decision = scope[RETIRED_TARGETS["base:nan-al110"]]
    kept = "family:nan-expertpro-lf"
    assert nan_decision["retainedProductKey"] == kept
    assert nan_decision["clinicalEquivalenceEstablished"] is False
    assert kept not in scope["excludedKeys"]
    assert kept in by_key and kept in by_key[kept]["activeReviewKeys"]
    active_keys = [key for key in keys if key not in missing]
    assert len({tuple(by_key[k]["group"]) for k in active_keys}) == len(active_keys), "duplicate image groups"
    return active_keys, by_key


def plan(queue, targets, scope):
    keys, by_key = active_targets(queue, targets, scope)
    evidence = source_evidence()
    result = []
    for key in keys:
        unit = by_key[key]
        active = set(unit["activeReviewKeys"])
        pages, direct = [], {}
        for member in unit["members"]:
            mk = member["key"]
            if mk not in active: continue
            for url in member["productPages"]:
                if safe_page(url):
                    pages.append((mk, url, "catalog"))
            for e in evidence.get(mk, []):
                for url in e["pages"]:
                    pages.append((mk, url, e["report"]))
                if e["direct"]:
                    lead = direct.setdefault((mk, discovery.request_url(e["direct"])),
                        dict(productKey=mk, url=e["direct"], evidence=e["report"],
                             reports=[], bytesAcquired=False, photoApproved=False))
                    if e["report"] not in lead["reports"]:
                        lead["reports"].append(e["report"])
        # Prefer manufacturer pages, then distinct hosts, then distinct member URLs.
        pages.sort(key=lambda x: (urlparse(x[1]).hostname not in OFFICIAL,
                                  urlparse(x[1]).hostname == "pillix.ir", x[0] != key, x[1]))
        unique = list(dict.fromkeys(pages))
        chosen, seen_urls, seen_hosts = [], set(), set()
        for distinct_hosts in (True, False):
            for mk, url, origin in unique:
                host = urlparse(url).hostname
                request = discovery.request_url(url)
                if request in seen_urls or (distinct_hosts and host in seen_hosts): continue
                if len(chosen) == 2: break
                chosen.append(dict(productKey=mk, page=url, source=origin))
                seen_urls.add(request); seen_hosts.add(host)
        # Recall case must not acquire an image from a news report or unlock a safety gate.
        recall = key == "family:alfamino-400-recall-review"
        result.append(dict(targetKey=key, group=unit["group"], activeKeys=sorted(active),
                           pages=[] if recall else chosen, directLeads=[] if recall else list(direct.values()),
                           recallGatePreserved=recall, activeStatus=unit.get("activeStatus"),
                           photoApproved=False, labelVerified=False, clinicalApproved=False,
                           productionDisplayAllowed=False, runtimeImported=False))
    assert len(result) == len(keys)
    return result

def discover_one(row):
    attempts = []
    for p in row["pages"]:
        try:
            parsed = discovery.parse(p["page"], discovery.fetch(p["page"]))
        except (OSError, ValueError, LookupError) as exc:
            parsed = {"errorType": type(exc).__name__, "httpStatus": getattr(exc,"code",None),
                      "candidates": []}
        attempts.append(dict(**p, **parsed))
    return dict(**row, attempts=attempts,
                outcome="recall_hold" if row["recallGatePreserved"] else
                "metadata_candidate" if row["directLeads"] or any(a["candidates"] for a in attempts)
                else "no_candidate", bytesAcquired=False)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("queue", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("--plan-only", action="store_true")
    p.add_argument("--offset", type=int, default=0)
    p.add_argument("--limit", type=int, default=79)
    a=p.parse_args()
    targets = load(TARGETS)
    active_rows = plan(load(a.queue), targets, load(OWNER_SCOPE))
    assert 0 <= a.offset < len(active_rows) and 1 <= a.limit <= targets["expectedGroups"]
    rows = active_rows[a.offset:a.offset+a.limit]
    if not a.plan_only:
        # Two workers bound requests; no redirects, max page size and request timeout
        # enforced by the existing discovery fetch implementation.
        with ThreadPoolExecutor(max_workers=2) as pool:
            rows=list(pool.map(discover_one, rows))
    report=dict(schemaVersion=1, mode="metadata_only", planOnly=a.plan_only, offset=a.offset,
                historicalTargetTotal=targets["expectedGroups"], expectedTotal=len(active_rows),
                excludedTargets=[dict(targetKey=k, reason=RETIRED_REASON)
                                 for k in list(RETIRED_TARGETS) + [
                                     k for k in targets["groupRepresentativeKeys"]
                                     if k not in RETIRED_TARGETS and k not in {r["targetKey"] for r in active_rows}]],
                coveredGroups=len(rows), bytesAcquired=0, newPhotoApprovals=0,
                groupsWithCandidateLinks=sum(r.get("outcome")=="metadata_candidate" for r in rows),
                rows=rows)
    a.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"},indent=2))

if __name__=="__main__": main()
