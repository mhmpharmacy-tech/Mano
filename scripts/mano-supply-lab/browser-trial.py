from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); results=[]
 for width in [360,1280]:
  for group in 'ABC':
   page=b.new_page(viewport={'width':width,'height':900},accept_downloads=True);errors=[];requests=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r: requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
   page.set_content(Path('MANO-Supply-Human-Trial.html').read_text());page.fill('#participant','T01');page.select_option('#group',group);page.click('#begin')
   for i in range(12):
    assert not page.locator('#work').is_visible();assert page.locator('#products').inner_text()=='';page.click('#start');assert page.locator('#products .col').count()==2;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');
    if page.locator('#stage').inner_text().endswith('07'): assert '3600.001' in page.locator('#stock').inner_text()
    if page.locator('#log').is_visible():
     page.select_option('#reason','other-unresolved');page.click('#save');page.click('#save');assert 'تکراری' in page.locator('#logMessage').inner_text()
    page.click('#endTask');page.select_option('#count','1');page.check('#confirmed');page.click('#finish')
   with page.expect_download() as d:page.click('#export')
   data=json.load(open(d.value.path()));assert len(data['observations'])==12 and len({x['caseId'] for x in data['observations']})==12;assert all(sum(x['mode']==m for x in data['observations'])==4 for m in ['manual','simple','assisted']);assert not errors and not requests;results.append({'width':width,'group':group,'cases':12,'network':0,'errors':0});page.close()
 page=b.new_page();page.set_content(Path('MANO-Supply-Human-Trial.html').read_text());page.fill('#participant','T01');page.click('#begin');page.click('#start');page.click('#endTask');page.check('#unsafe');page.click('#finish');assert 'توقف' in page.locator('#summaryTitle').inner_text();b.close()
Path('browser-trial-results.json').write_text(json.dumps({'sessions':results,'safetyStop':'pass','humanObservations':0},indent=2));print('72 browser flows and safety stop passed; 0 human observations')
