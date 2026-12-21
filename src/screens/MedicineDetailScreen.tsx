import React, { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Calculator,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { getMedicationBySlug } from '../data/contentRepository.ts';
import {
  canAccessPharmacistMedicationReference,
  getMedicationBridgeBySlug,
  type MedicationSafetyTier,
} from '../domain/medicationClinicalBridge.ts';
import { resolveAssetProvenance } from '../domain/productDisambiguation.ts';
import { useOnline } from '../online/context.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { PharmacistMedicationReferenceTab } from '../components/PharmacistMedicationReferenceTab.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { AtlasDisclosure } from '../components/AtlasDisclosure.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { MedicationUseEducation } from '../components/MedicationUseEducation.tsx';

function safetyTierBadgeClasses(tier: MedicationSafetyTier): string {
  switch (tier) {
    case 'CRITICAL':
      return 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]';
    case 'CAUTION':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';
    case 'INFO':
      return 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]';
  }
}

export const MedicineDetailScreen: React.FC<{ slug: string }> = ({ slug }) => {
  const { session } = useOnline();
  // Remount local UI state synchronously when identity, authorization or medicine changes.
  const identityKey = JSON.stringify([slug, session.user?.uid ?? null, session.generation, canAccessPharmacistMedicationReference(session)]);
  return <MedicineDetailContent key={identityKey} slug={slug} />;
};

const MedicineDetailContent: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate, bookmarkedSlugs, toggleBookmark } = useMano();
  const { session } = useOnline();
  const [activeTab, setActiveTab] = useState<'family' | 'pharmacist'>('family');
  const [imageFailed, setImageFailed] = useState(false);

  const med = getMedicationBySlug(slug);
  const bridge = getMedicationBridgeBySlug(slug);
  const isVerifiedPharmacist = canAccessPharmacistMedicationReference(session);

  if (!med) {
    return (
      <div className="space-y-4">
        <SeverityAlert severity="caution" title="دارو پیدا نشد" body="لطفاً به فهرست دارونامه برگردید." />
        <button
          type="button"
          onClick={() => navigate({ name: 'medicines' })}
          className="min-h-[44px] rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          بازگشت به دارونامه
        </button>
      </div>
    );
  }

  const bookmarked = bookmarkedSlugs.includes(med.slug);
  const provenance = resolveAssetProvenance(med.slug, med.photoPath);
  const provenanceClass =
    provenance.kind === 'VERIFIED_PACKAGING'
      ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
      : provenance.kind === 'EDUCATIONAL_ILLUSTRATION'
        ? 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
        : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';

  const safetyTier: MedicationSafetyTier = bridge?.safetyTier ?? 'CAUTION';
  const dosageAlertSeverity = bridge?.dosageFormAlertSeverity ?? 'caution';
  const avoidanceHeadingClass =
    bridge?.avoidanceAlertSeverity === 'danger'
      ? 'text-[var(--mano-danger)]'
      : 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';

  return (
    <div className="mano-sheet" data-testid="medicine-detail-screen">
      <ManoPageHeader
        variant="sheet"
        eyebrowFa={`${med.categoryFa} · ${med.genericNameEn}`}
        titleFa={med.nameFa}
        descriptionFa={
          med.prescriptionClass === 'RX_REQUIRED'
            ? 'پرونده راهنمای دارویی · نیازمند نسخه پزشک'
            : 'پرونده راهنمای دارویی · حمایتی و مشورت با داروساز'
        }
        accentTone="emerald"
        className="mano-page-intro"
        backLabelFa="دارونامه"
        onBackHome={() => navigate({ name: 'medicines' })}
        actions={
          <>
            <span
              data-testid={`med-detail-rx-badge-${med.slug}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                med.prescriptionClass === 'RX_REQUIRED'
                  ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]'
                  : 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
              }`}
            >
              {med.prescriptionClass === 'RX_REQUIRED'
                ? 'نیازمند نسخه پزشک'
                : 'حمایتی / مشورت با داروساز'}
            </span>
            <button
              type="button"
              onClick={() => toggleBookmark(med.slug)}
              className="mano-btn-outline text-xs"
            >
              {bookmarked ? (
                <BookmarkCheck className="h-4 w-4 text-[var(--mano-primary)]" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              <span>{bookmarked ? 'نشان‌شده' : 'ذخیره'}</span>
            </button>
          </>
        }
      />

      {/* Dual-Audience Role-Gated Tab Switcher */}
      <div className="mano-sheet-section py-3">
        <div
          role="tablist"
          aria-label="نمای پرونده دارویی"
          data-testid="med-detail-audience-tabs"
          className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--mano-surface-soft)] p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'family'}
            data-testid="med-detail-tab-family"
            onClick={() => setActiveTab('family')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition-colors ${
              activeTab === 'family'
                ? 'bg-[var(--mano-surface)] text-[var(--mano-primary)] shadow-sm'
                : 'text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
            }`}
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            <span>راهنمای خانواده</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pharmacist'}
            data-testid="med-detail-tab-pharmacist"
            onClick={() => setActiveTab('pharmacist')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition-colors ${
              activeTab === 'pharmacist'
                ? 'bg-[var(--mano-surface)] text-[var(--mano-primary)] shadow-sm'
                : 'text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
            }`}
          >
            {isVerifiedPharmacist ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--mano-success)]" />
            ) : (
              <Lock className="h-4 w-4 shrink-0" />
            )}
            <span>مرجع تخصصی داروساز</span>
          </button>
        </div>
      </div>

      {activeTab === 'pharmacist' ? (
        <PharmacistMedicationReferenceTab embedded slug={med.slug} medicationNameFa={med.nameFa} />
      ) : (
        <>
          {med.photoPath ? (
            <section className="mano-sheet-section mano-sheet-band-sage grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-[var(--mano-border)] bg-white p-2 sm:col-span-5">
                {!imageFailed ? (
                  <img
                    src={med.photoPath}
                    alt={`${provenance.labelFa} برای ${med.nameFa}`}
                    loading="lazy"
                    decoding="async"
                    onError={() => setImageFailed(true)}
                    data-testid={`med-detail-photo-${med.slug}`}
                    className="aspect-square w-full object-contain"
                  />
                ) : (
                  <div className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 p-4 text-center text-xs text-[var(--mano-muted)]">
                    <Stethoscope className="h-6 w-6 shrink-0 text-[var(--mano-primary)]" />
                    <span>تصویر نمونه در دسترس نیست؛ به نام ژنریک روی بطری بسنده کنید.</span>
                  </div>
                )}
              </div>
              <div className="space-y-2.5 sm:col-span-7">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    data-testid={`med-detail-provenance-${med.slug}`}
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${provenanceClass}`}
                  >
                    {provenance.labelFa}
                  </span>
                  {bridge ? (
                    <span
                      data-testid={`med-detail-safety-tier-${med.slug}`}
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${safetyTierBadgeClasses(safetyTier)}`}
                    >
                      {bridge.safetyTierLabelFa}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm leading-6 text-[var(--mano-ink)]">{med.shortSummaryFa}</p>
                <p className="text-xs leading-5 text-[var(--mano-muted)]">
                  {provenance.detailFa} همیشه پیش از مصرف، نام ژنریک انگلیسی و غلظت میلی‌گرم بر میلی‌لیتر (mg/mL) روی شیشه واقعی خود را با داروساز تطبیق دهید.
                </p>
              </div>
            </section>
          ) : null}

          <div className="mano-sheet-section space-y-4">
            {med.parentPracticalTipFa ? (
              <section
                data-testid="med-detail-practical-tip"
                className="border-r-[3px] border-[var(--mano-primary)] py-1 pr-4 text-xs leading-6 text-[var(--mano-ink)]"
              >
                <div className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
                  خلاصه ساده و کاربردی برای والدین
                </div>
                <p className="mt-1">{med.parentPracticalTipFa}</p>
                <p className="mt-1.5 text-xs text-[var(--mano-muted)]">
                  {med.prescriptionClass === 'RX_REQUIRED'
                    ? 'مصرف این گروه بدون نسخه پزشک مجاز نیست؛ بخش تخصصی فارماکولوژی فقط در تب «مرجع تخصصی داروساز» با احراز هویت داروساز قابل مرور است.'
                    : 'برای انتخاب برند مناسب سن و محاسبه دقیق حجم، نام دارو روی بطری را با داروساز مطابقت دهید.'}
                </p>
              </section>
            ) : null}

            <SeverityAlert
              severity={dosageAlertSeverity}
              testId={`med-detail-dosage-alert-${med.slug}`}
              title={
                dosageAlertSeverity === 'danger'
                  ? 'هشدار حیاتی محدودیت سنی و شکل دارویی'
                  : dosageAlertSeverity === 'caution'
                    ? 'نکته دقت در شکل دارویی و غلظت'
                    : 'راهنمای آرام آماده‌سازی و تشخیص شکل دارویی'
              }
              body={med.dosageFormAlertFa}
            />
          </div>

          <div className="mano-split-grid">
            <section className="mano-sheet-section space-y-2.5">
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
                کاربرد و رده سنی مجاز
              </h2>
              <p className="text-sm leading-6">{med.treatsFa}</p>
              <p className="text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
                {med.ageMinimumNoteFa}
              </p>
              <AtlasDisclosure title="شرایط نگهداری" tone="source">
                <p className="text-sm leading-6">{med.storageAndShelfLifeFa}</p>
              </AtlasDisclosure>
            </section>

            <section className="mano-sheet-section space-y-2.5">
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
                اشکال دارویی و روش اندازه‌گیری
              </h2>
              <ul className="list-disc space-y-1 pr-5 text-xs leading-6">
                {med.dosageFormsFa.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
              <AtlasDisclosure title="راهنمای اندازه‌گیری" tone="guidance">
                <p className="text-sm leading-6">{med.measurementGuidanceFa}</p>
              </AtlasDisclosure>
            </section>
          </div>

          <div className="mano-split-grid">
            <section className="mano-sheet-section space-y-2">
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
                نکات ایمنی کلیدی
              </h2>
              <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6">
                {med.keyPrecautionsFa.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </section>

            <section className="mano-sheet-section space-y-2">
              <h2 className={`font-display-fa text-sm font-extrabold ${avoidanceHeadingClass}`}>
                موارد پرهیز و تداخل
              </h2>
              <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6">
                {[...med.avoidWithFa, ...med.whatNotToGiveFa].map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </section>
          </div>

          {med.slug === 'acetaminophen-pediatric' || med.slug === 'ibuprofen-pediatric' ? (
            <div className="mano-sheet-section">
              <button
                type="button"
                onClick={() => navigate({ name: 'fever-dose' })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
              >
                <Calculator className="h-4 w-4" />
                <span>محاسبه حجم ایمن با وزن کودک</span>
              </button>
            </div>
          ) : null}

          <div className="mano-sheet-section">
            <MedicationUseEducation />
          </div>

          <SourceBadge embedded sourceIds={med.sourceIds} />
        </>
      )}
    </div>
  );
};
