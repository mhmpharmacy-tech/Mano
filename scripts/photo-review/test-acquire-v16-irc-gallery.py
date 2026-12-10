import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("gallery",Path(__file__).with_name("acquire-v16-irc-gallery.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
a="https://irc.fda.gov.ir/AttachmentApi/LoadAttachment?id=96e11ece-4bcf-411c-8159-1018265c51ca"
b="https://irc.fda.gov.ir/AttachmentApi/LoadAttachment?id=f4327e89-956f-4c8e-bd70-6067b307b24c"
c="https://irc.fda.gov.ir/AttachmentApi/LoadAttachment?id=928240e2-5f17-4895-a25e-f8c35882a774"
class GalleryTests(unittest.TestCase):
    def test_only_package_gallery(self):
        html=f'<img src="{a}"><h2>گالری تصاویر دارو</h2><h3>شکل ظاهری</h3><img src="{a}"><h3>بسته‌بندی</h3><a href="{b}"><img data-src="{b}"></a><h2>دیدگاه‌ها</h2><img src="{c}">'
        self.assertEqual(m.package_links(html),[b])
    def test_requires_closed_gallery(self):
        self.assertEqual(m.package_links(f'<h2>گالری تصاویر دارو</h2><h3>بسته بندی</h3><img src="{a}">'),[])
    def test_rejects_wrong_endpoint_or_scheme(self):
        html=f'<h2>گالری تصاویر دارو</h2><h3>بسته بندی</h3><img src="{a}&other=1"><img src="{a.replace("https:","http:")}"><img src="{a.replace("irc.fda.gov.ir","example.org")}"><h2>دیدگاه‌ها</h2>'
        self.assertEqual(m.package_links(html),[])
    def test_no_script_marker(self):
        html=f'<script>گالری تصاویر دارو</script><h3>بسته بندی</h3><img src="{a}"><h2>دیدگاه‌ها</h2>'
        self.assertEqual(m.package_links(html),[])
if __name__=="__main__":unittest.main()
