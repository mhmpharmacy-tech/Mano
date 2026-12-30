import {constants, lstatSync, openSync, fstatSync, readFileSync, closeSync} from 'node:fs';
import {join} from 'node:path';
import {checkServerIdentity} from 'node:tls';
import {once} from 'node:events';
import {isIP} from 'node:net';
import {readOwnerCredentials} from './owner-credentials.mjs';
import {createOwnerGateway} from './owner-remote.mjs';
import {limitedOwnerServices,limitedOwnerRole,verifyLimitedOwnerPool} from './owner-web-services.mjs';

const root='/run/mano-client-secrets/app/owner-web';
function readProtected(directory,name,limit=131072){
 const dir=lstatSync(directory),uid=process.getuid();
 if(!dir.isDirectory()||dir.isSymbolicLink()||dir.uid!==uid||(dir.mode&0o777)!==0o700)throw Error('Owner private directory required');
 const fd=openSync(join(directory,name),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=fstatSync(fd);if(!s.isFile()||s.uid!==uid||s.nlink!==1||(s.mode&0o777)!==0o600||s.size<2||s.size>limit)throw Error('Owner secret file unsuitable');return readFileSync(fd,'utf8');}finally{closeSync(fd);}
}
export function readOwnerConnection(env,directory=root){
 if(env.MANO_CARE_OWNER_WEB_ENABLED!=='true'||env.MANO_CARE_STAFF_EMAIL_ENABLED!=='true'||env.MANO_CARE_MOUNTED_SECRETS_ENABLED!=='true'||
 env.MANO_CARE_DB_TRANSPORT!=='tls'||env.MANO_CARE_OPERATOR_URL||env.MANO_CARE_OWNER_REMOTE_ENABLED==='true'||env.MANO_OWNER_CREDENTIALS_FILE||
 env.MANO_OWNER_PASSWORD_SALT||env.MANO_OWNER_PASSWORD_HASH||env.MANO_OWNER_TOTP_SECRET||!env.MANO_CARE_DB_CA_FILE)throw Error('Independent owner web configuration required');
 const config=JSON.parse(readProtected(directory,'connection.json',4096));
 if(!config||typeof config.url!=='string'||Object.keys(config).length!==1)throw Error('Invalid owner connection');
 const url=new URL(config.url),care=new URL(env.MANO_CARE_DATABASE_URL);
 if(!['postgresql:','postgres:'].includes(url.protocol)||url.username!==limitedOwnerRole||!url.password||url.password===care.password||url.pathname!=='/mano_care'||url.search||url.hash||
 url.hostname!==care.hostname||(url.port||'5432')!==(care.port||'5432'))throw Error('Owner connection must target the same database with separate role');
 const cert=readProtected(directory,'client.crt'),key=readProtected(directory,'client.key');
 if(!env.MANO_CARE_DB_CLIENT_CERT_FILE||cert.trim()===readFileSync(env.MANO_CARE_DB_CLIENT_CERT_FILE,'utf8').trim())throw Error('Separate owner TLS identity required');
 return {connectionString:config.url,ssl:{rejectUnauthorized:true,ca:readFileSync(env.MANO_CARE_DB_CA_FILE,'utf8'),
 cert,key,checkServerIdentity:(_name,cert)=>checkServerIdentity(url.hostname,cert)}};
}
export function ownerEdgeChecker(site,peers){
 if(!(peers instanceof Set)||!peers.size||[...peers].some(ip=>!isIP(ip)||ip==='0.0.0.0'||ip==='::'))throw Error('Exact trusted edge required');
 return req=>{
  const raw=String(req.socket.remoteAddress??'').trim();
  const ip=raw.startsWith('::ffff:')&&isIP(raw.slice(7))===4?raw.slice(7):raw;
  return peers.has(ip)&&req.headers.host===site.host&&req.headers['x-forwarded-proto']==='https';
 };
}
export async function prepareOwnerWeb(env,site,peers,{directory=root}={}){
 const credentials=readOwnerCredentials(join(directory,'credentials.json'));
 const connection=readOwnerConnection(env,directory),{default:pg}=await import('pg');
 const pool=new pg.Pool({...connection,max:2,connectionTimeoutMillis:4000,idleTimeoutMillis:15000,statement_timeout:5000,application_name:'mano-owner-limited'});
 pool.on('error',()=>console.error('Owner limited database unavailable'));
 let panel;
 try{
  await verifyLimitedOwnerPool(pool);
  const {createOwnerPanel}=await import('./owner-panel.mjs');
  panel=createOwnerPanel({...limitedOwnerServices(pool,env),remote:true,limited:true,basePath:'/admin',ownerProfile:{username:credentials.username,displayName:credentials.displayName}});
  panel.server.listen(0,'127.0.0.1');await once(panel.server,'listening');
  const handler=createOwnerGateway({origin:site.origin,internalOrigin:'http://127.0.0.1:'+panel.server.address().port,internalToken:panel.token,username:credentials.username,salt:credentials.salt,hash:credentials.hash,totpSecret:Buffer.from(credentials.totpSecret,'hex'),basePath:'/admin',limited:true,trustedEdge:ownerEdgeChecker(site,peers)});
  return {handler,close:async()=>{if(panel.server.listening){panel.server.closeAllConnections();await new Promise(resolve=>panel.server.close(resolve));}await pool.end();}};
 }catch(error){if(panel?.server.listening){panel.server.closeAllConnections();await new Promise(resolve=>panel.server.close(resolve));}await pool.end().catch(()=>{});throw error;}
}
