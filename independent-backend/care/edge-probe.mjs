// Optional bounded synthetic ingress attestation; no authentication bypass or DB access.
// A private mounted nonce authorizes only this diagnostic. Never use it to grant Care.
import {closeSync,constants,fstatSync,lstatSync,openSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
const root='/run/mano-client-secrets/app',noncePattern=/^[a-f0-9]{64}$/;
export function loadEdgeProbe(env=process.env,directory=root,now=Date.now()){
 if(env.MANO_CARE_EDGE_PROBE_ENABLED!=='true')return null;
 let fd;
 try{
  const dir=lstatSync(directory),uid=process.getuid();
  if(!dir.isDirectory()||dir.uid!==uid||(dir.mode&0o777)!==0o700)throw Error();
  fd=openSync(join(directory,'edge-probe.json'),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  const stat=fstatSync(fd);
  if(!stat.isFile()||stat.uid!==uid||stat.nlink!==1||(stat.mode&0o777)!==0o600||stat.size<2||stat.size>512)throw Error();
  const data=JSON.parse(readFileSync(fd,'utf8'));
  if(!data||Object.keys(data).length!==2||typeof data.nonce!=='string'||!noncePattern.test(data.nonce)||
   !Number.isSafeInteger(data.expiresAt)||data.expiresAt<=now||data.expiresAt>now+15*60*1000)throw Error();
  return createEdgeProbe(data);
 }catch{return null;}finally{if(fd!==undefined)closeSync(fd);}
}
function peerAddress(value){
 const p=String(value??'').trim();
 return p.startsWith('::ffff:')&&isIP(p.slice(7))===4?p.slice(7):p;
}
export function createEdgeProbe({nonce,expiresAt},clock=Date.now){
 if(typeof nonce!=='string'||!noncePattern.test(nonce)||!Number.isSafeInteger(expiresAt))throw Error('Invalid diagnostic');
 let remaining=12;
 const expected=Buffer.from(nonce,'hex');
 return (req,res)=>{
  if(req.url!=='/api/care/edge-probe')return false;
  const h=req.headers;
  const supplied=h['x-mano-edge-proof'];
  const peer=peerAddress(req.socket.remoteAddress);
  const valid=req.method==='POST'&&clock()<expiresAt&&remaining>0&&typeof supplied==='string'&&noncePattern.test(supplied)&&
    timingSafeEqual(expected,Buffer.from(supplied,'hex'))&&!h.cookie&&!h['transfer-encoding']&&
    (!h['content-length']||h['content-length']==='0')&&isIP(peer);
  const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
  if(!valid){res.writeHead(404,headers);res.end('{"code":"NOT_FOUND"}');return true;}
  remaining--;
  // Do not echo header values, nonce, client IP or any request body. Only this
  // socket's peer and exact trusted-edge conditions are exposed to the nonce holder.
  res.writeHead(200,headers);res.end(JSON.stringify({peer,hostMatches:h.host==='manokid.com',schemeHttps:h['x-forwarded-proto']==='https',schemeHttp:h['x-forwarded-proto']==='http'}));
  return true;
 };
}
