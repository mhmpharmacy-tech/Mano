'use strict';
// MIC-20261216-02: isolated synthetic adapter. Never call from a live account.
const {compare}=require('./engine.cjs');
const text=v=>typeof v==='string'&&v.trim().length>0;
const synthetic=v=>typeof v==='string'&&/^SYN-[A-Z0-9-]+$/.test(v);
const fields=['ingredient','form','route'];
function blocked(code){return {status:'blocked',flags:[{code,row:''}],rows:[]};}
function adaptAndCompare(input){
  if(!input || input.synthetic!==true) return blocked('synthetic-only');
  const {row,report,annotations,selectedChildId}=input;
  if(!row||!report||!synthetic(row.id)||!synthetic(row.childId)||!synthetic(selectedChildId)||!synthetic(report.childId)||!synthetic(report.caseId)) return blocked('invalid-context');
  if(row.childId!==selectedChildId||report.childId!==row.childId) return blocked('wrong-child');
  if(report.caseId!==row.id) return blocked('wrong-case');
  if(row.withdrawn!==false||row.recall!==null||!row.card) return blocked('card-not-current');
  const card=row.card;
  if(!text(card.issuedAt)||report.issuedAt!==card.issuedAt) return blocked('stale-card');
  const items=Object.hasOwn(card,'items')?card.items:[card];
  if(!Array.isArray(items)||!items.length||items.length>8||!items.every(i=>i&&['medicine','strength','instructions','followUp'].every(k=>text(i[k]))))return blocked('invalid-card');
  if(!Array.isArray(annotations)||!Array.isArray(report.home)||report.home.length>30) return blocked('invalid-report');
  if(annotations.length!==items.length||annotations.some((a,i)=>!a||a.index!==i||a.medicine!==items[i].medicine||a.strength!==items[i].strength)) return blocked('annotation-mismatch');
  const ids=new Set();const validStatus=new Set(['taking','unknown','stopped','not-started']);
  for(const h of report.home){
    if(!h||!synthetic(h.id)||ids.has(h.id)||!validStatus.has(h.status)||typeof h.labelChecked!=='boolean'||!['ingredient','form','strength','route'].every(k=>typeof h[k]==='string')||!(h.link===null||(Number.isInteger(h.link)&&h.link>=0&&h.link<items.length)))return blocked('invalid-report');
    ids.add(h.id);
  }
  // Do not infer ingredient/form/route from medicine text or representative packaging.
  // The annotation is separately supplied, explicitly reviewed synthetic metadata.
  const rows=items.map((item,i)=>{
    const a=annotations[i];const approved=a.reviewed===true;
    return {id:'P'+(i+1),medicine:item.medicine,strength:item.strength,instructions:item.instructions,followUp:item.followUp,
      ...Object.fromEntries(fields.map(k=>[k,approved&&typeof a[k]==='string'?a[k]:''])),
      delivered:a.deliveredReviewed===true&&a.delivered&&['ingredient','form','strength','route'].every(k=>typeof a.delivered[k]==='string')?{...a.delivered}:null};
  });
  const home=report.home.map(h=>({...h,link:h.link===null?null:'P'+(h.link+1)}));
  const flags=compare({child:row.childId,reportChild:report.childId,cardState:'current',card:rows,home});
  // Missing annotation or handover evidence must remain visible even without a linked report.
  for(const p of rows){
    for(const code of [fields.every(k=>text(p[k]))?null:'identity-unverified',p.delivered?null:'delivery-unknown'].filter(Boolean)){
      if(!flags.some(f=>f.code===code&&f.row===p.id))flags.push({code,row:p.id});
    }
  }
  return {status:'review-only',flags,rows:rows.map(({id,medicine,strength,instructions,followUp})=>({id,medicine,strength,instructions,followUp}))};
}
module.exports={adaptAndCompare};
