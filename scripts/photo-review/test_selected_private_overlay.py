"""Run with explicitly synthetic files; never transfer real images in CI."""
import importlib.util
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, PngImagePlugin

spec=importlib.util.spec_from_file_location("stage_overlay",Path(__file__).with_name("stage-selected-private-overlay.py"))
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class PrivateOverlayTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base=Path(tmp.name)
        self.root=self.base/"repo"
        self.root.mkdir()
        subprocess.run(["git","init","-q",str(self.root)],check=True)
        for k in ("PIN","CATALOG","SCOPE","COUNT","HELD_COUNT"):
            self.addCleanup(setattr,module,k,getattr(module,k))
        module.COUNT=3
        module.HELD_COUNT=1
        self.flags=dict.fromkeys(module.FLAGS,False)
        self.write(".gitignore","/"+str(module.FOLDER)+"/\n",raw=True)
        items=[dict(key="family:"+k,group="medicine",sourceStatus="market_reference",
            reportedIdentity=dict(active=active,form="synthetic",strength="1"))
            for k,active in (("a","first"),("b","first"),("c","second"),("d","third"),("held","other"))]
        module.CATALOG=self.write("src/data/clinical-rules/unified-product-review.json",{"items":items})
        module.SCOPE=self.write("src/data/clinical-rules/owner-catalog-scope-v71.json",{"excludedKeys":[]})
        self.write("src/data/clinical-rules/catalog-storage-brand-review.json",dict(schemaVersion=1,mode="review_only",identityConflicts=[]))
        for filename,field in (("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-photo-candidates.json","candidates"),("family-reference-photos.json","entries")):
            self.write("src/data/catalog-review/"+filename,{field:[]})
        self.write("src/data/catalog-review/photo-exclusions.json",{"blocked":[]})
        raw=self.picture(200)
        prior=self.root/module.FOLDER.parent/"existing"
        prior.mkdir(parents=True)
        (prior/"old.png").write_bytes(raw)
        self.write(str(module.FOLDER.parent/"existing/manifest.json"),{"entries":[{"productKey":"family:b","file":"old.png","sha256":module.sha(raw)}]})

    def write(self,rel,value,raw=False):
        p=self.root/rel
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(value if raw else json.dumps(value),encoding="utf-8")
        return module.git(self.root,"hash-object",rel)

    def picture(self,n,metadata="fixture"):
        buf=io.BytesIO()
        meta=PngImagePlugin.PngInfo()
        meta.add_text("synthetic",metadata)
        Image.new("RGB",(250,250),(n,0,0)).save(buf,format="PNG",pnginfo=meta)
        return buf.getvalue()

    def archive(self,bad_flag=False,duplicate=False):
        entries=[];files={}
        for i,k in enumerate(("a","c","d")):
            raw=self.picture(0 if duplicate and i==1 else i, str(i))
            digest=module.sha(raw);name=digest+".png"
            entries.append(dict(productKey="family:"+k,file=name,sha256=digest,width=250,height=250,
                origin="historical_visual_match_private",historicalStatus="historical_visual_match",
                sourceArchiveSha256="a"*64,representativeOf=["family:a","family:b"] if k=="a" else ["family:"+k],**self.flags))
            files[name]=raw
        if bad_flag:
            entries[1]["clinicalApproved"]=True
        p=self.base/"fixture.zip"
        with ZipFile(p,"w") as z:
            z.writestr("manifest.json",json.dumps(dict(schemaVersion=1,mode=module.MODE,
                sourceArchiveSha256=module.SOURCE,catalogBlob=module.CATALOG,ownerScopeBlob=module.SCOPE,
                sourceSelected=4,entries=entries,held=[{"productKey":"family:held"}],**self.flags)))
            for name,raw in files.items():
                z.writestr(name,raw)
        module.PIN=module.sha(p.read_bytes())
        return p

    def test_stage_preserves_existing_group_and_never_tracks_new_bytes(self):
        p=self.archive()
        result=module.stage(p,self.root)
        self.assertEqual(result["eligiblePrivateReferences"],2)
        self.assertEqual(result["existingReferencesRetained"],["family:a"])
        self.assertFalse((self.root/module.FOLDER).exists())
        self.assertTrue(module.stage(p,self.root,True)["staged"])
        dest=self.root/module.FOLDER
        m=json.loads((dest/"manifest.json").read_text())
        self.assertEqual(m["installedFromArchiveSha256"],module.PIN)
        self.assertEqual(len(m["entries"]),2)
        self.assertTrue(all(module.sha((dest/r["file"]).read_bytes())==r["sha256"] for r in m["entries"]))
        self.assertEqual(module.git(self.root,"ls-files","--",str(module.FOLDER)),"")
        self.assertFalse((self.root/"public").exists())
        with self.assertRaisesRegex(ValueError,"already exists"):
            module.stage(p,self.root,True)

    def test_flag_rejected(self):
        with self.assertRaisesRegex(ValueError,"unsafe product mapping"):
            module.stage(self.archive(bad_flag=True),self.root,True)

    def test_duplicate_pixels_rejected(self):
        with self.assertRaisesRegex(ValueError,"duplicate decoded image"):
            module.stage(self.archive(duplicate=True),self.root)

    def test_destination_must_be_ignored(self):
        self.write(".gitignore","",raw=True)
        with self.assertRaisesRegex(ValueError,"target not ignored"):
            module.stage(self.archive(),self.root,True)

if __name__=="__main__":
    unittest.main()
