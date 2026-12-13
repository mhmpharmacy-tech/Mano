import {createPublicKey} from 'node:crypto';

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
