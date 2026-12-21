/** Educational age guidance. Foreign references do not establish an Iranian product label. */
type PediatricSafetyNote = {
  age: string;
  source: string;
  license: string;
};

const notes: Record<string, PediatricSafetyNote> = {
  'family:picolaxin-behsa-15': {
    age: 'برای قطره پیکوسولفات بهسا حداقل سن تأییدشده از برچسب ایران در دسترس نیست. مصرف کودک فقط پس از ارزیابی پزشک انجام شود. یبوست از بدو تولد، تأخیر دفع مکونیوم یا اتساع شکم همراه استفراغ نیازمند ارزیابی است.',
    source: 'https://www.nice.org.uk/guidance/cg99/chapter/Recommendations',
    license: 'تاریخ اعتبار درج‌شده در پیلیکس ۱۴۰۲/۰۷/۰۳ است. اعتبار فعلی پروانه نیازمند استعلام تی‌تک است.',
  },
  'family:famotidine-shayegan': {
    age: 'برچسب آمریکایی سوسپانسیون فاموتیدین، رفلاکس را از بدو تولد و زخم پپتیک را از یک‌سالگی پوشش می‌دهد. فاصله مصرف در زیر ۳ ماه متفاوت است. برای فاموکید برچسب ایران و عملکرد کلیه باید بررسی شوند. رفلاکس معمول شیرخوار به‌تنهایی نیاز به داروی کاهنده اسید ندارد.',
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c013654e-9cad-4c59-8fea-b00ae1567c18',
    license: 'اعتبار فعلی پروانه فاموکید شایگان نیازمند استعلام تی‌تک است.',
  },
  'family:loratadine-tehranchemie-60': {
    age: 'در برچسب مرجع آمریکایی لوراتادین ۵ mg/5 mL، برای زیر ۲ سال نظر پزشک لازم است و گروه‌های ۲ تا کمتر از ۶ سال و ۶ سال به بالا دستور جداگانه دارند. برچسب تهران شیمی باید جداگانه تطبیق داده شود.',
    source: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0b86a9fe-db7e-470a-a8fa-d7d4373116ba',
    license: 'تاریخ اعتبار درج‌شده در پیلیکس ۱۴۰۴/۰۶/۲۸ است. اعتبار فعلی پروانه نیازمند استعلام تی‌تک است.',
  },
  'family:carbomer-sina-gel-10': {
    age: 'برای ژل چشمی سینا دارو حداقل سن برچسب ایران تأیید نشده است. شواهد اطفال در مرجع خارجی ژل تک‌دوز بر تجربه بالینی استوار است. برای کودک، علت خشکی چشم و برچسب همین تیوب با پزشک یا داروساز بررسی شود. درد شدید، حساسیت به نور یا کاهش دید نیازمند ارزیابی فوری است.',
    source: 'https://www.medicines.org.uk/emc/product/2311/smpc',
    license: 'پیلیکس تاریخ اعتبار پروانه را درج نکرده است. اعتبار فعلی نیازمند استعلام تی‌تک است.',
  },
};

export function atlasPediatricSafetyNote(key: string): PediatricSafetyNote | undefined {
  return Object.hasOwn(notes, key) ? notes[key] : undefined;
}
