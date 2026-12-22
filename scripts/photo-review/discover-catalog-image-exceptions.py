"""Discover the six groups omitted by the original host allowlist, without altering batch order."""
import importlib.util,json,sys
from pathlib import Path
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("discover",Path(__file__).with_name("discover-catalog-image-links.py"))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
KEYS={"base:freshmorning-lipoferrous","base:parsilact-kidiflora","family:majan-grains-date","family:majan-wheat-honey-135","family:majan-wheat-135","family:bebelac-premature-400"}
d.HOSTS.update({"witalife.com","nariix.com","www.parsilact.com","www.highshop.ir","lifepulsepharma.com","www.daromaroo.com","khayyampharmacy.com"})
queue=json.loads(Path(sys.argv[1]).read_text())
queue["units"]=[u for u in queue["units"] if u["status"]=="needs_source" and any(p["key"] in KEYS for p in u["members"])]
assert len(queue["units"])==6
report=d.run(queue,6)
report["excludedNonProductPages"]=[{"key":"base:mustela-vitamin-barrier-123","reason":"category page is not exact product evidence"},{"key":"family:alfamino-400-recall-review","reason":"recall news is not product image evidence; keep recall safety restriction"}]
Path(sys.argv[2]).write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({k:v for k,v in report.items() if k!="rows"},ensure_ascii=False,indent=2))
