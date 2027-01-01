import { getCatalogReferenceProfile, isPharmacistOnlyStorage, atlasAfterOpeningDisplayNoteFa, atlasTimingDisplayNoteFa } from '../domain/catalogReferenceProfiles.ts';

const missing = 'اطلاعات اختصاصی تأیید نشده؛ بروشور همین بسته را بررسی کنید.';

/** Catalog guidance is educational and may describe a category rather than this package. */
export function familyGuidanceRows(key: string) {
  const profile = getCatalogReferenceProfile(key);
  if (!profile) return [];
  const restricted = isPharmacistOnlyStorage(key) || profile.foreignLabelOnly;
  const opening = restricted ? null : atlasAfterOpeningDisplayNoteFa(profile.afterOpeningNoteFa);
  return [
    ['کاربرد', profile.indicationSummaryFa],
    ['رده سنی', profile.ageGroupFa],
    ['روش مصرف', profile.administrationFa],
    ['ارتباط با غذا', atlasTimingDisplayNoteFa(profile.timingNoteFa)],
    ['هشدارهای مصرف', profile.warningsFa],
    ['تداخل‌ها', profile.interactionsFa],
    ...(profile.g6pdRiskFa ? [['ملاحظات فاویسم', profile.g6pdRiskFa]] : []),
    ['نگهداری', restricted ? null : profile.packageStorageFa || profile.storageFa],
    ['پس از بازکردن یا آماده‌سازی', opening],
  ].map(([label, value]) => ({ label: label!, value: value && value !== 'نامشخص' ? value : missing }));
}

export function FamilyProductFacts({ productKey }: { productKey: string }) {
  const rows = familyGuidanceRows(productKey);
  return <section className="space-y-3" aria-label="راهنمای مصرف و نگهداری">
    <h2 className="font-display-fa text-lg font-extrabold">راهنمای مصرف و نگهداری</h2>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">اطلاعات آموزشی کاتالوگ را با برچسب همین بسته و دستور داروساز تطبیق دهید.</p>
    {rows.length ? <dl className="grid gap-2 sm:grid-cols-2">
      {rows.map(row => <div key={row.label} className="rounded-xl border border-[var(--mano-border)] p-3">
        <dt className="text-sm font-bold text-[var(--mano-primary)]">{row.label}</dt>
        <dd className="mt-1 text-sm leading-7">{row.value}</dd>
      </div>)}
    </dl> : <p className="rounded-xl border border-[var(--mano-border)] p-3 text-sm">{missing}</p>}
  </section>;
}
