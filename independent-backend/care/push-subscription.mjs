import {createPublicKey,createCipheriv,createDecipheriv,createHmac,randomBytes} from 'node:crypto';

// V1 deliberately supports only known HTTPS push service endpoints. Never accept
// arbitrary destinations; the eventual transport must also disallow redirects.
const providers=new Map([
  ['fcm.googleapis.com',/^\/fcm\/send\/[A-Za-z0-9_:%.-]+$/],
  ['updates.push.services.mozilla.com',/^\/wpush\/v2\/[A-Za-z0-9_.-]+$/],
  ['web.push.apple.com',/^\/[A-Za-z0-9_.-]+$/],
]);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
function bytes(s,length){
  if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s)||s.length>100)return null;
  const b=Buffer.from(s,'base64url');
  return b.length===length&&b.toString('base64url')===s?b:null;
}
export function validatePushSubscription(input){
  if(!exact(input,['endpoint','keys','consent'])||input.consent!==true||
     !exact(input.keys,['p256dh','auth'])||typeof input.endpoint!=='string'||input.endpoint.length>2048)return null;
  let u;
  try{u=new URL(input.endpoint);}catch{return null;}
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash||
     u.href!==input.endpoint||!providers.get(u.hostname)?.test(u.pathname)||
     /%|\.\./.test(u.pathname))return null;
  const p=bytes(input.keys.p256dh,65),a=bytes(input.keys.auth,16);
  if(!p||p[0]!==4||!a)return null;
  try{createPublicKey({key:{kty:'EC',crv:'P-256',x:p.subarray(1,33).toString('base64url'),y:p.subarray(33).toString('base64url')},format:'jwk'});}catch{return null;}
  return {endpoint:u.href,keys:{p256dh:input.keys.p256dh,auth:input.keys.auth}};
}
// Same generic text for every event. No patient, drug, dose, case, or URL in payload.
export const PRIVATE_CARE_PUSH_PAYLOAD=Object.freeze({version:1,type:'care-check'});

function requireKey(key){
  if(!Buffer.isBuffer(key)||key.length!==32)throw Error('Dedicated push encryption key required');
}
function aad(context){
  if(typeof context!=='string'||!/^[a-f0-9]{64}$/.test(context))throw Error('Invalid session binding');
  return Buffer.from('mano-push-v1:'+context,'utf8');
}
export function sealPushSubscription(input,sessionDigest,key){
  requireKey(key);
  const validated=validatePushSubscription(input);
  if(!validated)throw Error('Invalid subscription');
  const nonce=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(aad(sessionDigest));
  const encrypted=Buffer.concat([cipher.update(JSON.stringify(validated),'utf8'),cipher.final()]);
  return {endpointDigest:createHmac('sha256',key).update('mano-push-endpoint-v1:').update(validated.endpoint).digest('hex'),
    subscriptionCipher:Buffer.concat([nonce,cipher.getAuthTag(),encrypted]).toString('base64url')};
}
export function openPushSubscription(sealed,sessionDigest,key){
  requireKey(key);
  if(typeof sealed!=='string'||sealed.length>8192||!/^[A-Za-z0-9_-]+$/.test(sealed))throw Error('Invalid encrypted subscription');
  try{
    const b=Buffer.from(sealed,'base64url');
    if(b.length<=28||b.toString('base64url')!==sealed)throw Error('Invalid cipher');
    const decipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
    decipher.setAAD(aad(sessionDigest));
    decipher.setAuthTag(b.subarray(12,28));
    const decoded=JSON.parse(Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]).toString('utf8'));
    const validated=validatePushSubscription({...decoded,consent:true});
    if(!validated)throw Error('Invalid subscription');
    return validated;
  }catch{throw Error('Push subscription could not be verified');}
}

export function validPushPublicKey(value){
  const p=bytes(value,65);
  if(!p||p[0]!==4)return false;
  try{
    createPublicKey({key:{kty:'EC',crv:'P-256',x:p.subarray(1,33).toString('base64url'),y:p.subarray(33).toString('base64url')},format:'jwk'});
    return true;
  }catch{return false;}
}

export function pushRuntimeOptions(env=process.env){
  if(env.MANO_CARE_PUSH_REGISTRATION_ENABLED!=='true')return {};
  if(!/^[a-f0-9]{64}$/.test(env.MANO_CARE_PUSH_ENCRYPTION_KEY??'')||!validPushPublicKey(env.MANO_CARE_PUSH_PUBLIC_KEY))throw Error('Push registration configuration invalid');
  return {pushRegistrationEnabled:true,pushKey:Buffer.from(env.MANO_CARE_PUSH_ENCRYPTION_KEY,'hex'),pushPublicKey:env.MANO_CARE_PUSH_PUBLIC_KEY};
}
