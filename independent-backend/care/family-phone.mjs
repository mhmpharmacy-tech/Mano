// Account-level SMS integration. The existing email-verified account stays the
// canonical family identity. Mobile login requires the existing password AND a
// code; recovery requires separate SMS AND registered email codes. No guest or
// staff proof may be upgraded to a family session.
import {createCipheriv,createHmac,randomBytes,randomInt} from 'node:crypto';
import {digest,tokenPattern} from '../policy.mjs';
import {transaction,setSession} from './database.mjs';
import {CareError} from './errors.mjs';
import {emailAddress,emailLookup,decryptEmail,passwordMatches,passwordHash,passwordValue,familyKey} from './family-crypto.mjs';
import {createFamilyMailer} from './family-mail.mjs';
import {createSmsChallenge,deriveSmsVerification,newSmsFlow,normalizeIranMobile,smsRecipientDigest} from './family-sms-protocol.mjs';
import {readGuestRuntimeKeys} from './guest-runtime.mjs';
import {readHostIranSmsConfig,createHostIranSms} from './hostiran-sms.mjs';
import {readFileSync} from 'node:fs';
const fail=()=>new CareError(401,'AUTH_FAILED');
const ok=result=>result.rows[0]?.ok===true;
const purpose=kind=>kind==='bind'?'signup':kind;
const staticCode=/^[0-9]{8}$/;
const emailProof=(key,id,flow,code)=>createHmac('sha256',key).update(JSON.stringify(['mano-family-phone-recovery-email-v1',id,flow,code])).digest('hex');
export function sealFamilyPhone(phone,account,recipient,key){
 const iv=randomBytes(12),subkey=createHmac('sha256',key).update('mano-family-phone-cipher-v1').digest();
 const cipher=createCipheriv('aes-256-gcm',subkey,iv);
 cipher.setAAD(Buffer.from(JSON.stringify([account,recipient])));
 const sealed=Buffer.concat([cipher.update(phone,'utf8'),cipher.final()]);
 return [iv,cipher.getAuthTag(),sealed].map(x=>x.toString('base64url')).join('.');
}
async function actorFor(client,context){
 const {rows:[actor]}=await client.query("SELECT id,role,context FROM mano_care.actor() WHERE role='family'");
 if(!actor||actor.role!=='family'||actor.context!==context)throw fail();
 return actor;
}

export function createFamilyPhone(pool,{smsKey,emailKey,dispatchOtp,sendEmail=null,matchPassword=passwordMatches,hashPassword=passwordHash}){
 if(!Buffer.isBuffer(smsKey)||!Buffer.isBuffer(emailKey)||smsKey.length!==32||emailKey.length!==32||smsKey.equals(emailKey)||typeof dispatchOtp!=='function')throw Error('CARE_PHONE_CONFIG');
 const identity=async(client,recipient)=>(await client.query('SELECT * FROM mano_care.family_phone_identity($1)',[recipient])).rows[0];
 const bindingCredentials=async(client,id)=>(await client.query('SELECT account_id,salt,hash FROM mano_care.family_passwords WHERE account_id=$1',[id])).rows[0];
 const consume=async(recipient)=>ok(await pool.query('SELECT mano_care.family_phone_attempt($1) AS ok',[recipient]));
 const settle=async(id,accepted)=>pool.query('SELECT mano_care.settle_family_sms_challenge($1,$2)',[id,accepted]);
 async function withActor(session,context,run){
  if(!tokenPattern.test(session)||typeof context!=='string')throw fail();
  return transaction(pool,async client=>{await setSession(client,session);return run(client,await actorFor(client,context));});
 }
 async function start(kind,input,session,context){
  // Identical response even for mismatch, absent account, provider error or throttled
  // request. Flow and challenge are only sent as secure HttpOnly cookies.
  if(!['bind','login','recovery'].includes(kind))throw fail();
  const flow=newSmsFlow(),dummy={flow,id:newSmsFlow(),expiresIn:300};
  let phone,recipient;
  try{phone=normalizeIranMobile(input.phone);recipient=smsRecipientDigest(phone,smsKey);}catch{return dummy;}
  if(kind==='bind'&&(input.consent!=='family-phone-v1'||!tokenPattern.test(session)))throw fail();
  if(kind==='recovery'&&!sendEmail)return dummy;
  if(!await consume(recipient))return dummy;
  let queued=null;
  try{
   const begin=async(client,actor)=>{
    const record=kind==='bind'?await bindingCredentials(client,actor.id):await identity(client,recipient);
    let pass=null,email=null,lookup=null,emailCode=null;
    if(kind==='recovery'){
     const address=emailAddress(input.email);
     lookup=emailLookup(address,emailKey);
     if(!record||record.email_lookup!==lookup)return null;
     email=decryptEmail(record.email_cipher,record.account_id,emailKey);
     if(email!==address)return null;
     emailCode=String(randomInt(100000000)).padStart(8,'0');
    }else{
     // passwordMatches derives a dummy hash for an unknown account.
     if(!await matchPassword(passwordValue(input.password),record))return null;
     pass=record.hash;
    }
    const challenge=createSmsChallenge({purpose:purpose(kind),role:'family',consent:true,phone,flow,key:smsKey});
    const {id,recipientDigest,flowDigest,codeDigest}=challenge.record;
    const proof=emailCode===null?null:emailProof(emailKey,id,flow,emailCode);
    const created=ok(await client.query('SELECT mano_care.family_phone_begin($1,$2,$3,$4,$5,$6,$7,$8) AS ok',
      [id,kind,recipientDigest,flowDigest,codeDigest,pass,lookup,proof]));
    return created?{id,delivery:challenge.delivery,email,emailCode}:null;
   };
   queued=kind==='bind'?await withActor(session,context,begin):await transaction(pool,client=>begin(client,null));
  }catch{/* Same unavailable result; no raw recipient, code or database errors. */}
  if(!queued)return dummy;
  // Send only after a committed challenge, and never retry an uncertain result.
  // Recovery is usable only if BOTH independent providers accepted.
  setImmediate(async()=>{
   let accepted=false;
   try{
    const sms=await dispatchOtp(queued.delivery);
    if(sms?.acceptedByProvider===true){
     accepted=kind!=='recovery'||(await sendEmail(queued.email,queued.emailCode,false,'recovery'))?.acceptedByProvider===true;
    }
   }catch{/* Generic fail closed. */}
   try{await settle(queued.id,accepted);}catch{/* Unsettled records cannot verify. */}
  });
  return {flow,id:queued.id,expiresIn:300};
 }
 async function finish(kind,input,flow,id,session,context){
  if(!['bind','login','recovery'].includes(kind)||!tokenPattern.test(flow)||!tokenPattern.test(id)||typeof input.code!=='string'||!staticCode.test(input.code))throw fail();
  let phone,proof;
  try{phone=normalizeIranMobile(input.phone);proof=deriveSmsVerification({id,purpose:purpose(kind),phone,flow,code:input.code,key:smsKey});}catch{throw fail();}
  let newPassword=null,otherProof=null,token=null;
  if(kind==='recovery'){
   if(!sendEmail||typeof input.emailCode!=='string'||!staticCode.test(input.emailCode))throw fail();
   // Shared begin budget has one finish attempt per issuance at minimum, in
   // addition to the persisted challenge's five cryptographic proof attempts.
   if(!await consume(proof.recipientDigest))throw fail();
   newPassword=await hashPassword(passwordValue(input.newPassword));
   otherProof=emailProof(emailKey,id,flow,input.emailCode);
  }else if(kind==='login')token=newSmsFlow();
  const complete=async(client,actor)=>{
   const cipher=kind==='bind'?sealFamilyPhone(phone,actor.id,proof.recipientDigest,smsKey):null;
   return ok(await client.query('SELECT mano_care.family_phone_finish($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) AS ok',[
    id,kind,proof.recipientDigest,proof.flowDigest,proof.codeDigest,otherProof,cipher,token?digest(token):null,
    token&&tokenPattern.test(session)?digest(session):null,newPassword?.salt??null,newPassword?.hash??null
   ]));
  };
  if(!(kind==='bind'?await withActor(session,context,complete):await transaction(pool,client=>complete(client,null))))throw fail();
  return {ok:true,token};
 }
 return {
  recoveryEnabled:Boolean(sendEmail),start,finish,
  async status(session,context){return withActor(session,context,async client=>({bound:ok(await client.query('SELECT mano_care.family_phone_status() AS ok')),noticeDelivery:false}));},
  async revoke(session,context,password){
   const removed=await withActor(session,context,async(client,actor)=>{
    const record=await bindingCredentials(client,actor.id);
    if(!await matchPassword(passwordValue(password),record))return false;
    return ok(await client.query('SELECT mano_care.family_phone_revoke($1) AS ok',[record.hash]));
   });
   if(!removed)throw fail();
   return {ok:true};
  }
 };
}

// No network/provider I/O at startup. Existing Care remains available when this
// optional runtime cannot establish exact grants, TLS or provider configuration.
export async function prepareFamilyPhone(pool,status,env=process.env){
 if(env.MANO_CARE_FAMILY_PHONE_ENABLED!=='true')return null;
 try{
  if(status?.databaseTls!==true||env.MANO_CARE_EDGE_CONFIRMED!=='true')return null;
  const config=readHostIranSmsConfig(env);
  if(!config)return null;
  const {smsKey}=readGuestRuntimeKeys(),emailKey=familyKey(env);
  const {rows:[r]}=await pool.query(readFileSync(new URL('./family-phone-preflight.sql',import.meta.url),'utf8'));
  if(r?.ok!==true)return null;
  const provider=createHostIranSms(config);
  let sendEmail=null;
  if(env.MANO_CARE_FAMILY_PHONE_RECOVERY_ENABLED==='true'){
   try{sendEmail=createFamilyMailer(env);}catch{/* Keep email fallback; phone recovery off. */}
  }
  return createFamilyPhone(pool,{smsKey,emailKey,dispatchOtp:provider.dispatchOtp,sendEmail});
 }catch{return null;}
}
