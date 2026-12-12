import { createCipheriv, createDecipheriv, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { CareError } from './errors.mjs';
const derive = promisify(scrypt);
let hashing = false;
const options = { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };
export function emailAddress(value) {
  if (typeof value !== 'string') throw new CareError(400,'INVALID_INPUT');
  const email=value.trim().toLowerCase();
  if (email.length>254 || !/^[a-z0-9.!#$%&'*+/=?^`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(email) || email.includes('..')) throw new CareError(400,'INVALID_INPUT');
  return email;
}
export function familyKey(env=process.env) {
  if (!/^[a-f0-9]{64}$/.test(env.MANO_CARE_FAMILY_AUTH_KEY??'')) throw Error('Family authentication key unavailable');
  return Buffer.from(env.MANO_CARE_FAMILY_AUTH_KEY,'hex');
}
const subkey=(key,label)=>createHmac('sha256',key).update('mano-family-v1:'+label).digest();
export const emailLookup=(email,key)=>createHmac('sha256',subkey(key,'lookup')).update(emailAddress(email)).digest('hex');
export function encryptEmail(email,account,key) {
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',subkey(key,'email'),iv);
  cipher.setAAD(Buffer.from(account));
  const ciphertext=Buffer.concat([cipher.update(emailAddress(email),'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),ciphertext].map(b=>b.toString('base64url')).join('.');
}
export function decryptEmail(value,account,key) {
  const parts=value.split('.').map(v=>Buffer.from(v,'base64url'));
  if(parts.length!==3||parts[0].length!==12||parts[1].length!==16)throw Error('Invalid family identity');
  const decipher=createDecipheriv('aes-256-gcm',subkey(key,'email'),parts[0]);
  decipher.setAAD(Buffer.from(account));decipher.setAuthTag(parts[1]);
  return emailAddress(Buffer.concat([decipher.update(parts[2]),decipher.final()]).toString('utf8'));
}
export function passwordValue(value) {
  if(typeof value!=='string')throw new CareError(400,'PASSWORD_POLICY');
  const normalized=value.normalize('NFC');
  if([...normalized].length<15||[...normalized].length>128||Buffer.byteLength(normalized)>512||!normalized.trim())throw new CareError(400,'PASSWORD_POLICY');
  // Baseline blocklist. No composition rules or periodic forced rotation.
  if(['123456789012345','passwordpassword','qwertyuiopasdfgh','manokidmanokid123','111111111111111','000000000000000'].includes(normalized.toLowerCase()))throw new CareError(400,'PASSWORD_POLICY');
  return normalized;
}
export async function passwordHash(password,salt=randomBytes(16).toString('hex')) {
  password=passwordValue(password);
  if(!/^[a-f0-9]{32}$/.test(salt))throw Error('Invalid password salt');
  // Bound memory use across every request in this process; no unbounded queue.
  if(hashing)throw new CareError(429,'RATE_LIMIT');
  hashing=true;
  try{return {salt,hash:(await derive(password,Buffer.from(salt,'hex'),32,options)).toString('hex')};}
  finally{hashing=false;}
}
export async function passwordMatches(password,record) {
  const actual=await passwordHash(password,record?.salt??'0'.repeat(32));
  return Boolean(record && /^[a-f0-9]{64}$/.test(record.hash) && timingSafeEqual(Buffer.from(actual.hash,'hex'),Buffer.from(record.hash,'hex')));
}
