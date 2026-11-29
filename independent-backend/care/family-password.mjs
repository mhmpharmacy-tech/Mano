import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { digest, tokenPattern } from '../policy.mjs';
import { CareError, transaction } from './database.mjs';

const derive=promisify(scrypt);
const denied=()=>new CareError(401,'AUTH_FAILED');
const invalid=()=>new CareError(400,'INVALID_INPUT');
const exact=(body,keys)=>body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
export function normalizeFamilyPhone(value){
  if(typeof value!=='string'||value.length>24)return null;
  const digits=value.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
  return /^09[0-9]{9}$/.test(digits)?digits:null;
}
export function validFamilyPassword(value){
  if(typeof value!=='string'||value.length>256||Buffer.byteLength(value,'utf8')>512||/[\u0000-\u001f\u007f]/.test(value))return false;
  const n=Array.from(value).length;
  return n>=15&&n<=128&&value.trim().length>0;
}
let activeKdf=0;
async function hash(password,salt){
  if(activeKdf>=2)throw new CareError(429,'RATE_LIMIT');
  activeKdf++;
  try{return await derive(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024});}
  finally{activeKdf--;}
}
const dummySalt=randomBytes(16);
const dummyVerifier=randomBytes(32);
export async function registerFamilyPassword(pool,body){
  if(!exact(body,['phone','password','invitation'])||!validFamilyPassword(body.password)||
    typeof body.invitation!=='string'||!/^[a-f0-9]{32}$/.test(body.invitation))throw invalid();
  const phone=normalizeFamilyPhone(body.phone);
  if(!phone)throw invalid();
  const salt=randomBytes(16), verifier=await hash(body.password,salt);
  await transaction(pool,async client=>{
    const {rows:[candidate]}=await client.query('SELECT account_id FROM mano_care.family_passwords WHERE phone=$1',[phone]);
    if(!candidate)throw denied();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[candidate.account_id]);
    const {rows:[binding]}=await client.query('SELECT account_id,verifier FROM mano_care.family_passwords WHERE phone=$1 AND account_id=$2 FOR UPDATE',[phone,candidate.account_id]);
    if(!binding||binding.verifier!==null)throw denied();
    const consumed=await client.query(
      "DELETE FROM mano_care.invitations i USING mano_care.eligible_accounts a WHERE i.digest=$1 AND i.account_id=$2 AND a.id=i.account_id AND a.role='family' AND i.expires_at>now() RETURNING i.account_id",
      [digest(body.invitation),binding.account_id]);
    if(consumed.rowCount!==1)throw denied();
    const updated=await client.query('UPDATE mano_care.family_passwords SET salt=$1,verifier=$2 WHERE account_id=$3 AND verifier IS NULL',[salt,verifier,binding.account_id]);
    if(updated.rowCount!==1)throw denied();
  });
}
export async function loginFamilyPassword(pool,body,previousSession){
  if(!exact(body,['phone','password'])||!validFamilyPassword(body.password))throw denied();
  const phone=normalizeFamilyPhone(body.phone);
  if(!phone)throw denied();
  const {rows:[initial]}=await pool.query(
    "SELECT p.account_id,p.salt,p.verifier FROM mano_care.family_passwords p JOIN mano_care.eligible_accounts a ON a.id=p.account_id AND a.role='family' WHERE p.phone=$1",[phone]);
  const computed=await hash(body.password,initial?.salt??dummySalt);
  const matched=timingSafeEqual(computed,initial?.verifier??dummyVerifier);
  if(!initial?.verifier||!matched)throw denied();
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[initial.account_id]);
    const {rows:[current]}=await client.query(
      "SELECT p.salt,p.verifier FROM mano_care.family_passwords p JOIN mano_care.eligible_accounts a ON a.id=p.account_id AND a.role='family' WHERE p.phone=$1 AND p.account_id=$2 FOR UPDATE OF p",[phone,initial.account_id]);
    if(!current?.verifier||!current.salt.equals(initial.salt)||!timingSafeEqual(computed,current.verifier))throw denied();
    if(tokenPattern.test(previousSession)){
      await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
      await client.query('SELECT mano_care.logout()');
    }
    const session=randomBytes(32).toString('base64url');
    await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES ($1,$2)',[digest(session),initial.account_id]);
    return session;
  });
}
