// Fixed privacy-preserving templates; no patient data, tokens, or arbitrary URLs.
const subjects = Object.freeze({
  card: 'دستور مصرف تأییدشده آماده است',
  replacement: 'کارت مراقبت اصلاحی آماده است',
  recall: 'هشدار مهم مراقبت',
  message: 'پیام جدید داروساز',
});
export function buildCareNotice(kind) {
  if (typeof kind !== 'string' || !Object.hasOwn(subjects, kind)) throw new Error('Unknown care notice');
  return {
    subject: 'MANO Kid | ' + subjects[kind],
    text: 'والدین گرامی،\nیک اطلاع‌رسانی جدید در حساب خصوصی شما ثبت شده است. برای مشاهده آخرین دستور و پیام داروساز، نشانی رسمی مانوکید را مستقیماً در مرورگر باز کنید و وارد حساب خانواده شوید.\nاین ایمیل جایگزین مراقبت فوری یا اورژانس نیست.\nتیم مراقبت مانوکید',
  };
}
