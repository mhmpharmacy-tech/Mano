const assert=require('node:assert/strict');const {adaptAndCompare}=require('./card-adapter.cjs');const {fixtures}=require('./fixtures.cjs');const fs=require('node:fs');
const clone=x=>JSON.parse(JSON.stringify(x));
function convert(c){
 const items=c.card.map((p,i)=>({medicine:'فرآورده آزمایشی '+(i+1),strength:p.strength,instructions:'متن ثابت کارت ساختگی؛ بدون دستور واقعی مصرف',followUp:'پیگیری ساختگی'}));
 const issuedAt='2026-12-16T00:00:00Z';
 return {synthetic:true,selectedChildId:c.child,row:{id:'SYN-CASE-1',childId:c.child,withdrawn:false,recall:c.cardState==='recalled'?{reason:'synthetic'}:null,card:{...items[0],issuedAt,...(items.length>1?{items}:{})}},annotations:c.card.map((p,i)=>({index:i,medicine:items[i].medicine,strength:p.strength,reviewed:true,ingredient:p.ingredient,form:p.form,route:p.route,deliveredReviewed:true,delivered:p.delivered})),report:{childId:c.reportChild,caseId:'SYN-CASE-1',issuedAt,home:c.home.map(h=>({...h,id:'SYN-'+h.id,link:h.link===null?null:c.card.findIndex(p=>p.id===h.link)}))}};
}
const tests=fixtures.map(c=>({id:c.id,title:c.title,input:convert(c),expected:c.expected,check:r=>{if(r.status==='review-only')assert.equal(r.rows[0].instructions,'متن ثابت کارت ساختگی؛ بدون دستور واقعی مصرف');}}));
const base=()=>convert(fixtures[0]);
function extra(id,title,mutate,expected,check){const input=base();mutate(input);tests.push({id,title,input,expected,check});}
extra('G01','non-synthetic rejected',x=>x.synthetic=false,['synthetic-only']);
extra('G02','wrong selected child',x=>x.selectedChildId='SYN-CHILD-2',['wrong-child']);
extra('G03','wrong case',x=>x.report.caseId='SYN-CASE-2',['wrong-case']);
extra('G04','withdrawal',x=>x.row.withdrawn=true,['card-not-current']);
extra('G05','stale issuance',x=>x.report.issuedAt='old',['stale-card']);
extra('G06','missing card',x=>x.row.card=null,['card-not-current']);
extra('G07','unreviewed annotation',x=>x.annotations[0].reviewed=false,['identity-unverified','delivery-difference']);
extra('G08','incorrect annotation binding',x=>x.annotations[0].medicine='other',['annotation-mismatch']);
extra('G09','duplicate home row ID',x=>x.report.home.push({...x.report.home[0]}),['invalid-report']);
extra('G10','invalid usage status',x=>x.report.home[0].status='safe',['invalid-report']);
extra('G11','no delivery evidence',x=>x.annotations[0].deliveredReviewed=false,['delivery-unknown']);
extra('G12','missing link index',x=>x.report.home[0].link=1,['invalid-report']);
extra('G13','empty multi-card items',x=>x.row.card.items=[],['invalid-card']);
extra('G14','two medicine card; exact instructions preserved',x=>{const second={medicine:'فرآورده آزمایشی ۲',strength:'۵ واحد آزمایشی',instructions:'متن دوم ساختگی',followUp:'پیگیری دوم'};x.row.card.items=[{...x.row.card},second];x.annotations.push({...x.annotations[0],index:1,medicine:second.medicine,strength:second.strength,ingredient:'ماده ساختگی B',delivered:{...x.annotations[0].delivered,ingredient:'ماده ساختگی B',strength:second.strength}});x.report.home.push({...x.report.home[0],id:'SYN-H2',link:1,ingredient:'ماده ساختگی B',strength:second.strength})},[],r=>{assert.equal(r.rows.length,2);assert.equal(r.rows[1].instructions,'متن دوم ساختگی')});
extra('G15','delivery difference without home report',x=>{x.report.home=[];x.annotations[0].delivered={...x.annotations[0].delivered,strength:'۲۰ واحد آزمایشی/حجم'}},['delivery-difference','missing-report'],r=>{assert.equal(r.flags.find(f=>f.code==='delivery-difference').row,'P1')});
extra('G16','unreviewed delivery without home report',x=>{x.report.home=[];x.annotations[0].deliveredReviewed=false},['delivery-unknown','missing-report']);
const results=[];for(const t of tests){const original=JSON.stringify(t.input);let observed,pass=true,error=null;try{const r=adaptAndCompare(t.input);observed=[...new Set(r.flags.map(x=>x.code))].sort();assert.deepEqual(observed,[...t.expected].sort());assert.equal(JSON.stringify(t.input),original);if(r.status==='blocked')assert.deepEqual(r.rows,[]);t.check?.(r);}catch(e){pass=false;error=e.message;}results.push({id:t.id,title:t.title,expected:t.expected,observed,pass,error});console.log(pass?'PASS':'FAIL',t.id,t.title,error||'')}
const passed=results.filter(r=>r.pass).length;fs.writeFileSync('adapter-results.json',JSON.stringify({passed,total:tests.length,results,humanComparison:null},null,2));console.log(`${passed}/${tests.length}`);if(passed!==tests.length)process.exitCode=1;
