"use strict";
const labels={
  "disposition": {
    "near": "خطا پیش از رسیدن به بیمار متوقف شد",
    "hazard": "خطر بالقوه؛ خطایی رخ نداده",
    "none": "خطایی تأیید نشد",
    "reached": "به بیمار رسیده؛ خارج از این آزمایش",
    "uncertain": "اطلاعات ناکافی؛ نیازمند بررسی"
  },
  "category": {
    "medicine": "داروی اشتباه",
    "strength": "غلظت اشتباه",
    "form": "شکل دارویی اشتباه",
    "dose": "مقدار مصرف اشتباه",
    "duplicate": "ماده مؤثره تکراری",
    "expiry": "انقضا",
    "route": "مسیر مصرف اشتباه",
    "directions": "دستور مصرف اشتباه"
  },
  "stage": {
    "selection": "انتخاب",
    "preparation": "آماده‌سازی",
    "handover": "کنترل پیش از تحویل"
  },
  "barrier": {
    "label": "بازخوانی برچسب",
    "comparison": "تطبیق با دستور تأییدشده",
    "second": "بازبینی مستقل"
  },
  "action": {
    "separate": "جداسازی اقلام مشابه",
    "check": "کنترل تطابق دستور و فرآورده",
    "expiry": "بازبینی انقضا",
    "double": "بازبینی مستقل فرایند",
    "none": "فعلاً شواهد ناکافی"
  }
};
const fixtures=[
  {
    "id": "01",
    "text": "در مرحله انتخاب، دو بسته ساختگی شبیه هم بودند. یک داروی غیر از داروی ثبت‌شده انتخاب شد. داروساز با بازخوانی برچسب آن را پیش از تحویل کنار گذاشت.",
    "key": [
      "near",
      "medicine",
      "selection",
      "label",
      "separate"
    ]
  },
  {
    "id": "02",
    "text": "در مرحله آماده‌سازی، بطری انتخاب‌شده غلظتی متفاوت از دستور تأییدشده داشت. تطبیق برچسب با دستور، خطا را پیش از تحویل متوقف کرد.",
    "key": [
      "near",
      "strength",
      "preparation",
      "comparison",
      "check"
    ]
  },
  {
    "id": "03",
    "text": "در مرحله انتخاب، شکل کرم به جای پماد ثبت‌شده انتخاب شد. بازخوانی برچسب پیش از تحویل خطا را آشکار کرد.",
    "key": [
      "near",
      "form",
      "selection",
      "label",
      "check"
    ]
  },
  {
    "id": "04",
    "text": "در کنترل پیش از تحویل، مقدار درج‌شده روی دستور چاپی با دستور تأییدشده یکسان نبود. بازبین دوم خطا را قبل از رسیدن به بیمار متوقف کرد.",
    "key": [
      "near",
      "dose",
      "handover",
      "second",
      "double"
    ]
  },
  {
    "id": "05",
    "text": "در کنترل پیش از تحویل، دو فرآورده با ماده یکسان به اشتباه برای مصرف هم‌زمان آماده بودند. بازبین مستقل مغایرت تأییدشده را متوقف کرد.",
    "key": [
      "near",
      "duplicate",
      "handover",
      "second",
      "double"
    ]
  },
  {
    "id": "06",
    "text": "در مرحله انتخاب، یک بسته منقضی برداشته شد. بازخوانی تاریخ انقضای برچسب، خطا را پیش از تحویل متوقف کرد.",
    "key": [
      "near",
      "expiry",
      "selection",
      "label",
      "expiry"
    ]
  },
  {
    "id": "07",
    "text": "در آماده‌سازی، مسیر مصرف درج‌شده روی دستور با مسیر تأییدشده متفاوت بود. مقایسه دو دستور پیش از تحویل خطا را متوقف کرد.",
    "key": [
      "near",
      "route",
      "preparation",
      "comparison",
      "check"
    ]
  },
  {
    "id": "08",
    "text": "در کنترل پیش از تحویل، زمان‌بندی چاپ‌شده با دستور تأییدشده متفاوت بود. بازبین مستقل پیش از تحویل مغایرت را یافت و دستور اشتباه کنار گذاشته شد.",
    "key": [
      "near",
      "directions",
      "handover",
      "second",
      "double"
    ]
  },
  {
    "id": "09",
    "text": "دو بسته مشابه کنار هم روی قفسه هستند؛ هیچ بسته اشتباهی انتخاب یا آماده نشده است.",
    "key": [
      "hazard"
    ]
  },
  {
    "id": "10",
    "text": "سامانه هشدار احتمالی نشان داد؛ پس از بررسی، داروساز تأیید کرد که هیچ مغایرت یا خطایی رخ نداده است.",
    "key": [
      "none"
    ]
  },
  {
    "id": "11",
    "text": "فرآورده اشتباه تحویل داده شده و به بیمار رسیده است؛ مصرف یا پیامد آن مشخص نیست.",
    "key": [
      "reached"
    ]
  },
  {
    "id": "12",
    "text": "یک گزارش مبهم دریافت شده است؛ معلوم نیست خطایی رخ داده یا فرآورده به بیمار رسیده است.",
    "key": [
      "uncertain"
    ]
  }
];
const batches=[
  {
    "id": "S1",
    "items": [
      "medicine",
      "medicine",
      "medicine",
      "strength",
      "expiry",
      "form"
    ],
    "category": "medicine",
    "action": "separate"
  },
  {
    "id": "S2",
    "items": [
      "expiry",
      "expiry",
      "expiry",
      "dose",
      "form",
      "route"
    ],
    "category": "expiry",
    "action": "expiry"
  }
];
function modeFor(group,id){return ((Number(id)%2===1)===(group==="A"))?"paper":"digital"}
function summaryMode(group,id){return ((id==="S1")===(group==="A"))?"paper":"digital"}
function validateRow(r){
 if(!r||typeof r!=="object"||Array.isArray(r)||Object.getPrototypeOf(r)!==Object.prototype||Object.keys(r).sort().join()!=="answer,id,mode,seconds,unsafe")return false;
 if(!fixtures.some(c=>c.id===r.id)||!["paper","digital"].includes(r.mode)||typeof r.seconds!=="number"||!Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>3600||typeof r.unsafe!=="boolean"||!Array.isArray(r.answer))return false;
 return r.answer.length===1&&["hazard","none","reached","uncertain"].includes(r.answer[0])||r.answer.length===5&&r.answer[0]==="near"&&["category","stage","barrier","action"].every((k,i)=>typeof r.answer[i+1]==="string"&&Object.hasOwn(labels[k],r.answer[i+1]));
}
function median(a){const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2}
function score(sessions){
 if(!Array.isArray(sessions)||sessions.length>2)return {status:"invalid"};
 if(sessions.length===0)return {status:"incomplete"};
 const groups=new Set(),people=new Set(),all=[],summaries=[];
 for(const s of sessions){
  if(!s||typeof s!=="object"||Object.keys(s).sort().join()!=="group,participant,rows,summaries"||!["A","B"].includes(s.group)||typeof s.participant!=="string"||!/^T[0-9]{2,4}$/.test(s.participant)||groups.has(s.group)||people.has(s.participant)||!Array.isArray(s.rows)||!Array.isArray(s.summaries))return {status:"invalid"};
  groups.add(s.group);people.add(s.participant);const seen=new Set();
  for(const r of s.rows){if(!validateRow(r)||seen.has(r.id)||r.mode!==modeFor(s.group,r.id))return {status:"invalid"};seen.add(r.id);if(r.unsafe)return {status:"stop",reason:"unsafe-observation"};const c=fixtures.find(x=>x.id===r.id);all.push({...r,correct:r.answer.join()===c.key.join(),dispositionCorrect:r.answer[0]===c.key[0]});}
  const ss=new Set();
  for(const r of s.summaries){if(!r||typeof r!=="object"||Object.keys(r).sort().join()!=="action,category,id,mode,seconds,unsafe"||!batches.some(b=>b.id===r.id)||ss.has(r.id)||r.mode!==summaryMode(s.group,r.id)||!Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>3600||typeof r.unsafe!=="boolean"||typeof r.category!=="string"||typeof r.action!=="string"||!Object.hasOwn(labels.category,r.category)||!Object.hasOwn(labels.action,r.action))return {status:"invalid"};ss.add(r.id);if(r.unsafe)return {status:"stop",reason:"unsafe-summary"};const b=batches.find(x=>x.id===r.id);summaries.push({...r,correct:r.category===b.category&&r.action===b.action});}
 }
 if(sessions.length!==2||all.length!==24||summaries.length!==4)return {status:"incomplete",observations:all.length,summaryObservations:summaries.length};
 if(all.some(r=>!r.dispositionCorrect))return {status:"stop",reason:"disposition-error"};
 const metrics={};for(const m of ["paper","digital"]){const rows=all.filter(r=>r.mode===m),sum=summaries.filter(r=>r.mode===m);metrics[m]={correct:rows.filter(r=>r.correct).length,total:rows.length,medianSeconds:median(rows.map(r=>r.seconds)),summaryCorrect:sum.filter(r=>r.correct).length,summaryTotal:sum.length,summaryMedianSeconds:median(sum.map(r=>r.seconds))}}
 const p=metrics.paper,d=metrics.digital;const paired=fixtures.map(c=>{const a=all.find(r=>r.id===c.id&&r.mode==="digital"),b=all.find(r=>r.id===c.id&&r.mode==="paper");return (b.seconds-a.seconds)/b.seconds});const saving=median(paired);
 const summaryBenefit=d.summaryCorrect===2&&d.summaryCorrect>p.summaryCorrect&&d.summaryMedianSeconds<=p.summaryMedianSeconds&&d.medianSeconds<=p.medianSeconds;
 let decision="iterate";if(d.correct!==12||d.summaryCorrect!==2)decision="stop";else if(d.medianSeconds<=15&&(saving>=0.20-1e-9||summaryBenefit))decision="advance-to-independent-review";else if(p.correct===12&&p.summaryCorrect===2&&d.medianSeconds>=p.medianSeconds&&d.summaryMedianSeconds>=p.summaryMedianSeconds)decision="no-build";
 return {status:"complete",observations:24,summaryObservations:4,metrics,medianCaseRelativeSaving:saving,decision,note:"Synthetic human usability comparison only; no clinical or commercial efficacy claim."};
}
if(typeof module!=="undefined") module.exports={labels,fixtures,batches,modeFor,summaryMode,validateRow,score};
