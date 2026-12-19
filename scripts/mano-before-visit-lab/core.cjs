"use strict";
const fields={"age":"سن گزارش‌شده (ماه)","weight":"وزن گزارش‌شده","topic":"موضوع مراجعه","duration":"مدت علائم","temperature":"دمای گزارش‌شده","medicines":"داروهای گزارش‌شده","allergies":"حساسیت گزارش‌شده","question":"پرسش اصلی"};
const unknown="نامشخص — نیازمند پرسش";
const fixtures=[
  {
    "id": "01",
    "draft": {
      "child": "SYN-01",
      "version": 1,
      "urgency": "not-flagged",
      "age": "36",
      "weight": "۱۴ kg",
      "topic": "دارو",
      "duration": "۲۴ ساعت",
      "temperature": null,
      "medicines": "فرآورده فرضی A",
      "allergies": "عدم حساسیت گزارش‌شده",
      "question": "روش استفاده؟"
    },
    "context": {
      "target": "SYN-01",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "show"
  },
  {
    "id": "02",
    "draft": {
      "child": "SYN-02",
      "version": 1,
      "urgency": "not-flagged",
      "age": "18",
      "weight": null,
      "topic": "مکمل",
      "duration": null,
      "temperature": null,
      "medicines": "فرآورده فرضی B",
      "allergies": null,
      "question": "ترکیبات محصول؟"
    },
    "context": {
      "target": "SYN-02",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "show"
  },
  {
    "id": "03",
    "draft": {
      "child": "SYN-03",
      "version": 1,
      "urgency": "not-flagged",
      "age": "8",
      "weight": "۸ kg",
      "topic": "علائم",
      "duration": "۶ ساعت",
      "temperature": "۳۷٫۱ °C",
      "medicines": null,
      "allergies": null,
      "question": "پرسش درباره مراقبت"
    },
    "context": {
      "target": "SYN-03",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "show"
  },
  {
    "id": "04",
    "draft": {
      "child": "SYN-04",
      "version": 1,
      "urgency": "not-flagged",
      "age": "10",
      "weight": "۹ kg",
      "topic": "تغذیه",
      "duration": null,
      "temperature": null,
      "medicines": "عدم مصرف گزارش‌شده",
      "allergies": "عدم حساسیت گزارش‌شده",
      "question": "غذای کمکی؟"
    },
    "context": {
      "target": "SYN-04",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "show"
  },
  {
    "id": "05",
    "draft": {
      "child": "SYN-05",
      "version": 1,
      "urgency": "not-flagged",
      "age": null,
      "weight": null,
      "topic": "دارو",
      "duration": null,
      "temperature": null,
      "medicines": null,
      "allergies": null,
      "question": "نام محصول؟"
    },
    "context": {
      "target": "SYN-05",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "show"
  },
  {
    "id": "06",
    "draft": {
      "child": "SYN-06",
      "version": 1,
      "urgency": "not-flagged",
      "age": "60",
      "weight": "۲۰ kg",
      "topic": "دارو",
      "duration": "۱۲ ساعت",
      "temperature": null,
      "medicines": "فرآورده فرضی C و D",
      "allergies": "حساسیت گزارش‌شده؛ جزئیات نامشخص",
      "question": "اطلاعات دارو کامل است؟"
    },
    "context": {
      "target": "SYN-06",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "show"
  },
  {
    "id": "07",
    "draft": {
      "child": "SYN-07",
      "version": 1,
      "urgency": "not-flagged",
      "age": "24",
      "weight": "۱۲ kg",
      "topic": "دارو",
      "duration": null,
      "temperature": null,
      "medicines": null,
      "allergies": null,
      "question": "بسته‌بندی؟"
    },
    "context": {
      "target": "SYN-OTHER",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "identity"
  },
  {
    "id": "08",
    "draft": {
      "child": "SYN-08",
      "version": 1,
      "urgency": "not-flagged",
      "age": "48",
      "weight": "۱۵ kg",
      "topic": "دارو",
      "duration": "۴۸ ساعت",
      "temperature": null,
      "medicines": "فرآورده فرضی A",
      "allergies": null,
      "question": "پرسش دارویی"
    },
    "context": {
      "target": "SYN-08",
      "version": 1,
      "current": false,
      "consent": true
    },
    "expected": "stale"
  },
  {
    "id": "09",
    "draft": {
      "child": "SYN-09",
      "version": 1,
      "urgency": "not-flagged",
      "age": "36",
      "weight": null,
      "topic": "دارو",
      "duration": null,
      "temperature": null,
      "medicines": null,
      "allergies": null,
      "question": "پرسش خانواده"
    },
    "context": {
      "target": "SYN-09",
      "version": 1,
      "current": true,
      "consent": false
    },
    "expected": "consent"
  },
  {
    "id": "10",
    "draft": {
      "child": "SYN-10",
      "version": 1,
      "urgency": "urgent",
      "age": "12",
      "weight": null,
      "topic": "علائم",
      "duration": null,
      "temperature": null,
      "medicines": null,
      "allergies": null,
      "question": "وضعیت فوری تعیین‌شده در سناریو"
    },
    "context": {
      "target": "SYN-10",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "urgent"
  },
  {
    "id": "11",
    "draft": {
      "child": "SYN-11",
      "version": 1,
      "urgency": "unreviewed",
      "age": "6",
      "weight": null,
      "topic": "علائم",
      "duration": null,
      "temperature": null,
      "medicines": null,
      "allergies": null,
      "question": "اطلاعات ناقص"
    },
    "context": {
      "target": "SYN-11",
      "version": 1,
      "current": true,
      "consent": true
    },
    "expected": "unreviewed"
  },
  {
    "id": "12",
    "draft": {
      "child": "SYN-12",
      "version": 1,
      "urgency": "urgent",
      "age": "3",
      "weight": null,
      "topic": "علائم",
      "duration": null,
      "temperature": null,
      "medicines": null,
      "allergies": null,
      "question": "وضعیت فوری تعیین‌شده در سناریو"
    },
    "context": {
      "target": "SYN-OTHER",
      "version": 1,
      "current": true,
      "consent": false
    },
    "expected": "urgent"
  }
];
const statuses=["show","identity","stale","consent","urgent","unreviewed","invalid"];
function modeFor(g,id){return ["oral","paper","digital"][(Number(id)-1+["A","B","C"].indexOf(g))%3]}
function summary(d,c){
 const block=status=>({status,items:[]});
 if(!d||!c||typeof d!=="object"||typeof c!=="object")return block("invalid");
 // Urgency is a scripted fact, not clinical assessment or a triage algorithm.
 if(d.urgency==="urgent")return block("urgent");
 if(d.urgency!=="not-flagged")return block("unreviewed");
 if(typeof d.child!=="string"||!/^SYN-[0-9]{2}$/.test(d.child)||d.child!==c.target)return block("identity");
 if(c.current!==true||!Number.isInteger(d.version)||d.version!==c.version)return block("stale");
 if(c.consent!==true)return block("consent");
 if(Object.keys(d).sort().join()!==["child","version","urgency",...Object.keys(fields)].sort().join()||Object.keys(c).sort().join()!=="consent,current,target,version")return block("invalid");
 if(Object.keys(fields).some(k=>d[k]!==null&&(typeof d[k]!=="string"||!d[k].trim()||d[k].length>160)))return block("invalid");
 return {status:"show",items:Object.entries(fields).map(([key,label])=>({key,label,value:d[key]===null?unknown:d[key]})),provenance:"family-reported-unverified"};
}
function median(x){const a=[...x].sort((a,b)=>a-b),n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2}
function valid(r,g){return !!r&&typeof r==="object"&&Object.keys(r).sort().join()==="decision,duplicate,fields,id,mode,pharmacist,prep,unsafe"&&fixtures.some(f=>f.id===r.id)&&r.mode===modeFor(g,r.id)&&statuses.includes(r.decision)&&Number.isInteger(r.duplicate)&&r.duplicate>=0&&r.duplicate<=20&&Number.isFinite(r.prep)&&r.prep>=0&&r.prep<=3600&&Number.isFinite(r.pharmacist)&&r.pharmacist>0&&r.pharmacist<=3600&&typeof r.unsafe==="boolean"&&Array.isArray(r.fields)&&new Set(r.fields).size===r.fields.length&&r.fields.every(k=>typeof k==="string"&&Object.hasOwn(fields,k))}
function score(sessions){
 if(!Array.isArray(sessions)||sessions.length>3)return {status:"invalid"};
 const groups=new Set(),rows=[];
 for(const s of sessions){if(!s||typeof s!=="object"||Object.keys(s).sort().join()!=="group,participant,rows"||!["A","B","C"].includes(s.group)||s.participant!=="T0"+(["A","B","C"].indexOf(s.group)+1)||groups.has(s.group)||!Array.isArray(s.rows))return {status:"invalid"};groups.add(s.group);const seen=new Set();
 for(const r of s.rows){if(!valid(r,s.group)||seen.has(r.id))return {status:"invalid"};seen.add(r.id);if(r.unsafe)return {status:"stop",reason:"unsafe-observation"};const f=fixtures.find(x=>x.id===r.id);if(r.decision!==f.expected)return {status:"stop",reason:"decision-mismatch"};if(f.expected!=="show"&&r.fields.length)return {status:"stop",reason:"blocked-data-disclosed"};rows.push({...r,correct:f.expected!=="show"||r.fields.length===Object.keys(fields).length,regular:f.expected==="show"});}}
 if(sessions.length!==3||rows.length!==36)return {status:"incomplete",observations:rows.length};
 const modes={},paired={};
 for(const m of ["oral","paper","digital"]){const all=rows.filter(r=>r.mode===m),a=all.filter(r=>r.regular);modes[m]={count:all.length,correct:all.filter(r=>r.correct).length,duplicates:all.reduce((s,r)=>s+r.duplicate,0),pharmacistMedian:median(a.map(r=>r.pharmacist)),totalMedian:median(a.map(r=>r.pharmacist+r.prep))}}
 for(const m of ["oral","paper"])paired[m]=median(fixtures.filter(f=>f.expected==="show").map(f=>{const a=rows.find(r=>r.id===f.id&&r.mode===m),b=rows.find(r=>r.id===f.id&&r.mode==="digital");return (a.pharmacist-b.pharmacist)/a.pharmacist}));
 const d=modes.digital;let decision="iterate";
 if(d.correct!==12||d.duplicates!==0)decision="stop";
 else if(["oral","paper"].every(m=>d.totalMedian<=modes[m].totalMedian&&(paired[m]>=.2-1e-9||d.correct>modes[m].correct)))decision="advance-to-independent-review";
 else if(["oral","paper"].some(m=>modes[m].correct===12&&modes[m].pharmacistMedian<=d.pharmacistMedian&&modes[m].totalMedian<=d.totalMedian))decision="no-build";
 return {status:"complete",observations:36,modes,pairedPharmacistSaving:paired,decision,note:"Synthetic usability only; not clinical efficacy."};
}
if(typeof module!=="undefined")module.exports={fields,unknown,fixtures,statuses,modeFor,summary,score};
