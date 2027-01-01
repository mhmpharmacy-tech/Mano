import sharedStorage from '../data/clinical-rules/storage-guidance-shared.json';
import { useState, type ReactNode } from 'react';
import { getCatalogReferenceProfile, isPharmacistOnlyStorage, atlasAfterOpeningDisplayNoteFa, atlasTimingDisplayNoteFa, type AtlasNutrientFact } from '../domain/catalogReferenceProfiles.ts';

const sharedNotes = new Map(Object.entries(sharedStorage.entries).filter(([, entry]) =>
  sharedStorage.audience === 'shared' && ['general', 'secondary'].includes(entry.scope)
));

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
        <span className="font-bold text-[var(--mano-success)]">
          جدول ترکیبات و مقدار در هر وعده
        </span>
        <span className={needsCheckCount > 0 ? 'font-semibold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]' : 'font-semibold text-[var(--mano-success)]'}>
          {toPersianDigits(verifiedCount)} مرجع
          {needsCheckCount > 0 ? ` • ${toPersianDigits(needsCheckCount)} بررسی برچسب` : ''}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[var(--mano-success-border)] bg-[var(--mano-surface)]">
        <table className="w-full min-w-[280px] border-collapse text-start text-xs">
          <thead>
            <tr className="bg-[var(--mano-success-soft)] text-[var(--mano-ink)]">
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
                      ? 'border-t border-[var(--mano-hairline)] bg-[var(--mano-gold-soft)]/70'
                      : idx % 2 === 1
                        ? 'border-t border-[var(--mano-hairline)] bg-[var(--mano-success-soft)]/35'
                        : 'border-t border-[var(--mano-hairline)]'
                  }
                >
                  <td className="px-2.5 py-2 align-top font-semibold leading-5">
                    {row.ingredientFa}
                    {!verified && (
                      <span className="mt-0.5 block text-[11px] font-normal text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
                        نیازمند بررسی برچسب
                      </span>
                    )}
                  </td>
                  <td
                    className={`px-2.5 py-2 text-center align-top leading-5 tabular-nums ${
                      verified
                        ? 'font-bold text-[var(--mano-success)]'
                        : 'text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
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
  const guidance = sharedNotes.get(profile.key);
  const variant = sharedStorage.tuttiFruttiLabel;
  const restrictedKey = isPharmacistOnlyStorage(profile.key);
  // A scoped foreign label is not an Iranian package instruction.
  const staffStorage = restrictedKey || profile.foreignLabelOnly;
  const afterOpeningDisplayNoteFa = staffStorage || profile.packageStorageFa ? null : atlasAfterOpeningDisplayNoteFa(profile.afterOpeningNoteFa);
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
        <div className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
          <p className="text-sm font-bold">هشدار فراخوان ثبت‌شده</p>
          <p className="mt-1 text-xs leading-6">{profile.recallNoticeFa.split(/([0-9]{8}[YA][0-9])/g).map((part,i)=>
            i%2 ? <bdi dir="ltr" className="inline-block font-mono font-bold" key={part}>{part}</bdi> : part
          )}</p>
        </div>
      )}
      {profile.identityConflictFa && (
        <div className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
          <p className="text-sm font-bold">تعارض یا ابهام هویتی بسته</p>
          <p className="mt-1 text-xs leading-6">{profile.identityConflictFa}</p>
        </div>
      )}
      {profile.g6pdRiskFa && (
        <div className="rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
          <p className="text-sm font-bold">یادآوری فاویسم (کمبود G6PD)</p>
          <p className="mt-1 text-xs leading-6">ماده نیازمند بررسی در فهرست فاویسم: {profile.g6pdRiskFa}</p>
        </div>
      )}
      {profile.labelScriptPriority === 'non_persian_reference' && (
        <div
          className="rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]"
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
          className="rounded-xl border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] p-3 text-[var(--mano-success)]"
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
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--mano-surface-soft)]">
          <div
            className="h-full rounded-full bg-[var(--mano-primary)]"
            style={{ width: `${profile.completenessScore}%` }}
          />
        </div>
        <p className="text-[11px] leading-5 text-[var(--mano-muted)]">
          این شناسنامه مرجع شناسایی و اطلاع‌رسانی است؛ جایگزین بروشور رسمی یا تأیید برچسب فیزیکی نیست.
        </p>
      </div>

      {/* 1. Active Ingredients & Composition (Emerald-Teal) */}
      <article className="space-y-2.5 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)]/55 p-3">
        <h3 className="text-sm font-bold text-[var(--mano-ink)]">مواد مؤثره و ترکیبات</h3>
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
          <dl className="border-t border-[var(--mano-primary-border)] pt-2">
            <FieldLine label="ترکیبات جانبی / قند و آلرژن (مرجع)" value={profile.excipientNoteFa} />
          </dl>
        )}
      </article>

      {/* 2. Strength, Form, Pack & Maker (Cyan) */}
      <article className="space-y-2.5 rounded-xl border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/55 p-3">
        <h3 className="text-sm font-bold text-[var(--mano-info-ink)]">غلظت، شکل، بسته‌بندی و سازنده</h3>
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
      <article className="space-y-2.5 rounded-xl border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/50 p-3">
        <h3 className="text-sm font-bold text-[var(--mano-success)]">کاربرد، نحوه مصرف و رده سنی</h3>
        {profile.group === 'supplement' ? (
          <table className="w-full text-right text-sm leading-6">
            <tbody>
              {[
                ['کاربرد علمی', profile.indicationSummaryFa],
                ['رده سنی', profile.ageGroupFa],
                ['نحوه مصرف', profile.administrationFa],
                ['وضعیت دوز', profile.doseReferenceFa],
                ['نسبت به غذا', profile.supplementCounseling?.timingFa || timingDisplayNoteFa || 'طبق برچسب همین فرآورده بررسی شود.'],
                ['تغییر رنگ دندان', profile.supplementCounseling?.toothFa || 'برای این فرآورده شواهد اختصاصی تغییر رنگ دندان ثبت نشده است.'],
                ...(profile.supplementCounseling ? [
                  ['راهنمای عمومی دسته', profile.supplementCounseling.indicationFa],
                  ['ملاحظات دوز', profile.supplementCounseling.doseNoteFa],
                ] : []),
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-[var(--mano-border)]">
                  <th scope="row" className="w-28 align-top font-semibold">{label}</th>
                  <td className="py-1">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <dl className="space-y-2">
          <FieldLine label="مورد مصرف / کاربرد کلی" value={profile.indicationSummaryFa} />
          <FieldLine label="رده سنی / مخاطب" value={profile.ageGroupFa} />
          <FieldLine label="نحوه و زمان مصرف" value={profile.administrationFa} />
          {timingDisplayNoteFa && (
            <FieldLine label="نسبت به غذا، فاصله و ابزار اندازه‌گیری" value={timingDisplayNoteFa} />
          )}
          <FieldLine label="وضعیت دوز در کاتالوگ" value={profile.doseReferenceFa} />
        </dl>}
      </article>

      {/* 4. Safety & Interactions (Honey-Amber) */}
      <article className="space-y-2.5 rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/55 p-3">
        <h3 className="text-sm font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">نکات ایمنی، تداخلات و فاویسم</h3>
        <dl className="space-y-2">
          <FieldLine label="تداخلات مهم" value={profile.interactionsFa} />
          {profile.g6pdRiskFa && <FieldLine label="بررسی فاویسم (G6PD)" value={profile.g6pdRiskFa} />}
        </dl>
      </article>

      {/* 5. Warnings & Precautions (Coral/Rose) */}
      <article className="space-y-2.5 rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/55 p-3">
        <h3 className="text-sm font-bold text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">هشدارها و موارد احتیاط</h3>
        <p className="text-sm leading-6">{profile.warningsFa}</p>
        {profile.redFlagsFa && (
          <dl className="border-t border-[var(--mano-danger-border)] pt-2">
            <FieldLine label="علائم هشدار نیازمند ارزیابی فوری پزشک" value={profile.redFlagsFa} />
          </dl>
        )}
      </article>

      {/* 6. Storage & Post-Opening Conditions (Lavender/Violet) */}
      <article className="space-y-2.5 rounded-xl border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/55 p-3">
        <h3 className="text-sm font-bold text-[var(--mano-plum-ink)]">
          {!staffStorage && profile.storageExact
            ? 'شرایط نگهداری و ماندگاری (مستند)'
            : 'شرایط نگهداری (راهنمای عمومی دسته)'}
        </h3>
        <p className="text-sm leading-6">{staffStorage ? 'برای شرایط اختصاصی نگهداری با داروساز مشورت کنید.' : (profile.packageStorageFa ?? profile.storageFa)}</p>
        {profile.key === variant.key && profile.reportedStrengthFa === variant.strength &&
          profile.reportedPackFa === variant.pack && profile.manufacturerFa === variant.manufacturerFa && (
            <details key={profile.key} data-testid="tutti-frutti-label" className="rounded-lg border border-[var(--mano-plum-border)] p-3 text-sm leading-6">
              <summary className="cursor-pointer font-bold">{variant.title} · {variant.match}</summary>
              <p>{variant.text}</p>
              <p className="font-semibold">{variant.note}</p>
            </details>
        )}
        {!restrictedKey && guidance && !profile.storageExact && (
          <aside data-testid="shared-storage-guidance" className="border-t border-[var(--mano-plum-border)] pt-2 text-sm leading-6">
            <strong>{guidance.scope === 'secondary' ? 'نگهداری به نقل از منبع ثانویه' : 'نکتهٔ عمومی نگهداری'}</strong>
            <p>{guidance.text}</p>
          </aside>
        )}
        {afterOpeningDisplayNoteFa && (
          <dl className="border-t border-[var(--mano-plum-border)] pt-2">
            <FieldLine label="ماندگاری و نکات پس از بازشدن یا آماده‌سازی" value={afterOpeningDisplayNoteFa} />
          </dl>
        )}
      </article>

      {profile.missingFields.length > 0 && (
        <div className="rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/45 p-3 space-y-2">
          <p className="text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            اقلام نیازمند بررسی روی بسته واقعی
          </p>
          <div className="flex flex-wrap gap-1.5">
            {profile.missingFields.map(field => (
              <span
                key={field}
                className="rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]"
              >
                {missingLabels[field] ?? field}
              </span>
            ))}
          </div>
        </div>
      )}

      {profile.sources.length > 0 && (
        <div className="rounded-xl border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/45 p-3 space-y-1.5">
          <p className="text-xs font-bold text-[var(--mano-info-ink)]">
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
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--mano-info-border)] bg-[var(--mano-surface)] px-3 text-xs font-semibold text-[var(--mano-info-ink)] underline decoration-[var(--mano-info)]/50"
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
