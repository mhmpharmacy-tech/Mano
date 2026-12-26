import React from 'react';
import { BrandSourceBadge, BrandSourceVerificationStatus } from './BrandSourceBadge';

export type ComparisonUnit = 'mg_per_1ml' | 'mg_per_5ml' | 'iu_per_drop' | 'iu_per_5ml' | 'percent_topical';

export interface NormalizedCompareItem {
  id: string;
  nameFa: string;
  origin: 'iranian' | 'imported';
  activeGroupKey: string;
  elementalValue: number | null;
  unit: ComparisonUnit;
  saltOrFormFa: string;
  ageRangeFa: string;
  sugarOrAllergenFlagFa?: string;
  tolerabilityAndStainFa: string;
  openedBudFa: string;
  priceTierFa?: 'اقتصادی' | 'متوسط' | 'گران‌تر';
  sourceStatus: BrandSourceVerificationStatus;
  sourceUrl?: string;
}

const UNIT_LABELS: Record<ComparisonUnit, string> = {
  mg_per_1ml: 'mg / 1 mL',
  mg_per_5ml: 'mg / 5 mL',
  iu_per_drop: 'IU / قطره',
  iu_per_5ml: 'IU / 5 mL',
  percent_topical: '٪ موضعی',
};

export const ProductCompareTable: React.FC<{
  titleFa: string;
  items: readonly NormalizedCompareItem[];
}> = ({ titleFa, items }) => {
  const units = Array.from(new Set(items.map((i) => i.unit)));
  const hasUnitMismatch = units.length > 1;
  const hasZeroActiveItem = items.some((i) => i.elementalValue === 0 || i.elementalValue === null);

  return (
    <section dir="rtl" className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{titleFa}</h3>
        <span className="text-[11px] text-slate-600">مقایسه بی‌طرفانه بر پایه واحد هم‌ارز</span>
      </div>

      {hasUnitMismatch && (
        <p className="text-xs rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-900">
          توجه: واحد اندازه‌گیری در برخی سطرها یکسان نیست؛ اعداد را پیش از مقایسه با واحد کنار هر مقدار تطبیق دهید.
        </p>
      )}
      {hasZeroActiveItem && (
        <p className="text-xs rounded-lg border border-sky-200 bg-sky-50 p-2 text-sky-900">
          برخی اقلام این جدول فاقد ماده مؤثره هدف هستند (مثلاً مولتی‌ویتامین بدون آهن) و نباید به‌عنوان جایگزین مستقیم رتبه‌بندی شوند.
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-right text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <th className="p-2 font-semibold">فرآورده / مبدأ</th>
              <th className="p-2 font-semibold">مقدار المنتال و واحد</th>
              <th className="p-2 font-semibold">نوع نمک / فرم</th>
              <th className="p-2 font-semibold">تحمل گوارشی / لکه دندان</th>
              <th className="p-2 font-semibold">نگهداری پس از باز شدن</th>
              <th className="p-2 font-semibold">وضعیت منبع</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                <td className="p-2">
                  <div className="font-semibold text-slate-900">{item.nameFa}</div>
                  <div className="text-[11px] text-slate-600">
                    {item.origin === 'iranian' ? 'تولید ایران' : 'وارداتی'} • {item.ageRangeFa}
                    {item.priceTierFa ? ` • ${item.priceTierFa}` : ''}
                  </div>
                </td>
                <td className="p-2 tabular-nums font-medium text-slate-900">
                  {item.elementalValue === null || item.elementalValue === 0
                    ? 'ندارد (۰)'
                    : `${item.elementalValue} ${UNIT_LABELS[item.unit]}`}
                </td>
                <td className="p-2 text-slate-700">
                  <div>{item.saltOrFormFa}</div>
                  {item.sugarOrAllergenFlagFa && (
                    <div className="text-[11px] text-amber-800 mt-0.5">{item.sugarOrAllergenFlagFa}</div>
                  )}
                </td>
                <td className="p-2 text-slate-700">{item.tolerabilityAndStainFa}</td>
                <td className="p-2 text-slate-700">{item.openedBudFa}</td>
                <td className="p-2">
                  <BrandSourceBadge status={item.sourceStatus} sourceUrl={item.sourceUrl} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
