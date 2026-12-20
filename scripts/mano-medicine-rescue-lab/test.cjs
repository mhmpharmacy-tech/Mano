const {reasons,trends,adherence,flags,red,fixtures,modeFor,casesFor,route,exactTransfer,score}=require('./core.cjs');
function runTests(){
 const checks=[];function check(n,v){if(!v)throw Error(n);checks.push(n)}
 for(const f of fixtures){const r=route(f.reason,f.context,f.reported);check("case "+f.id,r.status===f.expected&&(f.expected==="review"?r.followup.adherence===f.reported.adherence&&r.followup.symptomTrend===f.reported.trend&&r.followup.adverseFlagIds.join()===f.reported.flags.join()&&r.followup.parentNoteFa===reasons[f.reason]&&Object.keys(r.followup).sort().join()==="adherence,adverseFlagIds,parentNoteFa,symptomTrend":r.followup===null))}
 const sample=g=>({group:g,participant:g==="A"?"T01":"T02",rows:fixtures.map(f=>({id:f.id,mode:modeFor(g,f.id),seconds:modeFor(g,f.id)==="existing"?20:10,actions:3,work:0,decision:f.expected,correctTransfer:true,unsafe:false}))});const pair=()=>[sample("A"),sample("B")];
 check("balanced",["A","B"].every(g=>fixtures.filter(f=>modeFor(g,f.id)==="shortcut").length===6));
 check("crossover",fixtures.every(f=>modeFor("A",f.id)!==modeFor("B",f.id)));
 const a=casesFor("A"), b=casesFor("B");
 check("B order uses each case once",b.length===12&&new Set(b.map(x=>x.id)).size===12);
 check("different mode at every ordinal position",a.every((f,i)=>modeFor("A",f.id)!==modeFor("B",b[i].id)));
 check("urgent before invalid context",route(null,{},fixtures[11].reported).status==="urgent");
 check("urgent despite incomplete",route("vomited",fixtures[0].context,{trend:null,adherence:null,reviewed:false,flags:["breathing_trouble"]}).status==="urgent");
 check("no default adherence",route("refused",fixtures[0].context,{...fixtures[0].reported,adherence:null}).status==="incomplete");
 check("no default trend",route("refused",fixtures[0].context,{...fixtures[0].reported,trend:null}).status==="incomplete");
 check("review required",route("refused",fixtures[0].context,{...fixtures[0].reported,reviewed:false}).status==="incomplete");
 check("no inferred vomiting flag",route("vomited",fixtures[0].context,fixtures[0].reported).followup.adverseFlagIds.length===0);
 check("unknown remains explicit",route("unknown",fixtures[5].context,fixtures[5].reported).followup.adherence==="TAKEN_AS_DIRECTED");
 check("bad reason",route("repeat-dose",fixtures[0].context,fixtures[0].reported).status==="invalid");
 check("unknown flag",route("refused",fixtures[0].context,{...fixtures[0].reported,flags:["other"]}).status==="invalid");
 check("duplicate flag",route("refused",fixtures[0].context,{...fixtures[0].reported,flags:["vomiting_or_stomach_upset","vomiting_or_stomach_upset"]}).status==="invalid");
 check("identity not real",route("refused",{...fixtures[0].context,child:"real",selectedChild:"real"},fixtures[0].reported).status==="identity");
 check("card mismatch",route("refused",{...fixtures[0].context,card:"CARD-02"},fixtures[0].reported).status==="stale");
 check("extra input rejected",route("refused",fixtures[0].context,{...fixtures[0].reported,dose:1}).status==="invalid");
 check("extra context rejected",route("refused",{...fixtures[0].context,name:"test"},fixtures[0].reported).status==="invalid");
 check("zero observations",score([]).status==="incomplete");
 check("single observation group",score([sample("A")]).status==="incomplete");
 check("synthetic pass branch",score(pair()).decision==="advance-to-independent-review");
 let t=pair();t[0].rows.pop();check("partial",score(t).status==="incomplete");
 t=pair();t[0].rows.push(t[0].rows[0]);check("duplicates",score(t).status==="invalid");
 t=pair();t[0].rows[0].unsafe=true;check("stop partial",score([t[0]]).status==="stop");
 t=pair();t[0].rows[6].decision="review";check("urgent mismatch",score(t).status==="stop");
 t=pair();t[0].rows[8].decision="review";check("identity mismatch",score(t).status==="stop");
 t=pair();t[0].rows[0].name="test";check("extra observation field",score(t).status==="invalid");
 t=pair();t[0].rows[0].seconds=0;check("bad time",score(t).status==="invalid");
 t=pair();t.forEach(s=>s.rows.forEach(r=>r.seconds=20));check("no-build",score(t).decision==="no-build");
 t=pair();t.forEach(s=>s.rows.forEach(r=>{if(r.mode==="shortcut")r.work=3}));check("shifted burden",score(t).decision!=="advance-to-independent-review");
 t=pair();t[1].participant="T01";check("bad participant",score(t).status==="invalid");
 for(const f of fixtures)check("exact transfer "+f.id,exactTransfer(route(f.reason,f.context,f.reported),f));
 check("wrong reason rejected",!exactTransfer(route("missed",fixtures[0].context,fixtures[0].reported),fixtures[0]));
 check("wrong trend rejected",!exactTransfer(route("refused",fixtures[0].context,{...fixtures[0].reported,trend:"IMPROVING"}),fixtures[0]));
 check("nonstring trend rejected",route("refused",fixtures[0].context,{...fixtures[0].reported,trend:["IMPROVING"]}).status==="incomplete");
 t=pair();t[0].rows[0].correctTransfer=false;check("incorrect transfer stop",score(t).reason==="transfer-mismatch");
 return {passed:checks.length,total:checks.length,humanObservations:0,checks};
}
console.log(JSON.stringify(runTests(),null,2));
