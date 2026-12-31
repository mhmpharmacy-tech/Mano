import nodemailer from 'nodemailer';
import { emailAddress } from './family-crypto.mjs';
import { buildBrandedCareNotice } from './care-notice-template.mjs';

// Transport only. Do not call from an HTTP handler or inside a card transaction.
// The eventual outbox worker must resolve a current, consented, verified recipient
// from the server-side binding. This module itself grants no authorization.
export function createCareNoticeMailer(env=process.env, transportFactory=nodemailer.createTransport) {
  if(env.MANO_CARE_NOTICE_EMAIL_ENABLED!=='true') throw Error('Care notice mail disabled');
  const from=emailAddress(env.MANO_CARE_NOTICE_MAIL_FROM);
  const user=env.MANO_CARE_NOTICE_SMTP_USER;
  const pass=env.MANO_CARE_NOTICE_SMTP_PASSWORD;
  if(!/@manokid\.(ir|com)$/.test(from)||!/^[A-Za-z0-9_-]{1,128}$/.test(user??'')||
    typeof pass!=='string'||pass.length<16||pass.length>1024||/\s/.test(pass))throw Error('Care notice mail unavailable');
  const transport=transportFactory({host:'smtp.c1.liara.email',port:465,secure:true,
    auth:{user,pass},tls:{rejectUnauthorized:true,minVersion:'TLSv1.2'},
    connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000,
    disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
  return async function sendVerifiedNotice(email,kind,caseId) {
    const recipient=emailAddress(email);
    if(recipient===from)throw Error('Care notice recipient invalid');
    const notice=buildBrandedCareNotice(kind,caseId);
    // Acceptance is not delivery. A timeout/rejection may be ambiguous: caller must
    // reconcile the outbox state rather than retrying this function blindly.
    try{
      const result=await transport.sendMail({...notice,from,to:recipient,
        disableFileAccess:true,disableUrlAccess:true});
      if(result.rejected?.length||result.accepted?.length!==1||
        String(result.accepted[0]).toLowerCase()!==recipient)throw Error();
      return {acceptedByProvider:true};
    }catch{
      throw Error('Care notice acceptance not confirmed');
    }
  };
}
