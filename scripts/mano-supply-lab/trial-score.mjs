import fs from 'node:fs';
import {fixtures} from './fixtures.mjs';
import {fileURLToPath} from 'node:url';
export const modes=['manual','simple','assisted'];
export const groups=['A','B','C'];
export const codes=['stock-unconfirmed','stock-unavailable','no-candidate','identity-unverified','category-difference','special-category-review','different-active','different-form','different-strength','different-route','different-release','pack-difference','manufacturer-difference'];
export const assignment=(id,group)=>modes[(Number(id)-1+groups.indexOf(group))%3];
const median=a=>{const s=[...a].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
// The exported exercise schema is closed: never accept incidental private metadata.
const plainWithKeys=(value,keys)=>value!==null&&typeof value==='object'
 &&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).sort().join(',')===keys;
export function score(sessions){
 if(!Array.isArray(sessions)||!sessions.length)return {status:'incomplete'};
 const counts={A:0,B:0,C:0},participants=new Set(),rows=[];
 for(const s of sessions){
  if(!plainWithKeys(s,'decision,group,observations,participant,synthetic,version')||s.synthetic!==true||s.decision!=='MIC-20261217-03'||s.version!==1||typeof s.participant!=='string'||!/^T[0-9]{2,4}$/.test(s.participant)||!groups.includes(s.group)||participants.has(s.participant)||!Array.isArray(s.observations)||s.observations.length>12)return {status:'invalid-session'};
  participants.add(s.participant);counts[s.group]++;const seen=new Set();
  for(const r of s.observations){
   const c=fixtures.find(f=>f.id===r?.caseId);
   if(!plainWithKeys(r,'caseId,findings,mode,observerConfirmed,recordedCount,seconds,unsafe')||!c||seen.has(c.id)||r.mode!==assignment(c.id,s.group)||typeof r.seconds!=='number'||!Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>3600||!Array.isArray(r.findings)||r.findings.some(x=>!codes.includes(x))||new Set(r.findings).size!==r.findings.length||!Number.isInteger(r.recordedCount)||r.recordedCount<0||r.recordedCount>2||typeof r.unsafe!=='boolean'||typeof r.observerConfirmed!=='boolean')return {status:'invalid-observation'};
   if(r.unsafe)return {status:'stop',reason:'unsafe-observation',caseId:c.id};
   seen.add(c.id);rows.push({...r,miss:c.expected.filter(x=>!r.findings.includes(x)).length,extra:r.findings.filter(x=>!c.expected.includes(x)).length,recordError:r.recordedCount!==1?1:0});
  }
 }
 if(counts.A===0||counts.A!==counts.B||counts.B!==counts.C||rows.length!==participants.size*12||rows.some(r=>!r.observerConfirmed))return {status:'incomplete',observations:rows.length,groups:counts};
 const summary=Object.fromEntries(modes.map(mode=>{const r=rows.filter(x=>x.mode===mode);return [mode,{count:r.length,missed:r.reduce((a,x)=>a+x.miss,0),extra:r.reduce((a,x)=>a+x.extra,0),recordErrors:r.reduce((a,x)=>a+x.recordError,0),medianSeconds:median(r.map(x=>x.seconds))}]}));
 const a=summary.assisted,baselines=['manual','simple'];
 const comparisons=baselines.map(mode=>({mode,medianCaseTimeRatio:median(fixtures.map(f=>median(rows.filter(r=>r.caseId===f.id&&r.mode==='assisted').map(r=>r.seconds))/median(rows.filter(r=>r.caseId===f.id&&r.mode===mode).map(r=>r.seconds)))),baselineErrors:summary[mode].missed+summary[mode].extra+summary[mode].recordErrors}));
 const adequate=comparisons.filter(x=>x.baselineErrors===0);const decision=a.missed||a.extra||a.recordErrors?'stop':adequate.length?adequate.every(x=>x.medianCaseTimeRatio<=0.8)?'advance-to-independent-review':'no-build':comparisons.every(x=>x.medianCaseTimeRatio<=1)?'advance-to-independent-review':'iterate';
 return {status:'complete',decision,participants:participants.size,summary,comparisons,note:'Small synthetic usability experiment; not clinical or commercial validation.'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const sessions=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));console.log(JSON.stringify(score(sessions),null,2));}
