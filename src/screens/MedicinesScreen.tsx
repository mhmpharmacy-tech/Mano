import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowLeftRight, CheckSquare, ChevronLeft, Pill, Search, ShieldCheck } from 'lucide-react';
import { ALL_MEDICATIONS } from '../data/contentRepository.ts';
import { evaluateMedicationOverlap } from '../domain/medicationOverlapEngine.ts';
import {
  MEDICATION_CHECK_CATEGORIES,
  MEDICATION_SAFETY_CHECKLIST_ITEMS,
  evaluateChecklistProgress,
} from '../domain/medicationSafetyChecklist.ts';
import { scoreMatch, toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';

export const MedicinesScreen: React.FC = () => {
  const { checkedMedSafetyIds, toggleMedSafetyItem, navigate } = useMano();
  const [query, setQuery] = useState('');
  const [firstSlug, setFirstSlug] = useState(ALL_MEDICATIONS[0].slug);
  const [secondSlug, setSecondSlug] = useState(ALL_MEDICATIONS[2].slug);

  const filteredMeds = useMemo(() => {
    if (!query.trim()) return ALL_MEDICATIONS;
    return ALL_MEDICATIONS.filter(
      (m) =>
        scoreMatch(query, [m.nameFa, m.genericNameEn, m.categoryFa, ...m.aliasesSearchTermsFa]) > 0,
    );
  }, [query]);

  const firstMed = ALL_MEDICATIONS.find((m) => m.slug === firstSlug) ?? ALL_MEDICATIONS[0];
  const secondMed = ALL_MEDICATIONS.find((m) => m.slug === secondSlug) ?? ALL_MEDICATIONS[1];
  const overlapResult = useMemo(
    () => evaluateMedicationOverlap(firstMed, secondMed),
    [firstMed, secondMed],
  );

  const checklistProgress = useMemo(
    () => evaluateChecklistProgress(new Set(checkedMedSafetyIds)),
    [checkedMedSafetyIds],
  );

  return (
    <div className="space-y-6" data-testid="medicines-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#BCE2DC]/75 bg-gradient-to-l from-[#E1F3F0]/80 via-white to-white p-4 dark:border-[#264148] dark:from-[#192F34]/80 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <h1 className="font-display-fa text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            دارونامه اطفال، بررسی تداخل و چک‌لیست ایمنی
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            ۱۰ راهنمای تخصصی داروی کودک همراه با بررسی‌گر تداخل و ۸ گام ایمنی پیش از خوراندن دارو
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Pairwise Overlap Checker */}
      <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-4 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
          <ArrowLeftRight className="h-5 w-5" />
          <span>بررسی‌گر سریع هم‌پوشانی و تداخل دو دارو</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold">داروی اول</label>
            <select
              value={firstSlug}
              onChange={(e) => setFirstSlug(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm dark:border-[#264148] dark:bg-[#192F34]"
            >
              {ALL_MEDICATIONS.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.nameFa}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold">داروی دوم</label>
            <select
              value={secondSlug}
              onChange={(e) => setSecondSlug(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm dark:border-[#264148] dark:bg-[#192F34]"
            >
              {ALL_MEDICATIONS.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.nameFa}
                </option>
              ))}
            </select>
          </div>
        </div>

        <SeverityAlert
          severity={overlapResult.severity}
          title={overlapResult.titleFa}
          body={overlapResult.summaryFa}
          bullets={overlapResult.actionStepsFa}
        />
      </section>

      {/* Searchable 10 Medications Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            فهرست داروهای کودک ({toPersianDigits(filteredMeds.length)})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#476260]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو: استامینوفن، سیتیریزین، قطره آهن..."
              className="min-h-[42px] w-full rounded-xl border border-[#E5E0D5] bg-white pr-9 pl-3 text-xs dark:border-[#264148] dark:bg-[#122226]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredMeds.map((med) => (
            <button
              key={med.slug}
              type="button"
              data-testid={`med-card-${med.slug}`}
              onClick={() => navigate({ name: 'medicine-detail', slug: med.slug })}
              className="flex items-start justify-between gap-3 rounded-[20px] border border-[#E5E0D5] bg-white p-4 text-right shadow-xs transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#122226] dark:hover:border-[#66DFD1]"
            >
              <div className="flex items-start gap-3">
                {med.photoPath ? (
                  <img
                    src={med.photoPath}
                    alt={`تصویر نمونه داروی ${med.nameFa}`}
                    loading="lazy"
                    className="h-20 w-24 shrink-0 rounded-2xl border border-[#E5E0D5] bg-[#F1F7F5] object-cover dark:border-[#264148] dark:bg-[#192F34]"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E1F3F0] text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
                    <Pill className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#476260] dark:text-[#A4BEB9]">
                    {med.categoryFa} · {med.genericNameEn}
                  </div>
                  <h3 className="font-display-fa mt-1 text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                    {med.nameFa}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
                    {med.shortSummaryFa}
                  </p>
                </div>
              </div>
              <ChevronLeft className="mt-1 h-5 w-5 shrink-0 text-[#476260]" />
            </button>
          ))}
        </div>
      </section>

      {/* 8-Step Medication Safety Checklist */}
      <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-4 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold">
              <ShieldCheck className="h-5 w-5 text-[#266B45] dark:text-[#7ED4A3]" />
              <span>چک‌لیست ۸ مرحله‌ای ایمنی مصرف دارو</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#476260] dark:text-[#A4BEB9]">
              {checklistProgress.statusHeadlineFa} — {checklistProgress.statusSublineFa}
            </p>
          </div>
          <span className="tabular-nums text-sm font-extrabold text-[#266B45] dark:text-[#7ED4A3]">
            {toPersianDigits(checklistProgress.checkedCount)} از {toPersianDigits(checklistProgress.totalCount)}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E0D5] dark:bg-[#264148]">
          <div
            className="h-full bg-[#266B45] transition-all dark:bg-[#7ED4A3]"
            style={{ width: `${Math.round(checklistProgress.progressFraction * 100)}%` }}
          />
        </div>

        <div className="space-y-4">
          {MEDICATION_CHECK_CATEGORIES.map((cat) => (
            <div key={cat.id} className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">{cat.labelFa}</h3>
              <div className="space-y-2">
                {MEDICATION_SAFETY_CHECKLIST_ITEMS.filter((i) => i.category === cat.id).map((item) => {
                  const checked = checkedMedSafetyIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-xs leading-5 ${
                        checked
                          ? 'border-[#C4E0C7] bg-[#E7F3E8] dark:border-[#2B5C41] dark:bg-[#173224]'
                          : 'border-[#E5E0D5] bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMedSafetyItem(item.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[#0F5C58]"
                      />
                      <div>
                        <div className="font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                          <CheckSquare className="ml-1 inline h-3.5 w-3.5 text-[#266B45] dark:text-[#7ED4A3]" />
                          {item.stepNumberFa}: {item.titleFa}
                        </div>
                        <div className="mt-0.5 text-[#476260] dark:text-[#A4BEB9]">{item.detailTipFa}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
