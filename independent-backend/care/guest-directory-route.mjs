import {exactBodyFields} from './request-policy.mjs';
import {CareError} from './errors.mjs';
const id=/^[a-f0-9]{64}$/;
function validCursor(value){
 return value===null||(exactBodyFields(value,['before','digest'])&&
   typeof value.before==='string'&&value.before.length<=40&&
   /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{1,6})?[+-]\d{2}(?::\d{2})?$/.test(value.before)&&
   typeof value.digest==='string'&&id.test(value.digest));
}
function authorize(actor,config){
 if(actor?.role!=='pharmacist'||!actor.pharmacy_id)throw new CareError(403,'NOT_ALLOWED');
 if(!config?.store||typeof config.store.listMine!=='function'||typeof config.store.revokeMine!=='function')
  throw new CareError(404,'NOT_FOUND');
}
export async function listStaffGuestCards(client,actor,body,config){
 authorize(actor,config);
 if(!exactBodyFields(body,['cursor'])||!validCursor(body.cursor))throw new CareError(400,'INVALID_INPUT');
 try{return await config.store.listMine(client,body.cursor);}
 catch{throw new CareError(503,'GUEST_UNAVAILABLE');}
}
export async function revokeStaffGuestCard(client,actor,body,config){
 authorize(actor,config);
 if(!exactBodyFields(body,['id'])||typeof body.id!=='string'||!id.test(body.id))throw new CareError(400,'INVALID_INPUT');
 let revoked=false;
 try{revoked=await config.store.revokeMine(client,body.id);}catch{throw new CareError(503,'GUEST_UNAVAILABLE');}
 if(!revoked)throw new CareError(404,'GUEST_UNAVAILABLE');
 return {ok:true};
}
