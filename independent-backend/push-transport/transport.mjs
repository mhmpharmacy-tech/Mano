import {createECDH,timingSafeEqual} from 'node:crypto';
import webpush from 'web-push';
import {validatePushSubscription,validPushPublicKey,PRIVATE_CARE_PUSH_PAYLOAD} from '../care/push-subscription.mjs';

// Standard aes128gcm/VAPID generation is delegated to the pinned library.
// Fetch is deliberately separate: no redirects, no retries, a bounded lifetime.
export function createPushTransport(env=process.env,request=globalThis.fetch){
  if(env.MANO_CARE_PUSH_DELIVERY_ENABLED!=='true')throw Error('Push delivery disabled');
  const publicKey=env.MANO_CARE_PUSH_PUBLIC_KEY,privateKey=env.MANO_CARE_PUSH_PRIVATE_KEY;
  const subject=env.MANO_CARE_PUSH_SUBJECT;
  if(!validPushPublicKey(publicKey)||typeof privateKey!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(privateKey)||
     typeof subject!=='string'||!/^mailto:[A-Za-z0-9._+-]+@manokid\.ir$/.test(subject)||typeof request!=='function')
    throw Error('Push transport configuration invalid');
  try{
    const bytes=Buffer.from(privateKey,'base64url');
    if(bytes.length!==32||bytes.toString('base64url')!==privateKey)throw Error();
    const ec=createECDH('prime256v1');ec.setPrivateKey(bytes);
    if(!timingSafeEqual(ec.getPublicKey(),Buffer.from(publicKey,'base64url')))throw Error();
  }catch{throw Error('Push key pair mismatch');}
  const vapidDetails={subject,publicKey,privateKey};
  return async(subscription,payload,options)=>{
    const valid=validatePushSubscription({...subscription,consent:true});
    if(!valid||!payload||Object.keys(payload).length!==2||payload.version!==1||payload.type!=='care-check'||
       options?.redirect!=='error'||!Number.isInteger(options.timeoutMs)||options.timeoutMs<1||options.timeoutMs>5000||
       !Number.isInteger(options.ttlSeconds)||options.ttlSeconds<0||options.ttlSeconds>600)throw Error('Invalid push request');
    const signal=AbortSignal.timeout(options.timeoutMs);
    try{
      const details=webpush.generateRequestDetails(valid,JSON.stringify(PRIVATE_CARE_PUSH_PAYLOAD),{
        vapidDetails,TTL:options.ttlSeconds,contentEncoding:'aes128gcm',urgency:'normal',topic:'mano-care-check'
      });
      if(details.endpoint!==valid.endpoint||details.method!=='POST'||!Buffer.isBuffer(details.body))throw Error();
      signal.throwIfAborted();
      const response=await request(valid.endpoint,{method:'POST',headers:details.headers,body:details.body,redirect:'error',signal,cache:'no-store',credentials:'omit'});
      const accepted=response.status===201||response.status===202;
      if(response.body)await response.body.cancel().catch(()=>{});
      signal.throwIfAborted();
      return {acceptedByProvider:accepted};
    }catch{throw Error('Push provider result unavailable');}
  };
}
