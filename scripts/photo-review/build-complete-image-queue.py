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

# These are the four explicit visual-only aliases in publishedPackageVisual.ts.
# Pin target, hash, type, and (for legacy variants) path/date. Never infer an alias
# from shared ingredients, similar names, or a grouped medicine.
PUBLISHED_VISUAL_ALIAS_PINS = {
    "base:nan-al110": ("family:nan-expertpro-lf", "9d74080eccf53ca83fd9c3c89cd733e91bc3d59de2fde42921bb0d914ed6b7d6", "reference_reconstruction", "/assets/images/published-products/9d74080eccf53ca83fd9c3c89cd733e91bc3d59de2fde42921bb0d914ed6b7d6.png", "2026-12-14"),
    "base:pharmanutra-sideral-gocce": ("variant:var_iron_sideral", "f00d3c3c9b9d05c64fbbac251f0950f7562ca7abbdbf926e99916bce946ea324", "photographic_reference", "/assets/images/products/sideral-gocce.webp", "2026-12-13"),
    "family:vivakids-multivitamin-drops-30": ("variant:var_multi_vivakids_drops", "5dc41541e508ce6a2947080f27ec7673e67e3cf39d1102326489ada001ca6070", "photographic_reference", "/assets/images/products/vivakids-multivitamin-drops-30.webp", "2026-12-13"),
    "family:dayonix-irofix-syrup-150": ("variant:var_iron_irofix_syrup", "b3ef359b7c016d757a543b97723871e80945249ab01ad633f0edd098afaecd19", "photographic_reference", "/assets/images/products/irofix-syrup-150.webp", "2026-12-13"),
    "base:kharazmi-calcicare": ("family:kharazmi-calcicare-200", "60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d", "package_reference", "/assets/images/published-products/60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d.png", None),
}

def is_atlas_only_published(entry, root):
    # This package belongs to the Atlas shelf intake, outside the legacy catalog.
    if entry.get("productKey") != "pack:shelf-mucolin-toliddaru-8-tablet":
        return False
    if (entry.get("sha256") != "0c541b14314b5455702a4ea1cc13606917d1065d85918e42dfddd4e1e7180e3d"
        or entry.get("sourceManifest") != "20261222-owner-mucolin-8-photo.json"
        or entry.get("visualKind") != "photographic_reference"
        or entry.get("clinicalApprovalGranted") is not False
        or entry.get("labelTextVerified") is not False):
        return False
    shelf = read(root / "src/data/catalog-review/20261221-shelf-followup.json")
    return any(r.get("key") == entry["productKey"] and r.get("brand") == "تولید دارو"
               and r.get("strengthReferenceFa") == "۸ میلی‌گرم" for r in shelf["items"])

def published_visual_aliases(published, canonical_keys):
    aliases = {}
    for key, (target, digest, kind, path, date) in PUBLISHED_VISUAL_ALIAS_PINS.items():
        if key not in canonical_keys or key in published:
            continue
        entry = published.get(target)
        if not entry or entry.get("sha256") != digest or entry.get("visualKind") != kind or entry.get("path") != path:
            continue
        if entry.get("clinicalApprovalGranted") is not False or not isinstance(entry.get("name"), str) or not entry["name"].strip():
            continue
        if date is not None and (entry.get("publicationAuthorizedOn") != date or entry.get("labelTextVerified", False) is not False):
            continue
        if not isinstance(entry.get("publicationAuthorizedOn"), str) or len(entry["publicationAuthorizedOn"]) != 10:
            continue
        aliases[key] = target
    return aliases

FAMILY_GALLERY_ALIAS_PINS = {
    "family:betamethasone-behsa-oint-15": "family:betazone-caspian-oint-15",
    "family:albendazole-cipla-400": "family:alenda-sina-400",
    "family:kingazole-rayan-400": "family:alenda-sina-400",
    "family:clotrimazole-parsdaru-cream-15": "family:clotrimazole-tehranchemie-cream-15",
    "family:hydrocortisone-toliddaru-cream-15": "family:hydrocortisone-irandarou-cream-15",
    "family:dermid-pouber-cream-15": "family:hydrocortisone-irandarou-cream-15",
    "family:phenolglycerin-kimiagar-10": "family:phenolglycerin-hannan-10",
    "family:dimetin-toliddaru": "family:simethicone-amin",
    "family:dimetimax-shahrdaru": "family:simethicone-amin",
    "family:dicolic-kharazmi": "family:simethicone-amin",
    "family:dicolic-gut-kharazmi": "family:simethicone-amin",
    "family:salinal-sehat": "family:simethicone-amin",
    "family:acetaminophen-daroupakhsh-rectal-325": "family:acetaminophen-pharmachemi-rectal-125",
    "family:cephalexin-jaber-125": "family:cephalexin-dana-125",
    "family:cephalexin-loghman-125": "family:cephalexin-dana-125",
    "family:cephalexin-kowsar-125": "family:cephalexin-dana-125",
    "family:azithromycin-toliddaru": "family:zimexir-exir",
    "family:azithromycin-farabi": "family:zimexir-exir",
    "family:domperidone-nona-100": "family:domperidone-sinapishgam-120",
    "family:domperidone-ofogh-200": "family:domperidone-sinapishgam-120",
    "family:mebendazole-mehr-100": "family:mebendazole-nikan-100",
    "family:mebendazole-rouz-100": "family:mebendazole-nikan-100",
    "family:mebendazole-modava-100": "family:mebendazole-nikan-100",
    "family:seroflo-koushan-mdi-25-125": "family:catosin-plus-sina-mdi-25-125",
    "family:ondansetron-asa": "family:ondansetron-exir",
    "family:ondansetron-daroupakhsh": "family:ondansetron-exir",
    "family:pulmicort-cobel-neb-025": "family:pulmicort-cobel-neb-05",
    "family:loratadine-nixada-60": "family:loratadine-tehranchemie-60",
}

def family_gallery_aliases(representatives, canonical_by_key, published):
    """Visual-only brand aliases never become an exact pack or clinical approval."""
    aliases = {}
    for target, source in FAMILY_GALLERY_ALIAS_PINS.items():
        ref = representatives.get(source)
        if not ref:
            continue
        if target not in canonical_by_key or target in representatives or target in published:
            continue
        original = canonical_by_key[source]
        candidate = canonical_by_key[target]
        if original.get("group") != "medicine" or candidate.get("group") != "medicine":
            continue
        a = original.get("reportedIdentity") or {}
        b = candidate.get("reportedIdentity") or {}
        if not all(a.get(k) and a.get(k) == b.get(k) for k in ("active", "form")):
            continue
        if ref.get("representedProductKeys") is None or target not in ref["representedProductKeys"]:
            continue
        if ref.get("clinicalApprovalGranted") is not False or ref.get("labelTextVerified") is not False:
            continue
        aliases[target] = source
    return aliases

# Existing special gallery cards are not exact-product coverage.
SPECIAL_GALLERY_REFERENCES = {
    frozenset({"family:triamcinolone-irandarou-oint-15", "family:trimizan-behvazan-oint-15"}):
        ("same_form_strength_other_brand_reference", "related-form-references/007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86.webp"),
    frozenset({"family:alfamino-400-recall-review"}):
        ("recall_identification_only", "recall-identification/98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae.png"),
}

# Public-only retirement mirrors the Atlas resolver. Clinical inventory remains intact.
PUBLIC_ATLAS_RETIRED_KEYS = frozenset({"family:oseltamivir-mahhakim-60"})

def regional_gallery_keys(entries, canonical_by_key, public_root):
    """Accept only the same representative identities and verified bytes as the Atlas."""
    result = set()
    for entry in entries:
        key = entry.get("productKey")
        identity = (canonical_by_key.get(key) or {}).get("reportedIdentity") or {}
        digest = entry.get("sha256", "")
        if (not identity or entry.get("visualReviewed") is not True
            or entry.get("clinicalApprovalGranted") is not False
            or entry.get("labelTextVerified") is not False
            or entry.get("iranianRetailPackVerified") is not False
            or len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest)
            or entry.get("path") != "/assets/images/regional-pack-references/" + digest + ".webp"
            or not all(identity.get(k) == (entry.get("expectedIdentity") or {}).get(k)
                       and identity.get(k) is not None for k in ("active", "form", "strength", "pack"))):
            continue
        asset = public_root / entry["path"].lstrip("/")
        require(asset.is_file() and hashlib.sha256(asset.read_bytes()).hexdigest() == digest,
                "regional gallery asset mismatch: " + key)
        result.add(key)
    return result

def residual_gallery_status(row, verified_special_keys):
    if not row["activeReviewKeys"]:
        return None
    if any(row.get(k) for k in ("activePublishedVisualKeys", "activePublishedVisualAliases",
                               "activeFamilyRepresentativeKeys", "activeFamilyRepresentativeAliases", "activeRegionalRepresentativeKeys")):
        return None
    keys = frozenset(row["activeReviewKeys"])
    if keys <= PUBLIC_ATLAS_RETIRED_KEYS:
        return "retired_from_public_atlas"
    if keys == frozenset(row.get("activeGeneralReferenceKeys", [])):
        return "general_reference_only"
    if keys in verified_special_keys and keys in SPECIAL_GALLERY_REFERENCES:
        return SPECIAL_GALLERY_REFERENCES[keys][0]
    return "unresolved"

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
        published_hashes.add(digest)
        if is_atlas_only_published(entry, root):
            continue  # Atlas shelf assets are outside legacy coverage denominators.
        published[key]=entry
        if key.startswith("variant:"):
            variants+=1
        else:
            require(key in by_key,"unknown published catalog product")
    aliases=published_visual_aliases(published, set(keys))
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
    unassigned_archives=[]
    seen_unassigned_pins=set()
    # Explicitly pinned, owner-supplied references without a canonical product.
    # Verify their bytes and approval flags, but never count them as product coverage.
    unassigned_pins={
        # Retailer source for the separate Atlas-only Frice package.
        ("docs/review/packshots/20261222-frice-watermelon-original/manifest.json", "source.webp"): "c22dd6171e3e2e74b4e79d8e5216ed6f5a187b5925bc65c2485db1fadb3e37f2",
        ("docs/review/packshots/20261220-retired-unlisted-babyfirst/manifest.json", "a535284ceba0609cf133655c5065b998b68fddc6988d433fc29267f595ed5194.webp"): "a535284ceba0609cf133655c5065b998b68fddc6988d433fc29267f595ed5194",
        # Atlas-only shelf sources, not assigned to the legacy canonical catalog.
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "laxaplus-barij-120.jpg"): "9ce9559b761455308dd676f4bfb0148b4c69e78bc0ba880dda9103c7eafbc567",
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "recolic-knowtechphar-120.png"): "3fff05feb836ff9f0020a78f194b96701f3ee38e22c74cbaa45d220baa523e3e",
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "topvit-kharazmi-15.webp"): "a3ffa31d6f3b96dbe1deca07c0d63346b446dab9f54aecc7c809a1246501c198",
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "coughstop-barij-60.jpg"): "242381c79363b3050ba4da1ee6cbc126112ac161b874862630a4e7357c8d76e8",
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "neoneaster-aras-15.jpg"): "6417ac996b19abbd486e1b6d90d384808c4173d18363d9811fb475b25112e083",
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "bili-cut-150-15.webp"): "60111fac8b401fe47ad2d88f342b2ef9637629596540e7c0fb88eb6db9d1d287",
        ("docs/review/packshots/20261221-pediatric-shelf-originals/manifest.json", "farmentin-bd-farabi-457.jpg"): "450537926e5e4047262d90cad37cd8fc821d5596316f44f6fb633e4d5185b34b",
        ("docs/review/packshots/20261215-owner-emad-tamavir/manifest.json", "triamcinolone-emad-cream.webp"): "0e511a87c4a534c7bb619a2b88157d3ebf0a0be56de6bfde5bfb9ed5816aaac8",
        ("docs/review/packshots/20261215-owner-nine-originals/manifest.json", "phenolglycerin.webp"): "b157789d29cf2af714e84db70f564a977e5c1ef9f8891abcc1fea78003443a27",
        ("docs/review/packshots/20261215-owner-nine-originals/manifest.json", "lusidamin-120.webp"): "72eed0dcf9a21680936df472c021b27b786548fa65b8fe4e6c5feed70da15e1b",
        ("docs/review/packshots/20261215-owner-nine-originals/manifest.json", "picovi-alhavi.webp"): "45d11edc3e0fc01f0014e81e427e3ef822c01738250a957a7835db22f24c2acc",
        ("docs/review/packshots/20261215-owner-nine-originals/manifest.json", "flutizox-250.webp"): "77814c3e976ae8a8b5c754f8b660fde6c4a9ece65bd2775ce1d5690da75518af",
        ("docs/review/packshots/20261215-owner-cetadin-eight-originals/manifest.json", "salbutamol-alborz-120.webp"): "3611c30b2183cf39e454d70c0d9dca6dfce5908bc19a406d20d1e0b7c492f5f8",
        ("docs/review/packshots/20261215-owner-cetadin-eight-originals/manifest.json", "dextromethorphan-120.webp"): "4968e33511e4d30b4814066e252f1cbb3dfa5f6d45c368d59061e3b1ca761ec3",
        ("docs/review/packshots/20261215-owner-cetadin-eight-originals/manifest.json", "loratadine-daroupakhsh-60.webp"): "056de1536c659270e7d69962a204d8aadec4d2a73915f21d04e49f6c26f1e3a8",
        ("docs/review/packshots/20261215-owner-cetadin-eight-originals/manifest.json", "liposic-gel.webp"): "dddaa7ac9ff3570a1edfaa5ba46d0132ec51fecf382f58a59fd617d17f8cf628",
    }
    for mf in sorted((root/"docs/review/packshots").glob("*/manifest.json")):
        entries=read(mf)["entries"]
        if mf.parent.name=="20261221-pediatric-acetaminophen-reconstructions":
            for r in entries:
                require(r.get("origin")=="reference_reconstruction" and r.get("clinicalApproval") is False and r.get("labelTextVerified") is False,"invalid Atlas reconstruction scope")
                for field in ("source","generated","display"):
                    relative=Path(r[field])
                    expected_parent=Path("public/assets/images/products") if field=="display" else mf.parent.relative_to(root)
                    require(relative.parent==expected_parent,"Atlas reconstruction evidence path mismatch")
                    path=root/relative
                    require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==r[field+"Sha256"],"Atlas reconstruction evidence checksum mismatch")
            # Public Atlas pin validation owns display routing, not legacy archive coverage.
            continue
        for r in entries:
            key=r["productKey"]
            require(Path(r["file"]).name==r["file"],"archive path mismatch")
            if key is None:
                pin=(str(mf.relative_to(root)),r["file"])
                require(pin not in seen_unassigned_pins and unassigned_pins.get(pin)==r["sha256"],"unassigned archive not explicitly pinned")
                seen_unassigned_pins.add(pin)
            else:
                require(key in by_key,"archive identity mismatch")
            require(all(r.get(k) is False for k in ("photoApproved","clinicalApproved","labelVerified","runtimeImported")),"archive cannot claim approval")
            path=mf.parent/r["file"]
            require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==r["sha256"],"archive checksum mismatch")
            if key is None:
                unassigned_archives.append(str(path.relative_to(root)))
            else:
                archives[key].append(str(path.relative_to(root)))
    require(seen_unassigned_pins==set(unassigned_pins),"unassigned archive inventory mismatch")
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
        row["publishedVisualAliases"]={m["key"]:aliases[m["key"]] for m in row["members"] if m["key"] in aliases}
        row["activePublishedVisualAliases"]={k:aliases[k] for k in row["activeReviewKeys"] if k in aliases}
        row["activeNeedsSourceAfterPublishedVisuals"]=(row["activeStatus"]=="needs_source" and not (row["activePublishedVisualKeys"] or row["activePublishedVisualAliases"]))
    publication_coverage=dict(registryAssets=len(published),variantAssets=variants,
        canonicalProducts=len(published)-variants,
        coveredUnits=sum(bool(r["publishedVisualKeys"]) for r in rows),
        activeCoveredUnits=sum(bool(r["activePublishedVisualKeys"]) for r in active_rows),
        aliasCoveredProducts=len(aliases),
        effectiveCanonicalProducts=len(published)-variants+len(aliases),
        effectiveCoveredUnits=sum(bool(r["publishedVisualKeys"] or r["publishedVisualAliases"]) for r in rows),
        effectiveActiveCoveredUnits=sum(bool(r["activePublishedVisualKeys"] or r["activePublishedVisualAliases"]) for r in active_rows),
        activeNeedsSourceUnits=sum(r["activeNeedsSourceAfterPublishedVisuals"] for r in active_rows))
    # Gallery references are not exact product publications or clinical approvals.
    family_manifest=read(review/"family-representative-visuals.json")
    require(family_manifest["scope"]=="standalone_gallery_only" and family_manifest["clinicalApprovalGranted"] is False,"invalid family gallery scope")
    representatives={}
    for v in family_manifest["entries"]:
        key=v["productKey"]
        require(key in by_key and key not in representatives and key not in published,"invalid gallery target")
        reviewed_alternate=(key=="family:thymex-irandarouk" and v["sha256"]=="be70447454a1416c8740ab768af1857d504974ff0adfa987e9d43994a7a73e65" and v.get("visualApprovalBasis")=="owner_matrix_reviewed_alternate" and v["ownerVisualApproved"] is False)
        general_only=key in {"family:alltone-folimax-30","family:vitabiotics-feroglobin-plus-liquid-200"}
        require((v.get("displayScope")=="general_reference")==general_only,"invalid general reference scope")
        require(not general_only or v.get("ownerGeneralGalleryAuthorized") is True,"general gallery not authorized")
        general_reviewed=(key=="family:vitabiotics-feroglobin-plus-liquid-200" and v["sha256"]=="e2ac7bf0f2bbe3117240163c6c7dc1c01255a5849fa372b05091efb04d7a0c8f" and v.get("visualApprovalBasis")=="owner_general_gallery_reviewed_reference" and v["ownerVisualApproved"] is False)
        recovered_pins={"family:arta-baby-synbiotic-30":"07332d4fef84baf468aef3ecf57c3f02a98bb5ec12272e27ba11ea248afe24a4","family:asmavit-vitabiotics":"f245184fbd9785d35e6b0caae9d8624da07a1043bf9e45f77dc39e8eec97c416","family:thymex-plus-irandarouk-140":"1e41681a24eaf620b94ad6cbd01157faa6b661b4ff1afe7974f074ea5bc74758","family:fluticomax-nasal-200":"0c769e0744ee62fee1ddaa9c34701fef17591220a1c186218406c3bc7a31a8c3","family:clobiotic-sina-10":"c40370bf7c5f736cb5d5773e96f0111b94ed054ebd9339cf9fd8e4b2b4a76b2f","family:stadin-d-raha-200":"0e1adb64fa1bba858b46ef3ef6922921d709233ecf5e24551ad03cbb981ca988","family:pulmicort-cobel-neb-05":"12bc9b336b117f96ed403def21c2ea8727cf856ababa7863cc0e9430689b2e31","family:mometasone-irandarou-cream-15":"16e7a5a0984bd43a23cdb2bbfe5a9394ac9e245c6318d66ff55e962109c91a55","family:phenolglycerin-hannan-10":"c65950b7b5ce4ca3ba1e71255f51deef1477e5905d801170c5495c4b25ba728b","family:bb-cold-goldaru":"ae6fc68a7cc0fc0b6a2351dea99408f63ca16ce2fa1ff3604c595462dc227826","family:clotrimazole-hydrocortisone-tolid-15":"77f2469a211009d4967d05ca9d93263d5a3813ec96ec654f5c5594d491d326ef"}
        recovered_reviewed=(recovered_pins.get(key)==v["sha256"] and v.get("visualApprovalBasis")=="owner_matrix_recovered_reference" and v["ownerVisualApproved"] is False)
        replacement_pins={"family:alltone-folimax-30":"afb399c407735b6bc5016305953691a0276c7dc4d93bdaacb39c67ef702748fc","family:vitabiotics-feroglobin-plus-liquid-200":"51cfc87aa08415b74c6c82e6faef035b7d75f9ae07e4b8c0cd54ea8c975ea8ba"}
        replacement_reviewed=(general_only and replacement_pins.get(key)==v["sha256"] and v.get("visualApprovalBasis")=="owner_reuse_attested_ai_visual_review" and v["ownerVisualApproved"] is False)
        sourced_pins={"family:thymex-plus-irandarouk-140":"902a18e46c22e76ab75469521040eec03280f20ffa46eac3f8fcc4267c9cc310","family:asmavit-vitabiotics":"c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4"}
        sourced_manifest=read(data/"20261226-issue-698-source-review.json")
        sourced_records={r["key"]:r for r in sourced_manifest["records"]}
        sourced_reviewed=(sourced_pins.get(key)==v["sha256"] and v.get("visualApprovalBasis")=="source_review" and v["ownerVisualApproved"] is False and sourced_records.get(key,{}).get("sourceSha256")==v["sha256"] and sourced_records[key].get("clinicalApprovalGranted") is False and bool(sourced_records[key].get("sourceURL")))
        require(v["clinicalApprovalGranted"] is False and v["labelTextVerified"] is False and (v["ownerVisualApproved"] is True or reviewed_alternate or general_reviewed or recovered_reviewed or replacement_reviewed or sourced_reviewed),"invalid gallery approval")
        path=v["path"]
        require(path.startswith("/assets/images/") and ".." not in path.split("/"),"invalid gallery path")
        asset=root/"public"/path.lstrip("/")
        require(asset.is_file() and hashlib.sha256(asset.read_bytes()).hexdigest()==v["sha256"],"gallery bytes mismatch")
        representatives[key]=v
    # A representative may name additional brands without creating another picture.
    # Count those as gallery-only source coverage, not exact-product publication.
    expected_represented = {source: [target for target, s in FAMILY_GALLERY_ALIAS_PINS.items() if s == source] for source in set(FAMILY_GALLERY_ALIAS_PINS.values())}
    for source, expected in expected_represented.items():
        require(representatives.get(source, {}).get("representedProductKeys") == expected, "unexpected family brand alias pin")
    family_aliases = family_gallery_aliases(representatives, by_key, published)
    require(len(family_aliases) == len(FAMILY_GALLERY_ALIAS_PINS), "family image alias pin missing")
    for row in rows:
        row["activeFamilyRepresentativeAliases"]={k:family_aliases[k] for k in row["activeReviewKeys"] if k in family_aliases}
    for row in rows:
        row["activeFamilyRepresentativeKeys"]=[k for k in row["activeReviewKeys"] if k in representatives and representatives[k].get("displayScope")!="general_reference"]
        row["activeGeneralReferenceKeys"]=[k for k in row["activeReviewKeys"] if k in representatives and representatives[k].get("displayScope")=="general_reference"]
    regional_manifest = read(review / "atlas-regional-photo-references.json")
    require(regional_manifest["scope"] == "regional_photographic_representative_only", "invalid regional gallery scope")
    regional_keys = regional_gallery_keys(regional_manifest["entries"], by_key, root / "public")
    for row in rows:
        row["activeRegionalRepresentativeKeys"] = [k for k in row["activeReviewKeys"] if k in regional_keys]
        row["activePublicRetiredKeys"] = [k for k in row["activeReviewKeys"] if k in PUBLIC_ATLAS_RETIRED_KEYS]
    publication_coverage["regionalRepresentativeActiveUnits"] = sum(bool(r["activeRegionalRepresentativeKeys"]) for r in active_rows)
    publication_coverage["publicRetiredActiveUnits"] = sum(bool(r["activePublicRetiredKeys"]) for r in active_rows)
    publication_coverage["familyRepresentativeProducts"]=sum(v.get("displayScope")!="general_reference" for v in representatives.values())
    publication_coverage["generalReferenceProducts"]=sum(v.get("displayScope")=="general_reference" for v in representatives.values())
    publication_coverage["familyRepresentativeActiveUnits"]=sum(bool(r["activeFamilyRepresentativeKeys"]) for r in active_rows)
    publication_coverage["familyBrandAliasProducts"]=len(family_aliases)
    publication_coverage["combinedGalleryActiveUnits"]=sum(bool(r["activePublishedVisualKeys"] or r["activePublishedVisualAliases"] or r["activeFamilyRepresentativeKeys"] or r["activeFamilyRepresentativeAliases"] or r["activeRegionalRepresentativeKeys"]) for r in active_rows)
    publication_coverage["remainingAfterGalleryReferences"]=len(active_rows)-publication_coverage["combinedGalleryActiveUnits"]
    gallery_source=(root/"src/components/PublicProductPhotos.tsx").read_text(encoding="utf-8")
    verified_special_keys=set()
    for keys, (_, relative) in SPECIAL_GALLERY_REFERENCES.items():
        asset=root/"public/assets/images"/relative
        if asset.is_file() and hashlib.sha256(asset.read_bytes()).hexdigest()==asset.stem and "/assets/images/"+relative in gallery_source:
            verified_special_keys.add(keys)
    residual_counts=Counter()
    for row in rows:
        status=residual_gallery_status(row, verified_special_keys)
        row["residualGalleryStatus"]=status
        if status is not None:
            residual_counts[status]+=1
    require(sum(residual_counts.values())==publication_coverage["remainingAfterGalleryReferences"],"residual gallery count mismatch")
    # The legacy source-acquisition count above intentionally excludes only
    # published package assets. Use this separate count for the gallery queue.
    for row in rows:
        row["activeNeedsSourceAfterGalleryReferences"] = row["residualGalleryStatus"] == "unresolved"
    publication_coverage["activeUnresolvedGalleryUnits"] = sum(
        r["activeNeedsSourceAfterGalleryReferences"] for r in active_rows)
    publication_coverage["activeUnresolvedGalleryKeys"] = sorted(
        k for r in active_rows if r["activeNeedsSourceAfterGalleryReferences"]
        for k in r["activeReviewKeys"])
    publication_coverage["residualGalleryBreakdown"]=dict(residual_counts)
    publication_coverage["residualGalleryGroups"]=[
        dict(status=r["residualGalleryStatus"], keys=r["activeReviewKeys"])
        for r in rows if r["residualGalleryStatus"] is not None
    ]
    active_counts=Counter(r["activeStatus"] for r in active_rows)
    require(sum(active_counts.values())==len(active_rows), "active status count mismatch")
    counts=Counter(r["status"] for r in rows)
    require(sum(len(r["members"]) for r in rows)==len(items),"missing product")
    return dict(schemaVersion=1,publishedVisualCoverage=publication_coverage,ownerScope=dict(source="src/data/clinical-rules/owner-catalog-scope-v71.json",excludedProducts=len(excluded),excludedUnits=len(rows)-len(active_rows),partialUnits=sum(r["ownerScope"]=="partial" for r in rows),activeProducts=len(items)-len(excluded),activeUnits=len(active_rows),activeCounts=dict(active_counts)),mode="source_acquisition_review_only",coverageScope="Registered and locally verified archive assets plus source links only; not total historical private image library coverage. Legacy needs_source does not account for published visuals; use effective coverage and activeNeedsSourceAfterPublishedVisuals (including pinned visual-only aliases) to avoid reacquisition.",privateReportedProducts=len(private_reports),privateReportedUnits=sum(any(p["key"] in private_reports for p in members) for members in groups.values()),privateReportedUnresolvedUnits=sum(r["status"]=="needs_source" and any(p["privateArchiveReports"] for p in r["members"]) for r in rows),catalogProducts=len(items),imageUnits=len(rows),directImageLinks=sum(v is not None for v in sources.values()),approvedRegisteredAssets=len(approved),exactReviewRegisteredAssets=len(exact),archivedProducts=len(archives),unassignedArchivedAssets=len(unassigned_archives),counts=dict(counts),units=sorted(rows,key=lambda r:(r["status"],r["members"][0]["key"])))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=Path)
    args=parser.parse_args()
    result=build()
    if args.out: args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="units"},ensure_ascii=False,indent=2))
