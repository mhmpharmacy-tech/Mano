import {constants, lstatSync, openSync, fstatSync, readFileSync, closeSync, writeFileSync, fsyncSync, renameSync, unlinkSync} from 'node:fs';
import {dirname, isAbsolute, join} from 'node:path';
import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto';
import {passwordHash, passwordValue} from './family-crypto.mjs';
const schema='mano-owner-credentials-v1';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function equal(a,b){return a.length===b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b));}
export function ownerIdentity(username, displayName){
 if(typeof username!=='string'||!/^[a-z][a-z0-9._-]{2,39}$/.test(username))throw Error('Invalid owner username');
 if(typeof displayName!=='string'||displayName!==displayName.trim()||[...displayName].length<2||[...displayName].length>80||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(displayName))throw Error('Invalid owner name');
 return {username,displayName};
}
export function ownerTotp(secret, step){
 if(!Buffer.isBuffer(secret)||secret.length!==20||!Number.isSafeInteger(step)||step<0)throw Error('Invalid TOTP input');
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));
 const mac=createHmac('sha1',secret).update(counter).digest(),offset=mac[mac.length-1]&15;
 return String((mac.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');
}
export function ownerBase32(secret){
 if(!Buffer.isBuffer(secret)||secret.length!==20)throw Error('Invalid TOTP secret');
 let bits=0,value=0,out='';
 for(const byte of secret){value=(value<<8)|byte;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-=5))&31];}}
 return out;
}
export async function makeOwnerCredentials({username,displayName,password,secret,code,now=Date.now()}){
 const identity=ownerIdentity(username,displayName);
 if(!Buffer.isBuffer(secret)||secret.length!==20||typeof code!=='string'||!/^\d{6}$/.test(code))throw Error('Authenticator confirmation required');
 const step=Math.floor(now/30000);
 if(![step-1,step].some(t=>t>=0&&equal(ownerTotp(secret,t),code)))throw Error('Authenticator confirmation failed');
 const normalized=passwordValue(password);
 if(/^(admin|administrator|mano|manokid)[\d\s!@#$%_-]*$/i.test(normalized))throw Error('Choose a unique strong password');
 const {salt,hash}=await passwordHash(normalized);
 return {schema,...identity,salt,hash,totpSecret:secret.toString('hex')};
}
function validate(value){
 if(!value||Object.keys(value).sort().join(',')!=='displayName,hash,salt,schema,totpSecret,username'||value.schema!==schema||!/^[a-f0-9]{32}$/.test(value.salt)||!/^[a-f0-9]{64}$/.test(value.hash)||!/^[a-f0-9]{40}$/.test(value.totpSecret))throw Error('Invalid owner credentials');
 ownerIdentity(value.username,value.displayName);
 return value;
}
function checkedPath(path){
 if(typeof path!=='string'||!isAbsolute(path))throw Error('Absolute private credential path required');
 const parent=lstatSync(dirname(path));
 if(!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&0o077)!==0||(typeof process.getuid==='function'&&parent.uid!==process.getuid()))throw Error('Owner-only credential directory required');
 return path;
}
export function readOwnerCredentials(path){
 checkedPath(path);
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{
  const stat=fstatSync(fd);
  if(!stat.isFile()||(stat.mode&0o777)!==0o600||stat.nlink!==1||stat.size>4096||(typeof process.getuid==='function'&&stat.uid!==process.getuid()))throw Error('Unsafe owner credentials file');
  return validate(JSON.parse(readFileSync(fd,'utf8')));
 }finally{closeSync(fd);}
}
export function writeOwnerCredentials(path,record,{rotate=false}={}){
 checkedPath(path);validate(record);
 if(!rotate){
  const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
  try{writeFileSync(fd,JSON.stringify(record)+'\n');fsyncSync(fd);}catch(e){try{unlinkSync(path);}catch{}throw e;}finally{closeSync(fd);}
  return;
 }
 // Only the owner of the private directory may rotate. Never overwrite an unsafe target.
 readOwnerCredentials(path);
 const temp=join(dirname(path),'.owner-'+randomBytes(16).toString('hex'));
 let fd;
 try{fd=openSync(temp,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);writeFileSync(fd,JSON.stringify(record)+'\n');fsyncSync(fd);closeSync(fd);fd=undefined;renameSync(temp,path);}
 finally{if(fd!==undefined)closeSync(fd);try{unlinkSync(temp);}catch{}}
}
export function ownerCredentialsFromEnvironment(env=process.env){
 if(!env.MANO_OWNER_CREDENTIALS_FILE)return null;
 if(['MANO_OWNER_PASSWORD_SALT','MANO_OWNER_PASSWORD_HASH','MANO_OWNER_TOTP_SECRET'].some(k=>env[k]))throw Error('Duplicate owner credentials are prohibited');
 return readOwnerCredentials(env.MANO_OWNER_CREDENTIALS_FILE);
}
