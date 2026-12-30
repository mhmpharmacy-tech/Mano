// Staged SMS protocol primitives; not a public route or provider integration.
// Never use SMS alone for privileged roles. The caller must enforce existing
// role/phone ownership, consent, shared rate limits, atomic storage, and recovery policy.
import {createHmac,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';

const origin='https://manokid.com';
const purposes=new Set(['login','recovery','signup','guest-preview']);
const ttl=5*60*1000,maxAttempts=5;
const opaque=/^[A-Za-z0-9_-]{43}$/;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const labels=Object.freeze({
  login:'ورود به حساب',recovery:'بازیابی حساب',signup:'ساخت حساب', 'guest-preview':'مشاهدهٔ راهنما',
});
const error=()=>new Error('CARE_SMS_INPUT_INVALID');
function validKey(key){if(!Buffer.isBuffer(key)||key.length!==32)throw error();return key;}
const mac=(key,tag,...values)=>createHmac('sha256',validKey(key)).update(JSON.stringify(['mano-care-sms-v1',tag,...values])).digest('hex');
const eq=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
export function normalizeIranMobile(value){
  if(typeof value!=='string'||value.length>32)throw error();
  const latin=value.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660));
  const canonical=latin.startsWith('09')?'+98'+latin.slice(1):latin.startsWith('0098')?'+'+latin.slice(2):latin;
  if(!/^\+989[0-9]{9}$/.test(canonical))throw error();
  return canonical;
}
export function buildFamilySmsCode(purpose,code){
  if(!purposes.has(purpose)||typeof code!=='string'||!/^\d{8}$/.test(code))throw error();
  return 'مانوکید | کد '+labels[purpose]+': '+code+'\nاعتبار ۵ دقیقه. کد را به کسی ندهید.';
}
export function buildFamilySmsNotice(kind,caseId){
  if(kind==='invite'&&caseId===undefined)return 'مانوکید | ساخت حساب خانواده: '+origin+'/#/family-login';
  if(kind==='reply'&&caseId===undefined)return 'مانوکید | پاسخ داروساز آماده است. پس از ورود: '+origin+'/#/ask-pharmacist?login=family';
  if(kind==='card'&&typeof caseId==='string'&&uuid.test(caseId))return 'مانوکید | مشاهده دستور مصرف پس از ورود: '+origin+'/#/care-cards?login=family&case='+caseId;
  // Guest preview link is a future route; do not generate or circulate live guest links
  // until the protected route and persistent invite binding have been implemented/tested.
  throw error();
}
export const newSmsFlow=()=>randomBytes(32).toString('base64url');

// Only the delivery object is for a trusted sender; never persist or log it.
// The record stores keyed recipient/flow/code digests, not the phone or clear code.
// The record must have a durable unique id, one state transition per DB transaction.
export function createSmsChallenge({purpose,phone,flow,key,role,consent,now=Date.now()}){
  if(!purposes.has(purpose)||typeof flow!=='string'||!opaque.test(flow)||consent!==true||
    ((purpose==='guest-preview')?role!=='guest':role!=='family')||!Number.isSafeInteger(now)||now<0)throw error();
  const to=normalizeIranMobile(phone),id=randomBytes(32).toString('base64url');
  const code=String(randomInt(100_000_000)).padStart(8,'0');
  const recipientDigest=mac(key,'phone',to),flowDigest=mac(key,'flow',flow);
  const record={id,purpose,recipientDigest,flowDigest,codeDigest:mac(key,'code',id,purpose,recipientDigest,flowDigest,code),issuedAt:now,expiresAt:now+ttl,attemptsRemaining:maxAttempts,state:'pending'};
  return {record,delivery:{to,text:buildFamilySmsCode(purpose,code)}};
}
export function settleSmsDelivery(record,accepted,now=Date.now()){
  // Provider acceptance doesn't prove receipt. Uncertain/failure cannot become active.
  if(record.state!=='pending')return record;
  return {...record,state:accepted===true&&Number.isSafeInteger(now)&&now>=record.issuedAt&&now<record.expiresAt?'sent':'invalid'};
}
export function verifySmsChallenge(record,{purpose,phone,flow,code,key,now=Date.now()}){
  if(record.state!=='sent'||!Number.isSafeInteger(now)||now<record.issuedAt||record.expiresAt<=now||record.attemptsRemaining<=0){
    return {verified:false,next:record.state==='sent'?{...record,state:'invalid'}:record};
  }
  let match=false;
  try{
    const recipient=mac(key,'phone',normalizeIranMobile(phone)),boundFlow=mac(key,'flow',flow);
    if(purpose===record.purpose&&typeof flow==='string'&&opaque.test(flow)&&typeof code==='string'&&/^\d{8}$/.test(code)){
      match=eq(recipient,record.recipientDigest)&&eq(boundFlow,record.flowDigest)&&eq(mac(key,'code',record.id,purpose,recipient,boundFlow,code),record.codeDigest);
    }
  } catch{/* Generic failure; no recipient or credential in error. */}
  const attemptsRemaining=record.attemptsRemaining-1;
  return {verified:match,next:{...record,attemptsRemaining,state:match?'used':attemptsRemaining===0?'invalid':'sent'}};
}
// A successful proof is purpose-specific only: a guest preview may never be used
// as login, account creation, ownership association, recovery, or pharmacist access.

// Derive the exact proof for the persistent atomic verifier. Never expose to browser.
export function deriveSmsVerification({id,purpose,phone,flow,code,key}) {
  if(typeof id!=='string'||!opaque.test(id)||!purposes.has(purpose)||typeof flow!=='string'||!opaque.test(flow)||typeof code!=='string'||!/^\d{8}$/.test(code))throw error();
  const recipientDigest=mac(key,'phone',normalizeIranMobile(phone)),flowDigest=mac(key,'flow',flow);
  return {recipientDigest,flowDigest,codeDigest:mac(key,'code',id,purpose,recipientDigest,flowDigest,code)};
}

/** Server-only keyed lookup for a previously consented SMS recipient. */
export const smsRecipientDigest=(phone,key)=>mac(key,'phone',normalizeIranMobile(phone));
