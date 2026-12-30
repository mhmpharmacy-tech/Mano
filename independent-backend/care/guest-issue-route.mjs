// First invitation exposed only after an active verified pharmacist issues a card.
// Copy-only until the separately configured provider is verified; no initial SMS send.
import {exactBodyFields} from './request-policy.mjs';
import {CareError} from './errors.mjs';
export const guestIssueAvailable=config=>Boolean(config&&config.issueEnabled===true&&config.store&&['issue','begin','settle','redeem','read'].every(k=>typeof config.store[k]==='function')&&typeof config.dispatchOtp==='function');
export async function issueConfirmedGuestCard(client,actor,body,config){
 if(!guestIssueAvailable(config))throw new CareError(404,'NOT_FOUND');
 if(actor.role!=='pharmacist'||!actor.pharmacy_id)throw new CareError(403,'NOT_ALLOWED');
 if(!exactBodyFields(body,['phone','card','consent','requestId'])||body.consent!=='guest-sms-v1'||
  typeof body.requestId!=='string'||!(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(body.requestId))throw new CareError(400,'INVALID_INPUT');
 let issued;
 try{issued=await config.store.issue(client,body);}catch{throw new CareError(409,'GUEST_ISSUE_UNAVAILABLE');}
 if(!issued||typeof issued.locator!=='string'||!(/^[A-Za-z0-9_-]{43}$/).test(issued.locator))throw new CareError(503,'UNAVAILABLE');
 return {message:'مانوکید | مشاهده دستور داروساز: https://manokid.com/#/guest-care?invite='+issued.locator};
}
