// HostIran documents the payamak-panel REST base and token header. This
// candidate uses the SendSMS contract documented for that same API backend.
// The live account/line contract, URL permission and credit must be verified
// separately. Default off; no provider call on import or startup.
import {closeSync,constants,fstatSync,lstatSync,openSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildFamilySmsCode,buildFamilySmsNotice,normalizeIranMobile} from './family-sms-protocol.mjs';
export const HOSTIRAN_SMS_ENDPOINT='https://rest.payamak-panel.com/api/SendSMS/SendSMS';
const root='/run/mano-client-secrets/app';
const purposes=['login','recovery','signup','guest-preview'];
const invalid=()=>new Error('CARE_SMS_CONFIGURATION_INVALID');
const unavailable=reason=>({acceptedByProvider:false,reason});
const allowedKeys=['username','password','token','from'];
function checkConfig(config){
 if(!config||typeof config!=='object'||Array.isArray(config)||Object.keys(config).length!==allowedKeys.length||
   !allowedKeys.every(k=>typeof config[k]==='string'&&config[k].trim()&&config[k].length<=1024&&!/[\0\r\n]/.test(config[k]))||
   !/^[0-9]{4,20}$/.test(config.from))throw invalid();
 return {...config};
}
export function readHostIranSmsConfig(env=process.env,directory=root){
 if(env.MANO_CARE_SMS_PROVIDER_ENABLED!=='true'||env.MANO_CARE_SMS_PROVIDER_CONFIRMED!=='true')return null;
 let fd;
 try{
  const dir=lstatSync(directory),uid=process.getuid();
  if(!dir.isDirectory()||dir.uid!==uid||(dir.mode&0o777)!==0o700)throw invalid();
  fd=openSync(join(directory,'sms-provider.json'),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  const stat=fstatSync(fd);
  if(!stat.isFile()||stat.uid!==uid||stat.nlink!==1||(stat.mode&0o777)!==0o600||stat.size<2||stat.size>8192)throw invalid();
  return checkConfig(JSON.parse(readFileSync(fd,'utf8')));
 }catch{throw invalid();}finally{if(fd!==undefined)closeSync(fd);}
}
async function boundedJson(response){
 if(!response.body)throw invalid();
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{
  for(;;){const r=await reader.read();if(r.done)break;total+=r.value.byteLength;if(total>16384){await reader.cancel();throw invalid();}chunks.push(Buffer.from(r.value));}
 }finally{reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function classifyHostIranResponse(value){
 if(!value||typeof value!=='object')return unavailable('uncertain');
 const receipt=value.Value;
 // A long positive single-recipient record id, not a short provider status code.
 if(value.RetStatus===1&&typeof receipt==='string'&&/^[1-9][0-9]{7,23}$/.test(receipt))return {acceptedByProvider:true,receiptId:receipt};
 const code=typeof receipt==='string'&&/^-?\d{1,3}$/.test(receipt)?Number(receipt):null;
 if(code===14)return unavailable('link_not_allowed');
 if(code===12)return unavailable('documents_incomplete');
 if(code===2)return unavailable('credit');
 if(code===5||code===6||code===9)return unavailable('sender_not_allowed');
 if(code===-109||code===-111)return unavailable('ip_not_allowed');
 if(code===-112||code===10||code===0||code===-110)return unavailable('account_not_available');
 return unavailable('uncertain');
}
export function createHostIranSms(config,{fetchImpl=globalThis.fetch,linksApproved=false}={}){
 const safe=checkConfig(config);
 async function send(to,text){
  let number;
  try{number='0'+normalizeIranMobile(to).slice(3);}catch{return unavailable('recipient_invalid');}
  try{
   const response=await fetchImpl(HOSTIRAN_SMS_ENDPOINT,{method:'POST',redirect:'error',cache:'no-store',
    signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json; charset=utf-8',token:safe.token},
    body:JSON.stringify({username:safe.username,password:safe.password,to:number,from:safe.from,text,isflash:false})});
   if(!response.ok)return unavailable('uncertain');
   return classifyHostIranResponse(await boundedJson(response));
  }catch{return unavailable('uncertain');}
 }
 return {
  async dispatchOtp(delivery){
   if(!delivery||typeof delivery.text!=='string')return unavailable('invalid_template');
   const code=delivery.text.match(/\b[0-9]{8}\b/)?.[0];
   if(!code||!purposes.some(p=>buildFamilySmsCode(p,code)===delivery.text))return unavailable('invalid_template');
   return send(delivery.to,delivery.text);
  },
  async dispatchNotice({kind,to,caseId,consent}){
   if(consent!==true||linksApproved!==true)return unavailable('link_not_allowed');
   let text;try{text=buildFamilySmsNotice(kind,caseId);}catch{return unavailable('invalid_template');}
   return send(to,text);
  },
  async dispatchGuestInvite({to,locator,consent}){
   if(consent!==true||linksApproved!==true)return unavailable('link_not_allowed');
   if(typeof locator!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(locator))return unavailable('invalid_template');
   return send(to,'مانوکید | مشاهده دستور داروساز: https://manokid.com/#/guest-care?invite='+locator);
  }
 };
}
export function prepareHostIranSms(env=process.env,directory=root){
 const config=readHostIranSmsConfig(env,directory);
 return config?createHostIranSms(config,{linksApproved:env.MANO_CARE_SMS_LINKS_APPROVED==='true'}):null;
}
