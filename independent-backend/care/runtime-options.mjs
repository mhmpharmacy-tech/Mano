import {pushRuntimeOptions} from './push-subscription.mjs';

// A runtime capability switch, not clinical or patient activation authorization.
export function careRuntimeOptions(env=process.env){
  return {
    multiCardIssuanceEnabled:env.MANO_CARE_MULTI_CARD_ENABLED==='true',
    followupReceiptsEnabled:env.MANO_CARE_FOLLOWUP_RECEIPTS_ENABLED==='true',
    ...pushRuntimeOptions(env),
  };
}
