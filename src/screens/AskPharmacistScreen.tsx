import { PrivateCareScreen, privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useMemo, useState } from 'react';
import { atlasQuestionDraft } from '../domain/publicAtlasProduct.ts';
import {
  ExternalLink,
  Info,
  Stethoscope,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { DEMO_PHARMACIST_CASES } from '../data/contentRepository.ts';
import { AGE_BANDS, type ConsultationUrgencyLevel } from '../domain/models.ts';
import { currentTimeFa } from '../domain/treatmentPlan.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { OnlineConsultationPanel } from '../components/OnlineConsultationPanel.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';

const TOPIC_OPTIONS: { id: string; labelFa: string }[] = [
  { id: 'fever', labelFa: 'تب و انتخاب/تنظیم تب‌بر' },
  { id: 'syrup', labelFa: 'اسکن شربت و تطبیق غلظت mL' },
  { id: 'abdominal_pain', labelFa: 'دل‌درد و علائم گوارشی کودک' },
  { id: 'skin_rash', labelFa: 'مشکلات پوستی، اگزما، کهیر و پوشک' },
  { id: 'supplement', labelFa: 'مکمل‌های کودک (ویتامین D، آهن، پروبیوتیک)' },
  { id: 'digestive', labelFa: 'یبوست، اسهال و محلول ORS' },
  { id: 'other', labelFa: 'سایر پرسش‌های دارویی' },
];

const SYMPTOM_CHIPS = [
  { label: 'تب زیر ۳۸٫۵', urgent: false },
  { label: 'سرفه خفیف', urgent: false },
  { label: 'سوال درباره دوز/غلظت بطری', urgent: false },
  { label: 'قرمزی پوشک', urgent: false },
  { label: 'نوزاد زیر ۳ ماه با تب', urgent: true },
  { label: 'تنفس تند یا سخت', urgent: true },
  { label: 'بی‌حالی شدید یا کم‌آبی', urgent: true },
];

export const AskPharmacistScreen: React.FC<{ initialTopic?: string }> = props => privateCareEnabled ? <PrivateCareScreen surface="desk"/> : <LegacyAskPharmacistScreen {...props}/>;
const LegacyAskPharmacistScreen: React.FC<{ initialTopic?: string }> = ({ initialTopic }) => {
  const {
    childProfile,
    pharmacistConsultations,
    addPharmacistConsultation,
    navigate,
  } = useMano();

  const initialLabel =
    TOPIC_OPTIONS.find((t) => t.id === initialTopic || t.labelFa === initialTopic)?.labelFa ?? (atlasQuestionDraft(initialTopic) ? TOPIC_OPTIONS[TOPIC_OPTIONS.length-1].labelFa : TOPIC_OPTIONS[0].labelFa);

  const [tab, setTab] = useState<'form' | 'history'>('form');
  const [queueFilter, setQueueFilter] = useState<'ALL' | 'URGENT' | 'PENDING' | 'REPLIED'>('ALL');
  const [topicFa, setTopicFa] = useState(initialLabel);
  const [weightKgText, setWeightKgText] = useState(childProfile.weightKgText);
  const [questionTextFa, setQuestionTextFa] = useState(()=>atlasQuestionDraft(initialTopic));
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);

  const urgencyLevel: ConsultationUrgencyLevel = useMemo(() => {
    const hasUrgentChip = selectedSymptoms.some(
      (s) => SYMPTOM_CHIPS.find((c) => c.label === s)?.urgent,
    );
    if (hasUrgentChip) return 'EMERGENCY_BYPASS';
    if (childProfile.ageBand === 'NEWBORN') return 'NEEDS_PHYSICIAN_TODAY';
    return 'ROUTINE_PHARMACIST';
  }, [selectedSymptoms, childProfile.ageBand]);

  const ageBandLabel = AGE_BANDS.find((b) => b.id === childProfile.ageBand)?.labelFa ?? 'کودک';

  const toggleSymptomChip = (label: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionTextFa.trim()) return;
    addPharmacistConsultation({
      id: `cons_${Date.now()}`,
      createdAtMs: Date.now(),
      createdAtLabelFa: `امروز ${currentTimeFa()}`,
      childAgeBand: childProfile.ageBand,
      weightKgText: weightKgText.trim() || 'ثبت‌نشده',
      topicFa,
      questionTextFa: questionTextFa.trim(),
      symptomsSelectedFa: selectedSymptoms,
      urgencyLevel,
      statusFa: 'ذخیره‌شده در یادداشت‌های محلی دستگاه (آماده ارائه به داروساز)',
    });
    setQuestionTextFa('');
    setSelectedSymptoms([]);
    setTab('history');
  };

  return (
    <div className="mano-sheet" data-testid="ask-pharmacist-screen">
      <ManoPageHeader
        variant="sheet"
        titleFa="ارتباط با داروساز و تنظیم پرسش دارویی"
        descriptionFa="ارتباط غیرفوری با داروساز و آماده‌سازی یادداشت مراجعه حضوری به داروخانه"
        accentTone="lavender"
        className="mano-page-intro"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Concise 3-Way Pathway Orientation Strip */}
      <section aria-label="مسیرهای مشاوره و ایمنی" className="mano-sheet-band-sage grid grid-cols-1 divide-y divide-[var(--mano-hairline)] sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
        <div className="px-4 py-3 text-xs leading-5">
          <div className="font-extrabold text-[var(--mano-danger)]">۱. علائم خطر و اورژانس</div>
          <p className="mt-0.5 text-[var(--mano-muted)]">در تنگی نفس، تشنج، بی‌حالی شدید یا تب نوزاد زیر ۳ ماه معطل نمانید و با ۱۱۵ تماس بگیرید.</p>
        </div>
        <div className="px-4 py-3 text-xs leading-5">
          <div className="font-extrabold text-[var(--mano-plum)]">۲. پرسش آنلاین غیرفوری</div>
          <p className="mt-0.5 text-[var(--mano-muted)]">ارسال ساختارمند پرسش دارویی به داروخانه پذیرنده در صورت فعال‌بودن حساب آنلاین.</p>
        </div>
        <div className="px-4 py-3 text-xs leading-5">
          <div className="font-extrabold text-[var(--mano-primary)]">۳. یادداشت آماده داروخانه</div>
          <p className="mt-0.5 text-[var(--mano-muted)]">تنظیم خلاصه دوز، وزن و برچسب بطری روی همین دستگاه برای ارائه به دکتر داروساز.</p>
        </div>
      </section>

      {/* Clean Connected Segmented Control */}
      <div className="mano-sheet-section flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-2 gap-1.5 rounded-2xl bg-[var(--mano-surface-soft)] p-1 sm:w-auto sm:min-w-[340px]" role="tablist" aria-label="تب‌های پرسش والدین">
          {[
            { id: 'form', label: 'ثبت پرسش و مشاوره' },
            { id: 'history', label: `یادداشت‌های محلی (${toPersianDigits(pharmacistConsultations.length)})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`min-h-[44px] rounded-xl px-4 text-xs font-extrabold transition-colors ${
                tab === t.id
                  ? 'bg-[var(--mano-primary)] text-[var(--mano-on-primary)] shadow-[var(--mano-shadow-card)]'
                  : 'text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--mano-muted)]">
          رده پرونده: <strong className="text-[var(--mano-ink)]">{ageBandLabel}</strong>
          {childProfile.allergiesFa ? ` · آلرژی: ${childProfile.allergiesFa}` : ''}
        </span>
      </div>

      {tab === 'form' ? (
        <>
          <OnlineConsultationPanel embedded />

          {/* Local notes stay independent of the optional online account. */}
          <div className="mano-sheet-section mano-sheet-band-info">
            <SeverityAlert
              severity="info"
              title="یادداشت محلی برای مراجعهٔ حضوری به داروخانه"
              body="پرسش‌ها و یادداشت‌های بخش زیر فقط در همین مرورگر می‌مانند و برای داروساز ارسال نمی‌شوند. در شرایط فوری یا برای نسخه، به داروخانه یا پزشک مراجعه کنید."
            />
          </div>

          <section className="mano-sheet-section mano-sheet-band-warm space-y-4">
          <div className="flex items-center gap-3.5 pb-1">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]"><Stethoscope aria-hidden="true" className="h-6 w-6" /></span>
            <div>
              <div className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                تنظیم برگه پرسش برای داروساز داروخانه
              </div>
              <div className="text-xs text-[var(--mano-muted)]">
                رده سنی پرونده: {ageBandLabel}
                {childProfile.allergiesFa ? ` · آلرژی: ${childProfile.allergiesFa}` : ''}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pharm-topic" className="block text-xs font-bold">
                  موضوع مشاوره
                </label>
                <select
                  id="pharm-topic"
                  value={topicFa}
                  onChange={(e) => setTopicFa(e.target.value)}
                  className="mano-input mt-1"
                >
                  {TOPIC_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.labelFa}>
                      {opt.labelFa}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pharm-weight" className="block text-xs font-bold">
                  وزن فعلی کودک (کیلوگرم)
                </label>
                <input
                  id="pharm-weight"
                  dir="ltr"
                  type="text"
                  inputMode="decimal"
                  value={weightKgText}
                  onChange={(e) => setWeightKgText(e.target.value)}
                  placeholder="مثلاً ۱۱٫۵"
                  className="mano-input mt-1"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold">نشانه‌ها یا وضعیت فعلی (برای غربالگری فوریت):</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {SYMPTOM_CHIPS.map((chip) => {
                  const active = selectedSymptoms.includes(chip.label);
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSymptomChip(chip.label)}
                      className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition-colors ${
                        active
                          ? chip.urgent
                            ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                            : 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {urgencyLevel === 'EMERGENCY_BYPASS' ? (
              <SeverityAlert
                severity="danger"
                title="هشدار فوری: این مورد نباید منتظر پاسخ داروساز بماند"
                body="نشانه‌های انتخاب‌شده می‌توانند علامت وضعیت اورژانسی باشند. لطفاً بدون معطلی با اورژانس (۱۱۵) تماس بگیرید یا فوراً به نزدیک‌ترین مرکز درمانی مراجعه کنید."
              />
            ) : urgencyLevel === 'NEEDS_PHYSICIAN_TODAY' ? (
              <SeverityAlert
                severity="caution"
                title="نوزاد زیر ۳ ماه: اولویت با ویزیت حضوری پزشک اطفال"
                body="برای شیرخواران زیر ۳ ماه، هر تغییر بالینی یا داروی جدید باید ابتدا توسط پزشک معاینه و تایید شود."
              />
            ) : null}

            <div>
              <label htmlFor="pharm-question" className="block text-xs font-bold">
                شرح دقیق سوال، نام دارو یا غلظت روی بطری
              </label>
              <textarea
                id="pharm-question"
                rows={4}
                value={questionTextFa}
                onChange={(e) => setQuestionTextFa(e.target.value)}
                placeholder="مثلاً: روی شیشه استامینوفن نوشته ۱۲۰ میلی‌گرم در ۵ میلی‌لیتر؛ وزن کودک ۱۲ کیلوگرم است و تداخل با شربت سرفه را می‌خواهم بررسی کنم..."
                className="mt-1 w-full rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={!questionTextFa.trim()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:opacity-50"
            >
              <Send aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
              <span>ذخیره پرسش در این دستگاه</span>
            </button>
          </form>
        </section>
        </>
      ) : null}

      {tab === 'history' ? (
        <>
          <section className="mano-sheet-section space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                یادداشت‌های ذخیره‌شده روی این دستگاه ({toPersianDigits(pharmacistConsultations.length)})
              </h2>
              <div className="flex flex-wrap gap-1.5" data-testid="pharmacist-queue-filters">
                {(
                  [
                    { id: 'ALL', label: 'همه' },
                    { id: 'URGENT', label: 'فوری / اولویت بالا' },
                    { id: 'PENDING', label: 'بدون یادداشت پاسخ' },
                    { id: 'REPLIED', label: 'دارای یادداشت پاسخ' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`queue-filter-${f.id}`}
                    aria-pressed={queueFilter === f.id}
                    onClick={() => setQueueFilter(f.id)}
                    className={`min-h-[44px] rounded-full border px-3.5 text-xs font-bold transition-colors ${
                      queueFilter === f.id
                        ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] dark:bg-[var(--mano-surface-soft)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {(() => {
              const rank = (u: ConsultationUrgencyLevel) =>
                u === 'EMERGENCY_BYPASS' ? 0 : u === 'NEEDS_PHYSICIAN_TODAY' ? 1 : 2;
              const filteredQueue = [...pharmacistConsultations]
                .filter((c) => {
                  if (queueFilter === 'URGENT') {
                    return c.urgencyLevel === 'EMERGENCY_BYPASS' || c.urgencyLevel === 'NEEDS_PHYSICIAN_TODAY';
                  }
                  if (queueFilter === 'PENDING') return !c.pharmacistReplyFa;
                  if (queueFilter === 'REPLIED') return Boolean(c.pharmacistReplyFa);
                  return true;
                })
                .sort((a, b) => rank(a.urgencyLevel) - rank(b.urgencyLevel));

              if (filteredQueue.length === 0) {
                return (
                  <div className="border-t border-[var(--mano-hairline)] py-6 text-center text-xs text-[var(--mano-muted)]">
                    موردی در این فیلتر یافت نشد.
                  </div>
                );
              }
              return (
                <div className="mano-list-divided border-t border-[var(--mano-hairline)]">
                  {filteredQueue.map((c) => (
                    <article
                      key={c.id}
                      data-testid={`queue-item-${c.id}`}
                      className="space-y-2 py-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-[var(--mano-plum)]">{c.topicFa}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              c.urgencyLevel === 'EMERGENCY_BYPASS'
                                ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                                : c.urgencyLevel === 'NEEDS_PHYSICIAN_TODAY'
                                  ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                                  : 'bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                            }`}
                          >
                            {c.urgencyLevel === 'EMERGENCY_BYPASS'
                              ? 'فوری (اورژانس)'
                              : c.urgencyLevel === 'NEEDS_PHYSICIAN_TODAY'
                                ? 'اولویت بالا'
                                : 'روتین داروساز'}
                          </span>
                        </div>
                        <span className="text-[var(--mano-muted)]">
                          {c.createdAtLabelFa} · {c.statusFa}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[var(--mano-ink)]">{c.questionTextFa}</p>
                      <div className="text-xs text-[var(--mano-muted)]">
                        وزن: {c.weightKgText}
                        {c.symptomsSelectedFa.length > 0 ? ` · علائم: ${c.symptomsSelectedFa.join('، ')}` : ''}
                      </div>
                      {c.pharmacistReplyFa ? (
                        <div className="rounded-xl bg-[var(--mano-success-soft)] p-3 text-xs leading-6 text-[var(--mano-success)]">
                          <strong>یادداشت پاسخ ({c.repliedAtLabelFa}): </strong>
                          {c.pharmacistReplyFa}
                        </div>
                      ) : null}
                    </article>
                  ))}
                </div>
              );
            })()}
          </section>

          <DisclosureSection
            titleFa="نمونه‌های راهنمای تنظیم پرسش و پاسخ داروساز"
            subtitleFa="نمونه تنظیم سوال والدین و پاسخ داروساز برای آشنایی با ساختار برگه پرسش"
            badgeFa={`${toPersianDigits(DEMO_PHARMACIST_CASES.length)} نمونه`}
            icon={<Info className="h-4 w-4 text-[var(--mano-gold)]" />}
          >
            <div className="mano-list-divided">
              {DEMO_PHARMACIST_CASES.map((demo) => (
                <article
                  key={demo.id}
                  className="space-y-2 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <strong className="font-extrabold text-[var(--mano-ink)]">{demo.aliasFa}</strong>
                    <span className="text-[var(--mano-muted)]">
                      {demo.categoryFa} · {demo.statusFa}
                    </span>
                  </div>
                  <p className="text-xs leading-6 text-[var(--mano-muted)]">{demo.parentNoteFa}</p>
                  <div className="rounded-xl bg-[var(--mano-surface-soft)] p-3 text-xs leading-6">
                    {demo.suggestedReplyFa}
                  </div>
                  <div className="text-xs text-[var(--mano-muted)]">
                    پیگیری: {demo.followUpScheduleFa} · {demo.referenceTitle}
                  </div>
                </article>
              ))}
            </div>
          </DisclosureSection>
        </>
      ) : null}

      {/* Distinct Entry for Verified Pharmacists — Strictly Separated from Family UI */}
      <section
        data-testid="open-pharmacist-portal-banner"
        className="mano-sheet-section mano-sheet-band-lavender flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--mano-plum)] text-[var(--mano-on-plum)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              داروساز یا مسئول فنی داروخانه هستید؟
            </h2>
            <p className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">
              محیط پاسخ‌گویی، چک‌لیست ایمنی داروسازان و ابزار داروخانه از بخش خانواده‌ها جدا شده و در پرتال اختصاصی داروسازان قرار دارد.
            </p>
          </div>
        </div>
        <a
          href="/pharmacist/"
          data-testid="open-pharmacist-portal-cta"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--mano-plum)] px-4 text-xs font-bold text-[var(--mano-on-plum)] transition-opacity hover:opacity-90"
        >
          <span>ورود به پرتال اختصاصی داروسازان</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </section>
    </div>
  );
};
