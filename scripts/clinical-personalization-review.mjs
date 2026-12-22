// Synthetic-only professional review context. Not a triage or recommendation engine.
// No patient records, persistent input, dosing, or family runtime integration.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadDashboard} from './clinical-review-dashboard.mjs';
export function reviewSyntheticContext(input,products){
 const fail=m=>{throw Error(m)};
 if(!input||input.mode!=="synthetic_review_only"||!Array.isArray(products))fail("synthetic context required");
 const permitted=new Set(["mode","key","ageStatus","ageMonths","feeding","allergyStatus","ingredientsReviewed","currentProducts","triageStatus","goal"]);
 if(Object.keys(input).some(k=>!permitted.has(k)))fail("unsupported field; no patient data");
 const result={reviewOnly:true,clinicalApproved:false,publishAllowed:false,recommendationAllowed:false,doseCalculationEligible:false,substitutionAllowed:false,productKey:null,checks:[]};
 const stop=(status,checks)=>({...result,status,checks});
 if(input.triageStatus==="urgent")return stop("urgent_path_only",["ارجاع فوری؛ مسیر انتخاب محصول متوقف است."]);
 if(input.triageStatus!=="no_urgent_flag_reported")return stop("triage_incomplete",["وضعیت هشدارها باید توسط مسیر تریاژ موجود مشخص شود؛ نبود اطلاعات به معنی نبود خطر نیست."]);
 if(!["known","unknown","conflict","invalid"].includes(input.ageStatus))fail("invalid age status");
 if(input.ageStatus!=="known"||!Number.isFinite(input.ageMonths)||input.ageMonths<0||input.ageMonths>144)return stop("age_review_required",["سن دقیق و بدون تعارض لازم است؛ بازه تقریبی جایگزین سن دقیق نیست."]);
 if(typeof input.key!=="string")fail("exact key required");
 const byKey=new Map(products.map(p=>[p.key,p]));
 if(byKey.size!==products.length)fail("duplicate catalog key");
 const p=byKey.get(input.key);
 if(!p||p.reviewOnly!==true||!Array.isArray(p.findings))return stop("identity_review_required",["شناسه دقیق فعال و پرونده بازبینی معتبر لازم است."]);
 result.productKey=p.key;
 const checks=[];
 if(p.findings.length)checks.push("تعارض یا پرچم بازبینی موجود: بررسی منبع و برچسب لازم است.");
 if(!p.identity?.active||!p.identity?.form)checks.push("ماده مؤثره یا شکل دقیق گزارش نشده است.");
 if(!p.identity?.strength)checks.push("مقدار/غلظت دقیق باید از برچسب احراز شود.");
 if(!["breast","formula","mixed","solids","not_applicable","unknown"].includes(input.feeding))fail("invalid feeding context");
 if(input.feeding==="unknown"||input.ageMonths<12&&input.feeding==="not_applicable")checks.push("نوع تغذیه و دریافت از شیر باید مشخص شود.");
 if(!["reported","none_reported","unknown"].includes(input.allergyStatus))fail("invalid allergy status");
 if(input.allergyStatus!=="none_reported")checks.push("سابقه حساسیت و فهرست ترکیبات/آلرژن‌ها باید جداگانه بررسی شوند.");
 if(input.ingredientsReviewed!==true)checks.push("ترکیبات و برچسب نسخه جاری هنوز تطبیق داده نشده‌اند.");
 if(!Array.isArray(input.currentProducts)||input.currentProducts.some(k=>typeof k!=="string")||new Set(input.currentProducts).size!==input.currentProducts.length)fail("invalid current product keys");
 if(input.currentProducts.some(k=>!byKey.has(k)))checks.push("حداقل یک فرآورده هم‌زمان شناسه معتبر ندارد.");
 if(input.currentProducts.length)checks.push("هم‌پوشانی ترکیبات و مقدار کل دریافتی باید توسط داروساز بررسی شود؛ هیچ جمع یا تبدیل خودکار انجام نشد.");
 if(input.currentProducts.includes(p.key))checks.push("فرآورده انتخاب‌شده در فهرست مصرف فعلی نیز وجود دارد؛ تکرار احتمالی بررسی شود.");
 if(!["general_education","growth","sleep","nutrition","symptom","unknown"].includes(input.goal))fail("invalid goal");
 if(input.goal!=="general_education")checks.push("هدف بالینی نیازمند ارزیابی علت و تطابق شواهد با جمعیت مطالعه است.");
 if(["formula","special_formula","special_nutrition"].includes(p.group))checks.push("انتخاب یا تغییر فرمول فقط پس از ارزیابی تخصصی و تطبیق نسخه انجام شود.");
 checks.push("تأیید نهایی مستقل داروساز و تطابق برچسب لازم است؛ نبود پرچم به معنی ایمنی نیست.");
 return {...result,status:"professional_review_only",checks};
}
function selfTest(){
 const p={key:"a",reviewOnly:true,findings:[],identity:{active:"reported",form:"oral",strength:"reported"},group:"supplement"};
 const x={mode:"synthetic_review_only",key:"a",ageStatus:"known",ageMonths:12,feeding:"mixed",allergyStatus:"none_reported",ingredientsReviewed:true,currentProducts:[],triageStatus:"no_urgent_flag_reported",goal:"general_education"};
 const run=(patch={},ps=[p])=>reviewSyntheticContext({...x,...patch},ps),assert=v=>{if(!v)throw Error("test failure")};
 assert(run().status==="professional_review_only"&&!run().recommendationAllowed);
 assert(run({triageStatus:"urgent",ageStatus:"unknown",key:null}).status==="urgent_path_only");
 assert(run({triageStatus:"unknown"}).status==="triage_incomplete");
 for(const ageStatus of ["unknown","conflict","invalid"])assert(run({ageStatus}).status==="age_review_required");
 assert(run({ageMonths:-1}).status==="age_review_required");
 assert(run({key:"missing"}).status==="identity_review_required");
 assert(run({},[{...p,findings:[{}]}]).checks.some(c=>c.includes("تعارض")));
 assert(run({allergyStatus:"unknown"}).checks.some(c=>c.includes("حساسیت")));
 assert(run({currentProducts:["a"]}).checks.some(c=>c.includes("تکرار")));
 assert(run({currentProducts:["missing"]}).checks.some(c=>c.includes("شناسه معتبر")));
 assert(run({},[{...p,group:"special_formula"}]).checks.some(c=>c.includes("فرمول")));
 let rejected=false;try{run({patientName:"synthetic"})}catch{rejected=true}assert(rejected);
 rejected=false;try{run({mode:"live"})}catch{rejected=true}assert(rejected);
 return "15 synthetic assertions passed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv[2]!=='--check')throw Error('Synthetic checks only; live inputs prohibited');
 const d=loadDashboard();
 const products=d.products;
 const results=products.map(p=>reviewSyntheticContext({mode:'synthetic_review_only',key:p.key,ageStatus:'known',ageMonths:12,feeding:'mixed',allergyStatus:'unknown',ingredientsReviewed:false,currentProducts:[],triageStatus:'no_urgent_flag_reported',goal:'unknown'},products));
 if(results.some(x=>x.recommendationAllowed||x.clinicalApproved||x.publishAllowed||x.doseCalculationEligible||x.substitutionAllowed))throw Error('unsafe result');
 console.log(JSON.stringify({tests:selfTest(),catalogSyntheticCases:results.length,allReviewOnly:true},null,2));
}
