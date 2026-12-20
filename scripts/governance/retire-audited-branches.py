#!/usr/bin/env python3
"""Manual, fail-closed retirement of audited MANO branches. Never runs on push."""
import argparse
import json
import os
import pathlib
import re
import subprocess
import tempfile
from urllib.parse import quote

REPO = "mhmpharmacy-tech/Mano"
MANIFEST = "docs/governance/rg015-retirement-candidates.json"
SHA = re.compile(r"^[0-9a-f]{40}$")
PREFIXES = ("fix/", "feature/", "feat/", "review/", "test/", "ux/", "audit/", "codex/", "design/", "docs/", "mano/", "qa/")
ACTIVE_STATES = ("queued", "in_progress", "requested", "waiting", "pending")


def run(*args, ok=(0,)):
    p = subprocess.run(args, text=True, encoding="utf-8", stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode not in ok:
        # Avoid printing potentially sensitive remote URLs or server response bodies.
        raise RuntimeError(f"{args[0]} {args[1]} failed ({p.returncode}); stopped")
    return p.stdout, p.returncode


def git(*args, ok=(0,)):
    return run("git", *args, ok=ok)


def api(path, paginated=False):
    opts = ("--paginate", "--slurp") if paginated else ()
    raw, _ = run("gh", "api", *opts, path)
    result = json.loads(raw)
    if not paginated:
        return result
    if not isinstance(result, list):
        raise RuntimeError("Unexpected paginated API response")
    return result


def pages(path, key=None):
    result = []
    for page in api(path, paginated=True):
        items = page if key is None else page[key]
        if not isinstance(items, list):
            raise RuntimeError("Incomplete API inventory")
        result.extend(items)
    return result


def load_manifest():
    data = json.loads(pathlib.Path(MANIFEST).read_text(encoding="utf-8"))
    if data["repository"] != REPO or data["ledger"] != 650 or data["schemaVersion"] != 1:
        raise RuntimeError("Wrong repository or manifest")
    rows = data["candidates"]
    if len(rows) != 290 or len({x["branch"] for x in rows}) != len(rows):
        raise RuntimeError("Unexpected audited candidate count")
    for row in rows:
        b = row["branch"]
        if not b.startswith(PREFIXES) or not SHA.fullmatch(row["sha"]) or row["kind"] not in ("ancestor", "equivalent"):
            raise RuntimeError("Invalid candidate")
        git("check-ref-format", "refs/heads/" + b)
    return rows


def protected_inventory():
    return {x["name"]: x["protected"] for x in pages(f"repos/{REPO}/branches?per_page=100")}


def active_refs():
    refs = set()
    for p in pages(f"repos/{REPO}/pulls?state=open&per_page=100"):
        for end in ("base", "head"):
            refs.update((p[end]["ref"], p[end]["sha"]))
    for d in pages(f"repos/{REPO}/deployments?per_page=100"):
        refs.update((d.get("ref"), d.get("sha")))
    for r in pages(f"repos/{REPO}/releases?per_page=100"):
        refs.update((r.get("target_commitish"), r.get("tag_name")))
    for state in ACTIVE_STATES:
        for r in pages(f"repos/{REPO}/actions/runs?status={state}&per_page=100", "workflow_runs"):
            refs.update((r.get("head_branch"), r.get("head_sha")))
    tags, _ = git("ls-remote", "--tags", "origin")
    for line in tags.splitlines():
        sha, ref = line.split("\t", 1)
        refs.add(sha)
        refs.add(ref.removeprefix("refs/tags/"))
    return refs


def remote_sha(branch):
    out, _ = git("ls-remote", "--heads", "origin", "refs/heads/" + branch)
    rows = out.splitlines()
    if not rows:
        return None
    if len(rows) != 1:
        raise RuntimeError("Ambiguous remote ref")
    sha, ref = rows[0].split("\t", 1)
    if ref != "refs/heads/" + branch or not SHA.fullmatch(sha):
        raise RuntimeError("Unexpected remote ref")
    return sha


def is_ancestor(tip, main):
    return git("merge-base", "--is-ancestor", tip, main, ok=(0, 1))[1] == 0


def exact_net_content(tip, main):
    bases, _ = git("merge-base", "--all", tip, main)
    if len(bases.splitlines()) != 1:
        return False
    base = bases.strip()
    changed, _ = git("diff", "--no-renames", "--name-only", "-z", base, tip)
    paths = [p for p in changed.split("\0") if p]
    if not paths:
        return True
    # Literal pathspecs, including files deleted on the candidate branch.
    args = [":(literal)" + p for p in paths]
    return git("diff", "--quiet", "--no-ext-diff", "--no-renames", tip, main, "--", *args, ok=(0, 1))[1] == 0


def references_in_main(rows, main):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8") as patterns:
        patterns.write("\n".join(r["branch"] for r in rows) + "\n")
        patterns.flush()
        matches, _ = git("grep", "-I", "-F", "-f", patterns.name, main, "--", ".", ":(exclude)" + MANIFEST, ok=(0, 1))
    # Do not print matched content. Substring matching is intentionally conservative.
    return {r["branch"] for r in rows if r["branch"] in matches}


def eligibility(row, main, protection, active, references, include_equivalent):
    b, sha = row["branch"], row["sha"]
    if b not in protection:
        return "absent"
    if protection[b] is not False:
        return "protected"
    if b in active or sha in active or "refs/heads/" + b in active:
        return "active-pr-release-deployment-workflow-or-tag"
    if b in references:
        return "referenced-in-main"
    local, status = git("rev-parse", "--verify", "refs/remotes/origin/" + b, ok=(0, 128))
    if status != 0 or local.strip() != sha:
        return "tip-changed-or-missing"
    if is_ancestor(sha, main):
        return "eligible-ancestor"
    if row["kind"] != "equivalent":
        return "no-longer-ancestor"
    if not exact_net_content(sha, main):
        return "content-changed"
    return "eligible-equivalent" if include_equivalent else "equivalent-awaiting-backup"


def build_plan(rows, include_equivalent):
    origin, _ = git("remote", "get-url", "--push", "origin")
    allowed = {"https://github.com/" + REPO, "https://github.com/" + REPO + ".git", "git@github.com:" + REPO + ".git", "ssh://git@github.com/" + REPO + ".git"}
    if origin.strip().lower() not in {u.lower() for u in allowed}:
        raise RuntimeError("Unexpected origin push destination")
    repo = api(f"repos/{REPO}")
    if repo["full_name"].lower() != REPO.lower() or repo["default_branch"] != "main":
        raise RuntimeError("Repository/default branch mismatch")
    git("fetch", "--prune", "origin", "+refs/heads/*:refs/remotes/origin/*")
    main = remote_sha("main")
    if not main or git("rev-parse", "refs/remotes/origin/main")[0].strip() != main:
        raise RuntimeError("Main moved during preflight")
    protection = protected_inventory()
    active = active_refs()
    references = references_in_main(rows, main)
    results = [dict(row, decision=eligibility(row, main, protection, active, references, include_equivalent)) for row in rows]
    return {"repository": REPO, "main": main, "rows": results}


def write_plan(plan, path):
    pathlib.Path(path).write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
    counts = {}
    for r in plan["rows"]:
        counts[r["decision"]] = counts.get(r["decision"], 0) + 1
    print(json.dumps(counts, sort_keys=True))


def create_backup(plan, path):
    # Full bundle, not a thin bundle: recover unique commit history without prerequisites.
    refs = ["refs/remotes/origin/" + r["branch"] for r in plan["rows"] if r["decision"] in ("eligible-equivalent", "equivalent-awaiting-backup")]
    if refs:
        git("bundle", "create", path, *refs)
        git("bundle", "verify", path)
        heads, _ = git("bundle", "list-heads", path)
        saved = {ref: sha for sha, ref in (line.split(" ", 1) for line in heads.splitlines())}
        for r in plan["rows"]:
            if r["decision"] in ("eligible-equivalent", "equivalent-awaiting-backup"):
                if saved.get("refs/remotes/origin/" + r["branch"]) != r["sha"]:
                    raise RuntimeError("Bundle tip mismatch")
        print("Verified full recovery bundle for equivalent branches")


def apply_plan(plan, max_deletions):
    main = plan["main"]
    results = []
    candidates = [r for r in plan["rows"] if r["decision"].startswith("eligible-")]
    # Recheck dependencies immediately before every removal; exact SHA lease protects the target ref.
    for row in candidates[:max_deletions]:
        active = active_refs()
        b, sha = row["branch"], row["sha"]
        if remote_sha("main") != main:
            raise RuntimeError("Main changed; stop and rerun preflight")
        if b in active or sha in active or "refs/heads/" + b in active:
            results.append(dict(row, result="skipped-new-dependency"))
            continue
        branch = api(f"repos/{REPO}/branches/{quote(b, safe='')}")
        if branch["protected"] is not False or branch["commit"]["sha"] != sha or remote_sha(b) != sha:
            results.append(dict(row, result="skipped-changed-or-protected"))
            continue
        # Normal GitHub authentication and rules still apply; no unconditional force push.
        git("push", f"--force-with-lease=refs/heads/{b}:{sha}", "origin", ":refs/heads/" + b)
        if remote_sha(b) is not None:
            raise RuntimeError("Deletion not independently verified")
        results.append(dict(row, result="deleted-and-verified"))
        pathlib.Path("retirement-execution.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
        print("Deleted and verified:", b)
    pathlib.Path("retirement-execution.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--apply", action="store_true")
    p.add_argument("--plan-only", action="store_true", help="Read-only dependency and eligibility preview, without creating a bundle")
    p.add_argument("--external-dependencies-verified", action="store_true")
    p.add_argument("--include-equivalent", action="store_true")
    p.add_argument("--equivalent-backup-confirmed", action="store_true")
    p.add_argument("--max-deletions", type=int, default=25)
    args = p.parse_args()
    if not 1 <= args.max_deletions <= 290:
        p.error("max-deletions must be 1..290")
    if args.apply and args.plan_only:
        p.error("plan-only cannot mutate refs")
    if args.apply and not args.external_dependencies_verified:
        p.error("Verify external automation/deployment dependencies before applying")
    if args.apply and args.include_equivalent and not args.equivalent_backup_confirmed:
        p.error("Download and permanently preserve the verified preview bundle before retiring equivalent branches")
    if os.environ.get("GITHUB_REPOSITORY", REPO).lower() != REPO.lower():
        p.error("Wrong repository")
    rows = load_manifest()
    plan = build_plan(rows, args.include_equivalent)
    write_plan(plan, "retirement-plan.json")
    if not args.plan_only:
        create_backup(plan, "retirement-equivalent-history.bundle")
    if args.apply:
        apply_plan(plan, args.max_deletions)
    else:
        print("PREVIEW ONLY: no remote refs changed")


if __name__ == "__main__":
    main()
