import https from 'node:https';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { connectDatabase, verifyDatabase } from './database.mjs';

// Read-only connection gate. No invitation, session, child or clinical record is created.
export function checkedOrigin(value, disposable = false, liaraReview = false) {
  if (typeof value !== 'string') throw Error('ORIGIN');
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.origin !== value || url.username || url.password) throw Error('ORIGIN');
  const privateHost = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.manokid\.(?:ir|com)$/.test(url.hostname);
  const reviewApex=liaraReview && ['manokid.com','manokid.ir'].includes(url.hostname) && !url.port;
  if (!privateHost && !reviewApex && !(disposable && url.hostname === 'localhost')) throw Error('ORIGIN');
  return url;
}

function request(site, path, {method='GET',headers={},body,ca}={}) {
  return new Promise((resolve,reject) => {
    const req=https.request(new URL(path,site), {
      method,headers:{...headers,...(body?{'content-length':Buffer.byteLength(body)}:{})},
      rejectUnauthorized:true,...(ca?{ca}:{}),timeout:8000,
    }, res=>{
      const chunks=[];let bytes=0;
      res.on('data', chunk=>{bytes+=chunk.length;if(bytes>1024*1024)res.destroy(Error('RESPONSE_LIMIT'));else chunks.push(chunk);});
      res.on('error',reject);
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString('utf8')}));
    });
    req.on('timeout',()=>req.destroy(Error('TIMEOUT')));
    req.on('error',reject);
    req.end(body);
  });
}
function need(ok,code){if(!ok)throw Error(code);}
export async function probeCare(site,ca,expectedDatabaseTls=true) {
  const root=await request(site,'/',{ca});
  need(root.status===200&&String(root.headers['content-type']).includes('text/html'),'WEB_ENTRY');
  need(String(root.headers['content-security-policy']).includes("frame-ancestors 'none'"),'WEB_CSP');
  const ready=await request(site,'/api/care/ready',{ca,headers:{'x-mano-care':'1'}});
  const health=JSON.parse(ready.body);
  need(ready.status===200&&health.ready===true&&health.contract==='mano-care-v1'&&health.databaseTls===expectedDatabaseTls,'SERVICE_DATABASE');
  need(String(ready.headers['cache-control']).includes('no-store')&&!ready.headers['set-cookie'],'READY_CACHE');
  const denied=await request(site,'/api/care/session',{ca});
  need(denied.status===403,'API_GATE');
  const anonymous=await request(site,'/api/care/session',{ca,headers:{'x-mano-care':'1'}});
  need(anonymous.status===401&&JSON.parse(anonymous.body).code==='LOGIN_REQUIRED','AUTH_GATE');
  need(String(anonymous.headers['cache-control']).includes('no-store')&&!anonymous.headers['set-cookie'],'AUTH_CACHE');
  // Deliberately rejected before authentication or request body processing.
  const cross=await request(site,'/api/care/auth/login/begin',{ca,method:'POST',headers:{
    'x-mano-care':'1','origin':'https://untrusted.invalid','content-type':'application/json'
  },body:'{}'});
  need(cross.status===403&&!cross.headers['set-cookie'],'ORIGIN_GATE');
  return {https:true,webEntry:true,contentSecurityPolicy:true,serviceDatabase:true,apiGate:true,anonymousDenied:true,noStore:true,crossOriginDenied:true};
}
export async function connectionPreflight(env=process.env) {
  let phase='configuration',pool;
  try {
    need(env.MANO_CARE_PREFLIGHT_READONLY==='true','EXPLICIT_READONLY');
    const site=checkedOrigin(env.MANO_CARE_ORIGIN,env.MANO_CARE_TEST_DISPOSABLE==='true',env.MANO_CARE_LIARA_REVIEW==='true');
    phase='database';
    pool=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE,false,env);
    const {databaseTls}=await verifyDatabase(pool);
    phase='https';
    const ca=env.MANO_CARE_WEB_CA_FILE?readFileSync(env.MANO_CARE_WEB_CA_FILE,'utf8'):undefined;
    const checks=await probeCare(site,ca,databaseTls);
    return {ok:true,databaseTls,databaseRuntimeRole:true,...checks};
  } catch {
    // Never report a connection string, host, key, response body or raw error.
    return {ok:false,phase};
  } finally {if(pool)await pool.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await connectionPreflight();
  console.log(JSON.stringify(result));
  if(!result.ok)process.exitCode=1;
}
