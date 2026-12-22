import nodemailer from 'nodemailer';
import {decryptEmail,emailAddress} from './family-crypto.mjs';
import {staffKey} from './staff-auth.mjs';

export function createConsultationMailer(env=process.env, factory=nodemailer.createTransport) {
  const from=emailAddress(env.MANO_CARE_MAIL_FROM);
  const origin=new URL(env.MANO_CARE_ORIGIN);
  if(env.MANO_CARE_EMAIL_REVIEW_ENABLED!=='true' || !/@manokid\.(ir|com)$/.test(from) ||
    origin.protocol!=='https:' || origin.origin!==env.MANO_CARE_ORIGIN ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(env.MANO_CARE_SMTP_USER??'') ||
    !/^\S{16,1024}$/.test(env.MANO_CARE_SMTP_PASSWORD??'')) throw Error('Consultation mail unavailable');
  const transport=factory({host:'smtp.c1.liara.email',port:465,secure:true,
    auth:{user:env.MANO_CARE_SMTP_USER,pass:env.MANO_CARE_SMTP_PASSWORD},
    tls:{rejectUnauthorized:true,minVersion:'TLSv1.2'},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000,
    disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
  return async (email,id)=>{
    email=emailAddress(email);
    if(email===from || !/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid notification');
    const result=await transport.sendMail({from,to:email,
      messageId:`<consultation-${id}@${origin.hostname}>`,
      subject:'MANO Kid | درخواست مشاوره جدید',
      text:'یک درخواست مشاوره غیرفوری جدید در داروخانه شما ثبت شده است.\nبرای مشاهده و پاسخ، وارد پنل داروساز مانوکید شوید:\n'+origin.origin+'/#/professional-login\n\nارسال این اعلان به معنی پاسخ یا تأیید درمان نیست.',
      disableFileAccess:true,disableUrlAccess:true});
    if(result.rejected?.length || result.accepted?.length!==1 || String(result.accepted[0]).toLowerCase()!==email)throw Error('Mail acceptance unconfirmed');
  };
}

export function createConsultationDispatcher(pool,send,key) {
  let running=false;
  return async function dispatch() {
    if(running)return;
    running=true;
    try {
      for(let i=0;i<20;i++) {
        const {rows:[job]}=await pool.query('SELECT * FROM mano_care.claim_consultation_email()');
        if(!job)break;
        let accepted=false;
        try {await send(decryptEmail(job.email_cipher,job.account_id,key),job.id);accepted=true;}
        catch {console.error('CARE_CONSULTATION_EMAIL_FAILED');}
        await pool.query('SELECT mano_care.finish_consultation_email($1,$2,$3)',[job.id,job.lease,accepted]);
      }
    } catch {console.error('CARE_CONSULTATION_DISPATCH_UNAVAILABLE');}
    finally {running=false;}
  };
}
export async function prepareConsultationNotifications(pool,env=process.env) {
  if(env.MANO_CARE_CONSULTATION_NOTIFICATIONS_ENABLED!=='true')return null;
  // Enabling requires the migration and existing encrypted staff email bindings.
  await pool.query('SELECT * FROM mano_care.consultation_inbox()');
  const dispatch=createConsultationDispatcher(pool,createConsultationMailer(env),staffKey(env));
  const timer=setInterval(()=>void dispatch(),15000);
  timer.unref();
  void dispatch();
  return {dispatch,close:()=>clearInterval(timer)};
}
