import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Cpu, ShieldAlert, SlidersHorizontal, Thermometer, Wrench } from 'lucide-react';
import { DEVICE_GUIDES } from '../data/contentRepository.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { InteractiveOralSyringeLabCard, InteractiveThermometerLabCard } from '../components/PediatricLabComponents.tsx';
import { UnifiedComparisonHub } from '../components/UnifiedComparisonHub.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';
import { MedicationUseAcademyPanel } from '../components/MedicationUseAcademyPanel.tsx';

export const DevicesScreen: React.FC<{initialGuideId?:string}> = ({initialGuideId}) => {
  const { navigate } = useMano();
  const [selectedId, setSelectedId] = useState(DEVICE_GUIDES.find(d=>d.id===initialGuideId)?.id ?? DEVICE_GUIDES[0].id);

  const activeGuide = DEVICE_GUIDES.find((d) => d.id === selectedId) ?? DEVICE_GUIDES[0];

  return (
    <div className="mano-sheet" data-testid="devices-screen">
      <ManoPageHeader
        eyebrowFa="آموزش مصرف دارو و تجهیزات"
        titleFa="آموزش تعاملی مصرف دارو و تجهیزات خانگی کودک"
        descriptionFa="اسپری تنفسی و بینی، سوسپانسیون آنتی‌بیوتیک، قطره چشمی و گوشی، مولتی‌ویتامین، سرنگ مدرج و دماسنج دیجیتال"
        accentTone="sky"
        variant="sheet"
        className="mano-page-intro"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Interactive Medication Use Academy (Checklists, Timers & Discard-Date Trackers) */}
      <MedicationUseAcademyPanel initialGuideId={initialGuideId} />

      {/* Intro Banner */}
      <section className="mano-sheet-section mano-sheet-band-sage grid grid-cols-1 items-center gap-5 md:grid-cols-3">
        <div className="space-y-2.5 md:col-span-2">
          <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-info)]">
            <Cpu className="h-5 w-5 shrink-0" />
            <span>انتخاب وسیله درست، نیمی از ایمنی درمان خانگی است</span>
          </h2>
          <p className="text-xs leading-6 text-[var(--mano-muted)]">
            خطای قاشق آشپزخانه در دوز شربت، اشتباه گرفتن کاربرد دستگاه بخور سرد با نبولایزر دارویی یا استفاده از دماسنج نامناسب سن، از رایج‌ترین خطاهای خانگی هستند. راهنمای هر تجهیز را در ادامه ببینید و در آزمایشگاه تعاملی تمرین کنید.
          </p>
        </div>
        <img
          src="/assets/images/img_devices_kit.jpg"
          alt="تجهیزات خانگی مراقبت از کودک"
          className="h-40 w-full rounded-2xl border border-[var(--mano-info-border)] object-cover"
        />
      </section>

      {/* Device Guides Selector & Active Panel */}
      <section className="mano-sheet-section space-y-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="انتخاب وسیله مراقبتی">
          {DEVICE_GUIDES.map((guide, idx) => (
            <button
              key={guide.id}
              type="button"
              role="tab"
              aria-selected={guide.id === activeGuide.id}
              onClick={() => setSelectedId(guide.id)}
              className={`min-h-[48px] rounded-[12px] border px-3.5 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                guide.id === activeGuide.id
                  ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:border-[var(--mano-info-border)]'
              }`}
            >
              {toPersianDigits(idx + 1)}. {guide.titleFa}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={activeGuide.titleFa} className="space-y-4 border-t border-[var(--mano-hairline)] pt-4">
          <div>
            <h3 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              {activeGuide.titleFa}
            </h3>
            <p className="mt-1 text-xs leading-6 text-[var(--mano-muted)]">{activeGuide.subtitleFa}</p>
          </div>

          <div className="rounded-xl bg-[var(--mano-band-warm)] px-4 py-3 text-xs leading-6 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            <strong>نکته تفکیک کلیدی: </strong>
            {activeGuide.distinctionNoteFa}
          </div>

          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-primary)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>چک‌لیست استفاده اصولی:</span>
            </h4>
            <ul className="mt-2 list-disc space-y-1.5 pr-5 text-xs leading-6">
              {activeGuide.checklistFa.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="mano-split-grid border-t border-b border-[var(--mano-hairline)]">
            <div className="bg-[var(--mano-danger-soft)]/45 p-3.5 text-xs leading-6 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
              <div className="flex items-center gap-1.5 font-extrabold">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>خطای رایج والدین:</span>
              </div>
              <p className="mt-1">{activeGuide.commonMistakeFa}</p>
            </div>

            <div className="p-3.5 text-xs leading-6 text-[var(--mano-ink)]">
              <div className="flex items-center gap-1.5 font-extrabold text-[var(--mano-info)]">
                <Wrench className="h-4 w-4 shrink-0" />
                <span>نگهداری و نظافت:</span>
              </div>
              <p className="mt-1">{activeGuide.cleaningStorageFa}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <SourceBadge sourceIds={activeGuide.sourceIds} reviewStatus="VERIFIED" compact />
            <button
              type="button"
              onClick={() => navigate({ name: 'topic-detail', slug: activeGuide.relatedArticleSlug })}
              className="mano-btn-primary"
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>مطالعه مقاله مرتبط</span>
            </button>
          </div>
        </div>
      </section>

      {/* Collapsible Interactive Practice Labs & Scientific Comparison */}
      <DisclosureSection
        titleFa="آزمایشگاه بصری سرنگ خوراکی و غلظت مایعات"
        subtitleFa="تمرین تبدیل سن، وزن و غلظت قطره یا شربت روی سرنگ مدرج"
        tone="sage"
        icon={<SlidersHorizontal className="h-4 w-4 shrink-0" />}
        defaultOpen
      >
        <InteractiveOralSyringeLabCard embedded />
      </DisclosureSection>

      <DisclosureSection
        titleFa="آزمایشگاه انتخاب دماسنج و روش صحیح تب‌سنجی"
        subtitleFa="بررسی روش استاندارد اندازه‌گیری تب متناسب با سن کودک"
        tone="info"
        icon={<Thermometer className="h-4 w-4 shrink-0" />}
      >
        <InteractiveThermometerLabCard embedded />
      </DisclosureSection>

      <DisclosureSection
        titleFa="مرکز یکپارچه مقایسه تجهیزات، برندها و بسته‌ها"
        subtitleFa="مقایسه بی‌طرفانه ابزارهای اندازه‌گیری، دماسنج و وسایل تنفسی همراه برندهای ایرانی"
        tone="warm"
      >
        <UnifiedComparisonHub embedded initialTab="scientific" />
      </DisclosureSection>
    </div>
  );
};
