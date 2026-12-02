import manifest from '../data/clinical-rules/cough-review.json';
export const COUGH_UNKNOWN_FA = 'ماده دقیق در رجیستر یافت نشد؛ ایمنی و مناسب‌بودن مصرف نامعلوم است.';
const norm=(s:string)=>s.trim().toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ');
const expected=["dextromethorphan","guaifenesin","codeine","hydrocodone","diphenhydramine","pseudoephedrine","ambroxol","bromhexine","hedera helix","pelargonium sidoides","honey"];
export function coughReviewData(raw:unknown=manifest){
  if(!raw||typeof raw!=='object') return null;
  const d=raw as typeof manifest;
  if(d.schemaVersion!==1||d.mode!=='REVIEW_ONLY'||typeof d.revision!=='string'||!d.revision||!Array.isArray(d.reviewers)||d.reviewers.length!==0||d.frozenEvidenceHash!==null||!Array.isArray(d.sources)||!Array.isArray(d.entries)||!Array.isArray(d.limitationsFa)||d.limitationsFa.length<4||!d.limitationsFa.every(x=>typeof x==='string'&&!!x.trim()))return null;
  if(!d.sources.every(s=>s&&typeof s.id==='string'&&typeof s.title==='string'&&typeof s.locator==='string'&&typeof s.url==='string'&&s.url.startsWith('https://')))return null;
  const ids=new Set(d.sources.map(s=>s.id));
  if(ids.size!==d.sources.length||d.entries.length!==expected.length||!d.entries.every(e=>e&&expected.includes(e.ingredient)&&typeof e.fa==='string'&&!!e.fa.trim()&&['CHEMICAL','HERBAL','FOOD'].includes(e.group)&&e.status==='NEEDS_CLINICAL_REVIEW'&&[e.roleFa,e.ageEvidenceFa,e.warningFa].every(s=>typeof s==='string'&&!!s.trim())&&Array.isArray(e.sourceIds)&&e.sourceIds.length>0&&e.sourceIds.every(id=>ids.has(id)))||new Set(d.entries.map(e=>e.ingredient)).size!==expected.length)return null;
  return d;
}
export function findCoughReviewIngredient(query:string,raw:unknown=manifest){const d=coughReviewData(raw);const q=norm(query);return q&&d?d.entries.find(e=>norm(e.ingredient)===q||norm(e.fa)===q)??null:null;}
