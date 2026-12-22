import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import pg from 'pg';
import ts from 'typescript';
import {chromium} from 'playwright';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {fileURLToPath} from 'node:url';
import {digest,databaseOptions} from './policy.mjs';
import {createStageServer} from './server.mjs';
import {once} from 'node:events';
import {startBrowserBridge} from './browser-bridge.mjs';

const token=()=>randomBytes(32).toString('base64url');
let admin,running,bridge,browser;
let phase='configuration';
try{
 const url=new URL(process.env.MANO_TEST_ADMIN_URL||'invalid:');
 if(url.hostname!=='127.0.0.1'||url.pathname!=='/mano_stage')throw new Error('CI only');
 admin=new pg.Pool({connectionString:url.href});
 await admin.query("CREATE ROLE mano_stage_app LOGIN PASSWORD 'ci-synthetic-only-password'");
 await admin.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
 await admin.query(await readFile(new URL('./care-loop.sql',import.meta.url),'utf8'));
 const account=async role=>{
  const id=randomUUID(),secret=token();
  await admin.query('INSERT INTO mano_stage.accounts(id,role) VALUES($1,$2)',[id,role]);
  await admin.query("INSERT INTO mano_stage.sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '20 minutes')",[digest(secret),id]);
  return {id,secret};
 };
 const a=await account('parent'),b=await account('parent'),p=await account('pharmacist'),pharmacy=randomUUID();
 await admin.query('INSERT INTO mano_stage.pharmacies(id) VALUES($1)',[pharmacy]);
 await admin.query('INSERT INTO mano_stage.memberships(account_id,pharmacy_id,active) VALUES($1,$2,true)',[p.id,pharmacy]);
 const env={MANO_INDEPENDENT_STAGE_ENABLED:'true',MANO_STAGE_ACCESS_TOKEN:token(),MANO_STAGE_CARE_ENABLED:'true',
   MANO_STAGE_DATABASE_URL:'postgresql://mano_stage_app:ci-synthetic-only-password@'+url.host+'/mano_stage',MANO_STAGE_DB_TLS:'private-test'};
 phase='private host startup';
 const pool=new pg.Pool(databaseOptions(env));
 const server=createStageServer(pool,env);
 running={server,close:async()=>{await new Promise(resolve=>server.close(resolve));await pool.end();}};
 server.listen(0,'127.0.0.1');await once(server,'listening');
 bridge=await startBrowserBridge({upstreamPort:server.address().port,operatorToken:env.MANO_STAGE_ACCESS_TOKEN,syntheticOnly:true,careEnabled:true});
 phase='browser startup';
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'fa-IR',reducedMotion:'reduce'});
 const evidenceDir=new URL('./review-evidence/',import.meta.url);
 await mkdir(evidenceDir,{recursive:true});
 const capture=async name=>{await page.screenshot({path:fileURLToPath(new URL(name+'.png',evidenceDir)),fullPage:true,animations:'disabled'});};
 await context.addCookies([{name:'mano_harness',value:bridge.cookie,url:bridge.origin,httpOnly:true,sameSite:'Strict'}]);
 const page=await context.newPage();
 let leaked=false;
 page.on('request',req=>{if(req.headers()['x-mano-operator-token']||req.headers()['x-mano-stage-token'])leaked=true;});
 await page.route(bridge.origin+'/harness',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fa" dir="rtl"><title>MANO synthetic harness</title><link rel="stylesheet" href="/review.css"><main style="max-width:640px;margin:auto;padding:16px"><div id="care-review-root"></div></main></html>'}));
 for(const name of ['independentStageClient','independentBrowserTransport']){
  const source=await readFile(new URL('../src/online/'+name+'.ts',import.meta.url),'utf8');
  const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  await page.route(bridge.origin+'/'+name+'.js',r=>r.fulfill({contentType:'text/javascript',body:js}));
 }
 phase='React review bundle';
 const built=await build({
  root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'error',plugins:[react(),tailwindcss()],
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{write:false,minify:false,lib:{entry:fileURLToPath(new URL('./care-review-entry.tsx',import.meta.url)),formats:['es'],fileName:'care-review'}}
 });
 const chunks=(Array.isArray(built)?built:[built]).flatMap(o=>o.output).filter(x=>x.type==='chunk');
 assert.equal(chunks.length,1);
 const assets=(Array.isArray(built)?built:[built]).flatMap(o=>o.output).filter(x=>x.type==='asset'&&x.fileName.endsWith('.css'));
 assert.equal(assets.length,1);
 await page.route(bridge.origin+'/review.css',r=>r.fulfill({contentType:'text/css',body:assets[0].source}));
 await page.route(bridge.origin+'/care-review.js',r=>r.fulfill({contentType:'text/javascript',body:chunks[0].code}));
 phase='review document load';
 await page.goto(bridge.origin+'/harness');
 const mount=async(role,session)=>page.evaluate(async ({role,session,pharmacy})=>{
   const ui=await import('/care-review.js');ui.mountReview(role,session,pharmacy);
 },{role,session,pharmacy});
 const button=name=>page.getByRole('button',{name,exact:true});
 phase='parent review mount';
 await mount('parent',a.secret);
 await page.getByRole('heading',{name:'مراقبت خانواده'}).waitFor();
 await capture('01-family-home');
 phase='parent create profile';
 await button('انتخاب پرونده آزمایشی').click();
 await button('ساخت پرونده نمونه').click();
 const fixture=page.getByRole('button',{name:/demo-review-/});
 await fixture.waitFor();
 const fixtureName=await fixture.innerText();
 await capture('02-child-profile');
 await fixture.click();
 await page.getByRole('checkbox').check();
 phase='parent consent';
 await button('اعطای دسترسی').click();
 await button('تازه‌سازی کارت‌ها').waitFor();
 await page.getByRole('checkbox').waitFor();
 await page.waitForFunction(()=>!document.querySelector('button:disabled') || !Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='تازه‌سازی کارت‌ها')?.disabled);
 phase='pharmacist issue review';
 await mount('pharmacist',p.secret);
 await page.getByRole('heading',{name:'پنل آزمایشی داروساز'}).waitFor();
 await button('پرونده کودک').click();
 await button(fixtureName).click();
 await page.getByRole('checkbox').check();
 await button('صدور کارت مراقبت آزمایشی').click();
 await page.getByText('صادر شده',{exact:true}).waitFor();
 await capture('03-pharmacist-card');
 phase='parent followup review';
 await mount('parent',a.secret);
 await page.getByRole('heading',{name:'مراقبت خانواده'}).waitFor();
 await button('پرونده کودک').click();
 await button(fixtureName).click();
 await button('تأیید دریافت').click();
 await button('درخواست پیگیری').click();
 await page.getByText('در انتظار پیگیری',{exact:true}).waitFor();
 await capture('04-family-followup');
 await mount('pharmacist',p.secret);
 await page.getByRole('heading',{name:'پنل آزمایشی داروساز'}).waitFor();
 await button('پرونده کودک').click();
 await button(fixtureName).click();
 phase='pharmacist close review';
 await button('بستن پیگیری آزمایشی').click();
 await page.getByText('پیگیری بسته شد',{exact:true}).waitFor();
 await capture('05-followup-closed');
 await page.evaluate(async()=>{const ui=await import('/care-review.js');ui.unmountReview();});
 console.log('PERSIAN CARE REVIEW UI: PASS');
 phase='browser adapter assertions';
 const result=await page.evaluate(async({a,b,p,pharmacy})=>{
  const {IndependentStageClient}=await import('/independentStageClient.js');
  const {privateBrowserTransport}=await import('/independentBrowserTransport.js');
  const clients=[a,b,p].map(t=>{const c=new IndependentStageClient(true,privateBrowserTransport(true,true));c.setSession(t);return c;});
  const [parent,other,pharmacist]=clients;
  const id=await parent.create('demo-browser',24);
  const checks=[];
  checks.push((await parent.list()).some(x=>x.id===id));
  checks.push(!(await other.list()).some(x=>x.id===id));
  checks.push(!(await pharmacist.list()).some(x=>x.id===id));
  try{await other.grant(id,pharmacy,true);checks.push(false);}catch{checks.push(true);}
  await parent.grant(id,pharmacy,true);
  checks.push((await pharmacist.list()).some(x=>x.id===id));
  const card=await pharmacist.issueCare(id,pharmacy,true);
  checks.push((await parent.listCare(id)).some(x=>x.id===card&&x.state==='issued'));
  try{await other.listCare(id);checks.push(false);}catch{checks.push(true);}
  await parent.transitionCare(id,card,'acknowledged');
  await parent.transitionCare(id,card,'followup_requested');
  checks.push((await pharmacist.listCare(id)).some(x=>x.id===card&&x.state==='followup_requested'));
  await pharmacist.transitionCare(id,card,'closed');
  checks.push((await parent.listCare(id)).some(x=>x.id===card&&x.state==='closed'));
  await parent.revoke(id,pharmacy);
  try{await pharmacist.listCare(id);checks.push(false);}catch{checks.push(true);}
  checks.push(!(await pharmacist.list()).some(x=>x.id===id));
  for(const c of clients){await c.logout();try{await c.list();checks.push(false);}catch{checks.push(true);}}
  checks.push(!document.cookie.includes('mano_harness'));
  return checks;
 },{a:a.secret,b:b.secret,p:p.secret,pharmacy});
 assert.equal(result.length,15);assert.ok(result.every(Boolean));assert.equal(leaked,false);
 phase='server logout verification';
 const {rows:[r]}=await admin.query('SELECT count(*)::int AS n FROM mano_stage.sessions WHERE account_id=ANY($1::uuid[]) AND revoked_at IS NOT NULL',[[a.id,b.id,p.id]]);
 assert.equal(r.n,3);
 await writeFile(new URL('result.json',evidenceDir),JSON.stringify({syntheticOnly:true,commit:process.env.GITHUB_SHA||'local',reactCareFlow:'pass',browserAssertions:result.length,allPassed:true,serverLogout:'pass',operatorHeadersExposed:false},null,2));
 console.log('BROWSER + PRIVATE LOOPBACK BRIDGE + POSTGRES: PASS');
}catch(e){console.error('BROWSER PRIVATE INTEGRATION: FAIL',phase,e.name); if(phase==='React review bundle') console.error('Bundle failure category:',e.code||'BUILD_ERROR');process.exitCode=1;}
finally{if(browser)await browser.close();if(bridge)await bridge.close();if(running)await running.close();if(admin)await admin.end();}
