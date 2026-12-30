// Server-only guest-card encryption and existing pharmacist review guard.
// No public route, auto-generated dose, phone provider or account creation.
import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes} from 'node:crypto';
import {validateCardReview,reviewedInstructionsMatch} from './card-review.mjs';
import {normalizeIranMobile} from './family-sms-protocol.mjs';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex=/^[a-f0-9]{64}$/;
const opaque=/^[A-Za-z0-9_-]{43}$/;
const denied=()=>new Error('CARE_GUEST_INVALID');
const requireKey=key=>{if(!Buffer.isBuffer(key)||key.length!==32)throw denied();return key;};
const keyFor=(key,kind)=>createHmac('sha256',requireKey(key)).update('mano-guest-v1:'+kind).digest();
export const newGuestLocator=()=>randomBytes(32).toString('base64url');
export function guestDigest(locator){
 if(typeof locator!=='string'||!opaque.test(locator))throw denied();
 return createHash('sha256').update(locator).digest('hex');
}
function aad(context,kind){
 if(!context||typeof context.locatorDigest!=='string'||!hex.test(context.locatorDigest)||!uuid.test(context.issuerId??'')||!uuid.test(context.pharmacyId??''))throw denied();
 return Buffer.from(JSON.stringify(['mano-guest-v1',kind,context.locatorDigest,context.issuerId,context.pharmacyId]));
}
function seal(value,key,context,kind){
 const input=Buffer.from(value,'utf8');
 if(input.length<1||input.length>(kind==='phone'?32:14000))throw denied();
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',keyFor(key,kind),iv);
 cipher.setAAD(aad(context,kind));
 const ciphertext=Buffer.concat([cipher.update(input),cipher.final()]);
 return [iv,cipher.getAuthTag(),ciphertext].map(x=>x.toString('base64url')).join('.');
}
function open(value,key,context,kind){
 try{
  if(typeof value!=='string'||value.length>20000)throw denied();
  const parts=value.split('.');
  if(parts.length!==3||parts.some(x=>!x||!/^[A-Za-z0-9_-]+$/.test(x)))throw denied();
  const [iv,tag,data]=parts.map(x=>Buffer.from(x,'base64url'));
  if(iv.length!==12||tag.length!==16||data.length<1||data.length>(kind==='phone'?32:14000))throw denied();
  const cipher=createDecipheriv('aes-256-gcm',keyFor(key,kind),iv);
  cipher.setAAD(aad(context,kind));cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data),cipher.final()]).toString('utf8');
 }catch{throw denied();}
}
function text(value,max){
 if(typeof value!=='string'||!value.trim()||value.length>max||value.includes('\0'))throw denied();
 return value.trim();
}
export function prepareGuestCard(input){
 const expected=['medicine','strength','instructions','followUp','attested','review'];
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==expected.length||!expected.every(k=>Object.hasOwn(input,k))||input.attested!==true)throw denied();
 const review=validateCardReview(input.review);
 // First-view cards require a concrete dated age/weight snapshot and the same
 // existing pharmacist review and exact numeric directions as ordinary cards.
 if(review.status!=='recordable'||!review.review.patientSnapshot)throw denied();
 const instructions=text(input.instructions,1500);
 if(!reviewedInstructionsMatch(review.review,instructions))throw denied();
 return {medicine:text(input.medicine,120),strength:text(input.strength,100),instructions,followUp:text(input.followUp,120),review:review.review};
}
export function sealGuestHandoff({phone,card,context,key,consent,role,issuerLabel}){
 if(role!=='pharmacist'||consent!=='guest-sms-v1')throw denied();
 const prepared={...prepareGuestCard(card),issuerLabel:text(issuerLabel,80)};
 return {phoneCipher:seal(normalizeIranMobile(phone),key,context,'phone'),cardCipher:seal(JSON.stringify(prepared),key,context,'card')};
}
export function openGuestPhone(cipher,key,context){return normalizeIranMobile(open(cipher,key,context,'phone'));}
export function openGuestCard(cipher,key,context){
 try{
  const card=JSON.parse(open(cipher,key,context,'card'));
  if(!card||typeof card!=='object'||!card.review?.patientSnapshot||card.review.version!=='review-v1'||typeof card.issuerLabel!=='string')throw denied();
  return card;
 }catch{throw denied();}
}
