import {exactBodyFields} from './request-policy.mjs';
import {CareError} from './errors.mjs';
const names={flow:'__Host-mano-phone-flow',challenge:'__Host-mano-phone-challenge'};
const unavailable=()=>new CareError(404,'NOT_FOUND');
const guarded=res=>res.set('Cache-Control','no-store').set('Referrer-Policy','no-referrer');
// Registered before generic passkey matching and behind the common same-origin,
// JSON, request-limit and secure edge gates. No role, account id or raw OTP in
// responses. Binding/revocation require the authenticated current family context.
// Like family/staff metadata, this Boolean-only GET is covered by the general
// Care request limiter, not the credential-authentication attempt budget.
export function registerFamilyPhoneOptions(app,service,noticeConsent=null,dualSignup=null){
 app.get('/api/care/auth/phone/options',(_req,res)=>guarded(res).json({enabled:Boolean(service),recoveryEnabled:service?.recoveryEnabled===true,...(noticeConsent?{noticePreferenceAvailable:true}:{}),...(dualSignup?{dualSignupEnabled:true}:{})}));
}
export function registerFamilyPhoneRoutes(app,service,cookie,cookieOptions,noticeConsent=null,dualSignup=null){
 app.post('/api/care/auth/phone/:step',async(req,res)=>{
  guarded(res);
  if(!service)throw unavailable();
  const step=req.params.step,session=cookie(req,'__Host-mano-care'),context=req.headers['x-mano-context'];
  if(step==='signup-begin'||step==='signup-finish'){
   if(!dualSignup)throw unavailable();
   const begin=step==='signup-begin',fields=begin?['phone','email','consent']:['phone','code','emailCode','password'];
   if(!exactBodyFields(req.body,fields))throw new CareError(400,'INVALID_INPUT');
   const flow='__Host-mano-dual-signup-flow',challenge='__Host-mano-dual-signup-challenge';
   if(begin){
    const r=await dualSignup.begin(req.body);
    return res.cookie(flow,r.flow,{...cookieOptions,maxAge:300000}).cookie(challenge,r.id,{...cookieOptions,maxAge:300000}).json({expiresIn:r.expiresIn});
   }
   const result=await dualSignup.finish(req.body,cookie(req,flow),cookie(req,challenge));
   return res.clearCookie(flow,cookieOptions).clearCookie(challenge,cookieOptions).json(result);
  }
  if(step==='notice-status'||step==='notice-set'){
   if(!noticeConsent)throw unavailable();
   const setting=step==='notice-set';
   if(!exactBodyFields(req.body,setting?['enabled']:[])||(setting&&typeof req.body.enabled!=='boolean'))throw new CareError(400,'INVALID_INPUT');
   return res.json(setting?await noticeConsent.set(session,context,req.body.enabled):await noticeConsent.status(session,context));
  }
  if(step==='binding'){
   if(!exactBodyFields(req.body,[]))throw new CareError(400,'INVALID_INPUT');
   return res.json(await service.status(session,context));
  }
  if(step==='revoke'){
   if(!exactBodyFields(req.body,['password']))throw new CareError(400,'INVALID_INPUT');
   return res.json(await service.revoke(session,context,req.body.password));
  }
  const match=/^(bind|login|recovery)-(begin|finish)$/.exec(step);
  if(!match)throw unavailable();
  const kind=match[1],begin=match[2]==='begin';
  if(kind==='recovery'&&!service.recoveryEnabled)throw unavailable();
  const fields=begin?kind==='bind'?['phone','password','consent']:kind==='login'?['phone','password']:['phone','email']:
    kind==='recovery'?['phone','code','emailCode','newPassword']:['phone','code'];
  if(!exactBodyFields(req.body,fields))throw new CareError(400,'INVALID_INPUT');
  if(begin){
   const r=await service.start(kind,req.body,session,context);
   return res.cookie(names.flow,r.flow,{...cookieOptions,maxAge:300000})
    .cookie(names.challenge,r.id,{...cookieOptions,maxAge:300000}).json({expiresIn:r.expiresIn});
  }
  const result=await service.finish(kind,req.body,cookie(req,names.flow),cookie(req,names.challenge),session,context);
  res.clearCookie(names.flow,cookieOptions).clearCookie(names.challenge,cookieOptions);
  if(kind==='login'){
   if(!result.token)throw new CareError(401,'AUTH_FAILED');
   res.cookie('__Host-mano-care',result.token,{...cookieOptions,maxAge:8*3600000});
  }else if(kind==='recovery')res.clearCookie('__Host-mano-care',cookieOptions);
  return res.json({ok:true});
 });
}
