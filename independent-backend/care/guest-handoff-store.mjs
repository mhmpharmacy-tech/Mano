// A staged server-side guest-store adapter. No public routes and no provider send.
// issue/revoke use an existing transaction client with server-set pharmacist session.
// begin/redeem/read are internal only; HTTP layer must use generic errors/rate limits,
// secure cookies and no-store response, never return recipient or ciphertext.
import {newGuestLocator,guestDigest,sealGuestHandoff,openGuestCard,openGuestPhone,prepareGuestCard} from './guest-card-envelope.mjs';
import {smsRecipientDigest,normalizeIranMobile,deriveSmsVerification} from './family-sms-protocol.mjs';
import {createDurableFamilySmsStore} from './family-sms-store.mjs';
import {createHmac} from 'node:crypto';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const ok=({rows})=>rows[0]?.ok===true;
const fail=()=>new Error('CARE_GUEST_UNAVAILABLE');
export function createGuestHandoffStore(pool,smsKey,guestKey){
 if(!Buffer.isBuffer(smsKey)||!Buffer.isBuffer(guestKey)||smsKey.length!==32||guestKey.length!==32||smsKey.equals(guestKey))throw fail();
 const sms=createDurableFamilySmsStore(pool,smsKey);
 const context=(locatorDigest,row)=>({locatorDigest,issuerId:row.issuer_id,pharmacyId:row.pharmacy_id});
 const lookup=async(locator)=>{
  const digest=guestDigest(locator);
  const {rows}=await pool.query('SELECT * FROM mano_care.guest_handoff_destination($1)',[digest]);
  const row=rows[0];if(!row)return null;
  const phone=openGuestPhone(row.phone_cipher,guestKey,context(digest,row));
  if(smsRecipientDigest(phone,smsKey)!==row.recipient_digest)throw fail();
  return {digest,phone};
 };
 return {
  async issue(client,{phone,card,consent,requestId}){
   const {rows}=await client.query("SELECT id,label,role,pharmacy_id FROM mano_care.actor() WHERE role='pharmacist'");
   const staff=rows[0];if(!staff||staff.role!=='pharmacist'||!staff.pharmacy_id)throw fail();
   if(typeof requestId!=='string'||!uuid.test(requestId))throw fail();
   const locator=createHmac('sha256',guestKey).update(JSON.stringify(['guest-invite-v1',staff.id,staff.pharmacy_id,requestId])).digest('base64url'),digest=guestDigest(locator);
   const fingerprint=createHmac('sha256',guestKey).update(JSON.stringify(['guest-issue-v1',staff.id,staff.pharmacy_id,staff.label,normalizeIranMobile(phone),prepareGuestCard(card),consent])).digest('hex');
   const sealed=sealGuestHandoff({phone,card,consent,role:staff.role,key:guestKey,issuerLabel:staff.label,context:{locatorDigest:digest,issuerId:staff.id,pharmacyId:staff.pharmacy_id}});
   const created=ok(await client.query('SELECT mano_care.issue_guest_handoff_retry($1,$2,$3,$4,$5,$6) AS ok',
    [digest,smsRecipientDigest(phone,smsKey),sealed.phoneCipher,sealed.cardCipher,consent,fingerprint]));
   if(!created)throw fail();
   // Only the trusted SMS orchestrator uses the recipient. No live URL yet.
   return {locator,recipient:normalizeIranMobile(phone)};
  },
  async begin({locator,flow}){
   const target=await lookup(locator);if(!target)return null;
   const pending=await sms.issue({purpose:'guest-preview',role:'guest',phone:target.phone,flow,consent:true});
   if(!pending)return null;
   if(!ok(await pool.query('SELECT mano_care.bind_guest_sms_challenge($1,$2) AS ok',[target.digest,pending.id]))){
    await sms.settle(pending.id,false);return null;
   }
   return pending; // Only the internal provider worker can receive the delivery object.
  },
  settle:sms.settle,
  async redeem({locator,id,flow,code}){
   if(typeof id!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(id))return null;
   const target=await lookup(locator);if(!target)return null;
   let proof;try{proof=deriveSmsVerification({id,purpose:'guest-preview',phone:target.phone,flow,code,key:smsKey});}
   catch{proof={recipientDigest:null,flowDigest:null,codeDigest:null};}
   const session=newGuestLocator();
   const consumed=ok(await pool.query('SELECT mano_care.redeem_guest_sms($1,$2,$3,$4,$5,$6) AS ok',
    [target.digest,id,proof.recipientDigest,proof.flowDigest,proof.codeDigest,guestDigest(session)]));
   return consumed?{session}:null; // Secure HttpOnly short-lived cookie only, never URL.
  },
  async read({locator,session}){
   const digest=guestDigest(locator);
   const {rows}=await pool.query('SELECT * FROM mano_care.read_guest_handoff($1,$2)',[digest,guestDigest(session)]);
   const row=rows[0];return row?{card:openGuestCard(row.card_cipher,guestKey,context(digest,row)),issuedAt:row.issued_at}:null;
  },
  async listMine(client,cursor){
   const {rows}=await client.query('SELECT * FROM mano_care.list_my_guest_handoffs($1,$2)',[cursor?.before??null,cursor?.digest??null]);
   const items=rows.map(row=>{
    let medicine='دستور نامشخص',strength='';
    try{const c=openGuestCard(row.card_cipher,guestKey,context(row.locator_digest,row));medicine=c.medicine;strength=c.strength;}catch{/* Allow cancellation even if decryption fails. */}
    return {id:row.locator_digest,medicine,strength,createdAt:row.created_at,expiresAt:row.expires_at,...(row.expires_at===null?{saved:true}:{})};
   });
   const last=rows.at(-1);
   return {items,nextCursor:rows.length===50?{before:last.created_at,digest:last.locator_digest}:null};
  },
  async revokeMine(client,id){return ok(await client.query('SELECT mano_care.revoke_my_guest_handoff($1) AS ok',[id]));},
  async revoke(client,locator){return ok(await client.query('SELECT mano_care.revoke_guest_handoff($1) AS ok',[guestDigest(locator)]));}
 };
}
