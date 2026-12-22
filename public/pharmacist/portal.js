(() => {
  'use strict';

  const TEMPLATES = {
    syringe:
      'لطفاً غلظت دقیق دارو روی جعبه (mg/mL) را تطبیق دهید و مقدار دارو را صرفاً با سرنگ مدرج دهانی بر حسب میلی‌لیتر (mL) اندازه‌گیری نمایید؛ از قاشق خانگی استفاده نشود.',
    overlap:
      'از مصرف هم‌زمان دو فرآورده حاوی ماده مؤثره یکسان (مانند استامینوفن همراه با شربت سرماخوردگی ترکیبی) خودداری کنید و حداقل فاصله مجاز نوبت‌ها را رعایت نمایید.',
    skin_glass:
      'در بثورات پوستی همراه تب، ابتدا آزمون لیوان شیشه‌ای را بررسی کنید (لکه محونشونده = اورژانس ۱۱۵). در ناحیه پوشک صرفاً کرم محافظ زینک اکساید بدون عطر بزنید و از کورتون موضعی خودسرانه پرهیز کنید.',
    abdominal:
      'تا پیش از ارزیابی پزشک در دل‌درد شدید یا طول‌کشیده، مسکن یا ضداسپاسم خودسرانه ندهید. درد ربع راست پایین شکم، استفراغ سبز/صفراوی، خون در مدفوع یا بی‌حالی شدید نیازمند مراجعه فوری به اورژانس است.',
  };

  const toPersianDigits = (value) =>
    String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

  const elements = {
    serverStatus: document.getElementById('server-health-status'),
    serverDetail: document.getElementById('server-health-detail'),
    status: document.getElementById('pharmacy-status'),
    id: document.getElementById('pharmacy-id'),
    actions: document.getElementById('invitation-actions'),
    open: document.getElementById('open-app'),
    copy: document.getElementById('copy-link'),
    feedback: document.getElementById('feedback'),
    checklistProgress: document.getElementById('checklist-progress'),
    templateFeedback: document.getElementById('template-feedback'),
  };

  // 1) Non-secret backend health probe
  const checkServerHealth = async () => {
    if (!elements.serverStatus) return;
    try {
      const response = await fetch('/api/health', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) {
        elements.serverStatus.textContent = 'سرور پاسخ نامعتبر داد';
        return;
      }
      const payload = await response.json();
      elements.serverStatus.textContent =
        payload && payload.ok ? 'سرور مانوکید فعال و آماده است' : 'سرور در حالت محدود است';
      if (elements.serverDetail && payload) {
        elements.serverDetail.textContent = payload.gatewayConfigured
          ? 'گذرگاه محدود AI در سرور پیکربندی شده است (بدون افشای کلید).'
          : 'حالت آفلاین و موتورهای قطعی فعال است (گذرگاه AI اختیاری غیرفعال).';
      }
    } catch {
      elements.serverStatus.textContent = 'حالت آفلاین / بدون دسترسی به سرور';
    }
  };

  // 2) Strict validation of ?pharmacy=<id> public invitation links
  const initPharmacyInvitation = () => {
    const query = new URLSearchParams(window.location.search);
    const candidates = query.getAll('pharmacy');
    const id =
      candidates.length === 1 && /^[A-Za-z0-9_-]{1,64}$/.test(candidates[0])
        ? candidates[0]
        : null;

    if (!id) {
      if (elements.status) {
        elements.status.textContent =
          'پرتال در حالت استاندارد داروسازان باز شده است. برای ورود به صندوق آنلاین یا صدور کارت مراقبت از دکمه «میز کارت مراقبت» استفاده کنید.';
      }
      return;
    }

    const canonicalUrl = 'https://manokid.ir/pharmacist?pharmacy=' + encodeURIComponent(id);
    if (elements.id) {
      elements.id.textContent = 'Pharmacy ID: ' + id;
      elements.id.hidden = false;
    }
    if (elements.status) {
      elements.status.textContent =
        'شناسه عمومی معرفی دریافت شد؛ اعتبار و پذیرش داروخانه صرفاً داخل اپ و از سرور بررسی می‌شود.';
    }
    if (elements.actions) elements.actions.hidden = false;
    if (elements.open) elements.open.disabled = false;
    if (elements.copy) elements.copy.disabled = false;

    if (elements.copy) {
      elements.copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(canonicalUrl);
          if (elements.feedback) elements.feedback.textContent = 'لینک عمومی معرفی کپی شد.';
        } catch {
          if (elements.feedback) {
            elements.feedback.textContent = 'کپی خودکار ممکن نشد؛ لینک را از نوار آدرس کپی کنید.';
          }
        }
      });
    }

    if (elements.open) {
      elements.open.addEventListener('click', () => {
        const intent =
          'intent://manokid.ir/pharmacist?pharmacy=' +
          encodeURIComponent(id) +
          '#Intent;scheme=https;package=com.aistudio.manokids.rnkvpx;end';
        if (elements.feedback) {
          elements.feedback.textContent = 'در حال تلاش برای باز کردن اپلیکیشن نصب‌شده…';
        }
        window.location.assign(intent);
      });
    }
  };

  // 3) Interactive safety checklist counter
  const initChecklist = () => {
    const boxes = Array.from(document.querySelectorAll('input[data-check-item]'));
    const updateProgress = () => {
      const done = boxes.filter((b) => b.checked).length;
      if (elements.checklistProgress) {
        elements.checklistProgress.textContent =
          done === boxes.length
            ? 'همه ' + toPersianDigits(boxes.length) + ' مورد ایمنی پیش از پاسخ بررسی شدند.'
            : toPersianDigits(done) + ' از ' + toPersianDigits(boxes.length) + ' مورد بررسی شده است.';
      }
    };
    boxes.forEach((b) => b.addEventListener('change', updateProgress));
    updateProgress();
  };

  // 4) Copyable clinical templates
  const initTemplates = () => {
    const buttons = Array.from(document.querySelectorAll('button[data-template]'));
    buttons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-template');
        const text = key ? TEMPLATES[key] : null;
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          if (elements.templateFeedback) {
            elements.templateFeedback.textContent = 'متن الگوی مشاوره داروساز در حافظه کپی شد.';
          }
        } catch {
          if (elements.templateFeedback) {
            elements.templateFeedback.textContent = text;
          }
        }
      });
    });
  };

  checkServerHealth();
  initPharmacyInvitation();
  initChecklist();
  initTemplates();
})();
