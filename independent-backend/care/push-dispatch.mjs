import {createHmac,timingSafeEqual} from 'node:crypto';
import {openPushSubscription,PRIVATE_CARE_PUSH_PAYLOAD} from './push-subscription.mjs';

// This is an isolated dispatcher, not an executable worker. A separately reviewed
// Web Push transport must be injected; never send with an unverified dependency.
// Claims are consumed before transport, so an ambiguous network result is not replayed.
export async function dispatchOnePush(pool,send,key,now=Date.now){
  if(typeof send!=='function'||!Buffer.isBuffer(key)||key.length!==32)throw Error('Push dispatcher configuration invalid');
  const client=await pool.connect();
  try{
    const {rows}=await client.query('SELECT * FROM mano_care.push_claim()');
    if(!rows.length)return 'idle';
    if(rows.length!==1)throw Error('Push claim invariant failed');
    const job=rows[0];
    try{
      const subscription=openPushSubscription(job.subscription_cipher,job.session_digest,key);
      const endpointDigest=createHmac('sha256',key).update('mano-push-endpoint-v1:').update(subscription.endpoint).digest();
      if(typeof job.endpoint_digest!=='string'||!/^[a-f0-9]{64}$/.test(job.endpoint_digest)||
         !timingSafeEqual(endpointDigest,Buffer.from(job.endpoint_digest,'hex')))return 'invalid';
      const remaining=Date.parse(job.valid_until)-now();
      // The future adapter must honor this deadline, refuse redirects, and apply
      // an absolute transport timeout. No long-lived or delayed delivery is allowed.
      if(!Number.isFinite(remaining)||remaining<2000)return 'expired';
      const timeoutMs=Math.min(5000,remaining-1000);
      const ttlSeconds=Math.floor((remaining-timeoutMs)/1000);
      const result=await send(subscription,PRIVATE_CARE_PUSH_PAYLOAD,{timeoutMs,ttlSeconds,redirect:'error'});
      return result?.acceptedByProvider===true?'accepted':'uncertain';
    }catch{
      // Never log subscriptions, endpoints, keys or clinical data.
      return 'uncertain';
    }
  }finally{
    // Destroy the dedicated session; never return account/case locks to the pool.
    client.release(true);
  }
}
