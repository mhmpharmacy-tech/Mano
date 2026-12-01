import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Search,
  Sparkles,
  Stethoscope,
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
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';

export const FaqScreen: React.FC<{ initialQuery?: string }> = ({ initialQuery = '' }) => {
  const { childProfile, navigate } = useMano();
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('همه');
  const [selectedAgeBand, setSelectedAgeBand] = useState<AgeBandId | 'ALL'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(ALL_FAQS[0]?.id ?? null);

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
    <div className="space-y-6" data-testid="faq-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#EAD19E]/80 bg-gradient-to-l from-[#FBF1DC] via-[#FBF9F4] to-white p-4 shadow-xs dark:border-[#5C4624]/80 dark:from-[#332714]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1DC] px-2.5 py-0.5 text-[11px] font-bold text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]">
            دانشنامه بالینی مرور‌شده
          </span>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            پرسش‌های متداول مراقبت از کودک و پاسخ مستند
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            {toPersianDigits(ALL_FAQS.length)} پرسش و پاسخ بالینی مرور‌شده بر پایه منابع معتبر اطفال
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Grounded Documented AI Q&A Card */}
      <section className="overflow-hidden rounded-[20px] border border-[#E5E0D5] bg-white shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D5] bg-gradient-to-l from-[#E1F3F0]/80 to-[#F1F7F5]/60 px-5 py-4 dark:border-[#264148] dark:from-[#192F34] dark:to-[#122226]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0F5C58] text-white shadow-xs dark:bg-[#4CC9B8] dark:text-[#0B1618]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                پاسخ‌گوی مستند بر پایه منابع مانو کید
              </h2>
              <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">
                ابتدا نزدیک‌ترین پرسش‌های تاییدشده پایگاه دانش پیدا می‌شوند و پاسخ فقط بر اساس همان منابع تنظیم می‌شود.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#BCE2DC] bg-white/80 px-3 py-1 text-xs font-bold text-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#66DFD1]">
            رده سنی فعلی: {activeAgeLabel}
          </span>
        </div>

        <form onSubmit={handleDocumentedQaSubmit} className="space-y-3 p-5">
          <label htmlFor="documented-qa-input" className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
            پرسش خود را بنویسید (مثال: برای تب ۳۹ درجه چه زمانی باید به پزشک مراجعه کرد؟)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="documented-qa-input"
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="سوال درباره تب، قطره آهن، واکسن، یبوست یا سرفه..."
              className="min-h-[44px] flex-1 rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3.5 text-sm text-[#122B2A] placeholder:text-[#476260]/70 focus:border-[#0F5C58] focus:outline-none dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiQuestion.trim()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F5C58] px-5 text-xs font-bold text-white transition-colors hover:bg-[#0B4643] disabled:opacity-50 dark:bg-[#4CC9B8] dark:text-[#0B1618] dark:hover:bg-[#66DFD1]"
            >
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{aiLoading ? 'در حال جست‌وجو و تنظیم...' : 'دریافت پاسخ مستند'}</span>
            </button>
            {aiLoading ? (
              <button
                type="button"
                onClick={handleCancelQa}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#F2C9BE] bg-[#FCECE7] px-4 text-xs font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]"
              >
                <XCircle className="h-4 w-4" />
                <span>لغو</span>
              </button>
            ) : null}
          </div>

          {noMatchHint ? (
            <SeverityAlert
              severity="caution"
              title="مورد منطبق مستقیمی در پرسش‌های متداول یافت نشد (UNKNOWN)"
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
            <div className="space-y-3 rounded-2xl border border-[#C4E0C7] bg-[#E7F3E8] p-4 dark:border-[#2B5C41] dark:bg-[#173224]">
              <h3 className="font-display-fa text-sm font-extrabold text-[#266B45] dark:text-[#7ED4A3]">خلاصه پاسخ مستند</h3>
              <p className="text-sm leading-6 text-[#122B2A] dark:text-[#F6F4EE]">{aiResult.directAnswerFa}</p>

              {aiResult.actionableStepsFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">گام‌های عملی ایمن:</div>
                  <ul className="mt-1 list-disc space-y-1 pr-5 text-xs leading-6">
                    {aiResult.actionableStepsFa.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {aiResult.whenToVisitPediatricianFa.length > 0 ? (
                <div>
                  <div className="text-xs font-bold text-[#B84231] dark:text-[#F49586]">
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
                <div className="border-t border-[#C4E0C7] pt-2 text-[11px] text-[#476260] dark:border-[#2B5C41] dark:text-[#A4BEB9]">
                  منابع استنادی: {aiResult.citedSourcesFa.join(' • ')}
                </div>
              ) : null}

              <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">{aiResult.safetyDisclaimerFa}</p>
            </div>
          ) : null}
        </form>
      </section>

      {/* Search & Filters */}
      <section className="space-y-3 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#476260] dark:text-[#A4BEB9]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`جست‌وجو در ${toPersianDigits(ALL_FAQS.length)} پرسش و پاسخ: تب، دندان، واکسن، آهن، عسل...`}
              className="min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] pr-9 pl-3 text-sm text-[#122B2A] focus:border-[#0F5C58] focus:outline-none dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
            />
          </div>
          <select
            value={selectedAgeBand}
            onChange={(e) => setSelectedAgeBand(e.target.value as AgeBandId | 'ALL')}
            aria-label="فیلتر رده سنی"
            className="min-h-[44px] rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-xs font-bold text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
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
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                selectedCategory === cat
                  ? 'border-[#945B10] bg-[#FBF1DC] text-[#74450A] dark:border-[#F0C674] dark:bg-[#332714] dark:text-[#F0C674]'
                  : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] hover:border-[#BCE2DC] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Accordion FAQ List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between text-xs text-[#476260] dark:text-[#A4BEB9]">
          <span>نتایج یافت‌شده: {toPersianDigits(filteredFaqs.length)} پرسش</span>
          <button
            type="button"
            onClick={() => navigate({ name: 'ask-pharmacist' })}
            className="inline-flex items-center gap-1 font-bold text-[#0F5C58] hover:underline dark:text-[#66DFD1]"
          >
            <Stethoscope className="h-3.5 w-3.5" />
            <span>طرح پرسش در بخش داروساز</span>
          </button>
        </div>

        {filteredFaqs.length === 0 ? (
          <div className="rounded-[20px] border border-[#E5E0D5] bg-white p-8 text-center text-sm text-[#476260] shadow-xs dark:border-[#264148] dark:bg-[#122226] dark:text-[#A4BEB9]">
            موردی با فیلترهای انتخابی پیدا نشد. عبارت جست‌وجو یا رده سنی را تغییر دهید.
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = expandedId === faq.id;
            return (
              <article
                key={faq.id}
                className="overflow-hidden rounded-[20px] border border-[#E5E0D5] bg-white shadow-xs dark:border-[#264148] dark:bg-[#122226]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : faq.id)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 px-5 py-4 text-right transition-colors hover:bg-[#F1F7F5]/70 dark:hover:bg-[#192F34]/70"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        faq.isHighRisk
                          ? 'bg-[#FCECE7] text-[#B84231] dark:bg-[#3A201E] dark:text-[#F49586]'
                          : 'bg-[#FBF1DC] text-[#945B10] dark:bg-[#332714] dark:text-[#F0C674]'
                      }`}
                    >
                      <HelpCircle className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold text-[#476260] dark:text-[#A4BEB9]">
                        {faq.categoryFa} · {faq.ageRelevanceFa}
                      </div>
                      <h3 className="font-display-fa mt-0.5 text-sm font-extrabold leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
                        {faq.questionFa}
                      </h3>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-5 w-5 shrink-0 text-[#476260] dark:text-[#A4BEB9]" />
                  ) : (
                    <ChevronDown className="h-5 w-5 shrink-0 text-[#476260] dark:text-[#A4BEB9]" />
                  )}
                </button>

                {isOpen ? (
                  <div className="space-y-4 border-t border-[#E5E0D5] px-5 py-4 dark:border-[#264148]">
                    <p className="text-sm font-semibold leading-6 text-[#0F5C58] dark:text-[#66DFD1]">
                      {faq.shortAnswerFa}
                    </p>
                    <p className="text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
                      {faq.clinicalDetailFa}
                    </p>

                    {faq.whatToDoFa.length > 0 ? (
                      <div className="rounded-2xl border border-[#BCE2DC]/60 bg-[#F1F7F5] p-3.5 dark:border-[#264148] dark:bg-[#192F34]">
                        <div className="text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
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
          })
        )}
      </section>
    </div>
  );
};
