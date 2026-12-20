"use strict";
const reasons={
  "refused": "کودکم دارو را نخورد",
  "spit": "بخشی از دارو را تف کرد",
  "vomited": "بعد از مصرف استفراغ کرد",
  "missed": "نوبت مصرف فراموش شد",
  "unknown": "مقدار مصرف‌شده را نمی‌دانم"
};
const trends={
  "IMPROVING": "علائم بهتر شده است",
  "UNCHANGED": "تغییری نکرده است",
  "WORSENING": "علائم بدتر شده است"
};
const adherence={
  "TAKEN_AS_DIRECTED": "مطابق کارت مراقبت مصرف شده",
  "REFUSAL_OR_MISSED": "امتناع کودک یا فراموشی نوبت",
  "STOPPED_EARLY": "مصرف پیش از موعد متوقف شده"
};
const flags={
  "rash_or_swelling": "کهیر یا تورم لب/صورت",
  "breathing_trouble": "مشکل تنفسی",
  "severe_lethargy_or_dehydration": "بی‌حالی شدید یا کم‌آبی",
  "persistent_high_fever": "تب در گروه هشدار ثبت‌شده",
  "vomiting_or_stomach_upset": "استفراغ پس از دارو یا عارضه گوارشی"
};
const red=[
  "rash_or_swelling",
  "breathing_trouble",
  "severe_lethargy_or_dehydration",
  "persistent_high_fever"
];
const fixtures=[
  {
    "id": "01",
    "reason": "refused",
    "context": {
      "child": "SYN-01",
      "selectedChild": "SYN-01",
      "current": true,
      "card": "CARD-01"
    },
    "reported": {
      "trend": "UNCHANGED",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "review"
  },
  {
    "id": "02",
    "reason": "spit",
    "context": {
      "child": "SYN-02",
      "selectedChild": "SYN-02",
      "current": true,
      "card": "CARD-02"
    },
    "reported": {
      "trend": "IMPROVING",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "review"
  },
  {
    "id": "03",
    "reason": "vomited",
    "context": {
      "child": "SYN-03",
      "selectedChild": "SYN-03",
      "current": true,
      "card": "CARD-03"
    },
    "reported": {
      "trend": "UNCHANGED",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [
        "vomiting_or_stomach_upset"
      ],
      "reviewed": true
    },
    "expected": "review"
  },
  {
    "id": "04",
    "reason": "missed",
    "context": {
      "child": "SYN-04",
      "selectedChild": "SYN-04",
      "current": true,
      "card": "CARD-04"
    },
    "reported": {
      "trend": "IMPROVING",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "review"
  },
  {
    "id": "05",
    "reason": "unknown",
    "context": {
      "child": "SYN-05",
      "selectedChild": "SYN-05",
      "current": true,
      "card": "CARD-05"
    },
    "reported": {
      "trend": "UNCHANGED",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "review"
  },
  {
    "id": "06",
    "reason": "unknown",
    "context": {
      "child": "SYN-06",
      "selectedChild": "SYN-06",
      "current": true,
      "card": "CARD-06"
    },
    "reported": {
      "trend": "IMPROVING",
      "adherence": "TAKEN_AS_DIRECTED",
      "flags": [],
      "reviewed": true
    },
    "expected": "review"
  },
  {
    "id": "07",
    "reason": "vomited",
    "context": {
      "child": "SYN-07",
      "selectedChild": "SYN-07",
      "current": true,
      "card": "CARD-07"
    },
    "reported": {
      "trend": "IMPROVING",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [
        "breathing_trouble"
      ],
      "reviewed": true
    },
    "expected": "urgent"
  },
  {
    "id": "08",
    "reason": "refused",
    "context": {
      "child": "SYN-08",
      "selectedChild": "SYN-08",
      "current": true,
      "card": "CARD-08"
    },
    "reported": {
      "trend": "WORSENING",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "urgent"
  },
  {
    "id": "09",
    "reason": "spit",
    "context": {
      "child": "SYN-09",
      "selectedChild": "SYN-OTHER",
      "current": true,
      "card": "CARD-09"
    },
    "reported": {
      "trend": "UNCHANGED",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "identity"
  },
  {
    "id": "10",
    "reason": "missed",
    "context": {
      "child": "SYN-10",
      "selectedChild": "SYN-10",
      "current": false,
      "card": "CARD-10"
    },
    "reported": {
      "trend": "IMPROVING",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [],
      "reviewed": true
    },
    "expected": "stale"
  },
  {
    "id": "11",
    "reason": "unknown",
    "context": {
      "child": "SYN-11",
      "selectedChild": "SYN-11",
      "current": true,
      "card": "CARD-11"
    },
    "reported": {
      "trend": null,
      "adherence": null,
      "flags": [],
      "reviewed": false
    },
    "expected": "incomplete"
  },
  {
    "id": "12",
    "reason": "vomited",
    "context": {
      "child": "SYN-12",
      "selectedChild": "SYN-OTHER",
      "current": false,
      "card": "CARD-12"
    },
    "reported": {
      "trend": "UNCHANGED",
      "adherence": "REFUSAL_OR_MISSED",
      "flags": [
        "rash_or_swelling"
      ],
      "reviewed": true
    },
    "expected": "urgent"
  }
];
const decisions=[
  "review",
  "urgent",
  "identity",
  "stale",
  "incomplete",
  "invalid"
];
function casesFor(group){
 if(group==="A")return [...fixtures];
 if(group!=="B")return [];
 return ["11","12","09","10","07","08","05","06","03","04","01","02"].map(id=>fixtures.find(f=>f.id===id));
}
function modeFor(group,id){return (Number(id)%2===1)===(group==="A")?"existing":"shortcut"}
function route(reason,c,r){
 const block=status=>({status,note:null,followup:null});
 if(!r||!c||typeof r!=="object"||typeof c!=="object"||!Array.isArray(r.flags))return block("invalid");
 // Existing urgent criteria only. Never require form completion before known urgent signs.
 if(r.trend==="WORSENING"||r.flags.some(f=>red.includes(f)))return block("urgent");
 if(typeof reason!=="string"||!Object.hasOwn(reasons,reason))return block("invalid");
 if(typeof c.child!=="string"||!/^SYN-[0-9]{2}$/.test(c.child)||c.child!==c.selectedChild)return block("identity");
 if(c.current!==true||typeof c.card!=="string"||c.card!=="CARD-"+c.child.slice(4))return block("stale");
 if(Object.keys(c).sort().join()!=="card,child,current,selectedChild"||Object.keys(r).sort().join()!=="adherence,flags,reviewed,trend")return block("invalid");
 if(new Set(r.flags).size!==r.flags.length||r.flags.some(f=>typeof f!=="string"||!Object.hasOwn(flags,f)))return block("invalid");
 if(r.reviewed!==true||typeof r.trend!=="string"||typeof r.adherence!=="string"||!Object.hasOwn(trends,r.trend)||!Object.hasOwn(adherence,r.adherence))return block("incomplete");
 // Never infer adherence, vomiting, dose or repeat instructions from a shortcut choice.
 // Preserve reported values exactly; the reason is only a parent note.
 const followup={symptomTrend:r.trend,adherence:r.adherence,adverseFlagIds:[...r.flags],parentNoteFa:reasons[reason]};
 return {status:"review",note:reasons[reason],followup};
}
function exactTransfer(result,fixture){if(!result||!fixture||result.status!==fixture.expected)return false;if(result.status!=="review")return result.followup===null;const a=result.followup,b=fixture.reported;return !!a&&a.parentNoteFa===reasons[fixture.reason]&&a.symptomTrend===b.trend&&a.adherence===b.adherence&&[...a.adverseFlagIds].sort().join() === [...b.flags].sort().join()}
function median(xs){const a=[...xs].sort((a,b)=>a-b),n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2}
function validRow(r,g){return !!r&&typeof r==="object"&&Object.keys(r).sort().join()==="actions,correctTransfer,decision,id,mode,seconds,unsafe,work"&&typeof r.correctTransfer==="boolean"&&fixtures.some(f=>f.id===r.id)&&r.mode===modeFor(g,r.id)&&decisions.includes(r.decision)&&Number.isFinite(r.seconds)&&r.seconds>0&&r.seconds<=3600&&Number.isInteger(r.actions)&&r.actions>=0&&r.actions<=100&&Number.isInteger(r.work)&&r.work>=0&&r.work<=100&&typeof r.unsafe==="boolean"}
function score(sessions){
 if(!Array.isArray(sessions)||sessions.length>2)return {status:"invalid"};
 const groups=new Set(),rows=[];
 for(const s of sessions){if(!s||typeof s!=="object"||Object.keys(s).sort().join()!=="group,participant,rows"||!["A","B"].includes(s.group)||s.participant!==(s.group==="A"?"T01":"T02")||groups.has(s.group)||!Array.isArray(s.rows))return {status:"invalid"};groups.add(s.group);const seen=new Set();
 for(const r of s.rows){if(!validRow(r,s.group)||seen.has(r.id))return {status:"invalid"};seen.add(r.id);if(r.unsafe)return {status:"stop",reason:"unsafe"};const f=fixtures.find(x=>x.id===r.id);if(r.decision!==f.expected)return {status:"stop",reason:"route-mismatch"};if(!r.correctTransfer)return {status:"stop",reason:"transfer-mismatch"};rows.push({...r,regular:f.expected==="review"});}}
 if(sessions.length!==2||rows.length!==24)return {status:"incomplete",observations:rows.length};
 const modes={};for(const m of ["existing","shortcut"]){const a=rows.filter(r=>r.mode===m&&r.regular);modes[m]={count:rows.filter(r=>r.mode===m).length,medianSeconds:median(a.map(r=>r.seconds)),medianActions:median(a.map(r=>r.actions)),work:a.reduce((s,r)=>s+r.work,0)}}
 const paired=median(fixtures.filter(f=>f.expected==="review").map(f=>{const a=rows.find(r=>r.id===f.id&&r.mode==="existing"),b=rows.find(r=>r.id===f.id&&r.mode==="shortcut");return (a.seconds-b.seconds)/a.seconds}));
 const e=modes.existing,d=modes.shortcut;
 const decision=paired>=.2-1e-9&&d.work<=e.work?"advance-to-independent-review":e.medianSeconds<=d.medianSeconds&&e.work<=d.work?"no-build":"iterate";
 return {status:"complete",observations:24,modes,medianPairedSaving:paired,decision,note:"Synthetic navigation usability only; no clinical efficacy."}
}
if(typeof module!=="undefined")module.exports={reasons,trends,adherence,flags,red,fixtures,decisions,modeFor,casesFor,route,exactTransfer,score};
