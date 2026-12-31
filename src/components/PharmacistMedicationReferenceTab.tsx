import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileWarning,
  Lock,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import {
  canAccessPharmacistMedicationReference,
  isSafeClinicalEvidenceUrl,
  resolvePharmacistMedicationReference,
} from '../domain/medicationClinicalBridge.ts';
import {
  buildPharmacotherapyReviewSheetText,
  computePharmacotherapyEntryFingerprint,
} from '../domain/pharmacotherapyKb.ts';
import { useOnline } from '../online/context.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from './SeverityAlert.tsx';
import { MedicationVerificationAuditCard } from './MedicationVerificationAuditCard.tsx';

interface PharmacistMedicationReferenceTabProps {
  slug: string;
  medicationNameFa: string;
  embedded?: boolean;
}

export const PharmacistMedicationReferenceTab: React.FC<PharmacistMedicationReferenceTabProps> = ({
  slug,
  medicationNameFa,
  embedded = false,
}) => {
  const { session } = useOnline();
  const { navigate } = useMano();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isAuthorized = canAccessPharmacistMedicationReference(session);
  const bundle = isAuthorized ? resolvePharmacistMedicationReference(slug, session) : null;

  if (!isAuthorized || !bundle) {
    return (
      <section
        data-testid="med-pharmacist-tab-locked"
        className={embedded ? 'mano-sheet-section space-y-4' : 'mano-card space-y-4 border border-[var(--mano-border)] p-5'}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--mano-info-soft)] text-[var(--mano-info)]"
          >
            <Lock className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              مرجع تخصصی داروساز — محدود به حساب داروساز تأییدشده
            </h2>
            <p className="text-xs leading-6 text-[var(--mano-muted)]">
              برای جلوگیری از خوددرمانی و تفسیر نادرست دوزهای وزنی، جزئیات فارماکوتراپی، سقف دوز روزانه، تعدیل کلیوی/کبدی و پرونده‌های بالینی در حال بازبینی (REVIEW_ONLY) برای «{medicationNameFa}» صرفاً پس از احراز هویت سروری داروساز نمایش داده می‌شود.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            data-testid="med-pharmacist-open-portal-btn"
            onClick={() => navigate({ name: 'ask-pharmacist' })}
            className="mano-btn-primary text-xs"
          >
            <Stethoscope className="h-4 w-4" />
            <span>ورود به پرتال و احراز هویت داروساز</span>
          </button>
        </div>
      </section>
    );
  }

  const handleCopySheet = async (drugId: string) => {
    const text = buildPharmacotherapyReviewSheetText(drugId);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(drugId);
      setTimeout(() => setCopiedId((curr) => (curr === drugId ? null : curr)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className={embedded ? 'mano-sheet-section space-y-5' : 'space-y-4'} data-testid="med-pharmacist-tab-unlocked">
      <SeverityAlert
        severity="info"
        testId="med-pharmacist-governance-banner"
        title="مرجع تخصصی داروساز (REVIEW_ONLY · غیرقابل انتشار مستقیم برای خانواده)"
        body={`شناسه کانونیکال: ${bundle.canonicalId} · نسخه پایگاه دانش: ${bundle.kbRevision}. تمامی داده‌های این تب جهت بازبینی حرفه‌ای داروساز بوده و جایگزین ارزیابی بالینی، بروشور فیزیکی کارتن ایران و نسخه پزشک نیست.`}
      />

      {/* Linked Pharmacotherapy KB Monographs */}
      <section className="space-y-3" data-testid="med-pharmacist-kb-section">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
          <BookOpen className="h-4 w-4 shrink-0" />
          <h2 className="font-display-fa">
            مونوگراف‌های فارماکوتراپی اطفال ({bundle.pharmacotherapyEntries.length})
          </h2>
        </div>

        {bundle.pharmacotherapyEntries.length === 0 ? (
          <div className="rounded-xl bg-[var(--mano-surface-soft)] p-4 text-xs leading-6 text-[var(--mano-muted)]">
            برای این گروه غیر‌دارویی/حمایتی مونوگراف نسخه‌ای مجزایی در پایگاه ۳۰ داروی فارماکوتراپی ثبت نشده است؛ نکات ایمنی پایه در راهنمای خانواده و پرونده‌های مرتبط قابل مرور است.
          </div>
        ) : (
          <div className="mano-list-divided">
            {bundle.pharmacotherapyEntries.map(({ entry, medscapeUrl }) => {
              const fingerprint = computePharmacotherapyEntryFingerprint(entry);
              const safeEvidenceUrl = isSafeClinicalEvidenceUrl(entry.evidenceSource.url)
                ? entry.evidenceSource.url
                : null;
              const safeMedscapeUrl = isSafeClinicalEvidenceUrl(medscapeUrl) ? medscapeUrl : null;

              return (
                <article
                  key={entry.id}
                  data-testid={`med-pharmacist-kb-card-${entry.id}`}
                  className={embedded ? 'space-y-3 py-4 first:pt-1 last:pb-0' : 'mano-card space-y-3 p-4'}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                          {entry.genericNameFa}
                        </h3>
                        <span
                          dir="ltr"
                          className="rounded-md bg-[var(--mano-surface-soft)] px-2 py-0.5 text-xs font-bold text-[var(--mano-muted)]"
                        >
                          {entry.genericName}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--mano-muted)]">
                        {entry.pharmacologicClass} · {entry.brandNameContextFa}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-gold-ink)]">
                        {entry.clinicalReviewStatus}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopySheet(entry.id)}
                        className="mano-btn-outline min-h-[36px] px-2.5 text-xs"
                      >
                        {copiedId === entry.id ? (
                          <Check className="h-3.5 w-3.5 text-[var(--mano-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedId === entry.id ? 'کپی شد' : 'کپی برگه ممیزی'}</span>
                      </button>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 gap-2.5 text-xs leading-6 sm:grid-cols-2">
                    <div className="rounded-xl bg-[var(--mano-surface-soft)] p-3">
                      <dt className="font-bold text-[var(--mano-primary)]">دوزینگ وزنی و اطفال</dt>
                      <dd className="mt-1 text-[var(--mano-ink)]">{entry.weightBasedDosing}</dd>
                      <dd className="mt-1 text-[var(--mano-muted)]">{entry.pediatricDosing}</dd>
                    </div>
                    <div className="rounded-xl bg-[var(--mano-surface-soft)] p-3">
                      <dt className="font-bold text-[var(--mano-primary)]">سقف تک‌دوز، روزانه و حداقل سن</dt>
                      <dd className="mt-1 text-[var(--mano-ink)]">تک‌دوز: {entry.maximumSingleDose}</dd>
                      <dd className="text-[var(--mano-ink)]">روزانه: {entry.maximumDailyDose}</dd>
                      <dd className="text-[var(--mano-muted)]">حداقل سن: {entry.minimumAge}</dd>
                    </div>
                    <div className="rounded-xl bg-[var(--mano-surface-soft)] p-3">
                      <dt className="font-bold text-[var(--mano-danger)]">موارد منع مصرف و احتیاط‌ها</dt>
                      <dd className="mt-1 text-[var(--mano-ink)]">{entry.contraindications}</dd>
                      <dd className="mt-1 text-[var(--mano-muted)]">{entry.precautions}</dd>
                    </div>
                    <div className="rounded-xl bg-[var(--mano-surface-soft)] p-3">
                      <dt className="font-bold text-[var(--mano-gold-ink)]">تداخلات، تعدیل کلیوی/کبدی و پایش</dt>
                      <dd className="mt-1 text-[var(--mano-ink)]">{entry.drugInteractions}</dd>
                      <dd className="mt-1 text-[var(--mano-muted)]">
                        کلیوی: {entry.renalAdjustment} | کبدی: {entry.hepaticAdjustment}
                      </dd>
                      <dd className="mt-1 text-[var(--mano-muted)]">پایش: {entry.monitoring}</dd>
                    </div>
                  </dl>

                  <div className="rounded-xl border border-[var(--mano-border)] p-3 text-xs leading-6">
                    <div className="font-bold text-[var(--mano-ink)]">مشاوره داروساز و وضعیت Off-label</div>
                    <p className="mt-1 text-[var(--mano-muted)]">{entry.counseling}</p>
                    <p className="mt-1 text-[11px] text-[var(--mano-muted)]">Off-label: {entry.offLabelStatus}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--mano-border)] pt-2.5 text-[11px] text-[var(--mano-muted)]">
                    <div className="flex flex-wrap items-center gap-2">
                      {safeEvidenceUrl ? (
                        <a
                          href={safeEvidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[var(--mano-primary)] hover:underline"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>
                            {entry.evidenceSource.publisher} ({entry.evidenceSource.retrievedOn})
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                      {safeMedscapeUrl ? (
                        <a
                          href={safeMedscapeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[var(--mano-info)] hover:underline"
                        >
                          <span>Medscape Reference</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                    <span dir="ltr" className="text-[11px] tabular-nums text-[var(--mano-muted)]">
                      SHA-256: {fingerprint.slice(0, 14)}…
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Linked Iranian International Clinical Dossiers */}
      {bundle.iranianDossiers.length > 0 ? (
        <section className="space-y-3" data-testid="med-pharmacist-dossiers-section">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--mano-gold-ink)]">
            <FileWarning className="h-4 w-4 shrink-0" />
            <h2 className="font-display-fa">
              پرونده‌های بالینی بازار ایران در انتظار تأیید کارتن ({bundle.iranianDossiers.length})
            </h2>
          </div>

          <div className="mano-list-divided">
            {bundle.iranianDossiers.map((dossier) => (
              <article
                key={dossier.id}
                data-testid={`med-pharmacist-dossier-${dossier.id}`}
                className={embedded ? 'space-y-2.5 py-4 first:pt-1 last:pb-0' : 'mano-card space-y-2.5 border-[var(--mano-gold-border)] p-4'}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                    {dossier.classNameFa}
                  </h3>
                  <span className="rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-gold-ink)]">
                    REVIEW_ONLY · کارتن ایران تأییدنشده · غیرقابل محاسبه دوز
                  </span>
                </div>
                <p className="text-xs leading-6 text-[var(--mano-muted)]">{dossier.scopeFa}</p>
                <p className="text-xs font-bold text-[var(--mano-ink)]">
                  محدودیت سنی: {dossier.ageRestrictionFa}
                </p>
                <ul className="list-disc space-y-1 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
                  {dossier.warningsFa.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
                <p className="rounded-xl bg-[var(--mano-surface-soft)] p-2.5 text-xs leading-5 text-[var(--mano-muted)]">
                  نحوه مصرف/آماده‌سازی مرجع: {dossier.administrationFa}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                  {dossier.sources
                    .filter((s) => isSafeClinicalEvidenceUrl(s.url))
                    .map((s, idx) => (
                      <a
                        key={idx}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--mano-border)] px-2 py-1 font-semibold text-[var(--mano-primary)] hover:border-[var(--mano-primary)]"
                      >
                        <span>{s.authority}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* Unresolved Verification Disclosure */}
      <section
        data-testid="med-pharmacist-verification-note"
        className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3.5 text-xs leading-6 text-[var(--mano-muted)]"
      >
        <span className="font-bold text-[var(--mano-ink)]">وضعیت ممیزی تصویر و برچسب: </span>
        {bundle.unresolvedVerificationNoteFa}
      </section>

      <MedicationVerificationAuditCard compact />
    </div>
  );
};
