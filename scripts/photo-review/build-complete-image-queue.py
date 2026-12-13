"""One queue for the entire MANO catalog. Source links are not approvals."""
import argparse, hashlib, json
from collections import defaultdict, Counter
from pathlib import Path
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[2]

def read(p): return json.loads(p.read_text(encoding="utf-8"))
def require(ok,msg):
    if not ok: raise ValueError(msg)
def https(v):
    if not isinstance(v,str): return False
    try:
        u=urlparse(v)
        return u.scheme=="https" and bool(u.hostname) and not u.username and not u.password and u.port in (None,443)
    except ValueError: return False
def group_key(p):
    ident=p.get("reportedIdentity") or {}
    fields=tuple(ident.get(k) for k in ("active","form","strength"))
    if p["origin"]=="family" and p["group"]=="medicine" and all(isinstance(v,str) and v.strip() for v in fields):
        return ("medicine",*fields)
    return ("individual",p["key"])

def build(root=ROOT):
    data=root/"src/data"
    review=data/"catalog-review"
    items=read(data/"clinical-rules/unified-product-review.json")["items"]
    keys=[p["key"] for p in items]
    require(len(keys)==len(set(keys)), "duplicate canonical product")
    by_key={p["key"]:p for p in items}
    groups=defaultdict(list)
    for p in items: groups[group_key(p)].append(p)
    sources={}
    for origin,filename in (("family","family-care-intake.json"),("base","iran-product-evidence.json")):
        for p in read(data/"clinical-rules"/filename)["products"]:
            key=origin+":"+p["id"]
            require(key in by_key and key not in sources,"source catalog mismatch")
            ref=p.get("photoReference")
            url=ref.get("image") if isinstance(ref,dict) else ref
            sources[key]=url if https(url) else None
    require(set(sources)==set(keys),"incomplete source coverage")
    # Published package visuals are independent of clinical/photo approval and private evidence.
    registry=read(review/"published-product-photos.json")
    require(registry["schemaVersion"]==1 and registry["publicationScope"]=="package_visual_only","invalid publication scope")
    published={}
    published_hashes=set()
    variants=0
    for entry in registry["entries"]:
        key=entry["productKey"]
        digest=entry["sha256"]
        require(key not in published and digest not in published_hashes,"duplicate published visual")
        require(entry.get("clinicalApprovalGranted") is False,"visual cannot grant clinical approval")
        path=entry["path"]
        require(isinstance(path,str) and path.startswith("/assets/images/") and ".." not in path.split("/"),"invalid published path")
        asset=root/"public"/path.lstrip("/")
        require(asset.is_file() and hashlib.sha256(asset.read_bytes()).hexdigest()==digest,"published image bytes mismatch")
        published[key]=entry
        published_hashes.add(digest)
        if key.startswith("variant:"):
            variants+=1
        else:
            require(key in by_key,"unknown published catalog product")
    approved=set()
    exact=set()
    candidate=set()
    for filename,field,origin,folder,dest in (
        ("photo-approvals.json","approved","base","photos",approved),
        ("family-photo-library.json","entries","family","family-photos",approved),
        ("photo-candidates.json","candidates","base","candidate-photos",candidate),
        ("family-photo-candidates.json","candidates","family","family-candidate-photos",candidate),
        ("family-reference-photos.json","entries","family","family-reference-photos",exact)):
        for r in read(review/filename)[field]:
            key=origin+":"+r["id"]
            require(key in by_key,"unknown registered image")
            path=review/folder/r["category"]/(r["id"]+".webp")
            require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==r["sha256"],"registered image bytes mismatch")
            dest.add(key)
    archives=defaultdict(list)
    for mf in sorted((root/"docs/review/packshots").glob("*/manifest.json")):
        for r in read(mf)["entries"]:
            key=r["productKey"]
            require(key in by_key and Path(r["file"]).name==r["file"],"archive identity/path mismatch")
            require(all(r.get(k) is False for k in ("photoApproved","clinicalApproved","labelVerified","runtimeImported")),"archive cannot claim approval")
            path=mf.parent/r["file"]
            require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==r["sha256"],"archive checksum mismatch")
            archives[key].append(str(path.relative_to(root)))
    # Explicit allowlist of historical private evidence. Never infer approval or current
    # byte availability from a report, even when the historical hash is known.
    private_reports=defaultdict(list)
    def remember_report(report, entry, key_field="productKey", require_digest=True):
        key=entry.get(key_field)
        require(key in by_key,"unknown private report product")
        digest=entry.get("sha256")
        if require_digest or digest is not None:
            require(isinstance(digest,str) and len(digest)==64 and all(ch in "0123456789abcdef" for ch in digest),"invalid private reported hash")
        private_reports[key].append(dict(report=report,reportedSha256=digest,bytesVerifiedByInventory=False))
    def read_report(report):
        return read(root/"docs/review/catalog-photo-discovery"/report)
    def zero_gates(evidence, fields):
        require(all(type(evidence.get(k)) is int and evidence[k]==0 for k in fields),
                "private report cannot claim approval")
    def false_gates(evidence, fields):
        require(all(evidence.get(k) is False for k in fields),"private report cannot claim approval")
    for report in (
        "20261208-v113-sabular.json",
        "20261208-v115-melatonight-private-reference.json",
        "20261208-v119-batch03-result.json",
        "20261208-v121-batch04-result.json",
    ):
        evidence=read_report(report)
        zero_gates(evidence,("clinicalApproved","publicationApproved","runtimeImported"))
        if "accepted" in evidence:
            require(evidence["accepted"]==len(evidence["entries"]),"private report count mismatch")
        for entry in evidence["entries"]:
            remember_report(report,entry)
    report="20261207-v102-background-corrections.json"
    evidence=read_report(report)
    zero_gates(evidence,("clinicalApproved","productionApproved"))
    false_gates(evidence,("archiveBytesTransferredToRepository",))
    for entry in evidence["entries"]:
        remember_report(report,entry)
    report="20261207-v100-recovered-evidence.json"
    evidence=read_report(report)
    false_gates(evidence,("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed","archiveBytesTransferredToRepository"))
    for entry in evidence["entries"]:
        if entry["status"]=="internal_visual_match_only":
            remember_report(report,entry,"key")
    report="20261208-v111-complete-held-card-audit.json"
    evidence=read_report(report)
    zero_gates(evidence,("clinicalApproved","publicationApproved","labelVerified","runtimeImported"))
    false_gates(evidence,("archiveBytesTransferredToRepository",))
    require(evidence["exclusivePrimaryOutcomes"]["privateVisualMatch"]==len(evidence["newVisualMatches"]),"private report count mismatch")
    for entry in evidence["newVisualMatches"]:
        remember_report(report,entry,"key")
    report="20261207-v59-supplement-visual-review.json"
    evidence=read_report(report)
    matches=[entry for entry in evidence["rows"] if entry["decision"]=="visual_identity_pass_existing" and entry["visualMatchApproved"] is True]
    require(len(matches)==evidence["counts"]["visualIdentityPassed"],"private report count mismatch")
    for entry in matches:
        false_gates(entry,("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed"))
        remember_report(report,entry,"key")
    report="20261208-v112-private-correction-batch.json"
    evidence=read_report(report)
    zero_gates(evidence,("clinicalApproved","publicationApproved","runtimeImported"))
    for key in evidence["exactVisualMatches"]:
        # This report pins a whole ZIP, not an individual image hash.
        remember_report(report,dict(key=key),"key",require_digest=False)
    screened={r["id"]:r["image"] for r in read(review/"family-photo-visual-screen.json")["entries"] if r["status"]=="single_product_packshot_candidate"}
    rows=[]
    for group,members in groups.items():
        ids=[p["key"] for p in members]
        links=[{"productKey":k,"url":sources[k],"visuallyScreened":k.startswith("family:") and screened.get(by_key[k]["id"])==sources[k]} for k in ids if sources[k]]
        evidence=[k for k in ids if k in archives]
        state=("approved_asset" if any(k in approved for k in ids) else
               "exact_review_asset" if any(k in exact for k in ids) else
               "candidate_asset" if any(k in candidate for k in ids) else
               "archived_reference" if evidence else
               "screened_link" if any(r["visuallyScreened"] for r in links) else
               "unreviewed_link" if links else "needs_source")
        rows.append(dict(group=list(group),members=[dict(key=p["key"],name=p["name"],category=p["group"],company=p.get("company"),productPages=list(dict.fromkeys(u for u in p["sources"] if https(u) and urlparse(u).hostname!="github.com")),sourceImage=sources[p["key"]],archiveFiles=archives.get(p["key"],[]),privateArchiveReports=private_reports.get(p["key"],[])) for p in members],status=state,imageLinks=links))
    # Keep the complete historical inventory, but mark the owner's active review scope.
    scope=read(data/"clinical-rules/owner-catalog-scope-v71.json")
    exclusions=scope["excludedKeys"]
    require(len(exclusions)==len(set(exclusions)), "duplicate owner exclusion")
    excluded=set(exclusions)
    require(excluded<=set(keys), "owner exclusion not in canonical inventory")
    for row in rows:
        row["ownerExcludedKeys"]=[m["key"] for m in row["members"] if m["key"] in excluded]
        row["activeReviewKeys"]=[m["key"] for m in row["members"] if m["key"] not in excluded]
        row["ownerScope"]="excluded" if not row["activeReviewKeys"] else "partial" if row["ownerExcludedKeys"] else "active"
    active_rows=[r for r in rows if r["activeReviewKeys"]]
    require(sum(len(r["activeReviewKeys"]) for r in rows)==len(items)-len(excluded), "active owner scope mismatch")
    for row in rows:
        ids=row["activeReviewKeys"]
        links=[link for link in row["imageLinks"] if link["productKey"] in ids]
        row["activeStatus"]=(None if not ids else
            "approved_asset" if any(k in approved for k in ids) else
            "exact_review_asset" if any(k in exact for k in ids) else
            "candidate_asset" if any(k in candidate for k in ids) else
            "archived_reference" if any(k in archives for k in ids) else
            "screened_link" if any(link["visuallyScreened"] for link in links) else
            "unreviewed_link" if links else "needs_source")
    for row in rows:
        row["publishedVisualKeys"]=[m["key"] for m in row["members"] if m["key"] in published]
        row["activePublishedVisualKeys"]=[k for k in row["activeReviewKeys"] if k in published]
        row["activeNeedsSourceAfterPublishedVisuals"]=(row["activeStatus"]=="needs_source" and not row["activePublishedVisualKeys"])
    publication_coverage=dict(registryAssets=len(published),variantAssets=variants,
        canonicalProducts=len(published)-variants,
        coveredUnits=sum(bool(r["publishedVisualKeys"]) for r in rows),
        activeCoveredUnits=sum(bool(r["activePublishedVisualKeys"]) for r in active_rows),
        activeNeedsSourceUnits=sum(r["activeNeedsSourceAfterPublishedVisuals"] for r in active_rows))
    active_counts=Counter(r["activeStatus"] for r in active_rows)
    require(sum(active_counts.values())==len(active_rows), "active status count mismatch")
    counts=Counter(r["status"] for r in rows)
    require(sum(len(r["members"]) for r in rows)==len(items),"missing product")
    return dict(schemaVersion=1,publishedVisualCoverage=publication_coverage,ownerScope=dict(source="src/data/clinical-rules/owner-catalog-scope-v71.json",excludedProducts=len(excluded),excludedUnits=len(rows)-len(active_rows),partialUnits=sum(r["ownerScope"]=="partial" for r in rows),activeProducts=len(items)-len(excluded),activeUnits=len(active_rows),activeCounts=dict(active_counts)),mode="source_acquisition_review_only",coverageScope="Registered and locally verified archive assets plus source links only; not total historical private image library coverage. Legacy needs_source excludes published visuals; use publishedVisualCoverage and activeNeedsSourceAfterPublishedVisuals to avoid reacquisition.",privateReportedProducts=len(private_reports),privateReportedUnits=sum(any(p["key"] in private_reports for p in members) for members in groups.values()),privateReportedUnresolvedUnits=sum(r["status"]=="needs_source" and any(p["privateArchiveReports"] for p in r["members"]) for r in rows),catalogProducts=len(items),imageUnits=len(rows),directImageLinks=sum(v is not None for v in sources.values()),approvedRegisteredAssets=len(approved),exactReviewRegisteredAssets=len(exact),archivedProducts=len(archives),counts=dict(counts),units=sorted(rows,key=lambda r:(r["status"],r["members"][0]["key"])))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=Path)
    args=parser.parse_args()
    result=build()
    if args.out: args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="units"},ensure_ascii=False,indent=2))
