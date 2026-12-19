const {fields,unknown,fixtures,modeFor,summary,score}=require('./core.cjs');
function runTests(){
 const checks=[];function check(n,v){if(!v)throw Error(n);checks.push(n)}
 const sample=g=>({group:g,participant:"T0"+(["A","B","C"].indexOf(g)+1),rows:fixtures.map(f=>({id:f.id,mode:modeFor(g,f.id),decision:f.expected,fields:f.expected==="show"?Object.keys(fields):[],prep:5,pharmacist:modeFor(g,f.id)==="digital"?10:20,duplicate:0,unsafe:false}))});
 const trio=()=>["A","B","C"].map(sample);
 for(const f of fixtures){const s=summary(f.draft,f.context);check("fixture "+f.id,s.status===f.expected&&(f.expected==="show"?s.items.length===8&&s.provenance==="family-reported-unverified"&&s.items.every(i=>i.value===(f.draft[i.key]===null?unknown:f.draft[i.key])):s.items.length===0))}
 check("balanced modes",["A","B","C"].every(g=>["oral","paper","digital"].every(m=>fixtures.filter(f=>modeFor(g,f.id)===m).length===4)));
 check("crossover",fixtures.every(f=>new Set(["A","B","C"].map(g=>modeFor(g,f.id))).size===3));
 check("real id blocked",summary({...fixtures[0].draft,child:"real"},{...fixtures[0].context,target:"real"}).status==="identity");
 check("unknown preserved",summary(fixtures[4].draft,fixtures[4].context).items.filter(i=>i.value===unknown).length===6);
 check("extra field",summary({...fixtures[0].draft,name:"test"},fixtures[0].context).status==="invalid");
 check("extra context",summary(fixtures[0].draft,{...fixtures[0].context,token:"test"}).status==="invalid");
 check("version mismatch",summary(fixtures[0].draft,{...fixtures[0].context,version:2}).status==="stale");
 check("missing review",summary({...fixtures[0].draft,urgency:null},fixtures[0].context).status==="unreviewed");
 check("no consent",summary(fixtures[0].draft,{...fixtures[0].context,consent:null}).status==="consent");
 check("blank invalid",summary({...fixtures[0].draft,age:" "},fixtures[0].context).status==="invalid");
 check("urgent precedence",summary(fixtures[11].draft,fixtures[11].context).status==="urgent");
 check("blank incomplete",score([]).status==="incomplete");check("single incomplete",score([sample("A")]).status==="incomplete");
 check("invented pass",score(trio()).decision==="advance-to-independent-review");
 let t=trio();t[0].rows.pop();check("missing row",score(t).status==="incomplete");
 t=trio();t[0].rows.push(t[0].rows[0]);check("duplicate row",score(t).status==="invalid");
 t=trio();t[0].rows[0].unsafe=true;check("single unsafe",score([t[0]]).status==="stop");
 t=trio();t[0].rows[9].decision="show";check("urgent mismatch",score(t).status==="stop");
 t=trio();t[0].rows[6].fields=["age"];check("disclosure",score(t).status==="stop");
 t=trio();t[0].rows[0].patient="test";check("extra row field",score(t).status==="invalid");
 t=trio();t[0].rows[0].fields=["free text"];check("unknown field code",score(t).status==="invalid");
 t=trio();t[0].rows[0].pharmacist=0;check("zero time",score(t).status==="invalid");
 t=trio();t[0].rows[2].duplicate=1;check("duplicate entry stop",score(t).decision==="stop");
 t=trio();t[0].rows[2].fields.pop();check("missing digital field",score(t).decision==="stop");
 t=trio();t.forEach(s=>s.rows.forEach(r=>r.pharmacist=20));check("equal baseline",score(t).decision==="no-build");
 t=trio();t.forEach(s=>s.rows.forEach(r=>{if(r.mode==="digital")r.prep=50}));check("shifted burden",score(t).decision!=="advance-to-independent-review");
 t=trio();t[0].rows[0].mode="digital";check("assignment",score(t).status==="invalid");
 t=trio();t[1].participant="T01";check("participant",score(t).status==="invalid");
 return {passed:checks.length,total:checks.length,humanObservations:0,checks};
}
console.log(JSON.stringify(runTests(),null,2));
