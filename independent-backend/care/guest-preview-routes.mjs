// Register only the guest viewing surface, with a default-off injected store and
// trusted provider adapter. Never return an OTP, phone/ciphertext, or account grant.
import {newSmsFlow} from './family-sms-protocol.mjs';
import {exactBodyFields} from './request-policy.mjs';
import {guestIssueAvailable,guestInviteAvailable} from './guest-issue-route.mjs';
const token=/^[A-Za-z0-9_-]{43}$/;
const flowCookie='__Host-mano-guest-flow',challengeCookie='__Host-mano-guest-challenge',viewCookie='__Host-mano-guest-view';
const guarded=res=>res.set('Cache-Control','no-store').set('Referrer-Policy','no-referrer');
const invalid=res=>res.status(401).json({code:'GUEST_UNAVAILABLE'});
const optionsOk=x=>Boolean(x&&x.store&&['begin','settle','redeem','read'].every(k=>typeof x.store[k]==='function')&&typeof x.dispatchOtp==='function');
export function guestCardView(result){
 const c=result?.card;
 if(!c||typeof c.medicine!=='string'||typeof c.strength!=='string'||typeof c.instructions!=='string'||typeof c.followUp!=='string'||typeof c.issuerLabel!=='string')return null;
 const s=c.review?.patientSnapshot;
 if(!s||!Number.isInteger(s.ageMonths)||!Number.isInteger(s.weightGrams)||typeof s.ageDate!=='string'||typeof s.weightDate!=='string')return null;
 return {medicine:c.medicine,strength:c.strength,instructions:c.instructions,followUp:c.followUp,issuerLabel:c.issuerLabel,issuedAt:result.issuedAt,patientSnapshot:{ageMonths:s.ageMonths,weightGrams:s.weightGrams,ageDate:s.ageDate,weightDate:s.weightDate}};
}
export function registerGuestPreviewRoutes(app,config,cookie,cookieOptions){
 app.get('/api/care/auth/guest/options',(_req,res)=>guarded(res).json({enabled:optionsOk(config),...(optionsOk(config)&&guestIssueAvailable(config)?{issueEnabled:true}:{}),...(optionsOk(config)&&guestInviteAvailable(config)?{inviteDeliveryEnabled:true}:{}),...(optionsOk(config)&&config.history?{adoptionEnabled:true}:{}),...(optionsOk(config)&&typeof config.store.listMine==='function'&&typeof config.store.revokeMine==='function'?{directoryEnabled:true}:{})}));
 app.post('/api/care/auth/guest/:step',async(req,res)=>{
  guarded(res);
  if(!optionsOk(config))return res.status(404).json({code:'GUEST_UNAVAILABLE'});
  const step=req.params.step,store=config.store;
  if(step==='leave'){
   if(!exactBodyFields(req.body,[]))return invalid(res);
   for(const name of [flowCookie,challengeCookie,viewCookie])res.clearCookie(name,cookieOptions);
   return res.json({ok:true});
  }
  if(!['begin','finish','view'].includes(step)||!exactBodyFields(req.body,step==='finish'?['locator','code']:['locator'])||
   typeof req.body.locator!=='string'||!token.test(req.body.locator))return invalid(res);
  const locator=req.body.locator;
  if(step==='begin'){
   const flow=newSmsFlow();
   let pending=null;
   try{pending=await store.begin({locator,flow});}catch{/* Generic response, never log secrets. */}
   // An unknown/expired/revoked invite gets the exact same response and dummy cookie.
   res.clearCookie(viewCookie,cookieOptions).cookie(flowCookie,flow,{...cookieOptions,maxAge:300000})
    .cookie(challengeCookie,pending?.id??newSmsFlow(),{...cookieOptions,maxAge:300000}).json({expiresIn:300});
   if(pending)setImmediate(async()=>{
    let accepted=false;
    try{accepted=(await config.dispatchOtp(pending.delivery))?.acceptedByProvider===true;}catch{/* No blind retry. */}
    try{await store.settle(pending.id,accepted);}catch{/* Pending fails closed. */}
   });
   return;
  }
  if(step==='finish'){
   const id=cookie(req,challengeCookie),flow=cookie(req,flowCookie),code=req.body.code;
   if(!token.test(id)||!token.test(flow)||typeof code!=='string'||!/^\d{8}$/.test(code))return invalid(res);
   let proof=null;
   try{proof=await store.redeem({locator,id,flow,code});}catch{/* Same denial. */}
   if(!proof||!token.test(proof.session))return invalid(res);
   res.clearCookie(flowCookie,cookieOptions).clearCookie(challengeCookie,cookieOptions)
    .cookie(viewCookie,proof.session,{...cookieOptions,maxAge:600000});
   return res.json({ok:true});
  }
  const session=cookie(req,viewCookie);
  if(!token.test(session))return invalid(res);
  let result=null;
  try{result=guestCardView(await store.read({locator,session}));}catch{/* No data on failure. */}
  if(!result)return invalid(res);
  return res.json({card:result});
 });
}
