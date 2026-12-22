#!/usr/bin/env node
// Isolated, one-shot read-only DevOps diagnostic. Never import into the web app.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const stages=['validate','lookup','rate-limit','recipient-decryption','challenge-transaction','mail-send','mail-failure-cleanup'];
const sql=['42501','42P01','42703','23503','23505','23514','23502','40001','40P01','57014','08006','08003','08001','22P02','25P02','unknown'];
const smtp=['EAUTH','ECONNECTION','ETIMEDOUT','ESOCKET','ETLS','EENVELOPE','EMESSAGE','EDNS','unknown'];
const reply=[421,450,451,452,454,500,501,503,530,534,535,550,551,552,553,554];
const checks=['success','failure','cancelled','timed_out','action_required','neutral','skipped','stale','startup_failure','pending','unknown'];
const allowed=(list,value)=>list.includes(value)?value:'unknown';
const increment=(obj,key)=>{obj[key]=(obj[key]??0)+1;};
export function summarizeLogs(payload) {
  const summary={http500:0,http503:0,familyStages:{},sqlStates:{},smtpCategories:{},smtpResponses:{}};
  let nodes=0;
  function walk(value,depth=0) {
    if(++nodes>20000||depth>12||value===null)return;
    if(typeof value==='string') {
      if(value.length>4096)return;
      const i=value.indexOf('{');
      if(i<0)return;
      try{walk(JSON.parse(value.slice(i)),depth+1);}catch{}
      return;
    }
    if(typeof value!=='object')return;
    if(Array.isArray(value)){for(const child of value)walk(child,depth+1);return;}
    // Recognize only our own fixed telemetry events. Never copy free text or identifiers.
    if(value.event==='http-server-error'){
      if(value.status===500)summary.http500++;
      if(value.status===503)summary.http503++;
      return;
    }
    if(value.event==='care-family-begin-failed'){
      increment(summary.familyStages,allowed(stages,value.stage));
      increment(summary.sqlStates,allowed(sql,value.sqlState));
      return;
    }
    if(value.event==='care-family-smtp-failed'){
      increment(summary.smtpCategories,allowed(smtp,value.code));
      increment(summary.smtpResponses,allowed(reply,value.responseCode));
      return;
    }
    for(const child of Object.values(value))walk(child,depth+1);
  }
  walk(payload);return summary;
}
export function summarizeChecks(payload) {
  const summary={};
  if(!Array.isArray(payload?.check_runs))throw Error('GITHUB_SCHEMA');
  for(const run of payload.check_runs.slice(0,100)){
    if(run===null||typeof run!=='object')continue;
    increment(summary,run.status==='completed'?allowed(checks,run.conclusion):'pending');
  }
  return summary;
}
function required(env,key) {
  const value=env[key];
  if(typeof value!=='string'||!value.trim()||/[\r\n]/.test(value))throw Error('MISSING_OR_INVALID_'+key);
  return value;
}
async function requestJson(url,options={},fetcher=fetch) {
  const res=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error('UPSTREAM_HTTP_'+res.status);
  if(!res.body)throw Error('UPSTREAM_NO_BODY');
  const reader=res.body.getReader();
  const chunks=[];let bytes=0;
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;
      if(bytes>2_000_000)throw Error('UPSTREAM_BODY_LIMIT');chunks.push(Buffer.from(value));}
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally {await reader.cancel().catch(()=>{});}
}
export async function collect(env=process.env,fetcher=fetch) {
  const app=required(env,'MANO_DEVOPS_LIARA_APP');
  if(!/^[a-z0-9][a-z0-9-]{0,62}$/.test(app))throw Error('INVALID_APP');
  const token=required(env,'MANO_DEVOPS_LIARA_TOKEN');
  const url=new URL('https://api.liara.ir/v2/projects/'+app+'/logs');
  const now=Math.floor(Date.now()/1000);
  url.searchParams.set('start',String(now-3600));url.searchParams.set('end',String(now));
  if(env.MANO_DEVOPS_LIARA_TEAM){
    if(!/^[a-f0-9]{24}$/.test(env.MANO_DEVOPS_LIARA_TEAM))throw Error('INVALID_TEAM');
    url.searchParams.set('teamID',env.MANO_DEVOPS_LIARA_TEAM);
  }
  const logs=await requestJson(url,{headers:{Authorization:'Bearer '+token}},fetcher);
  if(!Array.isArray(logs?.data))throw Error('LIARA_LOG_SCHEMA');
  const gh=await requestJson('https://api.github.com/repos/mhmpharmacy-tech/Mano/commits/main/check-runs?per_page=100',
    {headers:{Accept:'application/vnd.github+json','User-Agent':'mano-devops-readonly'}},fetcher);
  return {windowMinutes:60,coverage:'limited to returned log lines and first 100 check runs',logs:summarizeLogs(logs.data),checks:summarizeChecks(gh)};
}
export async function advise(summary,env=process.env,fetcher=fetch) {
  if(env.MANO_DEVOPS_AI_ENABLED!=='true')throw Error('AI_NOT_ENABLED');
  const base=required(env,'MANO_DEVOPS_AI_BASE_URL');
  if(!/^https:\/\/ai\.liara\.ir\/api\/[a-f0-9]{24}\/v1\/?$/.test(base))throw Error('INVALID_AI_BASE_URL');
  const key=required(env,'MANO_DEVOPS_AI_KEY');
  const model='openai/gpt-6.3-astra';
  const data=await requestJson(base.replace(/\/$/,'')+'/chat/completions',{
    method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({model,stream:false,store:false,max_completion_tokens:1000,messages:[
      {role:'system',content:'You are MANO Kid read-only DevOps analyst. Answer in Persian. Separate evidence, uncertainty, and next verification. Counts are incomplete. Never claim an actual fix or deployment. No credentials, patient data, database changes, unsafe bypasses or executable actions. Output advisory text only.'},
      {role:'user',content:JSON.stringify(summary)}
    ]})
  },fetcher);
  const output=data?.choices?.[0]?.message?.content;
  if(typeof output!=='string'||!output.trim())throw Error('AI_EMPTY_RESPONSE');
  return output.slice(0,12000);
}
async function selfTest(){
  const raw={data:[{line:'prefix {"event":"http-server-error","status":500,"requestId":"SECRET"}'},{line:'{"event":"care-family-begin-failed","stage":"lookup","sqlState":"42501","email":"patient@example.com"}'},{line:'{"event":"care-family-smtp-failed","code":"EAUTH","responseCode":535,"password":"SECRET"}'},{line:'{"event":"care-family-begin-failed","stage":"SECRET","sqlState":"SECRET"}'}]};
  const s=summarizeLogs(raw);
  assert.equal(s.http500,1);assert.equal(s.sqlStates['42501'],1);assert.equal(s.smtpResponses['535'],1);
  assert.equal(s.familyStages.unknown,1);assert.ok(!/SECRET|patient@example/.test(JSON.stringify(s)));
  assert.deepEqual(summarizeChecks({check_runs:[{status:'completed',conclusion:'success',name:'SECRET'},{status:'queued'}]}),{success:1,pending:1});
  await assert.rejects(advise(s,{MANO_DEVOPS_AI_ENABLED:'false'}),/AI_NOT_ENABLED/);
  const calls=[];
  const mock=async(url,options)=>{calls.push({url:String(url),options});return new Response(JSON.stringify({choices:[{message:{content:'diagnostic only'}}]}));};
  await assert.rejects(advise(s,{MANO_DEVOPS_AI_ENABLED:'true',MANO_DEVOPS_AI_BASE_URL:'https://example.com',MANO_DEVOPS_AI_KEY:'SECRET'},mock),/INVALID_AI_BASE_URL/);
  assert.equal(calls.length,0);
  const out=await advise(s,{MANO_DEVOPS_AI_ENABLED:'true',MANO_DEVOPS_AI_BASE_URL:'https://ai.liara.ir/api/0123456789abcdef01234567/v1',MANO_DEVOPS_AI_KEY:'TEST_KEY'},mock);
  assert.equal(out,'diagnostic only');assert.equal(calls.length,1);assert.ok(!/TEST_KEY|SECRET|patient@example/.test(calls[0].options.body));
  const fixtures=[];
  const fixtureFetch=async(url,options)=>{
    fixtures.push({url:String(url),options});
    const result=fixtures.length===1?{data:[{metaData:{appletId:'SECRET'},values:[['1767254400000000000','{"event":"care-family-smtp-failed","code":"EAUTH","responseCode":535,"email":"patient@example.com"}']]}]}:{check_runs:[{status:'completed',conclusion:'success',name:'SECRET'}]};
    return new Response(JSON.stringify(result));
  };
  const collected=await collect({MANO_DEVOPS_LIARA_APP:'mano',MANO_DEVOPS_LIARA_TOKEN:'TEST_LIARA_TOKEN'},fixtureFetch);
  assert.equal(fixtures.length,2);
  assert.equal(new URL(fixtures[0].url).origin,'https://api.liara.ir');
  assert.equal(new URL(fixtures[0].url).pathname,'/v2/projects/mano/logs');
  assert.equal(fixtures[0].options.headers.Authorization,'Bearer TEST_LIARA_TOKEN');
  assert.equal(fixtures[1].options.headers.Authorization,undefined);
  assert.equal(fixtures[0].options.redirect,'error');
  assert.equal(collected.logs.smtpResponses['535'],1);
  assert.equal(collected.checks.success,1);
  assert.ok(!/SECRET|patient@example|TEST_LIARA_TOKEN/.test(JSON.stringify(collected)));
  console.log('MANO DevOps self-test passed');
}
async function main(){
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==='--self-test')return selfTest();
  if(args.length!==1||!['--dry-run','--analyze'].includes(args[0]))throw Error('USE_SELF_TEST_DRY_RUN_OR_ANALYZE');
  const summary=await collect();
  console.log(JSON.stringify(summary,null,2));
  if(args[0]==='--analyze')console.log(await advise(summary));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(()=>{console.error('MANO_DEVOPS_RUN_FAILED: verify configuration, network and permissions privately');process.exitCode=1;});
}
