import https from 'node:https';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {passwordMatches} from './family-crypto.mjs';
import {ownerCredentialsFromEnvironment,ownerIdentity,ownerTotp} from './owner-credentials.mjs';

const digest=value=>createHash('sha256').update(value).digest('hex');
const cookieName='__Host-mano-owner';
const routes=new Set(['/family','/accounts','/disable','/staff/list','/staff/pharmacies','/staff/create','/staff/access','/staff/setup','/overview','/audit','/pharmacy/create','/pharmacy/access']);
const loginPage=(nonce,usernameRequired,basePath)=>`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورود مدیر مانوکید</title><style nonce="${nonce}">*{box-sizing:border-box}body{font-family:Tahoma,Arial,sans-serif;background:#f6f7f3;color:#203b34;padding:20px}main{max-width:420px;margin:8vh auto;background:#fff;border:1px solid #d6e0d9;border-radius:20px;padding:24px}input,button{width:100%;padding:13px;margin:8px 0;border:1px solid #aebfb7;border-radius:10px;font-size:16px}button{background:#28644f;color:white;border:0;min-height:44px}p{line-height:1.8}</style><main><h1>ورود مدیر مانوکید</h1><p>ورود خصوصی مالک؛ جدا از حساب خانواده و پنل داروساز.</p><p>فقط مدیر اصلی. رمز شخصی و کد برنامه احراز هویت.</p><form id="login">${usernameRequired?'<label>نام کاربری مدیر<input name="username" dir="ltr" autocomplete="username" required maxlength="40"></label>':''}<label>رمز مدیر<input type="password" name="password" autocomplete="current-password" required maxlength="256"></label><label>کد شش رقمی برنامه احراز هویت<input name="otp" dir="ltr" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9۰-۹٠-٩]{6}" maxlength="6" required></label><button>ورود امن</button></form><p id="status" role="status"></p></main><script nonce="${nonce}">const f=document.getElementById('login'),s=document.getElementById('status'),b=f.querySelector('button');f.onsubmit=async e=>{e.preventDefault();b.disabled=true;const d=new FormData(f),otp=String(d.get('otp')).replace(/[۰-۹]/g,x=>String(x.charCodeAt(0)-1776)).replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-1632));try{const r=await fetch('${basePath}/owner/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...(${usernameRequired?'true':'false'}?{username:d.get('username')}:{}),password:d.get('password'),otp})});if(r.ok)location.replace('${basePath}/');else s.textContent='ورود تأیید نشد یا محدودیت تلاش فعال است.';}catch{s.textContent='اتصال برقرار نشد.';}finally{f.reset();b.disabled=false;}};</script></html>`;
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));}
function same(a,b){return a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));}
const setCookie=(value,age,basePath)=> (basePath?'__Secure-mano-owner-web':cookieName)+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path='+(basePath||'/')+'; Max-Age='+age;
async function body(req){const chunks=[];let n=0;for await(const chunk of req){n+=chunk.length;if(n>2048)throw Error('Invalid request');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
export function createOwnerGateway({origin,internalOrigin,internalToken,salt,hash,totpSecret,username=null,clock=Date.now,matchPassword=passwordMatches,basePath='',trustedEdge=null,limited=false}){
 const site=new URL(origin),inside=new URL(internalOrigin);
 if(!['','/admin'].includes(basePath)|| (basePath==='/admin'&&(!limited||typeof trustedEdge!=='function'||username===null)) || (!basePath&&(limited||trustedEdge!==null)))throw Error('Invalid owner gateway boundary');
 const activeCookie=basePath?'__Secure-mano-owner-web':cookieName;
 if(username!==null)ownerIdentity(username,'Owner');
 if(site.protocol!=='https:'||site.origin!==origin||site.username||site.password||
 inside.protocol!=='http:'||inside.hostname!=='127.0.0.1'||inside.origin!==internalOrigin||
 !/^[a-f0-9]{64}$/.test(internalToken)||!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{64}$/.test(hash)||
 !Buffer.isBuffer(totpSecret)||totpSecret.length!==20)throw Error('Invalid owner gateway configuration');
 // Single administrator, one process, one session. Startup invalidates existing sessions
 // and rejects TOTP from the startup time step to prevent restart replay.
 let lastStep=Math.floor(clock()/30000),session=null,windowAt=clock(),attempts=0,busy=false;
 return async(req,res)=>{
  const nonce=randomBytes(16).toString('base64');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Strict-Transport-Security','max-age=31536000');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'");
  if(!(basePath?trustedEdge(req):req.socket.encrypted)||req.headers.host!==site.host)return json(res,403,{ok:false});
  const path=basePath?(req.url===basePath?'/':req.url?.startsWith(basePath+'/')?req.url.slice(basePath.length):null):req.url;
  if(!path)return json(res,404,{ok:false});
  const value=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith(activeCookie+'='))?.slice(activeCookie.length+1);
  const now=clock();
  const valid=Boolean(session&&/^[a-f0-9]{64}$/.test(value??'')&&same(digest(value),session.digest)&&now<session.expires&&now-session.last<300000);
  if(req.method==='GET'&&path==='/'){
   if(!valid){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(loginPage(nonce,username!==null,basePath));}
   session.last=now;
   try{
    const result=await fetch(inside.origin+'/',{redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!result.ok)throw Error();
    res.setHeader('Content-Security-Policy',result.headers.get('content-security-policy'));
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(await result.text());
   }catch{return json(res,503,{ok:false});}
  }
  if(req.method!=='POST'||req.headers.origin!==site.origin||req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']!==undefined&&req.headers['sec-fetch-site']!=='same-origin'))return json(res,403,{ok:false});
  if(path==='/owner/login'){
   if(now-windowAt>=900000){attempts=0;windowAt=now;}
   if(attempts>=5||busy)return json(res,429,{ok:false});
   attempts++;busy=true;
   try{
    const input=await body(req);
    if(!input||Object.keys(input).length!==(username===null?2:3)||(username!==null&&typeof input.username!=='string')||typeof input.password!=='string'||input.password.length>256||typeof input.otp!=='string'||!/^[0-9]{6}$/.test(input.otp))return json(res,401,{ok:false});
    const step=Math.floor(clock()/30000);
    // Reject future codes: a code accepted before restart must never be valid after restart.
    const accepted=[step-1,step].find(t=>t>lastStep&&same(ownerTotp(totpSecret,t),input.otp));
    const correct=await matchPassword(input.password,{salt,hash});
    if(!correct||accepted===undefined||(username!==null&&input.username!==username))return json(res,401,{ok:false});
    lastStep=accepted;attempts=0;windowAt=clock();
    const token=randomBytes(32).toString('hex');
    session={digest:digest(token),expires:clock()+1800000,last:clock()};
    res.setHeader('Set-Cookie',setCookie(token,1800,basePath));return json(res,200,{ok:true});
   }catch{return json(res,401,{ok:false});}finally{busy=false;}
  }
  if(!valid)return json(res,401,{ok:false});
  if(path==='/owner/logout'){
   session=null;res.setHeader('Set-Cookie',setCookie('',0,basePath));return json(res,200,{ok:true});
  }
  if(!routes.has(path)||(limited&&['/family','/accounts','/disable'].includes(path)))return json(res,404,{ok:false});
  try{
   const input=await body(req);
   // Recheck after reading the body, before forwarding. Never forward external headers or cookies.
   if(!session||!same(digest(value),session.digest)||clock()>=session.expires||clock()-session.last>=300000)return json(res,401,{ok:false});
   session.last=clock();
   const result=await fetch(inside.origin+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json','Origin':inside.origin,'Authorization':'Bearer '+internalToken},body:JSON.stringify(input)});
   res.writeHead(result.status,{'Content-Type':'application/json; charset=utf-8'});return res.end(await result.text());
  }catch{return json(res,503,{ok:false});}
 };
}
// Deliberately bind to a dedicated private/VPN IPv4 interface, not a public listener.
export function privateOwnerBind(ip){
 if(typeof ip!=='string'||!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip))return false;
 const a=ip.split('.').map(Number);
 return a.every(v=>v>=0&&v<=255)&&(a[0]===10||(a[0]===172&&a[1]>=16&&a[1]<=31)||(a[0]===192&&a[1]===168)||(a[0]===100&&a[1]>=64&&a[1]<=127));
}
async function main(){
 const env=process.env;
 if(env.MANO_CARE_OWNER_REMOTE_ENABLED!=='true'||env.MANO_CARE_OWNER_PANEL_ENABLED!=='true'||!privateOwnerBind(env.MANO_OWNER_BIND_IP))throw Error('Private owner interface required');
 const port=Number(env.MANO_OWNER_PORT??443),site=new URL(env.MANO_OWNER_ORIGIN);
 const credentials=ownerCredentialsFromEnvironment(env);
 const totpHex=credentials?.totpSecret??env.MANO_OWNER_TOTP_SECRET;
 const {createOwnerPanel,openOwnerDatabase,ownerServices}=await import('./owner-panel.mjs');
 if(!Number.isInteger(port)||port<1||port>65535||Number(site.port||443)!==port||!/^[a-f0-9]{40}$/.test(totpHex??''))throw Error('Invalid owner configuration');
 const {pool,databaseTls}=await openOwnerDatabase(env);
 let local,server;
 try{
  if(!databaseTls)throw Error('Verified TLS database required');
  const {rows:[r]}=await pool.query("SELECT to_regclass('mano_care.owner_audit') IS NOT NULL AS audit");
  if(!r.audit)throw Error('Owner audit migration required');
  const panel=createOwnerPanel({...ownerServices(pool,env,databaseTls),remote:true,ownerProfile:credentials?{username:credentials.username,displayName:credentials.displayName}:null});
  local=panel.server;local.listen(0,'127.0.0.1');await once(local,'listening');
  const handler=createOwnerGateway({origin:site.origin,internalOrigin:'http://127.0.0.1:'+local.address().port,internalToken:panel.token,username:credentials?.username??null,salt:credentials?.salt??env.MANO_OWNER_PASSWORD_SALT,hash:credentials?.hash??env.MANO_OWNER_PASSWORD_HASH,totpSecret:Buffer.from(totpHex,'hex')});
  server=https.createServer({key:readFileSync(env.MANO_OWNER_TLS_KEY_FILE),cert:readFileSync(env.MANO_OWNER_TLS_CERT_FILE),minVersion:'TLSv1.2'},handler);
  server.requestTimeout=15000;server.headersTimeout=5000;server.maxHeadersCount=32;
  server.listen(port,env.MANO_OWNER_BIND_IP);await once(server,'listening');
  console.log('Private owner gateway ready; open configured HTTPS origin over trusted private network.');
  const stop=()=>server.close();process.once('SIGINT',stop);process.once('SIGTERM',stop);
  await once(server,'close');
 }finally{if(local?.listening)await new Promise(r=>local.close(r));await pool.end();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error('Private owner gateway unavailable; check configuration, TLS and audit migration.');process.exitCode=1;});
