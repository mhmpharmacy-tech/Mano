import { useState } from 'react';
import {
  PHARMACOTHERAPY_UNKNOWN_FA,
  buildClinicalSignOffAuditText,
  buildPharmacotherapyReviewSheetText,
  computePharmacotherapyEntryFingerprint,
  evaluatePharmacotherapyRegimenAlerts,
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

  const handleSaveSignOff = () => {
    if (!data || !active || reviewerNameFa.trim().length < 3) return;
    const record: ClinicalSignOffRecord = {
      id: `signoff_${active.id}_${Date.now()}`,
      drugId: active.id,
      kbRevision: data.revision,
      contentFingerprint: activeFingerprint,
      reviewerNameFa: reviewerNameFa.trim(),
      reviewerRoleFa: reviewerRoleFa.trim() || 'داروساز بالینی',
      reviewerLicenseId: reviewerLicenseId.trim(),
      decision,
      reviewNoteFa: reviewNoteFa.trim(),
      signedAtIso: new Date().toISOString(),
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
      className="space-y-3 border-t border-[#E5E0D5] py-4 dark:border-[#264148]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="pharmacotherapy-kb-heading" className="font-display-fa text-base font-extrabold">
          بانک علمی فارماکوتراپی اطفال (۳۰ داروی اولویت‌دار)
        </h3>
        <span className="text-xs font-bold text-[#9A4E1C] dark:text-[#F6B78B]">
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
            className="space-y-2 rounded-xl border border-[#D8E5E2] bg-[#F6FAF9] p-3 text-xs leading-6 dark:border-[#264148] dark:bg-[#15282D]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[#0F5C58] dark:text-[#86E2D5]">
                بررسی هم‌پوشانی و تداخل‌های پرخطر نسخه (مخصوص داروساز — {regimenIds.length} دارو انتخاب‌شده)
              </strong>
              {regimenIds.length > 0 && (
                <button
                  type="button"
                  data-testid="pharmacotherapy-regimen-clear"
                  onClick={() => setRegimenIds([])}
                  className="min-h-[40px] rounded-lg border border-[#D8E5E2] bg-white px-2.5 text-[11px] font-bold dark:border-[#264148] dark:bg-[#122226]"
                >
                  پاک‌کردن انتخاب‌ها
                </button>
              )}
            </div>

            {regimenIds.length === 0 ? (
              <p className="text-[#476260] dark:text-[#A4BEB9]">
                با دکمه «+ رژیم نسخه» روی هر دارو، اقلام هم‌زمان کودک را برای غربالگری قطعی هم‌پوشانی و تداخل‌های پرخطر انتخاب کنید.
              </p>
            ) : regimenCheck.alerts.length === 0 ? (
              <p role="status" className="rounded-lg bg-white p-2 text-[#1F513B] dark:bg-[#122226] dark:text-[#A3E4C2]">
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
                        ? 'border-[#D1493B] bg-[#FFF2F0] text-[#7A1F17] dark:border-[#E57373] dark:bg-[#3A1B19] dark:text-[#FFD6D2]'
                        : 'border-[#C97A2B] bg-[#FFF8EC] text-[#7A4412] dark:border-[#E6A756] dark:bg-[#332514] dark:text-[#FCE2B8]'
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

            <p className="text-[11px] text-[#5B6F6C] dark:text-[#98B2AD]">{regimenCheck.disclaimerFa}</p>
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
              className="mt-1 min-h-[48px] w-full rounded-xl border border-[#E5E0D5] bg-white p-2 text-sm dark:border-[#264148] dark:bg-[#192F34]"
            />
          </label>

          {filtered.length === 0 ? (
            <p role="status" className="rounded-xl bg-[#F1F7F5] p-3 text-xs leading-6 dark:bg-[#192F34]">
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
                        ? 'border-[#0F5C58] bg-[#E8F4F2] dark:border-[#4FD1C5] dark:bg-[#193B3E]'
                        : 'border-[#E5E0D5] bg-white dark:border-[#264148] dark:bg-[#122226]'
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
                      <div className="mt-0.5 text-[11px] text-[#476260] dark:text-[#A4BEB9]" dir="ltr">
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
                          ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#4FD1C5] dark:bg-[#4FD1C5] dark:text-[#0F2427]'
                          : 'border-[#D8E5E2] bg-[#F7FAF9] text-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A8DDD5]'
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
              className="space-y-2.5 rounded-xl bg-[#F1F7F5] p-3.5 text-xs leading-6 dark:bg-[#192F34]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E5E2] pb-2 dark:border-[#264148]">
                <h4 className="font-bold">
                  {active.genericNameFa} (<span dir="ltr">{active.genericName}</span>)
                </h4>
                <span className="rounded-md bg-[#FFF3E6] px-2 py-0.5 text-[11px] font-bold text-[#9A4E1C] dark:bg-[#3B2618] dark:text-[#F6B78B]">
                  {active.clinicalReviewStatus}
                </span>
              </div>
              <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">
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

              {/* Clinical Review Sign-Off Ledger (P3) */}
              <div
                data-testid={`pharmacotherapy-signoff-panel-${active.id}`}
                className="space-y-2.5 rounded-xl border border-[#C8DED9] bg-white p-3 dark:border-[#2A494F] dark:bg-[#122226]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[#0F5C58] dark:text-[#66DFD1]">
                    دفتر امضای بازبینی بالینی و قفل نسخه (P3)
                  </strong>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      activeSignOffIsCurrent
                        ? 'bg-[#E7F3E8] text-[#266B45] dark:bg-[#173224] dark:text-[#7ED4A3]'
                        : 'bg-[#FBF1DC] text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]'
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
                    className="min-h-[44px] rounded-lg border border-[#E5E0D5] bg-[#F1F7F5] px-2.5 text-xs dark:border-[#264148] dark:bg-[#192F34]"
                  />
                  <input
                    type="text"
                    value={reviewerRoleFa}
                    onChange={(e) => setReviewerRoleFa(e.target.value.slice(0, 60))}
                    placeholder="سمت (مثلاً داروساز بالینی اطفال)"
                    className="min-h-[44px] rounded-lg border border-[#E5E0D5] bg-[#F1F7F5] px-2.5 text-xs dark:border-[#264148] dark:bg-[#192F34]"
                  />
                  <input
                    type="text"
                    value={reviewerLicenseId}
                    onChange={(e) => setReviewerLicenseId(e.target.value.slice(0, 32))}
                    placeholder="شماره نظام (اختیاری)"
                    className="min-h-[44px] rounded-lg border border-[#E5E0D5] bg-[#F1F7F5] px-2.5 text-xs dark:border-[#264148] dark:bg-[#192F34]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('APPROVED_BY_CLINICIAN')}
                    className={`min-h-[44px] rounded-lg border px-3 text-[11px] font-bold ${
                      decision === 'APPROVED_BY_CLINICIAN'
                        ? 'border-[#266B45] bg-[#E7F3E8] text-[#266B45] dark:border-[#7ED4A3] dark:bg-[#173224] dark:text-[#7ED4A3]'
                        : 'border-[#E5E0D5] bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]'
                    }`}
                  >
                    تأیید علمی همین نسخه
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('CHANGES_REQUESTED')}
                    className={`min-h-[44px] rounded-lg border px-3 text-[11px] font-bold ${
                      decision === 'CHANGES_REQUESTED'
                        ? 'border-[#9A4E1C] bg-[#FBF1DC] text-[#74450A] dark:border-[#F0C674] dark:bg-[#332714] dark:text-[#F0C674]'
                        : 'border-[#E5E0D5] bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]'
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
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E0D5] bg-[#F1F7F5] px-2.5 text-xs dark:border-[#264148] dark:bg-[#192F34]"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid={`signoff-submit-btn-${active.id}`}
                    disabled={reviewerNameFa.trim().length < 3}
                    onClick={handleSaveSignOff}
                    className="min-h-[44px] rounded-lg bg-[#0F5C58] px-3.5 text-xs font-bold text-white disabled:opacity-50 dark:bg-[#66DFD1] dark:text-[#0B1618]"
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
                        className="min-h-[44px] rounded-lg border border-[#E5E0D5] bg-[#FBF9F4] px-3 text-xs font-bold dark:border-[#264148] dark:bg-[#192F34]"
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
                        className="min-h-[44px] rounded-lg border border-[#165E7D] bg-[#E1F1F7] px-3 text-xs font-bold text-[#124C66] dark:border-[#75C9EE] dark:bg-[#142E3D] dark:text-[#D8F1FC]"
                      >
                        چاپ / PDF ممیزی
                      </button>
                    </>
                  ) : null}
                </div>
                <p className="text-[11px] text-[#5B6F6C] dark:text-[#98B2AD]">
                  تذکر حاکمیتی: ثبت امضا صرفاً برای مستندسازی و ممیزی نسخه است و تا تأیید رسمی انتشار، محتوا را به‌طور خودکار در بخش خانواده منتشر نمی‌کند.
                </p>
              </div>

              <button
                type="button"
                className="min-h-[44px] rounded-lg border border-[#E5E0D5] bg-white px-3 font-bold dark:border-[#264148] dark:bg-[#122226]"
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
