// Operator-only delivery of an existing single-use enrollment credential.
// Never import this module into a browser or expose it as an anonymous HTTP endpoint.
// Official Liara HTTP mail API; the operator token is never stored in the web app.
const endpoint = 'https://mail-service.iran.liara.ir/api/v1/mails/';
const address = value => typeof value === 'string' && value.length <= 254 &&
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(value) &&
  value.split('@')[0].length <= 64 && !value.includes('..');

export function checkEmailDelivery(email, env=process.env) {
  const {MANO_CARE_EMAIL_REVIEW_ENABLED:enabled, MANO_CARE_MAIL_SERVER_ID:id,
    MANO_CARE_MAIL_API_TOKEN:token, MANO_CARE_MAIL_FROM:from} = env;
  if (enabled !== 'true' || typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id) ||
      typeof token !== 'string' || token.length < 20 || token.length > 4096 || /\s/.test(token) ||
      !address(from) || !/@manokid\.(com|ir)$/i.test(from) ||
      !address(email) || from.toLowerCase() === email.toLowerCase()) {
    throw new Error('Care email delivery configuration invalid');
  }
  return {url:endpoint + id + '/messages', token, from, email};
}

export async function sendCareInvitation(email, code, env=process.env, send=fetch) {
  const {url,token,from}=checkEmailDelivery(email,env);
  if (typeof code !== 'string' || !/^[a-f0-9]{32}$/.test(code)) throw new Error('Care invitation invalid');
  // No medical data, identity label, recipient role or account ID in the message.
  const body={from,to:email,subject:'MANO Kid | کد فعال‌سازی آزمایشی',
    text:'کد دعوت یک‌بارمصرف مانوکید: '+code+'\n\nاین کد تا ۱۵ دقیقه پس از صدور اعتبار دارد. در مرورگر، نشانی https://manokid.com/#/my-child را مستقیماً باز کنید. کد را برای شخص دیگری نفرستید. این دعوت فقط برای آزمون با داده‌های ساختگی است. اگر درخواست نکرده‌اید، پیام را نادیده بگیرید.',
    attachments:[]};
  try {
    const response=await send(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(response.status!==201)throw new Error();
  } catch {
    // Provider response or error may contain credentials or the email body.
    throw new Error('Care email provider acceptance not confirmed');
  }
  return {acceptedByProvider:true};
}

// Only for new synthetic review accounts, not recovery or re-binding email for
// existing accounts. Require the same operator authorization as manual invites.
export async function issueReviewEmailAccount({kind,data,env,operate,send}) {
  if (!['family','pharmacist'].includes(kind) || !data || typeof data!=='object' || Array.isArray(data)) throw new Error('Invalid email enrollment');
  const expected=kind==='family'?['email','label']:['email','label','pharmacyId','verificationRef'];
  if(Object.keys(data).sort().join(',')!==expected.sort().join(',') ||
    typeof data.label!=='string' || !/^demo-[a-z0-9-]{1,40}$/.test(data.label) ||
    (kind==='pharmacist' && data.verificationRef!=='SYNTHETIC-TEST')) throw new Error('Synthetic review enrollment only');
  const {email,...account}=data;
  checkEmailDelivery(email,env);
  const issued=await operate(kind,account);
  try {await sendCareInvitation(email,issued.invitation,env,send);}
  catch {
    // Ambiguous acceptance is treated as failure. Disable the new account
    // and revoke every enrollment/session credential, rather than retrying.
    await operate('disable',{accountId:issued.accountId});
    throw new Error('Care email delivery failed; new account disabled');
  }
  return {accountId:issued.accountId,acceptedByProvider:true,expiresAt:issued.expiresAt};
}
