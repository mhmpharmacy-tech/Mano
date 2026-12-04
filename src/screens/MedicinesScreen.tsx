import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckSquare, ChevronLeft, Pill, Search, ShieldCheck } from 'lucide-react';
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
import { PediatricSuspensionReferenceCard } from '../components/PediatricSuspensionReferenceCard.tsx';
import { HomeMedicineCabinetCard } from '../components/HomeMedicineCabinetCard.tsx';
import { G6pdActiveShieldCard } from '../components/G6pdActiveShieldCard.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import {
  DOSAGE_FORM_FILTERS,
  extractVariantDifferentiators,
  matchesDosageFormFilter,
  resolveAssetProvenance,
  type DosageFormFilterId,
} from '../domain/productDisambiguation.ts';

export const MedicinesScreen: React.FC = () => {
  const { checkedMedSafetyIds, toggleMedSafetyItem, navigate } = useMano();
  const [query, setQuery] = useState('');
  const [dosageFormFilter, setDosageFormFilter] = useState<DosageFormFilterId>('all');
  const [firstSlug, setFirstSlug] = useState(ALL_MEDICATIONS[0].slug);
  const [secondSlug, setSecondSlug] = useState(ALL_MEDICATIONS[2].slug);

  const filteredMeds = useMemo(() => {
    return ALL_MEDICATIONS.filter((m) => {
      const formHaystack = `${m.nameFa} ${m.genericNameEn} ${m.categoryFa} ${m.shortSummaryFa} ${m.aliasesSearchTermsFa.join(' ')}`;
      if (!matchesDosageFormFilter(formHaystack, dosageFormFilter)) return false;
      if (!query.trim()) return true;
      return (
        scoreMatch(query, [m.nameFa, m.genericNameEn, m.categoryFa, ...m.aliasesSearchTermsFa]) > 0
      );
    });
  }, [query, dosageFormFilter]);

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
      <ManoPageHeader
        accentTone="emerald"
        eyebrowFa="MANO Safety · دارونامه و سوسپانسیون‌ها"
        titleFa="دارونامه اطفال، سوسپانسیون‌ها، بررسی تداخل و چک‌لیست ایمنی"
        descriptionFa="۱۰ راهنمای تخصصی داروی کودک همراه با مرجع سوسپانسیون‌های رایج، بررسی‌گر تداخل و ۸ گام ایمنی پیش از خوراندن دارو"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Pairwise Overlap Checker */}
      <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-4 shadow-xs">
        <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
          <ArrowLeftRight className="h-5 w-5" />
          <span>بررسی‌گر سریع هم‌پوشانی و تداخل دو دارو</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold">داروی اول</label>
            <select
              value={firstSlug}
              onChange={(e) => setFirstSlug(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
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
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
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
          <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
            فهرست داروهای کودک ({toPersianDigits(filteredMeds.length)})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[var(--mano-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو: استامینوفن، سیتیریزین، قطره آهن..."
              className="min-h-[42px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] pr-9 pl-3 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" data-testid="medicines-dosage-form-filters">
          {DOSAGE_FORM_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              data-testid={`med-form-filter-${f.id}`}
              onClick={() => setDosageFormFilter(f.id)}
              className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                dosageFormFilter === f.id
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-primary)]/50'
              }`}
            >
              {f.labelFa}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredMeds.map((med) => {
            const provenance = resolveAssetProvenance(med.slug, med.photoPath);
            const differentiators = extractVariantDifferentiators(
              `${med.nameFa} ${med.shortSummaryFa} ${med.aliasesSearchTermsFa.join(' ')}`,
            ).slice(0, 3);
            const provenanceClass =
              provenance.kind === 'VERIFIED_PACKAGING'
                ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
                  ? 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                  : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';

            return (
              <button
                key={med.slug}
                type="button"
                data-testid={`med-card-${med.slug}`}
                onClick={() => navigate({ name: 'medicine-detail', slug: med.slug })}
                className="flex items-start justify-between gap-3 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 text-right shadow-xs transition-colors hover:border-[var(--mano-primary)]"
              >
                <div className="flex items-start gap-3">
                  {med.photoPath ? (
                    <img
                      src={med.photoPath}
                      alt={`تصویر نمونه داروی ${med.nameFa}`}
                      loading="lazy"
                      className="h-20 w-24 shrink-0 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]">
                      <Pill className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--mano-muted)]">
                      {med.categoryFa} · {med.genericNameEn}
                    </div>
                    <h3 className="font-display-fa mt-1 text-base font-extrabold text-[var(--mano-ink)]">
                      {med.nameFa}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--mano-muted)]">
                      {med.shortSummaryFa}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        data-testid={`med-provenance-${med.slug}`}
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${provenanceClass}`}
                      >
                        {provenance.labelFa}
                      </span>
                      {differentiators.map((diff) => (
                        <span
                          key={diff.code}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            diff.caution
                              ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                              : 'bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                          }`}
                        >
                          {diff.labelFa}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <ChevronLeft className="mt-1 h-5 w-5 shrink-0 text-[var(--mano-muted)]" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Pediatric Suspensions & Post-Reconstitution Shelf-Life Reference */}
      <PediatricSuspensionReferenceCard />

      {/* Home Pediatric Medicine Cabinet & Overlap Auditor */}
      <HomeMedicineCabinetCard />

      {/* Active G6PD / Favism Shield */}
      <G6pdActiveShieldCard />

      {/* 8-Step Medication Safety Checklist */}
      <section className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold">
              <ShieldCheck className="h-5 w-5 text-[var(--mano-success)]" />
              <span>چک‌لیست ۸ مرحله‌ای ایمنی مصرف دارو</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              {checklistProgress.statusHeadlineFa} — {checklistProgress.statusSublineFa}
            </p>
          </div>
          <span className="tabular-nums text-sm font-extrabold text-[var(--mano-success)]">
            {toPersianDigits(checklistProgress.checkedCount)} از {toPersianDigits(checklistProgress.totalCount)}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--mano-border)]">
          <div
            className="h-full bg-[var(--mano-success)] transition-all"
            style={{ width: `${Math.round(checklistProgress.progressFraction * 100)}%` }}
          />
        </div>

        <div className="space-y-4">
          {MEDICATION_CHECK_CATEGORIES.map((cat) => (
            <div key={cat.id} className="space-y-2">
              <h3 className="text-xs font-extrabold text-[var(--mano-primary)]">{cat.labelFa}</h3>
              <div className="space-y-2">
                {MEDICATION_SAFETY_CHECKLIST_ITEMS.filter((i) => i.category === cat.id).map((item) => {
                  const checked = checkedMedSafetyIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-xs leading-5 ${
                        checked
                          ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]'
                          : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMedSafetyItem(item.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mano-primary)]"
                      />
                      <div>
                        <div className="font-bold text-[var(--mano-ink)]">
                          <CheckSquare className="ml-1 inline h-3.5 w-3.5 text-[var(--mano-success)]" />
                          {item.stepNumberFa}: {item.titleFa}
                        </div>
                        <div className="mt-0.5 text-[var(--mano-muted)]">{item.detailTipFa}</div>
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
