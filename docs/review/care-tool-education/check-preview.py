import pathlib,re
from html.parser import HTMLParser
root=pathlib.Path(__file__).resolve().parent
html=(root/'index.html').read_text(encoding='utf-8')
class CardParser(HTMLParser):
 def __init__(self):
  super().__init__()
  self.ids=[]
  self.sections=0
  self.svgs=0
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  if tag=='details':
   assert d.get('name')=='tool-lanes'
   self.ids.append(d.get('id'))
  if tag=='svg':
   assert d.get('aria-hidden')=='true'
   self.svgs+=1
  if tag=='section' and d.get('class')=='hold':self.sections+=1
  assert tag not in {'script','iframe','form','input','img','audio','video'}
p=CardParser()
p.feed(html)
assert p.ids==['syringe','dropper','cup','spacer','equipment','suspension','thermometer']
assert p.svgs==7 and p.sections==7
assert 'lang="fa" dir="rtl"' in html
assert 'content="noindex,nofollow"' in html
assert 'نه راهنمای مصرف خانواده' in html
assert 'این نسخه دوز، تبدیل واحد، مقدار آب، ترتیب پاف یا آستانهٔ تب ارائه نمی‌کند' in html
assert not re.search(r'\d+\s*(?:mg|mL|میلی‌لیتر|پاف|قطره)',html)
print('7 independent review disclosures and 7 symbolic drawings; no executable input, patient fields or dose amounts.')
