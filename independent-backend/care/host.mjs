import { validatePushSubscription,sealPushSubscription,validPushPublicKey } from './push-subscription.mjs';
import {careRuntimeOptions} from './runtime-options.mjs';
import { currentCareReminderCount } from './current-care-reminders.mjs';
import { validateMultiMedicineDraft } from './multi-medicine-draft.mjs';
import { prepareConsultationNotifications } from './consultation-notifications.mjs';
import { idField } from './records.mjs';
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { installWebRuntime, serveProductionWeb, closeHttpServer } from '../../server/webRuntime.ts';
import { tokenPattern,digest } from '../policy.mjs';
import { connectDatabase, verifyDatabase, transaction, setSession, requireValue, CareError } from './database.mjs';
import { beginAuthentication, finishAuthentication } from './auth.mjs';
import { createAuthLimiter } from './auth-limiter.mjs';
import { careRequestAllowed, exactBodyFields } from './request-policy.mjs';
import { acknowledgeFollowupReview, addFollowupRecord, addChild, addChildProfileRevision, addChildTrackingRecord, addLabRecord, requestCare, updateCase, workspace } from './records.mjs';
import { checkLiquidConsistency } from './liquid-consistency.mjs';
import { prepareFamilyAuth } from './family-auth.mjs';
import { prepareStaffAuth } from './staff-auth.mjs';
import { registerGuestPreviewRoutes } from './guest-preview-routes.mjs';
import { registerFamilyPhoneOptions,registerFamilyPhoneRoutes } from './family-phone-routes.mjs';
import { issueConfirmedGuestCard } from './guest-issue-route.mjs';
import {listStaffGuestCards,revokeStaffGuestCard} from './guest-directory-route.mjs';

export function careApp(pool, site, dist, familyAuth=null, staffAuth=null, notifications=null, options={}) {
  const app = express();
  installWebRuntime(app,{ shuttingDown:false },{ production:true,env:{} });
  const allowAuth = createAuthLimiter();
  // Process-local pilot limits: no tokens, request bodies or forwarded addresses are stored.
  const allowCare = createAuthLimiter({perPeer:600,total:1800});
  const allowReady = createAuthLimiter({perPeer:60,total:120});
  const limited = res => res.set('Retry-After','60').status(429).json({code:'RATE_LIMIT'});
  app.use((req,res,next) => {
    if (req.headers.host !== site.host) return res.sendStatus(400);
    next();
  });
  app.use('/api/care', (req,res,next) => {
    if (!careRequestAllowed(req.method,req.headers,site.origin,Boolean(req.is('application/json')))) return res.status(403).json({code:'NOT_ALLOWED'});
    const peer=req.socket.remoteAddress || 'unknown';
    if (!allowCare(peer)) return limited(res);
    if (req.path==='/ready' && !allowReady(peer)) return limited(res);
    next();
  });
  // Report only a boolean; validate the database actually used by this HTTP service.
  app.get('/api/care/ready', async (_req,res) => {
    try {
      const {databaseTls}=await verifyDatabase(pool);
      res.json({ready:true,contract:'mano-care-v1',databaseTls});
    } catch {
      res.status(503).json({ready:false});
    }
  });
  // Availability is public metadata and covered by the general request limit.
  app.get('/api/care/auth/family/options',(_req,res)=>res.json({enabled:Boolean(familyAuth),...(familyAuth?.emailOnly?{emailOnly:true}:{}),...(familyAuth?.signup?{selfSignup:true}:{})}));
  app.get('/api/care/auth/staff/options',(_req,res)=>res.json({enabled:Boolean(staffAuth)}));
  registerFamilyPhoneOptions(app,options.familyPhone,options.smsNoticeConsent,options.familyDualSignup);
  // Count authentication requests before parsing their bodies; never trust forwarded IP headers.
  app.use('/api/care/auth', (req,res,next) => {
    if (!allowAuth(req.socket.remoteAddress || 'unknown')) {
      return limited(res);
    }
    next();
  });
  app.use('/api/care', express.json({limit:'24kb'}));
  const cookieOptions = { secure:true,httpOnly:true,sameSite:'strict',path:'/' };
  function cookie(req,name) {
    const value=req.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1);
    return value && tokenPattern.test(value) ? value : '';
  }
  registerGuestPreviewRoutes(app,options.guestPreview,cookie,cookieOptions);
  registerFamilyPhoneRoutes(app,options.familyPhone,cookie,cookieOptions,options.smsNoticeConsent,options.familyDualSignup);
  app.post('/api/care/auth/staff/:step',async(req,res)=>{
    requireValue(staffAuth,503,'STAFF_AUTH_DISABLED');
    const {step}=req.params;
    requireValue(['enroll','begin','finish'].includes(step),404,'NOT_FOUND');
    const fields=step==='enroll'?['setup','password']:step==='begin'?['email','password']:['code'];
    requireValue(exactBodyFields(req.body,fields),400,'INVALID_INPUT');
    if(step==='enroll')return res.json(await staffAuth.enroll(req.body.setup,req.body.password));
    if(step==='begin'){
      const result=await staffAuth.begin(req.body.email,req.body.password);
      return res.cookie('__Host-mano-staff-flow',result.flow,{...cookieOptions,maxAge:300000}).json({expiresIn:result.expiresIn});
    }
    const token=await staffAuth.finish(cookie(req,'__Host-mano-staff-flow'),req.body.code,cookie(req,'__Host-mano-care'));
    res.clearCookie('__Host-mano-staff-flow',cookieOptions);
    res.cookie('__Host-mano-care',token,{...cookieOptions,maxAge:8*3600000}).json({ok:true});
  });
  app.post('/api/care/auth/family/:step',async(req,res)=>{
    requireValue(familyAuth,503,'FAMILY_AUTH_DISABLED');
    const {step}=req.params;
    if(step==='signup-begin'||step==='signup-finish'){
      requireValue(familyAuth.signup,404,'NOT_FOUND');
      const begin=step==='signup-begin';
      requireValue(exactBodyFields(req.body,begin?['email']:['code','password']),400,'INVALID_INPUT');
      if(begin){
        const result=await familyAuth.signup.begin(req.body.email);
        return res.cookie('__Host-mano-family-signup',result.flow,{...cookieOptions,maxAge:600000}).json({expiresIn:result.expiresIn});
      }
      const result=await familyAuth.signup.finish(cookie(req,'__Host-mano-family-signup'),req.body.code,req.body.password);
      return res.clearCookie('__Host-mano-family-signup',cookieOptions).json(result);
    }
    requireValue(['enroll','begin','finish'].includes(step),404,'NOT_FOUND');
    const fields=step==='enroll'?['invitation','password']:step==='begin'?['email','password']:['code'];
    requireValue(exactBodyFields(req.body,fields) || (step==='begin' && familyAuth.emailOnly && exactBodyFields(req.body,['email'])),400,'INVALID_INPUT');
    if(step==='enroll')return res.json(await familyAuth.enroll(req.body.invitation,req.body.password));
    if(step==='begin'){
      const result=await familyAuth.begin(req.body.email,req.body.password);
      return res.cookie('__Host-mano-family-flow',result.flow,{...cookieOptions,maxAge:600000}).json({expiresIn:result.expiresIn});
    }
    const token=await familyAuth.finish(cookie(req,'__Host-mano-family-flow'),req.body.code,cookie(req,'__Host-mano-care'));
    res.clearCookie('__Host-mano-family-flow',cookieOptions);
    res.cookie('__Host-mano-care',token,{...cookieOptions,maxAge:8*3600000}).json({ok:true});
  });
  app.post('/api/care/auth/:purpose/:step',async(req,res) => {
    const {purpose,step}=req.params;
    requireValue(['login','register'].includes(purpose) && ['begin','finish'].includes(step),404,'NOT_FOUND');
    const fields=step==='finish'?['response']:purpose==='register'?['invitation']:[];
    const role=req.body?.role;
    const hasRole=Object.hasOwn(req.body??{},'role');
    requireValue(exactBodyFields(req.body,hasRole?[...fields,'role']:fields) && (!hasRole || ['family','pharmacist'].includes(role)),400,'INVALID_INPUT');
    const flow=cookie(req,'__Host-mano-flow');
    if(step==='begin') {
      const result=await beginAuthentication(pool,site,purpose,req.body.invitation,flow,role);
      res.cookie('__Host-mano-flow',result.flow,{...cookieOptions,maxAge:180000}).json(result.options);
    } else {
      const token=await finishAuthentication(pool,site,purpose,flow,req.body.response,cookie(req,'__Host-mano-care'),role);
      res.clearCookie('__Host-mano-flow',cookieOptions);
      if(token) res.cookie('__Host-mano-care',token,{...cookieOptions,maxAge:8*3600000});
      res.json({ok:true});
    }
  });
  app.use('/api/care',async(req,res)=>{
    const token=cookie(req,'__Host-mano-care');
    requireValue(token,401,'LOGIN_REQUIRED');
    const value=await transaction(pool,async client=>{
      await setSession(client,token);
      const {rows:[initialActor]}=await client.query('SELECT * FROM mano_care.actor()');
      requireValue(initialActor,401,'LOGIN_REQUIRED');
      // Serialize access with recovery/disable and passkey login for the same account.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[initialActor.id]);
      const {rows:[actor]}=await client.query('SELECT * FROM mano_care.actor()');
      requireValue(actor && actor.id===initialActor.id && actor.context===initialActor.context,401,'LOGIN_REQUIRED');
      if(req.method==='GET' && req.path==='/session') return {role:actor.role,label:actor.label,context:actor.context};
      requireValue(req.headers['x-mano-context']===actor.context,409,'SESSION_CHANGED');
      if(req.method==='GET' && req.path==='/guest-history/options') return {enabled:actor.role==='family'&&Boolean(options.guestPreview?.history)};
      if(req.method==='GET' && req.path==='/storage-references') {
        requireValue(actor.role==='pharmacist',403,'NOT_ALLOWED');
        res.set('Cache-Control','private, no-store');
        const source = JSON.parse(readFileSync(new URL('../../src/data/clinical-rules/storage-references-pharmacist.json',import.meta.url),'utf8'));
        requireValue(source.audience==='pharmacist',503,'UNAVAILABLE');
        return Object.values(source.entries).filter(row=>['foreign','local_manufacturer','secondary_pack_review','pharmacist_label_reading','prepared_suspension_review'].includes(row.scope));
      }
      if(req.method==='GET' && req.path==='/notifications') {
        requireValue(actor.role==='pharmacist',403,'NOT_ALLOWED');
        if(!notifications)return {enabled:false,items:[]};
        const {rows}=await client.query('SELECT * FROM mano_care.consultation_inbox()');
        return {enabled:true,items:rows};
      }
      if(req.method==='POST' && req.path==='/notifications/read') {
        requireValue(actor.role==='pharmacist',403,'NOT_ALLOWED');
        requireValue(notifications,503,'NOTIFICATIONS_DISABLED');
        requireValue(exactBodyFields(req.body,['id']));
        await client.query('SELECT mano_care.read_consultation_notification($1)',[idField(req.body.id)]);
        return {ok:true};
      }
      if(req.path==='/push-device'){
        requireValue(actor.role==='family',403,'NOT_ALLOWED');
        const {rows:[schema]}=await client.query("SELECT to_regprocedure('mano_care.notice_push_device_status()') IS NOT NULL AS ready");
        requireValue(schema.ready,404,'NOT_FOUND');
        const registrationEnabled=options.pushRegistrationEnabled===true&&Buffer.isBuffer(options.pushKey)&&options.pushKey.length===32&&validPushPublicKey(options.pushPublicKey);
        if(req.method==='GET'){
          const {rows:[row]}=await client.query('SELECT mano_care.notice_push_device_status() AS registered');
          const {rows:[reminderSchema]}=await client.query("SELECT to_regprocedure('mano_care.push_reminder_preference()') IS NOT NULL AS ready");
          const reminder=reminderSchema.ready?(await client.query('SELECT mano_care.push_reminder_preference() AS enabled')).rows[0]:null;
          return {registered:row.registered,registrationEnabled,deliveryEnabled:false,...(reminder?{reminderAvailable:registrationEnabled,reminderEnabled:reminder.enabled}:{}),...(registrationEnabled?{publicKey:options.pushPublicKey}:{})};
        }
        requireValue(req.method==='POST',404,'NOT_FOUND');
        if(exactBodyFields(req.body,['enabled'])&&req.body.enabled===false){
          await client.query('SELECT mano_care.revoke_notice_push_device()');
          return {registered:false,deliveryEnabled:false};
        }
        if(exactBodyFields(req.body,['reminders'])&&typeof req.body.reminders==='boolean'){
          const {rows:[ready]}=await client.query("SELECT to_regprocedure('mano_care.set_push_reminder_preference(boolean)') IS NOT NULL AS ready");
          requireValue(ready.ready&&(!req.body.reminders||registrationEnabled),404,'NOT_FOUND');
          const {rows:[row]}=await client.query('SELECT mano_care.set_push_reminder_preference($1) AS enabled',[req.body.reminders]);
          return {reminderEnabled:row.enabled,deliveryEnabled:false};
        }
        requireValue(registrationEnabled,404,'NOT_FOUND');
        requireValue(validatePushSubscription(req.body),400,'INVALID_INPUT');
        const sealed=sealPushSubscription(req.body,digest(token),options.pushKey);
        try{await client.query('SELECT mano_care.set_notice_push_device($1,$2)',[sealed.endpointDigest,sealed.subscriptionCipher]);}
        catch(error){if(error.code==='23505')throw new CareError(409,'PUSH_DEVICE_ALREADY_BOUND');throw error;}
        return {registered:true,deliveryEnabled:false};
      }
      if(req.method==='GET' && req.path==='/current-reminders') {
        requireValue(actor.role==='family',403,'NOT_ALLOWED');
        const data=await workspace(client,actor,options.followupReceiptsEnabled===true);
        return {count:currentCareReminderCount(data.cases),scope:'current-workspace'};
      }
      if(req.method==='GET' && req.path==='/workspace') {
        let data=await workspace(client,actor,options.followupReceiptsEnabled===true);
        if(actor.role==='family'){
          const {rows:[pushSchema]}=await client.query("SELECT to_regprocedure('mano_care.notice_push_device_status()') IS NOT NULL AS ready");
          if(pushSchema.ready){
            const {rows:[row]}=await client.query('SELECT mano_care.notice_push_device_status() AS registered');
            const registrationEnabled=options.pushRegistrationEnabled===true&&Buffer.isBuffer(options.pushKey)&&options.pushKey.length===32&&validPushPublicKey(options.pushPublicKey);
            const {rows:[reminderSchema]}=await client.query("SELECT to_regprocedure('mano_care.push_reminder_preference()') IS NOT NULL AS ready");
            const reminder=reminderSchema.ready?(await client.query('SELECT mano_care.push_reminder_preference() AS enabled')).rows[0]:null;
            data={...data,pushDevice:{registered:row.registered,registrationEnabled,deliveryEnabled:false,...(reminder?{reminderAvailable:registrationEnabled,reminderEnabled:reminder.enabled}:{}),...(registrationEnabled?{publicKey:options.pushPublicKey}:{})}};
          }
        }
        const {rows:[schema]}=await client.query("SELECT to_regprocedure('mano_care.notice_email_preference()') IS NOT NULL AS ready");
        if(!schema.ready)return data;
        if(actor.role==='family'){
          const {rows:[row]}=await client.query('SELECT mano_care.notice_email_preference() AS preference');
          const {rows:[reminders]}=await client.query("SELECT to_regprocedure('mano_care.notice_reminder_preference()') IS NOT NULL AS ready");
          const reminderEnabled=reminders.ready?(await client.query('SELECT mano_care.notice_reminder_preference() AS enabled')).rows[0].enabled:undefined;
          return {...data,noticeEmailPreference:{...row.preference,...(reminders.ready?{reminderEnabled}:{})}};
        }
        const {rows}=await client.query('SELECT case_id AS "caseId",kind,state,created_at AS "createdAt" FROM mano_care.notice_case_status()');
        return {...data,noticeEmailStates:rows};
      }
      if(req.method==='POST' && req.path==='/notice-reminder-preference'){
        requireValue(actor.role==='family',403,'NOT_ALLOWED');
        requireValue(exactBodyFields(req.body,['enabled']) && typeof req.body.enabled==='boolean',400,'INVALID_INPUT');
        const {rows:[schema]}=await client.query("SELECT to_regprocedure('mano_care.set_notice_reminder_preference(boolean)') IS NOT NULL AS ready");
        requireValue(schema.ready,503,'NOTICE_EMAIL_UNAVAILABLE');
        const {rows:[row]}=await client.query('SELECT mano_care.notice_email_preference() AS preference');
        requireValue(!req.body.enabled || (row.preference?.verified===true && row.preference?.enabled===true),403,'EMAIL_PROOF_REQUIRED');
        const {rows:[updated]}=await client.query('SELECT mano_care.set_notice_reminder_preference($1) AS enabled',[req.body.enabled]);
        return {ok:true,enabled:updated.enabled};
      }
      if(req.method==='POST' && req.path==='/notice-email-preference'){
        requireValue(actor.role==='family',403,'NOT_ALLOWED');
        requireValue(exactBodyFields(req.body,['enabled']) && typeof req.body.enabled==='boolean',400,'INVALID_INPUT');
        const {rows:[schema]}=await client.query("SELECT to_regprocedure('mano_care.set_notice_email_preference(boolean)') IS NOT NULL AS ready");
        requireValue(schema.ready,503,'NOTICE_EMAIL_UNAVAILABLE');
        const {rows:[row]}=await client.query('SELECT mano_care.notice_email_preference() AS preference');
        requireValue(!req.body.enabled || row.preference?.verified===true,403,'EMAIL_PROOF_REQUIRED');
        const {rows:[updated]}=await client.query('SELECT mano_care.set_notice_email_preference($1) AS preference',[req.body.enabled]);
        return {ok:true,preference:updated.preference};
      }
      requireValue(req.method==='POST',404,'NOT_FOUND');
      if(req.path==='/logout') {requireValue(exactBodyFields(req.body,[]));await client.query('SELECT mano_care.logout()');return {ok:true};}
      if(['/guest-adopt','/guest-history','/guest-history-discard'].includes(req.path)){
        const service=options.guestPreview?.history;requireValue(service,404,'NOT_FOUND');
        if(req.path==='/guest-adopt')return service.adopt(client,actor,req.body,cookie(req,'__Host-mano-guest-view'));
        if(req.path==='/guest-history')return service.list(client,actor,req.body);
        return service.discard(client,actor,req.body);
      }
      if(req.path==='/guest-issue')return issueConfirmedGuestCard(client,actor,req.body,options.guestPreview);
      if(req.path==='/guest-directory')return listStaffGuestCards(client,actor,req.body,options.guestPreview);
      if(req.path==='/guest-revoke')return revokeStaffGuestCard(client,actor,req.body,options.guestPreview);
      if(req.path==='/liquid-consistency') {
        requireValue(actor.role==='pharmacist',403,'NOT_ALLOWED');
        return checkLiquidConsistency(req.body);
      }
      const draftMatch=/^\/cases\/([a-f0-9-]{36})\/multi-medicine-draft$/.exec(req.path);
      if(draftMatch){
        requireValue(actor.role==='pharmacist' && actor.pharmacy_id,403,'NOT_ALLOWED');
        const caseId=idField(draftMatch[1]);
        const visible=await client.query(
          'SELECT 1 FROM mano_care.cases c WHERE c.id=$1 AND c.pharmacy_id=$2 AND c.withdrawn_at IS NULL AND NOT EXISTS(SELECT 1 FROM mano_care.cards k WHERE k.case_id=c.id)',
          [caseId,actor.pharmacy_id]);
        requireValue(visible.rowCount===1,409,'NOT_ALLOWED');
        // Preview only: no write, no notification, no card issuance.
        return validateMultiMedicineDraft(req.body,options.multiCardIssuanceEnabled===true);
      }
      await client.query('SELECT mano_care.touch_session()');
      if(req.path==='/children') await addChild(client,actor,req.body);
      else if(req.path==='/child-profile-revisions') await addChildProfileRevision(client,actor,req.body);
      else if(req.path==='/child-tracking-records') await addChildTrackingRecord(client,actor,req.body);
      else if(req.path==='/cases') await requestCare(client,actor,req.body);
      else if(req.path==='/labs') await addLabRecord(client,actor,req.body);
      else if(req.path==='/followups') await addFollowupRecord(client,actor,req.body);
      else if(req.path==='/followup-receipt') {
        requireValue(options.followupReceiptsEnabled===true,404,'NOT_FOUND');
        await acknowledgeFollowupReview(client,actor,req.body);
      }
      else {
        const match=/^\/cases\/([a-f0-9-]{36})\/(card|multi-card|message|withdraw|recall|ack-recall|replacement|handover-consent|followup-reply)$/.exec(req.path);
        requireValue(match,404,'NOT_FOUND');
        if(match[2]==='multi-card') requireValue(options.multiCardIssuanceEnabled===true,404,'NOT_FOUND');
        if(match[2]==='followup-reply') requireValue(options.followupReceiptsEnabled===true,404,'NOT_FOUND');
        await updateCase(client,actor,match[1],match[2],req.body);
      }
      return {ok:true};
    });
    // Wake only after the request transaction commits. SMTP never delays the response.
    if(req.method==='POST' && req.path==='/cases') void notifications?.dispatch();
    if(req.path==='/logout') res.clearCookie('__Host-mano-care',cookieOptions);
    res.json(value);
  });
  app.use((err,_req,res,_next)=>res.status(err instanceof CareError ? err.status : err.status===413?413:err.status===400?400:500).json({code:err instanceof CareError?err.code:err.status===400?'INVALID_INPUT':err.status===413?'PAYLOAD_TOO_LARGE':'UNAVAILABLE'}));
  serveProductionWeb(app,dist);
  return app;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const env=process.env;
  if(env.MANO_CARE_ENABLED!=='true')throw Error('Care service disabled');
  const site=new URL(env.MANO_CARE_ORIGIN);
  if(site.protocol!=='https:'||site.origin!==env.MANO_CARE_ORIGIN)throw Error('Exact HTTPS origin required');
  const pool=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE);
  await verifyDatabase(pool);
  const notifications=await prepareConsultationNotifications(pool,env);
  const app=careApp(pool,site,fileURLToPath(new URL('../../dist/',import.meta.url)),await prepareFamilyAuth(pool,env),await prepareStaffAuth(pool,env),notifications,careRuntimeOptions(env));
  const server=https.createServer({key:readFileSync(env.MANO_CARE_TLS_KEY_FILE),cert:readFileSync(env.MANO_CARE_TLS_CERT_FILE)},app);
  server.listen(Number(env.MANO_CARE_PORT||site.port||443),'127.0.0.1');
  const timer=setInterval(()=>pool.query('SELECT mano_care.prune_expired()').catch(()=>console.error('Pruning unavailable')),60000);
  const stop=async()=>{clearInterval(timer);notifications?.close();await closeHttpServer(server);await pool.end();};
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
