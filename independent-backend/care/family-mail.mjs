import nodemailer from 'nodemailer';
import { emailAddress } from './family-crypto.mjs';

// Dedicated SMTP credentials only. The runtime never needs a Liara account API token.
export function createFamilyMailer(env=process.env, transportFactory=nodemailer.createTransport,role='family') {
  if(!['family','pharmacist'].includes(role))throw Error('Invalid mail role');
  const audience=role==='pharmacist'?'داروساز':'خانواده';
  const from=emailAddress(env.MANO_CARE_MAIL_FROM);
  if(env.MANO_CARE_EMAIL_REVIEW_ENABLED!=='true' || !/@manokid\.(ir|com)$/.test(from) ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(env.MANO_CARE_SMTP_USER??'') ||
    typeof env.MANO_CARE_SMTP_PASSWORD!=='string' || env.MANO_CARE_SMTP_PASSWORD.length<16 ||
    env.MANO_CARE_SMTP_PASSWORD.length>1024 || /\s/.test(env.MANO_CARE_SMTP_PASSWORD)) throw Error('Family mail unavailable');
  const transport=transportFactory({host:'smtp.c1.liara.email',port:465,secure:true,
    auth:{user:env.MANO_CARE_SMTP_USER,pass:env.MANO_CARE_SMTP_PASSWORD},
    tls:{rejectUnauthorized:true,minVersion:'TLSv1.2'},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000,
    disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
  return async function send(email,code,invitation=false,purpose='login') {
    email=emailAddress(email);
    if(email===from || !(invitation?/^[a-f0-9]{32}$/:/^[0-9]{8}$/).test(code))throw Error('Family mail invalid');
    try {
      const recovery=purpose==='recovery'&&role==='family'&&!invitation;
      const dual=purpose==='dual-signup'&&role==='family'&&!invitation;
      const title=recovery?'کد مستقل بازیابی حساب خانواده':dual?'کد مستقل ایمیل برای ساخت حساب خانواده':purpose==='signup'&&role==='family'&&!invitation?'کد ساخت حساب خانواده':invitation?'فعال‌سازی حساب '+audience:'کد ورود '+audience;
      const result=await transport.sendMail({from,to:email,subject:'MANO Kid | '+title,
        text:title+': '+code+'\n\nاعتبار: '+(invitation?'۱۵':role==='pharmacist'||recovery||dual?'۵':'۱۰')+' دقیقه. این کد یک‌بارمصرف است. کد و رمز را در اختیار دیگران نگذارید. نشانی مانوکید را مستقیماً در مرورگر باز کنید. اگر درخواست نکرده‌اید، این پیام را نادیده بگیرید.',
        disableFileAccess:true,disableUrlAccess:true});
      if(result.rejected?.length || result.accepted?.length!==1 || String(result.accepted[0]).toLowerCase()!==email)throw Error();
    } catch(error) {
      // Only fixed categories: never log SMTP response text, addresses, message or credentials.
      const knownCodes=['EAUTH','ECONNECTION','ETIMEDOUT','ESOCKET','ETLS','EENVELOPE','EMESSAGE','EDNS'];
      const code=knownCodes.includes(error?.code)?error.code:'unknown';
      const responseCode=[421,450,451,452,454,500,501,503,530,534,535,550,551,552,553,554].includes(error?.responseCode)?error.responseCode:null;
      console.error(JSON.stringify({event:'care-family-smtp-failed',code,responseCode}));
      throw Error('Family mail acceptance not confirmed');
    }
    return {acceptedByProvider:true};
  };
}
