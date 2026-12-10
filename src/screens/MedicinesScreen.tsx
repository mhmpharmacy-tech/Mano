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
  const [query, setQuery] = useState('');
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
    <div className="space-y-6" data-testid="medicines-screen">
      <ManoPageHeader
        accentTone="emerald"
        eyebrowFa="ایمنی مصرف · دارونامه و سوسپانسیون‌ها"
        titleFa="دارونامه اطفال، سوسپانسیون‌ها، بررسی تداخل و چک‌لیست ایمنی"
        descriptionFa="۱۰ راهنمای تخصصی داروی کودک همراه با مرجع سوسپانسیون‌های رایج، بررسی‌گر تداخل و ۸ گام ایمنی پیش از خوراندن دارو"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Pairwise Overlap Checker — Soft Sage Editorial Band */}
      <section className="mano-band-sage space-y-4">
        <div className="font-display-fa flex items-center gap-2.5 text-sm font-extrabold text-[var(--mano-primary)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-surface)] text-[var(--mano-primary)]">
            <ArrowLeftRight className="h-5 w-5 shrink-0" />
          </span>
          <span>بررسی‌گر سریع هم‌پوشانی و تداخل دو دارو</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold">داروی اول</label>
            <select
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
            <label className="block text-xs font-bold">داروی دوم</label>
            <select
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
      </section>

      {/* Calm Anti-Self-Medication Editorial Note */}
      <div
        data-testid="parent-medication-guard-banner"
        className="border-r-[3px] border-[var(--mano-primary)] py-1 pr-4 text-xs leading-6 text-[var(--mano-ink)]"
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

      {/* Searchable 10 Medications Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
            فهرست داروهای کودک ({toPersianDigits(filteredMeds.length)})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute right-3 top-4 h-4 w-4 text-[var(--mano-muted)]" />
            <input
              type="search"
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

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredMeds.map((med) => {
            const clinicalCategory = resolveMedicationClinicalCategory(med.categoryFa, med.slug);
            const provenance = resolveAssetProvenance(med.slug, med.photoPath);
            const bridge = getMedicationBridgeBySlug(med.slug);
            const differentiators = extractVariantDifferentiators(
              `${med.nameFa} ${med.shortSummaryFa} ${med.aliasesSearchTermsFa.join(' ')}`,
            ).slice(0, 3);
            const provenanceClass =
              provenance.kind === 'VERIFIED_PACKAGING'
                ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
                  ? 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                  : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';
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
                className="flex items-start justify-between gap-3 rounded-[20px] bg-[var(--mano-surface)]/80 p-4 text-right transition-colors hover:bg-[var(--mano-primary-soft)]/45"
              >
                <div className="flex items-start gap-3">
                  {med.photoPath ? (
                    <img
                      src={med.photoPath}
                      alt={`تصویر نمونه داروی ${med.nameFa}`}
                      loading="lazy"
                      decoding="async"
                      className="h-20 w-24 shrink-0 rounded-2xl bg-[var(--mano-surface-soft)] object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]">
                      <Pill className="h-5 w-5 shrink-0" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mano-muted)]">
                      <ClinicalCategoryIcon categoryId={clinicalCategory} className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                      <span>{med.categoryFa} · {med.genericNameEn}</span>
                    </div>
                    <h3 className="font-display-fa mt-1 text-base font-extrabold text-[var(--mano-ink)]">
                      {med.nameFa}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--mano-muted)]">
                      {med.parentPracticalTipFa ?? med.shortSummaryFa}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        data-testid={`med-rx-badge-${med.slug}`}
                        className={`rounded-md border px-2 py-0.5 text-xs font-bold ${
                          med.prescriptionClass === 'RX_REQUIRED'
                            ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                            : 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                        }`}
                      >
                        {med.prescriptionClass === 'RX_REQUIRED'
                          ? 'نیازمند نسخه پزشک'
                          : 'حمایتی / مشورت با داروساز'}
                      </span>
                      <span
                        data-testid={`med-provenance-${med.slug}`}
                        className={`rounded-md border px-2 py-0.5 text-xs font-bold ${provenanceClass}`}
                      >
                        {provenance.labelFa}
                      </span>
                      {bridge ? (
                        <span
                          data-testid={`med-tier-badge-${med.slug}`}
                          className={`rounded-md border px-2 py-0.5 text-xs font-bold ${tierBadgeClass}`}
                        >
                          {bridge.safetyTierLabelFa}
                        </span>
                      ) : null}
                      {differentiators.map((diff) => (
                        <span
                          key={diff.code}
                          className={`rounded-md px-2 py-0.5 text-xs font-bold ${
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
                <ChevronLeft className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
              </button>
            );
          })}
        </div>
        {filteredMeds.length === 0 ? (
          <div className="mano-card space-y-2 p-5 text-center">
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

      {/* Pediatric Suspensions & Post-Reconstitution Shelf-Life Reference */}
      <PediatricSuspensionReferenceCard />

      {/* Verified Pediatric OTC & Pharmacy Packaging Reference */}
      <section
        data-testid="verified-otc-packaging-gallery"
        className="mano-card space-y-3 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              مرجع تصویری بسته‌بندی فرآورده‌های داروخانه‌ای کودک (۷ بسته‌بندی تأییدشده)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              صرفاً جهت آشنایی با ظاهر بسته‌بندی اصلی؛ این تصاویر به معنای توصیه مصرف یا تعیین دوز نیستند و فرآورده‌های نسخه‌ای فقط با تجویز پزشک مصرف می‌شوند.
            </p>
          </div>
          <span className="rounded-full bg-[var(--mano-success-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-success)]">
            بسته‌بندی اصلی تأییدشده
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[
            {
              id: 'zingavish-syrup',
              nameFa: 'شربت زینگاویش آرتیمان (۱۲۰ mL)',
              noteFa: 'فرآورده گیاهی گوارشی/ضدتهوع • مشورت با داروساز',
              rx: false,
              photoPath: '/assets/images/products/zingavish-syrup-120.webp',
            },
            {
              id: 'goldaru-tussian-kids',
              nameFa: 'شربت توسیان اطفال گل‌دارو (۶۰ mL)',
              noteFa: 'شربت گیاهی سرفه اطفال • کنترل سن مجاز روی جعبه',
              rx: false,
              photoPath: '/assets/images/products/goldaru-tussian-kids-60.webp',
            },
            {
              id: 'pediabest-colic-drops',
              nameFa: 'قطره کولیک پدیابست زیر ۲ سال (۳۰ mL)',
              noteFa: 'کمک به آرامش نفخ و کولیک شیرخوار • با نظر پزشک',
              rx: false,
              photoPath: '/assets/images/products/pediabest-colic-drops-30.webp',
            },
            {
              id: 'vitaviva-melatonight',
              nameFa: 'قطره ملاتونایت ویتاویوا (۳۰ mL)',
              noteFa: 'مکمل تنظیم خواب • مصرف در کودکان فقط با نظر پزشک',
              rx: false,
              photoPath: '/assets/images/products/vitaviva-melatonight-drops-30.webp',
            },
            {
              id: 'restanex-mometasone-spray',
              nameFa: 'اسپری بینی رستانکس مومتازون ۰٫۰۵٪',
              noteFa: 'کورتون موضعی بینی سینادارو • صرفاً با نسخه پزشک',
              rx: true,
              photoPath: '/assets/images/products/restanex-mometasone-spray-20.webp',
            },
            {
              id: 'hydrocortisone-1-ointment',
              nameFa: 'پماد هیدروکورتیزون ۱٪ ایران‌دارو (۱۵g)',
              noteFa: 'کورتون موضعی ضعیف • دوره کوتاه صرفاً با نظر پزشک',
              rx: true,
              photoPath: '/assets/images/products/hydrocortisone-1-ointment-15g.webp',
            },
            {
              id: 'cetadin-dc-solution',
              nameFa: 'محلول خوراکی ستادین-دی‌سی (۲۰۰ mL)',
              noteFa: 'محلول دارویی • صرفاً مطابق نسخه و دستور پزشک',
              rx: true,
              photoPath: '/assets/images/products/cetadin-dc-solution-200.webp',
            },
          ].map((item) => (
            <a
              key={item.id}
              href={item.photoPath}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`otc-packshot-${item.id}`}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-right transition-colors hover:border-[var(--mano-primary)]"
            >
              <img
                src={item.photoPath}
                alt={item.nameFa}
                loading="lazy"
                decoding="async"
                className="h-28 w-full rounded-xl bg-[var(--mano-surface-soft)]/50 p-1 object-contain"
              />
              <div className="space-y-1">
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    item.rx
                      ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
                      : 'bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                  }`}
                >
                  {item.rx ? 'نیازمند نسخه پزشک' : 'مرجع داروخانه‌ای / مشورت داروساز'}
                </span>
                <div className="text-xs font-extrabold leading-4 text-[var(--mano-ink)]">{item.nameFa}</div>
                <p className="text-[11px] leading-4 text-[var(--mano-muted)]">{item.noteFa}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Home Pediatric Medicine Cabinet & Overlap Auditor */}
      <HomeMedicineCabinetCard />

      {/* Active G6PD / Favism Shield */}
      <G6pdActiveShieldCard />

      {/* 8-Step Medication Safety Checklist — Warm Sand Organic Band */}
      <section className="mano-band-warm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--mano-success)]" />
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
              <div className="divide-y divide-[var(--mano-hairline)]">
                {MEDICATION_SAFETY_CHECKLIST_ITEMS.filter((i) => i.category === cat.id).map((item) => {
                  const checked = checkedMedSafetyIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl px-2.5 py-3 text-xs leading-5 transition-colors ${
                        checked ? 'bg-[var(--mano-success-soft)]/70' : 'hover:bg-[var(--mano-surface)]/55'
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
      </section>
    </div>
  );
};
