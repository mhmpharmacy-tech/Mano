// Offline evidence workbench. Never import into family runtime or publish generated output.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir='docs/review/clinical-intelligence-20261217/';
const names=['formula-evidence-batch-01.json','supplement-evidence-batch-02.json','supplement-evidence-batch-02-completion.json','medicine-evidence-batch-03.json','medicine-evidence-batch-03-completion.json','remaining-evidence-batch-04.json'];
const fail=msg=>{throw new Error(msg)};
const safeUrl=raw=>{try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname}catch{return false}};
const arr=(x,msg)=>Array.isArray(x)?x:fail(msg);
const isText=x=>typeof x==='string'&&x.trim().length>0;
const asText=x=>typeof x==='string'?x:'';
export function buildReviewPackets(catalog,scope,batches){
 if(batches.length!==6)fail('expected six review batches');
 const excluded=new Set(arr(scope.excludedKeys,'bad scope'));
 const items=arr(catalog.items,'bad catalog');
 const allKeys=new Set(items.map(p=>p.key));
 if(allKeys.size!==items.length||[...excluded].some(k=>!allKeys.has(k)))fail('invalid catalog scope');
 const active=new Map(items.filter(p=>!excluded.has(p.key)).map(p=>[p.key,p]));
 const packets=new Map();
 for(const [index,b] of batches.entries()){
  if(b.mode!=='internal_review_only_nonruntime'||b.schemaVersion!==1)fail('bad review mode');
  const reg=b.sourceRegister;
  if(!reg||typeof reg!=='object'||!Object.values(reg).every(s=>safeUrl(s.url)))fail('invalid source registry');
  const classes=b.claimClasses??b.claimRegister??{};
  for(const row of arr(b.rows,'bad batch rows')){
   if(!allKeys.has(row.key))fail('inactive key: '+row.key);
   if(row.labelVerified!==false||row.clinicalApproved!==false||row.publishAllowed!==false||('doseCalculationEligible' in row&&row.doseCalculationEligible!==false))fail('unsafe review flags: '+row.key);
   // Frozen review batches may contain owner-excluded records. Never emit them.
   if(excluded.has(row.key))continue;
   const ids=arr(row.claimClassIds??row.claimIds??[],'bad claim ids');
   const claims=ids.map(id=>{const c=classes[id];if(!c)fail('missing claim: '+id);return {id,text:asText(c.claimFa??c.benefit),limit:asText(c.limitsFa??c.limit),faq:c.faq??[],verify:asText(c.verify),sourceIds:arr(c.sourceIds??c.refs,'bad claim sources')}});
   if(!ids.length&&index!==3)claims.push({id:'product-review-draft',text:asText(row.claimFa??row.benefitDraftFa??row.benefitFa),limit:asText(row.limitationsFa??row.limitFa),faq:row.faqDraftFa??row.faqFa??[],verify:asText(row.localVerificationRequiredFa??row.holdFa),sourceIds:arr(row.sourceIds??[],'bad row sources')});
   const sourceIds=[...new Set([...arr(row.sourceIds??[],'bad sources'),...claims.flatMap(c=>c.sourceIds)])];
   if(sourceIds.some(id=>!Object.hasOwn(reg,id)))fail('unresolved source: '+row.key);
   if(claims.some(c=>!isText(c.text)||!c.sourceIds.length))fail('empty claim: '+row.key);
   if(excluded.has(row.key))continue; // Retain historical evidence outside active review packets.
   const product=active.get(row.key);
   if(!packets.has(row.key))packets.set(row.key,{key:row.key,name:product.name,group:product.group,identity:product.reportedIdentity??null,claims:[],notes:[],sources:[],reviewOnly:true});
   else if(index!==4||packets.get(row.key).claims.length)fail('unexpected duplicate: '+row.key);
   const p=packets.get(row.key);
   p.claims.push(...claims);
   p.notes.push(...[...(row.productSpecificHoldsFa??[]),...(row.productSpecificNotesFa??[]),row.productSpecificNoteFa].filter(isText));
   p.sources.push(...sourceIds.map(id=>({id,url:reg[id].url,access:asText(reg[id].access??reg[id].accessAndSection),section:asText(reg[id].section)})));
  }
 }
 if(packets.size!==active.size||[...active.keys()].some(k=>!packets.has(k)))fail('catalog coverage mismatch');
 for(const p of packets.values()){
  if(!p.claims.length||!p.sources.length)fail('empty packet: '+p.key);
  p.sources=[...new Map(p.sources.map(s=>[s.url,s])).values()];
 }
 return [...packets.values()];
}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function renderWorkbench(packets){
 const groupOptions=[...new Set(packets.map(p=>p.group))].sort().map(g=>'<option>'+esc(g)+'</option>').join('');
 const cards=packets.map(p=>'<article data-group="'+esc(p.group)+'" data-key="'+esc(p.key)+'"><details><summary>'+esc(p.name)+' <small dir="ltr">'+esc(p.key)+'</small></summary><p class="hold">پیش‌نویس بررسی؛ نه تأیید بالینی، نه توصیه مصرف</p><p>هویت گزارش‌شده: '+esc(p.identity?.active??'نامشخص')+' · '+esc(p.identity?.strength??'غلظت تأیید نشده')+'</p>'+p.claims.map(c=>'<section><h3>'+esc(c.text)+'</h3><p>'+esc(c.limit)+'</p><p>'+esc(c.verify)+'</p>'+(Array.isArray(c.faq)?c.faq.map(q=>'<p>'+esc(Array.isArray(q)?q.join(' — '):q)+'</p>').join(''):'<p>'+esc(c.faq)+'</p>')+'</section>').join('')+p.notes.map(n=>'<p class="hold">'+esc(n)+'</p>').join('')+'<h3>منابع و وضعیت دسترسی</h3>'+p.sources.map(s=>'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">'+esc(s.url)+'</a><small>'+esc(s.access)+' · '+esc(s.section)+'</small></p>').join('')+'<p>مرحله بعد: تطبیق برچسب ایران، بازبینی ادعا، ثبت نظر داروساز. این صفحه هیچ تأییدی ثبت نمی‌کند.</p></details></article>').join('');
 return '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>MANO Clinical Review Workbench</title><style>body{font:16px/1.8 system-ui,sans-serif;background:#faf9f4;color:#203b33;margin:auto;max-width:900px;padding:20px}header{border-bottom:2px solid #b4c5b5}input,select{font:inherit;padding:8px;border:1px solid #a4b4a9;border-radius:8px;max-width:100%}article{background:white;border:1px solid #d4ddd5;border-radius:12px;padding:12px;margin:9px 0}summary{cursor:pointer;font-weight:bold}small{display:block;color:#53645b;font-weight:normal;overflow-wrap:anywhere}a{overflow-wrap:anywhere;color:#12634e}.hold{background:#fff3d9;padding:8px;border-radius:8px}h3{font-size:1rem}section{border-top:1px solid #ddd;padding-top:8px} [hidden]{display:none!important}</style><header><h1>MANO | میز بازبینی علمی</h1><p class="hold">فقط محیط آفلاین بازبینی علمی؛ هیچ پرونده بیمار یا داده تأیید بالینی دریافت نمی‌شود. انتشار عمومی ممنوع.</p><p>تعداد پرونده‌ها: '+packets.length+'</p><label>جست‌وجو <input id="q" type="search" placeholder="نام، شناسه، ادعا"></label> <label>گروه <select id="g"><option value="">همه</option>'+groupOptions+'</select></label><p id="count" aria-live="polite"></p></header><main>'+cards+'</main><script>const q=document.querySelector("#q"),g=document.querySelector("#g"),count=document.querySelector("#count"),cards=[...document.querySelectorAll("article")];const norm=x=>x.normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").toLowerCase();function filter(){let n=0;for(const a of cards){a.hidden=!(norm(a.textContent).includes(norm(q.value.trim()))&&(!g.value||a.dataset.group===g.value));if(!a.hidden)n++}count.textContent=n+" پرونده"}q.addEventListener("input",filter);g.addEventListener("change",filter);filter();</script></html>';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const read=p=>JSON.parse(readFileSync(resolve(p),'utf8'));
 const out=process.argv[2];
 if(!out||!out.endsWith('.html')||!resolve(out).startsWith(resolve(dir)+'/'))fail('output must be an HTML file under the internal review directory');
 const packets=buildReviewPackets(read('src/data/clinical-rules/unified-product-review.json'),read('src/data/clinical-rules/owner-catalog-scope-v71.json'),names.map(n=>read(dir+n)));
 writeFileSync(out,renderWorkbench(packets),{flag:'wx'});
 console.log('Generated '+packets.length+' review-only packets');
}
