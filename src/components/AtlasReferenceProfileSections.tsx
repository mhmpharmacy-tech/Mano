import { useState, type ReactNode } from 'react';
import { getCatalogReferenceProfile, atlasAfterOpeningDisplayNoteFa, atlasTimingDisplayNoteFa, type AtlasNutrientFact } from '../domain/catalogReferenceProfiles.ts';

const INTL_UNIT_PAREN = /\((?:[0-9.,]+\s*)?(?:mg|mcg|IU|CFU|mL|g|L|kg|kcal)(?:\s*\/\s*(?:[0-9.,]+\s*)?(?:mg|mcg|IU|CFU|mL|g|L|kg|kcal))?\)/g;

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, digit => FA_DIGITS[Number(digit)] ?? digit);
}

/**
 * Renders Persian-first dosages/units with smaller muted LTR-isolated
 * international unit codes in parentheses so RTL text order never flips.
 */
function DualUnitText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  const unitPattern = new RegExp(INTL_UNIT_PAREN);
  let match: RegExpExecArray | null = unitPattern.exec(text);
  while (match !== null) {
    if (match.index > cursor) {
      parts.push(text.slice(cursor, match.index));
    }
    parts.push(
      <bdi
        key={`${match.index}-${match[0]}`}
        dir="ltr"
        className="mx-0.5 text-[0.84em] font-normal text-[var(--mano-muted)]"
      >
        {match[0]}
      </bdi>,
    );
    cursor = match.index + match[0].length;
    match = unitPattern.exec(text);
  }
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return <>{parts}</>;
}

function FieldLine({ label, value }: { label: string; value: string | null | undefined }) {
  const clean = value?.trim();
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-[var(--mano-muted)]">{label}</dt>
      <dd className={`break-words text-sm leading-6 tabular-nums ${clean ? 'font-semibold' : 'font-normal text-[var(--mano-muted)]'}`}>
        {clean ? <DualUnitText text={clean} /> : 'نامشخص — برچسب بسته بررسی شود'}
      </dd>
    </div>
  );
}

function NutrientFactsTable({ facts }: { facts: AtlasNutrientFact[] }) {
  const threshold = 6;
  const [expanded, setExpanded] = useState(false);
  const visible = expanded || facts.length <= threshold ? facts : facts.slice(0, threshold);
  const verifiedCount = facts.filter(row => row.status === 'verified_reference').length;
  const needsCheckCount = facts.length - verifiedCount;

  return (
    <div className="space-y-2" data-testid="web-atlas-nutrient-facts-table">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-emerald-900 dark:text-emerald-200">
          جدول ترکیبات و مقدار در هر وعده
        </span>
        <span className={needsCheckCount > 0 ? 'font-semibold text-amber-800 dark:text-amber-300' : 'font-semibold text-emerald-800 dark:text-emerald-300'}>
          {toPersianDigits(verifiedCount)} مرجع
          {needsCheckCount > 0 ? ` • ${toPersianDigits(needsCheckCount)} بررسی برچسب` : ''}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-emerald-200 bg-white dark:border-emerald-800 dark:bg-slate-950">
        <table className="w-full min-w-[280px] border-collapse text-start text-xs">
          <thead>
            <tr className="bg-emerald-100/70 text-emerald-950 dark:bg-emerald-900/50 dark:text-emerald-100">
              <th className="px-2.5 py-2 text-start font-bold">ترکیب</th>
              <th className="px-2.5 py-2 text-center font-bold">مقدار و واحد</th>
              <th className="px-2.5 py-2 text-end font-bold">وعده مرجع</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, idx) => {
              const verified = row.status === 'verified_reference';
              return (
                <tr
                  key={`${row.ingredientFa}-${idx}`}
                  className={
                    !verified
                      ? 'border-t border-emerald-200/70 bg-amber-50/75 dark:border-emerald-900 dark:bg-amber-950/40'
                      : idx % 2 === 1
                        ? 'border-t border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20'
                        : 'border-t border-emerald-200/70 dark:border-emerald-900'
                  }
                >
                  <td className="px-2.5 py-2 align-top font-semibold leading-5">
                    {row.ingredientFa}
                    {!verified && (
                      <span className="mt-0.5 block text-[11px] font-normal text-amber-800 dark:text-amber-300">
                        نیازمند بررسی برچسب
                      </span>
                    )}
                  </td>
                  <td
                    className={`px-2.5 py-2 text-center align-top leading-5 tabular-nums ${
                      verified
                        ? 'font-bold text-emerald-900 dark:text-emerald-200'
                        : 'text-amber-900 dark:text-amber-300'
                    }`}
                  >
                    <DualUnitText text={row.amountDisplayFa ?? row.amountText} />
                  </td>
                  <td className="px-2.5 py-2 text-end align-top leading-5 tabular-nums text-[var(--mano-muted)]">
                    <DualUnitText text={row.servingUnitDisplayFa ?? row.servingUnit ?? 'طبق برچسب فارسی'} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {facts.length > threshold && (
        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          className="mano-btn-outline min-h-[48px] w-full text-xs font-bold"
          data-testid="web-atlas-nutrient-facts-toggle"
        >
          {expanded
            ? 'نمایش خلاصه ترکیبات'
            : `مشاهده همه ${toPersianDigits(facts.length)} ترکیب`}
        </button>
      )}
      <p className="text-[11px] leading-5 text-[var(--mano-muted)]">
        مقادیر بالا به شکل فارسی‌اول همراه واحد بین‌المللی در پرانتز نمایش داده شده‌اند و پیش از مصرف باید با جدول روی جعبه فیزیکی تطبیق داده شوند.
      </p>
    </div>
  );
}

export function AtlasReferenceProfileSections({ productKey }: { productKey: string }) {
  const profile = getCatalogReferenceProfile(productKey);
  if (!profile) return null;
  const afterOpeningDisplayNoteFa = atlasAfterOpeningDisplayNoteFa(profile.afterOpeningNoteFa);
  const timingDisplayNoteFa = atlasTimingDisplayNoteFa(profile.timingNoteFa);

  const missingLabels: Record<string, string> = {
    active: 'ماده مؤثره/ترکیبات',
    form: 'شکل دارویی',
    strength: 'غلظت',
    pack: 'اندازه بسته',
    manufacturer: 'کارخانه سازنده',
    authorizationHolder: 'صاحب پروانه',
    storageExact: 'شرایط نگهداری دقیق بروشور',
    irc: 'کد IRC فیزیکی',
  };

  return (
    <section
      className="space-y-3"
      dir="rtl"
      data-testid="web-atlas-reference-profile"
      aria-label="شناسنامه ساختاریافته محصول"
    >
      {profile.recallNoticeFa && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
          <p className="text-sm font-bold">هشدار فراخوان ثبت‌شده</p>
          <p className="mt-1 text-xs leading-6">{profile.recallNoticeFa}</p>
        </div>
      )}
      {profile.identityConflictFa && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
          <p className="text-sm font-bold">تعارض یا ابهام هویتی بسته</p>
          <p className="mt-1 text-xs leading-6">{profile.identityConflictFa}</p>
        </div>
      )}
      {profile.g6pdRiskFa && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
          <p className="text-sm font-bold">یادآوری فاویسم (کمبود G6PD)</p>
          <p className="mt-1 text-xs leading-6">ماده نیازمند بررسی در فهرست فاویسم: {profile.g6pdRiskFa}</p>
        </div>
      )}
      {profile.labelScriptPriority === 'non_persian_reference' && (
        <div
          className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
          data-testid="web-atlas-non-persian-banner"
        >
          <p className="text-sm font-bold">نمای مرجع غیرفارسی</p>
          <p className="mt-1 text-xs leading-6">
            {profile.labelScriptNoteFa ?? 'این تصویر مربوط به نسخه غیرفارسی یا منطقه‌ای است؛ روی بسته فارسی بازار ایران تطبیق دهید.'}
          </p>
        </div>
      )}
      {profile.labelScriptPriority === 'persian_primary' && (
        <div
          className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100"
          data-testid="web-atlas-persian-primary-banner"
        >
          <p className="text-sm font-bold">اولویت برچسب فارسی</p>
          <p className="mt-1 text-xs leading-6">{profile.labelScriptNoteFa}</p>
        </div>
      )}

      {/* Completeness header */}
      <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold">شناسنامه ساختاریافته (الگوی دارویاب / داروکده)</span>
          <span className="font-extrabold tabular-nums text-[var(--mano-primary)]">
            {toPersianDigits(profile.completenessScore)}٪
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
            style={{ width: `${profile.completenessScore}%` }}
          />
        </div>
        <p className="text-[11px] leading-5 text-[var(--mano-muted)]">
          این شناسنامه مرجع شناسایی و اطلاع‌رسانی است؛ جایگزین بروشور رسمی یا تأیید برچسب فیزیکی نیست.
        </p>
      </div>

      {/* 1. Active Ingredients & Composition (Emerald-Teal) */}
      <article className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800 dark:bg-emerald-950/35">
        <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">مواد مؤثره و ترکیبات</h3>
        <dl className="space-y-2">
          <FieldLine
            label="نام ژنریک / ماده مؤثره"
            value={profile.genericOrActiveDisplayFa ?? profile.genericOrActiveFa}
          />
          {profile.nameEn && <FieldLine label="نام لاتین بسته" value={profile.nameEn} />}
        </dl>
        {profile.nutrientFacts.length > 0 ? (
          <NutrientFactsTable facts={profile.nutrientFacts} />
        ) : (
          profile.compositionItems.length > 0 && (
            <ul className="list-disc space-y-1 pr-5 text-xs leading-6">
              {profile.compositionItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )
        )}
        {profile.excipientNoteFa && (
          <dl className="border-t border-emerald-200 pt-2 dark:border-emerald-800">
            <FieldLine label="ترکیبات جانبی / قند و آلرژن (مرجع)" value={profile.excipientNoteFa} />
          </dl>
        )}
      </article>

      {/* 2. Strength, Form, Pack & Maker (Cyan) */}
      <article className="space-y-2.5 rounded-xl border border-cyan-200 bg-cyan-50/70 p-3 dark:border-cyan-800 dark:bg-cyan-950/35">
        <h3 className="text-sm font-bold text-cyan-950 dark:text-cyan-100">غلظت، شکل، بسته‌بندی و سازنده</h3>
        <dl className="grid gap-2 sm:grid-cols-2">
          <FieldLine label="گروه دارویی / دسته محصول" value={profile.classNameFa} />
          <FieldLine label="شکل دارویی / نوع فرآورده" value={profile.dosageFormFa} />
          <FieldLine
            label="غلظت / دوز گزارش‌شده"
            value={profile.reportedStrengthDisplayFa ?? profile.reportedStrengthFa}
          />
          <FieldLine
            label="اندازه / حجم بسته"
            value={profile.reportedPackDisplayFa ?? profile.reportedPackFa}
          />
          <FieldLine
            label="وضعیت زبان جلد تصویر"
            value={
              profile.labelScriptPriority === 'persian_primary'
                ? 'برچسب فارسی ثبت‌شده'
                : profile.labelScriptPriority === 'non_persian_reference'
                  ? 'نمای مرجع غیرفارسی'
                  : 'نیازمند بررسی بصری زبان جلد (فارسی / غیرفارسی)'
            }
          />
          <FieldLine label="شرکت سازنده" value={profile.manufacturerFa} />
          <FieldLine label="صاحب پروانه / برند" value={profile.authorizationHolderFa} />
        </dl>
        {profile.brandOriginNoteFa && (
          <p className="text-xs leading-6 text-[var(--mano-muted)]">{profile.brandOriginNoteFa}</p>
        )}
      </article>

      {/* 3. Usage, Indication & Age Group (Olive) */}
      <article className="space-y-2.5 rounded-xl border border-lime-300 bg-lime-50/70 p-3 dark:border-lime-800 dark:bg-lime-950/30">
        <h3 className="text-sm font-bold text-lime-950 dark:text-lime-100">کاربرد، نحوه مصرف و رده سنی</h3>
        <dl className="space-y-2">
          <FieldLine label="مورد مصرف / کاربرد کلی" value={profile.indicationSummaryFa} />
          <FieldLine label="رده سنی / مخاطب" value={profile.ageGroupFa} />
          <FieldLine label="نحوه و زمان مصرف" value={profile.administrationFa} />
          {timingDisplayNoteFa && (
            <FieldLine label="نسبت به غذا، فاصله و ابزار اندازه‌گیری" value={timingDisplayNoteFa} />
          )}
          <FieldLine label="وضعیت دوز در کاتالوگ" value={profile.doseReferenceFa} />
        </dl>
      </article>

      {/* 4. Safety & Interactions (Honey-Amber) */}
      <article className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800 dark:bg-amber-950/30">
        <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">نکات ایمنی، تداخلات و فاویسم</h3>
        <dl className="space-y-2">
          <FieldLine label="تداخلات مهم" value={profile.interactionsFa} />
          {profile.g6pdRiskFa && <FieldLine label="بررسی فاویسم (G6PD)" value={profile.g6pdRiskFa} />}
        </dl>
      </article>

      {/* 5. Warnings & Precautions (Coral/Rose) */}
      <article className="space-y-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-800 dark:bg-rose-950/30">
        <h3 className="text-sm font-bold text-rose-950 dark:text-rose-100">هشدارها و موارد احتیاط</h3>
        <p className="text-sm leading-6">{profile.warningsFa}</p>
        {profile.redFlagsFa && (
          <dl className="border-t border-rose-200 pt-2 dark:border-rose-800">
            <FieldLine label="علائم هشدار نیازمند ارزیابی فوری پزشک" value={profile.redFlagsFa} />
          </dl>
        )}
      </article>

      {/* 6. Storage & Post-Opening Conditions (Lavender/Violet) */}
      <article className="space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-800 dark:bg-violet-950/30">
        <h3 className="text-sm font-bold text-violet-950 dark:text-violet-100">
          {profile.storageExact
            ? 'شرایط نگهداری و پس از بازشدن (مستند)'
            : 'شرایط نگهداری (راهنمای عمومی دسته)'}
        </h3>
        <p className="text-sm leading-6">{profile.storageFa}</p>
        {afterOpeningDisplayNoteFa && (
          <dl className="border-t border-violet-200 pt-2 dark:border-violet-800">
            <FieldLine label="ماندگاری و نکات پس از بازشدن" value={afterOpeningDisplayNoteFa} />
          </dl>
        )}
      </article>

      {profile.missingFields.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2 dark:border-amber-800 dark:bg-amber-950/20">
          <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
            اقلام نیازمند بررسی روی بسته واقعی
          </p>
          <div className="flex flex-wrap gap-1.5">
            {profile.missingFields.map(field => (
              <span
                key={field}
                className="rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
              >
                {missingLabels[field] ?? field}
              </span>
            ))}
          </div>
        </div>
      )}

      {profile.sources.length > 0 && (
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-3 space-y-1.5 dark:border-cyan-800 dark:bg-cyan-950/20">
          <p className="text-xs font-bold text-cyan-950 dark:text-cyan-200">
            منابع مرجع ({toPersianDigits(profile.sources.length)})
          </p>
          <div className="flex flex-wrap gap-2">
            {profile.sources.map((url, idx) => {
              let host: string;
              try {
                host = new URL(url).hostname.replace(/^www\./, '');
              } catch {
                host = '';
              }
              return (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-cyan-300 bg-white px-3 text-xs font-semibold text-cyan-900 underline decoration-cyan-500/50 dark:border-cyan-700 dark:bg-slate-900 dark:text-cyan-200"
                >
                  منبع {toPersianDigits(idx + 1)}
                  {host ? ` — ${host}` : ''}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
