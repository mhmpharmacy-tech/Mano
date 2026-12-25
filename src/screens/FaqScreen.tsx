import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Search,
  Sparkles,
  Stethoscope,
  X,
  XCircle,
} from 'lucide-react';
import { ALL_FAQS } from '../data/contentRepository.ts';
import { AGE_BANDS, type AgeBandId, type DocumentedQaResponse } from '../domain/models.ts';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { findMatchingFaqsForQa } from '../domain/symptomSearch.ts';
import {
  ApiClientError,
  isRequestCancelledError,
  requestDocumentedQa,
} from '../api/geminiClient.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';

export const FaqScreen: React.FC<{ initialQuery?: string }> = ({ initialQuery = '' }) => {
  const { childProfile, navigate } = useMano();
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('همه');
  const [selectedAgeBand, setSelectedAgeBand] = useState<AgeBandId | 'ALL'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    if (initialQuery.trim()) {
      const firstMatch = ALL_FAQS.find(
        (faq) =>
          scoreMatch(initialQuery, [
            faq.questionFa,
            faq.shortAnswerFa,
            faq.clinicalDetailFa,
            ...faq.keywords,
          ]) > 0,
      );
      if (firstMatch) return firstMatch.id;
    }
    return ALL_FAQS[0]?.id ?? null;
  });

  // Documented AI Q&A state
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<DocumentedQaResponse | null>(null);
  const [gatewayMeta, setGatewayMeta] = useState<GatewayResponseMeta | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [noMatchHint, setNoMatchHint] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const categories = useMemo(
    () => ['همه', ...Array.from(new Set(ALL_FAQS.map((f) => f.categoryFa)))],
    [],
  );

  const filteredFaqs = useMemo(() => {
    return ALL_FAQS.filter((faq) => {
      if (selectedCategory !== 'همه' && faq.categoryFa !== selectedCategory) return false;
      if (selectedAgeBand !== 'ALL' && !faq.ageBands.includes(selectedAgeBand)) return false;
      if (!query.trim()) return true;
      return (
        scoreMatch(query, [
          faq.questionFa,
          faq.shortAnswerFa,
          faq.clinicalDetailFa,
          ...faq.keywords,
        ]) > 0
      );
    });
  }, [query, selectedCategory, selectedAgeBand]);

  const activeAgeLabel =
    AGE_BANDS.find((b) => b.id === childProfile.ageBand)?.labelFa ?? 'کودک';

  const handleCancelQa = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setAiLoading(false);
    setAiError('جست‌وجو و ساده‌سازی پاسخ توسط کاربر لغو شد.');
  };

  const handleDocumentedQaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = aiQuestion.trim();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAiError(null);
    setPolicyError(null);
    setGatewayMeta(null);
    setNoMatchHint(false);
    setAiResult(null);

    const matched = findMatchingFaqsForQa(trimmed, ALL_FAQS, 4);
    if (matched.length === 0) {
      setNoMatchHint(true);
      return;
    }

    setAiLoading(true);
    try {
      const response = await requestDocumentedQa({
        question: trimmed,
        ageBandFa: activeAgeLabel,
        matchedFaqs: matched,
        signal: controller.signal,
      });
      setAiResult(response.data);
      setGatewayMeta(response.meta);
      setPolicyError(response.policyError ?? null);
    } catch (err) {
      if (isRequestCancelledError(err)) {
        setAiError('درخواست توسط کاربر لغو شد.');
      } else if (err instanceof ApiClientError) {
        setAiError(err.message);
      } else {
        setAiError('در حال حاضر ارتباط با درگاه پاسخ مستند برقرار نشد.');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setAiLoading(false);
    }
  };

  return (
    <div className="mano-sheet" data-testid="faq-screen">
      <ManoPageHeader
        eyebrowFa="دانشنامه بالینی مرور‌شده"
        titleFa="پرسش‌های متداول مراقبت از کودک و پاسخ مستند"
        descriptionFa={`${toPersianDigits(ALL_FAQS.length)} پرسش و پاسخ بالینی مرور‌شده بر پایه منابع معتبر اطفال`}
        accentTone="gold"
        variant="sheet"
        className="mano-page-intro"
        onBackHome={() => navigate({ name: 'home' })}
      />

      <nav className="mano-sheet-section flex flex-wrap gap-2.5" aria-label="راهنماهای کوتاه خانواده">
        <a className="mano-btn-outline min-h-[44px]" href="#/faq?guide=fever">تب و درد کودک</a>
        <a className="mano-btn-outline min-h-[44px]" href="#/faq?guide=nutrition">رشد، تغذیه و مکمل</a>
        <a className="mano-btn-outline min-h-[44px]" href="#/faq?guide=medicines">مصرف هم‌زمان داروها</a>
      </nav>

      {/* Grounded Documented AI Q&A Band */}
      <section className="mano-sheet-section mano-sheet-band-sage space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mano-hairline)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary)] text-[var(--mano-on-primary)]">
              <Sparkles className="h-5 w-5 shrink-0" />
            </span>
            <div>
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                پاسخ‌گوی مستند بر پایه منابع مانو کید
              </h2>
              <p className="text-xs text-[var(--mano-muted)]">
                ابتدا نزدیک‌ترین پرسش‌های تاییدشده پایگاه دانش پیدا می‌شوند و پاسخ فقط بر اساس همان منابع تنظیم می‌شود.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-surface)]/80 px-3 py-1 text-xs font-bold text-[var(--mano-primary)] dark:border-[var(--mano-border)] dark:bg-[var(--mano-surface-soft)]">
            رده سنی فعلی: {activeAgeLabel}
          </span>
        </div>

        <form onSubmit={handleDocumentedQaSubmit} className="space-y-3">
          <label htmlFor="documented-qa-input" className="block text-xs font-bold text-[var(--mano-ink)]">
            پرسش خود را بنویسید (مثال: برای تب ۳۹ درجه چه زمانی باید به پزشک مراجعه کرد؟)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="documented-qa-input"
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="سوال درباره تب، قطره آهن، واکسن، یبوست یا سرفه..."
              className="mano-input flex-1"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiQuestion.trim()}
              className="mano-btn-primary disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Sparkles className="h-4 w-4 shrink-0" />}
              <span>{aiLoading ? 'در حال جست‌وجو و تنظیم...' : 'دریافت پاسخ مستند'}</span>
            </button>
            {aiLoading ? (
              <button
                type="button"
                onClick={handleCancelQa}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-4 text-xs font-bold text-[var(--mano-danger)]"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                <span>لغو</span>
              </button>
            ) : null}
          </div>

          {noMatchHint ? (
            <SeverityAlert
              severity="caution"
              title="مورد منطبق مستقیمی در پرسش‌های متداول یافت نشد"
              body="برای جلوگیری از پاسخ غیردقیق یا ساخت مرجع، دستیار هوشمند فقط مطالب مرور‌شده پایگاه دانش مانو کید را ساده‌سازی می‌کند. لطفاً با واژه‌های ساده‌تر جست‌وجو کنید یا به بخش بررسی علائم / پرسش از داروساز مراجعه نمایید."
            />
          ) : null}

          {aiError ? (
            <SeverityAlert
              severity="caution"
              title="وضعیت پاسخ‌گوی مستند"
              body={aiError}
            />
          ) : null}

          {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

          {aiResult ? (
            <div className="space-y-3 rounded-xl bg-[var(--mano-success-soft)] p-4">
              <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-success)]">خلاصه پاسخ مستند</h3>
              <p className="text-sm leading-6 text-[var(--mano-ink)]">{aiResult.directAnswerFa}</p>

              {aiResult.actionableStepsFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[var(--mano-primary)]">گام‌های عملی ایمن:</div>
                  <ul className="mt-1 list-disc space-y-1 pr-5 text-xs leading-6">
                    {aiResult.actionableStepsFa.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {aiResult.whenToVisitPediatricianFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[var(--mano-danger)]">
                    چه زمانی مراجعه به پزشک لازم است:
                  </div>
                  <ul className="mt-1 list-disc space-y-1 pr-5 text-xs leading-6">
                    {aiResult.whenToVisitPediatricianFa.map((sign, i) => (
                      <li key={i}>{sign}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {aiResult.citedSourcesFa.length > 0 ? (
                <div className="border-t border-[var(--mano-success-border)] pt-2 text-xs text-[var(--mano-muted)]">
                  منابع استنادی: {aiResult.citedSourcesFa.join(' • ')}
                </div>
              ) : null}

              <p className="text-xs text-[var(--mano-muted)]">{aiResult.safetyDisclaimerFa}</p>
            </div>
          ) : null}
        </form>
      </section>

      {/* Search & Filters */}
      <section className="mano-sheet-section space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
            <input
              type="search"
              aria-label="جست‌وجو در پرسش‌های متداول"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`جست‌وجو در ${toPersianDigits(ALL_FAQS.length)} پرسش و پاسخ: تب، دندان، واکسن، آهن، عسل...`}
              className="mano-input min-h-[44px] pr-9 pl-10 text-sm"
            />
            {query.trim() ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="پاک کردن جست‌وجو"
                className="absolute left-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)] hover:text-[var(--mano-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <select
            value={selectedAgeBand}
            onChange={(e) => setSelectedAgeBand(e.target.value as AgeBandId | 'ALL')}
            aria-label="فیلتر رده سنی"
            className="mano-input text-xs font-bold"
          >
            <option value="ALL">همه رده‌های سنی</option>
            {AGE_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.labelFa}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition-colors ${
                selectedCategory === cat
                  ? 'border-[var(--mano-gold)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:border-[var(--mano-primary-border)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--mano-hairline)] pt-2.5 text-xs text-[var(--mano-muted)]">
          <span role="status">نتایج یافت‌شده: {toPersianDigits(filteredFaqs.length)} پرسش</span>
          <button
            type="button"
            onClick={() => navigate({ name: 'ask-pharmacist' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-bold text-[var(--mano-primary)] hover:underline"
          >
            <Stethoscope className="h-4 w-4 shrink-0" />
            <span>طرح پرسش در بخش داروساز</span>
          </button>
        </div>
      </section>

      {/* Connected Hairline Accordion FAQ List */}
      <section>
        {filteredFaqs.length === 0 ? (
          <div className="mano-sheet-section space-y-3 py-8 text-center">
            <p className="text-sm font-bold text-[var(--mano-ink)]">
              موردی با فیلترهای انتخابی پیدا نشد.
            </p>
            <p className="text-xs text-[var(--mano-muted)]">
              عبارت جست‌وجو، دسته‌بندی یا رده سنی را تغییر دهید.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('همه');
                setSelectedAgeBand('ALL');
              }}
              className="mano-btn-primary rounded-full text-xs"
            >
              نمایش همه پرسش‌ها
            </button>
          </div>
        ) : (
          <div className="mano-list-divided">
            {filteredFaqs.map((faq) => {
              const isOpen = expandedId === faq.id;
              return (
                <article
                  key={faq.id}
                  className={isOpen ? 'bg-[var(--mano-band-sage)]/45 transition-colors' : 'transition-colors'}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : faq.id)}
                    className="mano-subrow flex min-h-[60px] w-full items-center justify-between gap-3 rounded-none px-4 py-4 text-right sm:px-6"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          faq.isHighRisk
                            ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                            : 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold)]'
                        }`}
                      >
                        <HelpCircle className="h-4 w-4 shrink-0" />
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[var(--mano-muted)]">
                          {faq.categoryFa} · {faq.ageRelevanceFa}
                        </div>
                        <h3 className="font-display-fa mt-0.5 text-sm font-extrabold leading-6 text-[var(--mano-ink)]">
                          {faq.questionFa}
                        </h3>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-5 w-5 shrink-0 text-[var(--mano-muted)]" />
                    ) : (
                      <ChevronDown className="h-5 w-5 shrink-0 text-[var(--mano-muted)]" />
                    )}
                  </button>

                  {isOpen ? (
                    <div className="space-y-4 border-t border-[var(--mano-hairline)] px-4 py-4 sm:px-6">
                      <p className="text-sm font-semibold leading-6 text-[var(--mano-primary)]">
                        {faq.shortAnswerFa}
                      </p>
                      <p className="text-xs leading-6 text-[var(--mano-ink)]">
                        {faq.clinicalDetailFa}
                      </p>

                      {faq.whatToDoFa.length > 0 ? (
                        <div className="border-s-2 border-[var(--mano-primary)] ps-3.5">
                          <div className="text-xs font-extrabold text-[var(--mano-primary)]">
                            اقدامات عملی ایمن:
                          </div>
                          <ul className="mt-1.5 list-disc space-y-1 pr-5 text-xs leading-6">
                            {faq.whatToDoFa.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {faq.whenToSeeDoctorFa.length > 0 ? (
                        <SeverityAlert
                          severity={faq.isHighRisk ? 'danger' : 'caution'}
                          title="چه زمانی مراجعه حضوری به پزشک یا اورژانس ضروری است؟"
                          bullets={faq.whenToSeeDoctorFa}
                        />
                      ) : null}

                      <SourceBadge sourceIds={faq.sourceIds} reviewStatus="VERIFIED" compact />
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
