import registry from '../data/clinical-rules/family-care-intake.json';
export const familyCareRegistry=registry;
export const familyCareCategories:Record<string,string>={formula:'شیرخشک',food:'سرلاک و غذای کمکی',cough:'سرفه و سرماخوردگی',medicine:'دارو',supplement:'مکمل',appetite_growth:'محصولات عرضه‌شده برای اشتها و رشد',colic_support:'فرآورده‌های کولیک و نفخ',teething:'محصولات دندان‌درآوردن',oral_care:'بهداشت دهان و دندان',diaper_care:'محافظت پوست ناحیه پوشک',skin_care:'مراقبت پوست کودک',baby_cleanser:'شوینده کودک',sun_care:'ضدآفتاب کودک',special_formula:'شیرخشک‌های تخصصی — صرفاً شناسایی',special_nutrition:'غذاهای ویژه پزشکی — صرفاً شناسایی'};
// Scale all accepted decimals to the same precision so rounding cannot change a boundary.
function printedNumber(input: string): bigint | null {
 const decimal = input.trim().replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
  .replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace('٫', '.');
 if (decimal.length > 24 || !/^-?\d+(?:\.\d+)?$/.test(decimal)) return null;
 const [integer, fraction = ''] = decimal.split('.');
 return BigInt(integer + fraction.padEnd(24, '0'));
}

export function comparePrintedLabRange(value: string, low: string, high: string, unit: string, confirmed: boolean, rangeUnit = unit): 'below' | 'within' | 'above' | null {
 if (!confirmed || !unit.trim() || unit.length > 40 || rangeUnit.length > 40 || rangeUnit.trim() !== unit.trim()) return null;
 const v = printedNumber(value), l = printedNumber(low), h = printedNumber(high);
 if (v === null || l === null || h === null || l >= h) return null;
 return v < l ? 'below' : v > h ? 'above' : 'within';
}
export const labRangeLabel={below:'کمتر از حد پایین چاپ‌شده',within:'در محدوده عددی چاپ‌شده',above:'بیشتر از حد بالای چاپ‌شده'} as const;

// Source links are evidence pointers, not approval. Keep cross-source and duplicate
// decisions explicit; a brand name is not a unique identifier.
const marketText=(s:string)=>s.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[\u200c\u200d]/g,' ').toLowerCase().replace(/\s+/g,' ').trim();
export const familyDrugGroups:Record<string,string>={analgesic:'تب و درد',antihistamine:'آنتی‌هیستامین',antibiotic:'آنتی‌بیوتیک',gastrointestinal:'گوارش',oral_antifungal:'ضدقارچ خوراکی',nasal:'فرآورده‌های بینی',respiratory:'فرآورده‌های تنفسی — صرفاً شناسایی',ophthalmic:'فرآورده‌های چشمی',otic:'فرآورده‌های گوشی',dermatologic:'داروهای موضعی پوست — صرفاً شناسایی',antiparasitic:'ضدانگل — صرفاً شناسایی',antiviral:'ضدویروس — صرفاً شناسایی'};
export function filterFamilyMarket(query:string,category:string,photo:string,drugGroup='all'){
 const q=marketText(query);
 return registry.products.filter(p=>(category==='all'||category===p.category)&&(drugGroup==='all'||drugGroup===p.drugGroup)&&(photo==='all'||(photo==='linked'&&p.photoReference!==null)||(photo==='missing'&&p.photoReference===null))&&(!q||marketText(p.name+' '+p.brand+' '+p.id).includes(q)));
}
export function familyMarketRegistryValid(input:unknown):boolean{
 if(!input||typeof input!=='object')return false;
 const d=input as typeof registry;
 if(d.schemaVersion!==1||d.mode!=='review_only'||!Array.isArray(d.products)||!d.products.length)return false;
 const ids=new Set<string>(); const photoUrls=new Set<string>();
 const https=(v:unknown)=>{if(typeof v!=='string')return false;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname;}catch{return false;}};
 for(const p of d.products){
  if(!p||typeof p.id!=='string'||!(/^[a-z0-9][a-z0-9-]*$/).test(p.id)||ids.has(p.id)||!Object.hasOwn(familyCareCategories,p.category)||typeof p.name!=='string'||!p.name.trim()||typeof p.brand!=='string'||!p.brand.trim()||!https(p.source))return false;
  if(p.category==='medicine'?(typeof p.drugGroup!=='string'||!Object.hasOwn(familyDrugGroups,p.drugGroup)):p.drugGroup!==null)return false;
  if(p.status!=='RETAIL_OR_DIRECTORY_REFERENCE_ONLY'||p.irc!==null||p.verifiedLabel!==null||p.clinicalApproval!==null||p.photoApproval!==null||p.stock!=='unknown')return false;
  const x=p.photoReference;
  if(x!==null){if(!x||!https(x.page)||!https(x.image)||!['manufacturer','retailer','regulatory_attachment_reference'].includes(x.type)||typeof x.note!=='string'||!x.note.trim()||photoUrls.has(x.image))return false;photoUrls.add(x.image);}
  ids.add(p.id);
 }
 return true;
}

// These are manufacturer statements about one commercial product. Only the review desk consumes them.
export function manufacturerEvidenceFor(productKey: string) {
 const row = registry.products.find(p => 'family:' + p.id === productKey);
 const evidence = row?.manufacturerEvidence;
 if (!evidence || evidence.status !== 'NEEDS_CLINICAL_REVIEW' || row?.verifiedLabel !== null ||
     row.clinicalApproval !== null || !evidence.source.startsWith('https://')) return null;
 return evidence;
}
