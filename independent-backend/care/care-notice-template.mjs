import { readFileSync } from 'node:fs';

// Fixed privacy-preserving templates; no patient data, tokens, or arbitrary URLs.
const subjects = Object.freeze({
  card: 'دستور مصرف تأییدشده آماده است',
  replacement: 'کارت مراقبت اصلاحی آماده است',
  recall: 'هشدار مهم مراقبت',
  message: 'پیام جدید داروساز',
  reminder: 'یادآور بررسی برنامه مراقبت',
});
export function buildCareNotice(kind) {
  if (typeof kind !== 'string' || !Object.hasOwn(subjects, kind)) throw new Error('Unknown care notice');
  return {
    subject: 'MANO Kid | ' + subjects[kind],
    text: kind==='reminder'?'والدین گرامی،\nبرای بررسی برنامه فعلی مراقبت وارد حساب خانواده مانوکید شوید. این ایمیل ممکن است دیر برسد و دستور مصرف یا زمان مصرف دارو نیست. در وضعیت فوری منتظر ایمیل نمانید.\nتیم مراقبت مانوکید':(kind==='recall'?'هشدار: اعتبار دستور قبلی ممکن است تغییر کرده باشد؛ برای راهنمایی با داروساز یا پزشک تماس بگیرید.\n\n':'')+'والدین گرامی،\nیک اطلاع‌رسانی جدید در حساب خصوصی شما ثبت شده است. برای مشاهده آخرین دستور و پیام داروساز، نشانی رسمی مانوکید را مستقیماً در مرورگر باز کنید و وارد حساب خانواده شوید.\nاین ایمیل جایگزین مراقبت فوری یا اورژانس نیست.\nتیم مراقبت مانوکید',
  };
}

// Build a complete MIME message fragment from a fixed local build asset. Never load
// a remote logo or a caller-supplied path; the logo must not act as a tracking pixel.
export function careCardNoticeLink(kind,caseId){
  if(caseId==null)return null;
  if(!['card','replacement'].includes(kind)||typeof caseId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(caseId))throw Error('Invalid card notice target');
  return 'https://manokid.com/#/care-cards?login=family&case='+caseId;
}
export function buildBrandedCareNotice(kind,caseId) {
  const notice = buildCareNotice(kind);
  const link=careCardNoticeLink(kind,caseId);
  if(link)notice.text+='\nمشاهدهٔ همین کارت پس از ورود: '+link;
  const logo = readFileSync(new URL('../../dist/assets/images/mano-orbit-transparent.png', import.meta.url));
  if (logo.length < 33 || logo.length > 2_000_000 ||
      !logo.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) || logo[25] !== 6) {
    throw Error('Canonical MANO logo unavailable');
  }
  const heading=subjects[kind]; // fixed allowlist only; never interpolate patient data
  const priority=kind==='recall';
  const html=`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f7f7f2;color:#243b32;font-family:Tahoma,Arial,sans-serif;direction:rtl">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f2"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #dce8df;border-radius:16px">
<tr><td style="padding:20px;background:#eaf3ed;border-radius:16px 16px 0 0">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-left:12px"><img src="cid:mano-care-brand@manokid" alt="" width="44" height="44" style="display:block;object-fit:contain"></td><td><strong style="color:#286249;font-size:18px">مانو کید</strong><br><span style="font-size:12px;color:#425b4d">همراه خانواده، دستیار داروساز</span></td></tr></table>
</td></tr><tr><td style="padding:24px;line-height:1.9;font-size:15px;text-align:right">
<h1 style="font-size:20px;line-height:1.6;margin:0 0 18px;color:${priority?'#9b2929':'#286249'}">${heading}</h1>
<p>والدین گرامی،</p>${priority?'<p style="color:#9b2929;font-weight:bold">برای بررسی اعتبار دستور قبلی و راهنمایی با داروساز یا پزشک تماس بگیرید. در وضعیت فوری منتظر ورود به حساب نمانید.</p>':''}${kind==='reminder'?'<p>برای بررسی برنامه فعلی مراقبت وارد حساب خانواده مانوکید شوید. این ایمیل ممکن است دیر برسد و دستور مصرف یا زمان مصرف دارو نیست. در وضعیت فوری منتظر ایمیل نمانید.</p>':'<p>یک اطلاع‌رسانی جدید در حساب خصوصی شما ثبت شده است. برای مشاهده آخرین دستور مصرف یا پیام داروساز، نشانی رسمی مانوکید را مستقیماً در مرورگر باز کنید و وارد حساب خانواده شوید.</p>'}
<p style="padding:12px;background:#edf5ef;border-radius:8px;font-weight:bold;color:#286249">${link?'<a href="'+link.replace('&','&amp;')+'">مشاهدهٔ همین کارت پس از ورود</a>':'مشاهده جزئیات در حساب خانواده مانوکید'}</p>
<p>با آرزوی سلامتی و بهبودی کودک شما. در صورت داشتن پرسش با داروساز خود در ارتباط باشید.</p>
</td></tr><tr><td style="border-top:1px solid #dce8df;padding:16px 24px;font-size:12px;line-height:1.8;color:#425b4d">تیم مراقبت مانوکید<br>این ایمیل جایگزین مراقبت فوری یا اورژانس نیست. جزئیات خصوصی فقط پس از ورود به حساب نمایش داده می‌شوند.</td></tr>
</table></td></tr></table></body></html>`;
  return {...notice,html,attachments:[{filename:'mano-brand.png',content:logo,contentType:'image/png',contentDisposition:'inline',cid:'mano-care-brand@manokid'}]};
}
