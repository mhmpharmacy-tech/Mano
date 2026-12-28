import { CompactToolGroup } from '../components/CompactToolGroup.tsx';
import { ScopedPackageGallery } from '../components/ScopedPackageGallery.tsx';
import {useCatalogSearch} from '../components/CatalogSearchScope.tsx';
import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Baby,
  CheckSquare,
  ChevronLeft,
  Droplets,
  FlaskConical,
  HandHeart,
  Layers,
  LayoutGrid,
  Package,
  Pill,
  Pipette,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { ALL_MEDICATIONS } from '../data/contentRepository.ts';
import { evaluateMedicationOverlap } from '../domain/medicationOverlapEngine.ts';
import { resolveStudioPackshotPath } from '../domain/studioPackshot.ts';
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
import { DisclosureSection } from '../components/DisclosureSection.tsx';
import {
  DOSAGE_FORM_FILTERS,
  MEDICATION_CLINICAL_CATEGORIES,
  extractVariantDifferentiators,
  matchesDosageFormFilter,
  resolveAssetProvenance,
  resolveMedicationClinicalCategory,
  type DosageFormFilterId,
  type MedicationClinicalCategoryId,
} from '../domain/productDisambiguation.ts';
import {
  SAFETY_TIER_FILTERS,
  getMedicationBridgeBySlug,
  type MedicationSafetyTier,
} from '../domain/medicationClinicalBridge.ts';

function ClinicalCategoryIcon({
  categoryId,
  className = 'h-4 w-4 shrink-0',
}: {
  categoryId: MedicationClinicalCategoryId;
  className?: string;
}) {
  switch (categoryId) {
    case 'all':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'fever_pain':
      return <Thermometer className={className} aria-hidden="true" />;
    case 'hydration_gi':
      return <Droplets className={className} aria-hidden="true" />;
    case 'respiratory_allergy':
      return <Wind className={className} aria-hidden="true" />;
    case 'antibiotics':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'vitamins_supplements':
      return <Sun className={className} aria-hidden="true" />;
    case 'topical_skin':
      return <HandHeart className={className} aria-hidden="true" />;
  }
}

function clinicalCategoryAccent(categoryId: MedicationClinicalCategoryId): {
  icon: string;
  bar: string;
} {
  switch (categoryId) {
    case 'fever_pain':
      return { icon: 'text-[var(--mano-primary)]', bar: 'bg-[var(--mano-primary)]' };
    case 'hydration_gi':
    case 'respiratory_allergy':
      return { icon: 'text-[var(--mano-info)]', bar: 'bg-[var(--mano-info)]' };
    case 'antibiotics':
      return { icon: 'text-[var(--mano-plum)]', bar: 'bg-[var(--mano-plum)]' };
    case 'vitamins_supplements':
      return { icon: 'text-[var(--mano-gold)]', bar: 'bg-[var(--mano-gold)]' };
    case 'topical_skin':
      return { icon: 'text-[var(--mano-success)]', bar: 'bg-[var(--mano-success)]' };
    case 'all':
      return { icon: 'text-[var(--mano-primary)]', bar: 'bg-[var(--mano-primary)]' };
  }
}

function DosageFormIcon({
  formId,
  className = 'h-4 w-4 shrink-0',
}: {
  formId: DosageFormFilterId;
  className?: string;
}) {
  switch (formId) {
    case 'all':
      return <Layers className={className} aria-hidden="true" />;
    case 'drops':
      return <Pipette className={className} aria-hidden="true" />;
    case 'syrup_suspension':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'sachet_powder':
      return <Package className={className} aria-hidden="true" />;
    case 'topical':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'formula':
      return <Baby className={className} aria-hidden="true" />;
  }
}

export const MedicinesScreen: React.FC = () => {
  const { checkedMedSafetyIds, toggleMedSafetyItem, navigate } = useMano();
  const [query, setQuery] = useCatalogSearch();
  const [clinicalCategoryFilter, setClinicalCategoryFilter] = useState<MedicationClinicalCategoryId>('all');
  const [dosageFormFilter, setDosageFormFilter] = useState<DosageFormFilterId>('all');
  const [safetyTierFilter, setSafetyTierFilter] = useState<'all' | MedicationSafetyTier>('all');
  const [firstSlug, setFirstSlug] = useState(ALL_MEDICATIONS[0].slug);
  const [secondSlug, setSecondSlug] = useState(ALL_MEDICATIONS[2].slug);

  const filteredMeds = useMemo(() => {
    return ALL_MEDICATIONS.filter((m) => {
      const bridge = getMedicationBridgeBySlug(m.slug);
      if (
        clinicalCategoryFilter !== 'all' &&
        resolveMedicationClinicalCategory(m.categoryFa, m.slug) !== clinicalCategoryFilter
      ) {
        return false;
      }
      if (safetyTierFilter !== 'all' && bridge?.safetyTier !== safetyTierFilter) {
        return false;
      }
      const formHaystack = `${m.nameFa} ${m.genericNameEn} ${m.categoryFa} ${m.shortSummaryFa} ${m.aliasesSearchTermsFa.join(' ')}`;
      if (!matchesDosageFormFilter(formHaystack, dosageFormFilter)) return false;
      if (!query.trim()) return true;
      return (
        scoreMatch(query, [
          m.nameFa,
          m.genericNameEn,
          m.categoryFa,
          ...m.aliasesSearchTermsFa,
          ...(bridge?.searchableKeywordsFa ?? []),
          bridge?.canonicalId ?? '',
        ]) > 0
      );
    });
  }, [query, clinicalCategoryFilter, dosageFormFilter, safetyTierFilter]);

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
    <div className="mano-sheet" data-testid="medicines-screen">
      <ManoPageHeader
        variant="sheet"
        accentTone="emerald"
        eyebrowFa="ایمنی مصرف · دارونامه و سوسپانسیون‌ها"
        titleFa="دارونامه کودک"
        descriptionFa="نام دارو را پیدا کنید، یا جداگانه تداخل و دستور نگهداری را بررسی کنید."
        onBackHome={() => navigate({ name: 'home' })}
      />

      <button type="button" className="mano-btn-outline min-h-11" onClick={()=>navigate({name:'product-atlas'})}>
        جست‌وجوی تصویر، برند و مقایسه بسته‌ها
      </button>
      {/* Calm Anti-Self-Medication Editorial Note */}
      <div
        data-testid="parent-medication-guard-banner"
        className="mano-sheet-section mano-sheet-band-sage text-xs leading-6 text-[var(--mano-ink)]"
      >
        <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>این بخش برای آماده‌سازی ایمن است، نه تجویز خودسرانه</span>
        </div>
        <p className="mt-1 text-[var(--mano-muted)]">
          توضیحات این فهرست به زبان ساده برای خواندن درست برچسب، تکان دادن سوسپانسیون، فاصله ساعت و پرهیز از اشتباهات خانگی نوشته شده است. داروهای دارای برچسب{' '}
          <strong className="text-[var(--mano-ink)]">«نیازمند نسخه پزشک»</strong>{' '}
          هرگز نباید بدون معاینه تجویز شوند؛ جزییات تخصصی فارماکولوژی در بخش{' '}
          <strong className="text-[var(--mano-ink)]">میز داروساز (مرور بالینی)</strong>{' '}
          نگهداری می‌شود.
        </p>
      </div>

      <nav className="mano-sheet-section flex flex-wrap gap-2.5" aria-label="راهنمای ایمنی دارو برای خانواده">
        <a className="mano-btn-outline min-h-[44px]" href="#/faq?guide=medicines" data-testid="medicine-family-safety-guide">پرسش‌های مصرف هم‌زمان داروها</a>
        <a className="mano-btn-outline min-h-[44px]" href="#/faq?guide=fever">راهنمای تب و درد</a>
      </nav>

      <DisclosureSection
        titleFa="بررسی‌گر سریع هم‌پوشانی و تداخل دو دارو"
        summaryTestId="medicine-overlap-open"
        subtitleFa="مقایسه دو داروی کودک برای کشف تداخل یا مصرف هم‌زمان ماده مؤثره یکسان"
        icon={<ArrowLeftRight className="h-4 w-4" />}
        tone="sage"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="medicine-overlap-first" className="block text-xs font-bold">داروی اول</label>
              <select
                id="medicine-overlap-first"
                value={firstSlug}
                onChange={(e) => setFirstSlug(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
              >
                {ALL_MEDICATIONS.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.nameFa}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="medicine-overlap-second" className="block text-xs font-bold">داروی دوم</label>
              <select
                id="medicine-overlap-second"
                value={secondSlug}
                onChange={(e) => setSecondSlug(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-sm"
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
        </div>
      </DisclosureSection>

      {/* Searchable 10 Medications List */}
      <section className="mano-sheet-section space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
            فهرست داروهای کودک ({toPersianDigits(filteredMeds.length)})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute right-3 top-4 h-4 w-4 text-[var(--mano-muted)]" />
            <input
              type="search"
              aria-label="جست‌وجوی نام دارو"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو: استامینوفن، سیتیریزین، قطره آهن..."
              className="mano-input pr-9 pl-3 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5" data-testid="medicines-clinical-category-filters">
            {MEDICATION_CLINICAL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                data-testid={`med-cat-filter-${cat.id}`}
                onClick={() => setClinicalCategoryFilter(cat.id)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-xs font-bold transition-colors ${
                  clinicalCategoryFilter === cat.id
                    ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-success)]/50'
                }`}
              >
                <ClinicalCategoryIcon categoryId={cat.id} />
                <span>{cat.labelFa}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5" data-testid="medicines-dosage-form-filters">
            {DOSAGE_FORM_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`med-form-filter-${f.id}`}
                onClick={() => setDosageFormFilter(f.id)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-xs font-bold transition-colors ${
                  dosageFormFilter === f.id
                    ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-primary)]/50'
                }`}
              >
                <DosageFormIcon formId={f.id} />
                <span>{f.labelFa}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5" data-testid="medicines-safety-tier-filters">
            {SAFETY_TIER_FILTERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                data-testid={`med-tier-filter-${tier.id}`}
                onClick={() => setSafetyTierFilter(tier.id)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-xs font-bold transition-colors ${
                  safetyTierFilter === tier.id
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)] hover:border-[var(--mano-info)]/50'
                }`}
              >
                <span>{tier.labelFa}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mano-list-divided border-t border-[var(--mano-hairline)]">
          {filteredMeds.map((med) => {
            const clinicalCategory = resolveMedicationClinicalCategory(med.categoryFa, med.slug);
            const categoryAccent = clinicalCategoryAccent(clinicalCategory);
            const provenance = resolveAssetProvenance(med.slug, med.photoPath);
            const bridge = getMedicationBridgeBySlug(med.slug);
            const isCritical = bridge?.safetyTier === 'CRITICAL';
            const isRx = med.prescriptionClass === 'RX_REQUIRED';
            const leadingBarClass = isCritical
              ? 'bg-[var(--mano-danger)]'
              : bridge?.safetyTier === 'CAUTION'
                ? 'bg-[var(--mano-gold)]'
                : categoryAccent.bar;
            const differentiators = extractVariantDifferentiators(
              `${med.nameFa} ${med.shortSummaryFa} ${med.aliasesSearchTermsFa.join(' ')}`,
            ).slice(0, 3);
            const provenanceDotClass =
              provenance.kind === 'VERIFIED_PACKAGING'
                ? 'bg-[var(--mano-success)]'
                : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
                  ? 'bg-[var(--mano-info)]'
                  : 'bg-[var(--mano-gold)]';
            const tierBadgeClass =
              bridge?.safetyTier === 'CRITICAL'
                ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                : bridge?.safetyTier === 'CAUTION'
                  ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                  : 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]';

            return (
              <button
                key={med.slug}
                type="button"
                data-testid={`med-card-${med.slug}`}
                onClick={() => navigate({ name: 'medicine-detail', slug: med.slug })}
                className="mano-subrow flex w-full items-start justify-between gap-3 px-2 py-4 text-right"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1 h-14 w-1 shrink-0 rounded-full ${leadingBarClass}`}
                  />
                  {med.photoPath ? (
                    <span className="mano-packshot-stage h-20 w-20 shrink-0 p-1.5">
                      <img
                        src={resolveStudioPackshotPath(med.photoPath)}
                        alt={`تصویر نمونه داروی ${med.nameFa}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    </span>
                  ) : (
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--mano-surface-soft)] ring-1 ring-[var(--mano-hairline)] ${
                        isCritical ? 'text-[var(--mano-danger)]' : categoryAccent.icon
                      }`}
                    >
                      <Pill className="h-5 w-5 shrink-0" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mano-muted)]">
                      <ClinicalCategoryIcon
                        categoryId={clinicalCategory}
                        className={`h-4 w-4 shrink-0 ${isCritical ? 'text-[var(--mano-danger)]' : categoryAccent.icon}`}
                      />
                      <span>{med.categoryFa} · {med.genericNameEn}</span>
                    </div>
                    <h3 className="font-display-fa mt-1 text-base font-extrabold text-[var(--mano-ink)]">
                      {med.nameFa}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--mano-muted)]">
                      {med.parentPracticalTipFa ?? med.shortSummaryFa}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span
                        data-testid={`med-rx-badge-${med.slug}`}
                        className={`rounded-md border px-2 py-0.5 text-xs font-bold ${
                          isRx
                            ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                            : 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                        }`}
                      >
                        {isRx ? 'نیازمند نسخه پزشک' : 'حمایتی / مشورت با داروساز'}
                      </span>
                      {bridge ? (
                        <span
                          data-testid={`med-tier-badge-${med.slug}`}
                          className={`rounded-md border px-2 py-0.5 text-xs font-bold ${tierBadgeClass}`}
                        >
                          {bridge.safetyTierLabelFa}
                        </span>
                      ) : null}
                      <span
                        data-testid={`med-provenance-${med.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--mano-muted)]"
                      >
                        <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${provenanceDotClass}`} />
                        <span>{provenance.labelFa}</span>
                      </span>
                      {differentiators.map((diff) => (
                        <span
                          key={diff.code}
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            diff.caution
                              ? 'border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                              : 'border border-[var(--mano-hairline)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
                          }`}
                        >
                          {diff.labelFa}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <ChevronLeft className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
              </button>
            );
          })}
        </div>
        {filteredMeds.length === 0 ? (
          <div className="space-y-2 border-t border-[var(--mano-hairline)] py-6 text-center">
            <p className="text-xs font-bold text-[var(--mano-ink)]">
              دارویی با این ترکیب گروه بالینی و شکل دارویی پیدا نشد.
            </p>
            <button
              type="button"
              data-testid="med-filters-reset-btn"
              onClick={() => {
                setClinicalCategoryFilter('all');
                setDosageFormFilter('all');
                setSafetyTierFilter('all');
                setQuery('');
              }}
              className="mano-btn-primary text-xs"
            >
              نمایش همه داروها
            </button>
          </div>
        ) : null}
      </section>

      <ScopedPackageGallery title="تصاویر بسته‌بندی داروها" categories={['medicine']} />

      {/* Active G6PD / Favism Shield — permanent safety shield band */}
      <G6pdActiveShieldCard embedded />

      <CompactToolGroup title="ابزارهای ایمنی دارو" tools={[
        { id: 'suspensions', label: 'نگهداری و دورریزی سوسپانسیون', content: <PediatricSuspensionReferenceCard embedded /> },
        { id: 'cabinet', label: 'کمد دارو و بررسی هم‌پوشانی', content: <HomeMedicineCabinetCard embedded /> },
        { id: 'checklist', label: 'چک‌لیست مصرف ایمن', content: <>
          <p className="mt-2 text-sm font-bold">{checklistProgress.statusHeadlineFa}</p>
          <p className="mb-3 text-xs leading-6">{checklistProgress.statusSublineFa} · {toPersianDigits(checklistProgress.checkedCount)} از {toPersianDigits(checklistProgress.totalCount)}</p>
        <div className="space-y-4">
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
                <div className="mano-list-divided">
                  {MEDICATION_SAFETY_CHECKLIST_ITEMS.filter((i) => i.category === cat.id).map((item) => {
                    const checked = checkedMedSafetyIds.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={`flex cursor-pointer items-start gap-3 px-2 py-3 text-xs leading-5 transition-colors ${
                          checked ? 'bg-[var(--mano-success-soft)]/50' : 'hover:bg-[var(--mano-surface-soft)]/55'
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
                            <CheckSquare className="ml-1 inline h-4 w-4 shrink-0 text-[var(--mano-success)]" />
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
        </div>
        </> },
      ]} />
    </div>
  );
};
