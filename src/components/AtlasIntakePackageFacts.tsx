import { getCatalogReferenceProfile, isPharmacistOnlyStorage } from '../domain/catalogReferenceProfiles.ts';
import { AtlasDisclosure } from './AtlasDisclosure.tsx';
import facts from '../data/catalog-review/owner-intake-label-facts.json';
import { atlasOwnerPackageEntry } from '../domain/atlasOwnerPackageIntake.ts';

type Facts = (typeof facts.items)[number];
const rows: ReadonlyMap<string, Facts> = new Map(
  facts.schemaVersion === 1 && facts.scope === 'label_facts_only_not_clinical_approval'
    ? facts.items.map(item => [item.key, item])
    : [],
);
export function AtlasIntakePackageFacts({ productKey }: { productKey: string }) {
  const product = atlasOwnerPackageEntry(productKey);
  if (!product) return null;
  const row = rows.get(productKey);
  const scope = row?.labelScopeFa;
  const warnings = row?.visibleWarningsFa ?? [];
  const nutrients = row?.compositionFa?.length ? row.compositionFa : product.ingredients ? [product.ingredients] : [];
  return <section className="min-w-0 space-y-3 rounded-xl border border-[var(--mano-border)] p-3" aria-labelledby="atlas-intake-facts-heading" data-testid="atlas-intake-facts">
    <h2 id="atlas-intake-facts-heading" className="font-bold">مشخصات و برچسب همین بسته</h2>
    {scope && <p className="text-xs leading-6">{scope}</p>}
    {warnings.length>0&&<div className="rounded-lg border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]" aria-label="نکات مهم روی برچسب">
      <ul className="list-disc space-y-1 ps-5 text-sm font-semibold leading-7">{warnings.map(warning=><li key={warning}>{warning}</li>)}</ul>
    </div>}
    <AtlasDisclosure title="ترکیبات و حساسیت‌ها" tone="composition">
      {row?.compositionBasisFa && <p className="pb-2 text-xs leading-6">{row.compositionBasisFa}</p>}
      {nutrients.length?<ul className="list-disc pb-2 ps-5 text-sm leading-7">{nutrients.map(item=><li key={item}><bdi>{item}</bdi></li>)}</ul>:<p className="pb-3 text-sm">ترکیبات این بسته هنوز از منبع قابل‌اتکا تأیید نشده است.</p>}
      {row?.allergensFa && <p className="pb-3 text-sm leading-7">{row.allergensFa}</p>}
    </AtlasDisclosure>
    <AtlasDisclosure title="روش استفاده و نگهداری" tone="guidance">
      {row?.labelPopulationFa && <p className="pb-2 text-sm leading-7">{row.labelPopulationFa}</p>}
      {row?.handlingFa && <p className="pb-2 text-sm leading-7">{row.handlingFa}</p>}
      <p className="pb-2 text-sm leading-7">{isPharmacistOnlyStorage(productKey) ? 'برای شرایط اختصاصی نگهداری با داروساز مشورت کنید.' : row?.storageFa ?? (
        getCatalogReferenceProfile(productKey)
          ? 'شرایط نگهداری و نکات پس از بازکردن را در بخش «شرایط نگهداری» همین صفحه ببینید.'
          : 'نگهداری پیش و پس از بازکردن برای همین بسته هنوز تأیید نشده است.'
      )}</p>
      <p className="pb-3 text-xs leading-6">این صفحه برنامهٔ مصرف یا محاسبهٔ دوز ارائه نمی‌کند.</p>
    </AtlasDisclosure>
    <AtlasDisclosure title="چطور مطمئن شوم همین محصول است؟" tone="identity">
      <p className="pb-2 text-sm leading-7">{row?.distinctionFa ?? 'نام کامل، شکل و اندازهٔ بسته را با محصول در دستتان تطبیق دهید. نام مشابه نشانهٔ ترکیب یا غلظت یکسان نیست.'}</p>
      {row?.reviewHoldFa && <p className="pb-2 text-xs leading-6">{row.reviewHoldFa}</p>}
      {row?.sourceUrl && <a className="inline-flex min-h-[44px] items-center underline" href={row.sourceUrl} target="_blank" rel="noopener noreferrer">منبع اطلاعات برچسب</a>}
      {row?.secondarySourceUrl && <a className="block min-h-[44px] py-2 underline" href={row.secondarySourceUrl} target="_blank" rel="noopener noreferrer">دفترچهٔ ایمنی سازنده</a>}
    </AtlasDisclosure>
  </section>;
}

