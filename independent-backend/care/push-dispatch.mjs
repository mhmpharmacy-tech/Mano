import {openPushSubscription,PRIVATE_CARE_PUSH_PAYLOAD} from './push-subscription.mjs';

// No production transport is wired here. A future audited Web Push adapter
// must enforce HTTPS provider allowlisting, no redirects and a bounded timeout.
// A claimed generic hint is consumed before sending; ambiguity never retries.
export async function dispatchOnePush(pool,send,key){
  if(typeof send!=='function'||!Buffer.isBuffer(key)||key.length!==32)throw Error('Push dispatch configuration invalid');
  const client=await pool.connect();
  try{
    const {rows:[lock]}=await client.query("SELECT pg_try_advisory_lock(hashtextextended('mano-push-worker-v1',9)) AS acquired");
    if(!lock?.acquired)return 'busy';
    const {rows:[job]}=await client.query('SELECT * FROM mano_care.claim_push_notice()');
    if(!job)return 'idle';
    try{
      const subscription=openPushSubscription(job.subscription_cipher,job.session_digest,key);
      const result=await send(subscription,PRIVATE_CARE_PUSH_PAYLOAD);
      return result?.acceptedByProvider===true?'accepted':'uncertain';
    }catch{return 'uncertain';}
  }finally{client.release(true);}
}
