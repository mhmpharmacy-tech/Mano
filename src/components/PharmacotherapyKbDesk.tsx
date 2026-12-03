import { useState } from 'react';
import {
  PHARMACOTHERAPY_UNKNOWN_FA,
  buildPharmacotherapyReviewSheetText,
  pharmacotherapyKbData,
  searchPharmacotherapyKb,
} from '../domain/pharmacotherapyKb.ts';

export function PharmacotherapyKbDesk() {
  const data = pharmacotherapyKbData();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = data ? searchPharmacotherapyKb(query, data) : [];
  const active = filtered.find((e) => e.id === selectedId) ?? (selectedId ? data?.entries.find((e) => e.id === selectedId) : undefined);
  const reviewSheet = active ? buildPharmacotherapyReviewSheetText(active.id, data) : null;

  return (
    <section
      data-testid="pharmacotherapy-kb-desk"
      aria-labelledby="pharmacotherapy-kb-heading"
      className="space-y-3 border-t border-[#E5E0D5] py-4 dark:border-[#264148]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="pharmacotherapy-kb-heading" className="font-display-fa text-base font-extrabold">
          بانک علمی فارماکوتراپی اطفال (۱۲ داروی اولویت‌دار)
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
            نسخه <span dir="ltr">{data.revision}</span> · {data.entries.length} داروی اولویت‌دار اطفال · صرفاً میز بازبینی داروساز (انتشار مستقیم به خانواده مسدود است).
          </p>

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
              placeholder="مثلاً: Acetaminophen، دی‌سیکلومین، اندانسترون..."
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white p-2 text-sm dark:border-[#264148] dark:bg-[#192F34]"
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
                return (
                  <button
                    key={entry.id}
                    type="button"
                    data-testid={`pharmacotherapy-drug-${entry.id}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedId(isSelected ? '' : entry.id);
                      setNotice('');
                    }}
                    className={`min-h-[48px] rounded-xl border px-3 py-2 text-start text-xs transition ${
                      isSelected
                        ? 'border-[#0F5C58] bg-[#E8F4F2] font-bold dark:border-[#4FD1C5] dark:bg-[#193B3E]'
                        : 'border-[#E5E0D5] bg-white hover:bg-[#FBF9F4] dark:border-[#264148] dark:bg-[#122226]'
                    }`}
                  >
                    <div className="font-bold">{entry.genericNameFa}</div>
                    <div className="mt-0.5 text-[11px] text-[#476260] dark:text-[#A4BEB9]" dir="ltr">
                      {entry.genericName}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {active && (
            <div
              data-testid="pharmacotherapy-drug-detail"
              className="space-y-2 rounded-xl bg-[#F1F7F5] p-3 text-xs leading-6 dark:bg-[#192F34]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E5E2] pb-2 dark:border-[#264148]">
                <h4 className="font-bold">
                  {active.genericNameFa} (<span dir="ltr">{active.genericName}</span>)
                </h4>
                <span className="rounded-md bg-[#FFF3E6] px-2 py-0.5 text-[11px] font-bold text-[#9A4E1C] dark:bg-[#3B2618] dark:text-[#F6B78B]">
                  {active.clinicalReviewStatus}
                </span>
              </div>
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
