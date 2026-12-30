// Persistence adapter only; no HTTP routes, no provider send, no account grant.
// Call only from a separately authorized family/guest orchestrator with verified
// TLS, recipient binding and consent. Returned delivery is ephemeral, not a response.
import {createSmsChallenge,deriveSmsVerification} from './family-sms-protocol.mjs';
const locator=/^[A-Za-z0-9_-]{43}$/;
const accepted=({rows})=>rows[0]?.ok===true;
export function createDurableFamilySmsStore(pool,key){
  if(!Buffer.isBuffer(key)||key.length!==32)throw Error('CARE_SMS_INPUT_INVALID');
  return {
    async issue(input){
      const {record,delivery}=createSmsChallenge({...input,key});
      const ok=accepted(await pool.query('SELECT mano_care.issue_family_sms_challenge($1,$2,$3,$4,$5) AS ok',
        [record.id,record.purpose,record.recipientDigest,record.flowDigest,record.codeDigest]));
      return ok?{id:record.id,delivery}:null;
    },
    async settle(id,providerAccepted){
      if(typeof id!=='string'||!locator.test(id))return false;
      return accepted(await pool.query('SELECT mano_care.settle_family_sms_challenge($1,$2) AS ok',[id,providerAccepted===true]));
    },
    async verify(input){
      const {id,purpose,phone,flow,code}=input;
      if(typeof id!=='string'||!locator.test(id))return false;
      let proof;
      try{proof=deriveSmsVerification({id,purpose,phone,flow,code,key});}catch{proof={recipientDigest:null,flowDigest:null,codeDigest:null};}
      return accepted(await pool.query('SELECT mano_care.verify_family_sms_challenge($1,$2,$3,$4,$5) AS ok',
        [id,typeof purpose==='string'&&purpose.length<=32?purpose:null,proof.recipientDigest,proof.flowDigest,proof.codeDigest]));
    },
    async purge(){const {rows}=await pool.query('SELECT mano_care.purge_expired_family_sms() AS removed');return rows[0]?.removed;}
  };
}
