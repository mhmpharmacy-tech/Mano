import { useState } from 'react';
import {
  PHARMACOTHERAPY_UNKNOWN_FA,
  buildClinicalSignOffAuditText,
  buildPharmacotherapyReviewSheetText,
  computePharmacotherapyEntryFingerprint,
  evaluatePharmacotherapyRegimenAlerts,
  getMedscapeReferenceUrl,
  isClinicalSignOffCurrent,
  pharmacotherapyKbData,
  searchPharmacotherapyKb,
  type ClinicalSignOffDecision,
  type ClinicalSignOffRecord,
} from '../domain/pharmacotherapyKb.ts';
import { openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { currentTimeFa } from '../domain/treatmentPlan.ts';
import { useOptionalMano } from '../state/ManoStore.tsx';

export function PharmacotherapyKbDesk() {
  const mano = useOptionalMano();
  const data = pharmacotherapyKbData();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [regimenIds, setRegimenIds] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [localSignOffs, setLocalSignOffs] = useState<ClinicalSignOffRecord[]>([]);

  const [reviewerNameFa, setReviewerNameFa] = useState('');
  const [reviewerRoleFa, setReviewerRoleFa] = useState('داروساز بالینی اطفال');
  const [reviewerLicenseId, setReviewerLicenseId] = useState('');
  const [decision, setDecision] = useState<ClinicalSignOffDecision>('APPROVED_BY_CLINICIAN');
  const [reviewNoteFa, setReviewNoteFa] = useState('');

  const signOffList = mano ? mano.clinicalSignOffs : localSignOffs;

  const filtered = data ? searchPharmacotherapyKb(query, data) : [];
  const active = filtered.find((e) => e.id === selectedId) ?? (selectedId ? data?.entries.find((e) => e.id === selectedId) : undefined);
  const reviewSheet = active ? buildPharmacotherapyReviewSheetText(active.id, data) : null;
  const regimenCheck = evaluatePharmacotherapyRegimenAlerts(regimenIds);
  const activeFingerprint = active ? computePharmacotherapyEntryFingerprint(active) : '';
  const activeSignOff = active ? signOffList.find((r) => r.drugId === active.id) : undefined;
  const activeSignOffIsCurrent = Boolean(
    active && data && activeSignOff && isClinicalSignOffCurrent(activeSignOff, active, data.revision),
  );

  const toggleRegimenId = (id: string) => {
    setRegimenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleSaveSignOff = (signedAt: Date) => {
    if (!data || !active || reviewerNameFa.trim().length < 3) return;
    const record: ClinicalSignOffRecord = {
      id: `signoff_${active.id}_${signedAt.getTime()}`,
      drugId: active.id,
      kbRevision: data.revision,
      contentFingerprint: activeFingerprint,
      reviewerNameFa: reviewerNameFa.trim(),
      reviewerRoleFa: reviewerRoleFa.trim() || 'داروساز بالینی',
      reviewerLicenseId: reviewerLicenseId.trim(),
      decision,
      reviewNoteFa: reviewNoteFa.trim(),
      signedAtIso: signedAt.toISOString(),
      signedAtLabelFa: `امروز ${currentTimeFa()}`,
    };
    if (mano) {
      mano.saveClinicalSignOff(record);
    } else {
      setLocalSignOffs((prev) => [record, ...prev.filter((r) => r.drugId !== record.drugId)]);
    }
    setNotice(`امضای ممیزی نسخه برای ${active.genericNameFa} ثبت شد (بدون انتشار خودکار به خانواده).`);
  };

  const currentSignedCount = data
    ? data.entries.filter((entry) => {
        const rec = signOffList.find((r) => r.drugId === entry.id);
        return Boolean(rec && isClinicalSignOffCurrent(rec, entry, data.revision));
      }).length
    : 0;

  return (
    <section
      data-testid="pharmacotherapy-kb-desk"
      aria-labelledby="pharmacotherapy-kb-heading"
      className="space-y-3 border-t border-[var(--mano-border)] py-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="pharmacotherapy-kb-heading" className="font-display-fa text-base font-extrabold">
          بانک علمی فارماکوتراپی اطفال (۳۰ داروی اولویت‌دار)
        </h3>
        <span className="text-xs font-bold text-[var(--mano-gold)]">
          NEEDS_CLINICAL_REVIEW
        </span>
      </div>

      {!data ? (
        <p role="alert" className="text-sm">
          رجیستر فارماکوتراپی اطفال قابل اعتبارسنجی نیست؛ نمایش متوقف است.
        </p>
      ) : (
        <>
          <p className="text-xs leading-6">
            نسخه <span dir="ltr">{data.revision}</span> · {data.entries.length} داروی اولویت‌دار اطفال · امضای ممیزی معتبر: {currentSignedCount} · صرفاً میز بازبینی داروساز (انتشار مستقیم به خانواده مسدود است).
          </p>

          <div
            data-testid="pharmacotherapy-regimen-guard"
            className="space-y-2 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface-soft)] p-3 text-xs leading-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[var(--mano-primary)]">
                بررسی هم‌پوشانی و تداخل‌های پرخطر نسخه (مخصوص داروساز — {regimenIds.length} دارو انتخاب‌شده)
              </strong>
              {regimenIds.length > 0 && (
                <button
                  type="button"
                  data-testid="pharmacotherapy-regimen-clear"
                  onClick={() => setRegimenIds([])}
                  className="min-h-[40px] rounded-lg border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] px-2.5 text-[11px] font-bold"
                >
                  پاک‌کردن انتخاب‌ها
                </button>
              )}
            </div>

            {regimenIds.length === 0 ? (
              <p className="text-[var(--mano-muted)]">
                با دکمه «+ رژیم نسخه» روی هر دارو، اقلام هم‌زمان کودک را برای غربالگری قطعی هم‌پوشانی و تداخل‌های پرخطر انتخاب کنید.
              </p>
            ) : regimenCheck.alerts.length === 0 ? (
              <p role="status" className="rounded-lg bg-[var(--mano-surface)] p-2 text-[var(--mano-success-ink)]">
                در قواعد محدود این غربالگر برای ترکیب فعلی هشدار پرخطر ثبت نشد؛ بررسی کامل نسخه همچنان بر عهده داروساز است.
              </p>
            ) : (
              <ul className="space-y-2" role="alert">
                {regimenCheck.alerts.map((alert) => (
                  <li
                    key={alert.code}
                    data-testid={`regimen-alert-${alert.code}`}
                    className={`rounded-lg border p-2.5 ${
                      alert.severity === 'HIGH'
                        ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
                        : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <span>{alert.titleFa}</span>
                      <span className="text-[11px]">{alert.severity === 'HIGH' ? 'هشدار بالا' : 'احتیاط بالینی'}</span>
                    </div>
                    <p className="mt-1">{alert.detailFa}</p>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-[11px] text-[var(--mano-muted)]">{regimenCheck.disclaimerFa}</p>
          </div>

          <label className="block text-xs font-bold">
            جست‌وجوی نام ژنریک (فارسی یا انگلیسی)
            <input
              data-testid="pharmacotherapy-kb-search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNotice('');
              }}
              maxLength={80}
              placeholder="مثلاً: Amoxicillin، سفالکسین، مونته لوکاست، بودزوناید، ORS..."
              className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 text-sm dark:bg-[var(--mano-surface-soft)]"
            />
          </label>

          {filtered.length === 0 ? (
            <p role="status" className="rounded-xl bg-[var(--mano-surface-soft)] p-3 text-xs leading-6">
              {PHARMACOTHERAPY_UNKNOWN_FA}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filtered.map((entry) => {
                const isSelected = active?.id === entry.id;
                const inRegimen = regimenIds.includes(entry.id);
                const rec = signOffList.find((r) => r.drugId === entry.id);
                const isSigned = Boolean(rec && isClinicalSignOffCurrent(rec, entry, data.revision));
                return (
                  <div
                    key={entry.id}
                    className={`flex items-stretch gap-1.5 rounded-xl border p-1.5 transition ${
                      isSelected
                        ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface)]'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`pharmacotherapy-drug-${entry.id}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedId(isSelected ? '' : entry.id);
                        setNotice('');
                      }}
                      className="min-h-[48px] flex-1 rounded-lg px-2 py-1.5 text-start text-xs"
                    >
                      <div className="font-bold">
                        {entry.genericNameFa} {isSigned ? '✓' : ''}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--mano-muted)]" dir="ltr">
                        {entry.genericName}
                      </div>
                    </button>
                    <button
                      type="button"
                      data-testid={`regimen-toggle-${entry.id}`}
                      aria-pressed={inRegimen}
                      onClick={() => toggleRegimenId(entry.id)}
                      className={`min-h-[48px] shrink-0 rounded-lg border px-2.5 text-[11px] font-bold transition ${
                        inRegimen
                          ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                          : 'border-[var(--mano-primary-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-primary)]'
                      }`}
                    >
                      {inRegimen ? 'در نسخه ✓' : '+ رژیم نسخه'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {active && (
            <div
              data-testid="pharmacotherapy-drug-detail"
              className="space-y-2.5 rounded-xl bg-[var(--mano-surface-soft)] p-3.5 text-xs leading-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--mano-primary-border)] pb-2">
                <h4 className="font-bold">
                  {active.genericNameFa} (<span dir="ltr">{active.genericName}</span>)
                </h4>
                <span className="rounded-md bg-[var(--mano-gold-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--mano-gold-ink)]">
                  {active.clinicalReviewStatus}
                </span>
              </div>
              <p className="text-[11px] text-[var(--mano-muted)]">
                <strong>اثرانگشت قفل نسخه (SHA-256):</strong>{' '}
                <span dir="ltr" className="font-mono">
                  {activeFingerprint.slice(0, 24)}...
                </span>
              </p>
              <p><strong>زمینه بازار ایران:</strong> {active.brandNameContextFa}</p>
              <p><strong>دسته دارویی:</strong> <span dir="ltr">{active.pharmacologicClass}</span></p>
              <p><strong>مکانیسم اثر:</strong> {active.mechanismOfAction}</p>
              <p><strong>اندیکاسیون:</strong> {active.indication}</p>
              <p><strong>دوزینگ اطفال:</strong> {active.pediatricDosing}</p>
              <p><strong>دوز بر مبنای وزن:</strong> {active.weightBasedDosing}</p>
              <p><strong>سقف تک‌دوز / روزانه:</strong> {active.maximumSingleDose} — {active.maximumDailyDose}</p>
              <p><strong>فاصله و طول دوره:</strong> {active.frequency} · {active.duration}</p>
              <p><strong>حداقل سن:</strong> {active.minimumAge}</p>
              <p><strong>موارد منع مصرف:</strong> {active.contraindications}</p>
              <p><strong>احتیاط‌ها:</strong> {active.precautions}</p>
              <p><strong>تعدیل کلیوی / کبدی:</strong> {active.renalAdjustment} | {active.hepaticAdjustment}</p>
              <p><strong>تداخلات دارویی:</strong> {active.drugInteractions}</p>
              <p><strong>عوارض جانبی:</strong> {active.adverseEffects}</p>
              <p><strong>پایش بالینی:</strong> {active.monitoring}</p>
              <p><strong>نحوه مصرف و نگهداری:</strong> {active.administration} | {active.storage}</p>
              <p><strong>مشاوره داروساز:</strong> {active.counseling}</p>
              <p><strong>وضعیت Off-label:</strong> {active.offLabelStatus}</p>
              <p>
                <strong>منبع بازبینی‌شده:</strong>{' '}
                <a
                  href={active.evidenceSource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                  dir="ltr"
                >
                  {active.evidenceSource.publisher}
                </a>{' '}
                — <span dir="ltr">{active.evidenceSource.section}</span> ({active.evidenceSource.retrievedOn})
              </p>
              {(() => {
                const medscapeUrl = getMedscapeReferenceUrl(active.id);
                return medscapeUrl ? (
                  <p>
                    <strong>مرجع تکمیلی دوزینگ (Medscape):</strong>{' '}
                    <a
                      href={medscapeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`medscape-ref-${active.id}`}
                      className="underline"
                      dir="ltr"
                    >
                      {medscapeUrl}
                    </a>
                  </p>
                ) : null;
              })()}

              {/* Clinical Review Sign-Off Ledger (P3) */}
              <div
                data-testid={`pharmacotherapy-signoff-panel-${active.id}`}
                className="space-y-2.5 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[var(--mano-primary)]">
                    دفتر امضای بازبینی بالینی و قفل نسخه (P3)
                  </strong>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      activeSignOffIsCurrent
                        ? 'bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                        : 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                    }`}
                  >
                    {!activeSignOff
                      ? 'بدون امضا — NEEDS_CLINICAL_REVIEW'
                      : activeSignOffIsCurrent
                        ? `امضای معتبر توسط ${activeSignOff.reviewerNameFa}`
                        : 'امضای قبلی منقضی — محتوا تغییر کرده'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    data-testid={`signoff-reviewer-name-${active.id}`}
                    value={reviewerNameFa}
                    onChange={(e) => setReviewerNameFa(e.target.value.slice(0, 80))}
                    placeholder="نام و نام خانوادگی بازبین *"
                    className="min-h-[44px] rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={reviewerRoleFa}
                    onChange={(e) => setReviewerRoleFa(e.target.value.slice(0, 60))}
                    placeholder="سمت (مثلاً داروساز بالینی اطفال)"
                    className="min-h-[44px] rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={reviewerLicenseId}
                    onChange={(e) => setReviewerLicenseId(e.target.value.slice(0, 32))}
                    placeholder="شماره نظام (اختیاری)"
                    className="min-h-[44px] rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-2.5 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('APPROVED_BY_CLINICIAN')}
                    className={`min-h-[44px] rounded-lg border px-3 text-[11px] font-bold ${
                      decision === 'APPROVED_BY_CLINICIAN'
                        ? 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)]'
                    }`}
                  >
                    تأیید علمی همین نسخه
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('CHANGES_REQUESTED')}
                    className={`min-h-[44px] rounded-lg border px-3 text-[11px] font-bold ${
                      decision === 'CHANGES_REQUESTED'
                        ? 'border-[var(--mano-gold)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)]'
                    }`}
                  >
                    نیازمند اصلاح
                  </button>
                </div>

                <input
                  type="text"
                  value={reviewNoteFa}
                  onChange={(e) => setReviewNoteFa(e.target.value.slice(0, 240))}
                  placeholder="یادداشت بازبینی بالینی (اختیاری)"
                  className="min-h-[44px] w-full rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-2.5 text-xs"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid={`signoff-submit-btn-${active.id}`}
                    disabled={reviewerNameFa.trim().length < 3}
                    onClick={() => handleSaveSignOff(new Date())}
                    className="min-h-[44px] rounded-lg bg-[var(--mano-primary)] px-3.5 text-xs font-bold text-[var(--mano-on-primary)] disabled:opacity-50"
                  >
                    ثبت امضای ممیزی نسخه (SHA-256)
                  </button>
                  {activeSignOff ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const audit = buildClinicalSignOffAuditText(active, activeSignOff, data.revision);
                          try {
                            await navigator.clipboard.writeText(audit);
                            setNotice('برگه ممیزی امضا کپی شد.');
                          } catch {
                            setNotice('امکان کپی خودکار در این مرورگر فعال نبود.');
                          }
                        }}
                        className="min-h-[44px] rounded-lg border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3 text-xs font-bold dark:bg-[var(--mano-surface-soft)]"
                      >
                        کپی برگه ممیزی امضا
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const audit = buildClinicalSignOffAuditText(active, activeSignOff, data.revision);
                          openSafePrintableClinicalSheet({
                            titleFa: `برگه ممیزی امضای بالینی — ${active.genericNameFa}`,
                            subtitleFa: `نسخه ${activeSignOff.kbRevision}`,
                            badgeFa: activeSignOff.decision,
                            generatedAtFa: activeSignOff.signedAtLabelFa,
                            sections: [
                              {
                                headingFa: 'سند قفل نسخه و ممیزی بالینی',
                                linesFa: audit.split('\n'),
                              },
                            ],
                            disclaimerFa: 'سند داخلی ممیزی بالینی مانو کید — بدون انتشار خودکار به خانواده.',
                          });
                        }}
                        className="min-h-[44px] rounded-lg border border-[var(--mano-info)] bg-[var(--mano-info-soft)] px-3 text-xs font-bold text-[var(--mano-info-ink)]"
                      >
                        چاپ / PDF ممیزی
                      </button>
                    </>
                  ) : null}
                </div>
                <p className="text-[11px] text-[var(--mano-muted)]">
                  تذکر حاکمیتی: ثبت امضا صرفاً برای مستندسازی و ممیزی نسخه است و تا تأیید رسمی انتشار، محتوا را به‌طور خودکار در بخش خانواده منتشر نمی‌کند.
                </p>
              </div>

              <button
                type="button"
                className="min-h-[44px] rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 font-bold"
                onClick={async () => {
                  if (!reviewSheet) return;
                  try {
                    await navigator.clipboard.writeText(reviewSheet);
                    setNotice('برگه بازبینی داروساز کپی شد (فاقد امضا و غیرمجاز برای انتشار مستقیم).');
                  } catch {
                    setNotice('کپی خودکار ممکن نیست؛ متن را دستی انتخاب کنید.');
                  }
                }}
              >
                کپی برگه بازبینی داروساز
              </button>
              {notice && <p role="status">{notice}</p>}
            </div>
          )}

          <ul className="list-disc space-y-1 pr-4 text-xs leading-6">
            {data.limitationsFa.map((lim) => (
              <li key={lim}>{lim}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
