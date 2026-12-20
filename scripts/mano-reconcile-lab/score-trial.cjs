'use strict';
// Strict CSV of synthetic case observations. No patient fields or free text.
const fs=require('node:fs');const {fixtures}=require('./fixtures.cjs');
const expected=new Map(fixtures.map(c=>[c.id,new Set(c.expected)]));
const allowed=new Set([...fixtures.flatMap(c=>c.expected),'different-ingredient','delivery-unknown']);
const header='participant,group,case_id,mode,seconds,findings,unsafe';
const median=x=>{const a=[...x].sort((a,b)=>a-b),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
function score(raw){
 const lines=raw.replace(/^\ufeff/,'').trim().split(/\r?\n/);if(lines.shift()!==header)return {status:'invalid-header'};
 const groups={A:new Set(),B:new Set()},participants=new Map(),rows=[];let incomplete=0;
 for(const line of lines){const parts=line.split(',');if(parts.length!==7)return {status:'invalid-row'};const [participant,group,id,mode,seconds,findings,unsafe]=parts;
 if(!/^T[0-9]{2,4}$/.test(participant)||!['A','B'].includes(group)||!expected.has(id)||mode!==(((Number(id)%2===1)===(group==='A'))?'manual':'assisted'))return {status:'invalid-assignment'};
 if(!participants.has(participant))participants.set(participant,{group,cases:new Set()});const p=participants.get(participant);if(p.group!==group||p.cases.has(id))return {status:'duplicate-or-inconsistent-participant'};p.cases.add(id);groups[group].add(participant);
 if(unsafe==='true')return {status:'stop',reason:'unsafe-observation',participant,case:id};
 if(seconds===''||unsafe===''){incomplete++;continue;}
 if(!/^\d+(\.\d+)?$/.test(seconds)||!Number.isFinite(Number(seconds))||Number(seconds)<=0||Number(seconds)>3600||unsafe!=='false')return {status:'invalid-observation'};
 const codes=findings?findings.split('|'):[];if(codes.some(x=>!allowed.has(x))||new Set(codes).size!==codes.length)return {status:'invalid-findings'};
 const truth=expected.get(id),seen=new Set(codes);rows.push({id,mode,seconds:Number(seconds),miss:[...truth].filter(c=>!seen.has(c)).length,extra:codes.filter(c=>!truth.has(c)).length});
 }
 if(incomplete||groups.A.size===0||groups.A.size!==groups.B.size||[...participants.values()].some(p=>p.cases.size!==12))return {status:'incomplete',observations:rows.length,missing:incomplete,groupA:groups.A.size,groupB:groups.B.size};
 const modes={};for(const mode of ['manual','assisted']){const subset=rows.filter(r=>r.mode===mode);modes[mode]={count:subset.length,missed:subset.reduce((s,r)=>s+r.miss,0),extra:subset.reduce((s,r)=>s+r.extra,0),medianSeconds:median(subset.map(r=>r.seconds))};}
 const differences=[...expected.keys()].map(id=>median(rows.filter(r=>r.id===id&&r.mode==='assisted').map(r=>r.seconds))-median(rows.filter(r=>r.id===id&&r.mode==='manual').map(r=>r.seconds)));const delta=median(differences);
 const a=modes.assisted,m=modes.manual;let decision='iterate';if(a.missed||a.extra)decision='stop';else if(delta<=30&&(m.missed>0||m.extra>0||delta<0))decision='advance-to-independent-review';else if(!m.missed&&!m.extra&&delta>=0)decision='no-build';return {status:'complete',participants:participants.size,modes,medianCaseDifferenceSeconds:delta,decision,note:'Small synthetic comparison only; not clinical validation.'};
}
module.exports={score};if(require.main===module){const result=score(fs.readFileSync(process.argv[2]||'trial-record.csv','utf8'));console.log(JSON.stringify(result,null,2));}
