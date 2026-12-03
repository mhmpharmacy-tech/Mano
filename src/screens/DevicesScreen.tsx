import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Cpu, ShieldAlert, Wrench } from 'lucide-react';
import { DEVICE_GUIDES } from '../data/contentRepository.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { useMano } from '../state/ManoStore.tsx';
import { InteractiveOralSyringeLabCard, InteractiveThermometerLabCard } from '../components/PediatricLabComponents.tsx';
import { ProductComparisonSection } from '../components/ProductComparisonSection.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';

export const DevicesScreen: React.FC = () => {
  const { navigate } = useMano();
  const [selectedId, setSelectedId] = useState(DEVICE_GUIDES[0].id);

  const activeGuide = DEVICE_GUIDES.find((d) => d.id === selectedId) ?? DEVICE_GUIDES[0];

  return (
    <div className="space-y-6" data-testid="devices-screen">
      <div className="mano-page-intro flex flex-wrap items-center justify-between gap-3 bg-gradient-to-l from-[var(--mano-info-soft)] via-transparent to-transparent p-4 dark:from-[var(--mano-info-soft)]/70 dark:via-transparent dark:to-transparent">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-info-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
            آزمایشگاه تجهیزات خانگی
          </span>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[var(--mano-ink)]">
            تجهیزات پایش و مراقبت خانگی کودک
          </h1>
          <p className="mt-1 text-xs text-[var(--mano-muted)]">
            اصول علمی استفاده از دماسنج دیجیتال، سرنگ خوراکی، اسپیسر، نبولایزر، بخور سرد و ترازوی رشد
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-info)] dark:bg-[var(--mano-surface-soft)]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Intro Banner */}
      <section className="grid grid-cols-1 items-center gap-5 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs md:grid-cols-3">
        <div className="space-y-2.5 md:col-span-2">
          <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-info)]">
            <Cpu className="h-5 w-5" />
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

      {/* Device Guides Selector & Active Card */}
      <section className="space-y-4 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="انتخاب وسیله مراقبتی">
          {DEVICE_GUIDES.map((guide, idx) => (
            <button
              key={guide.id}
              type="button"
              role="tab"
              aria-selected={guide.id === activeGuide.id}
              onClick={() => setSelectedId(guide.id)}
              className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                guide.id === activeGuide.id
                  ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:border-[var(--mano-info-border)]'
              }`}
            >
              {toPersianDigits(idx + 1)}. {guide.titleFa}
            </button>
          ))}
        </div>

        <div className="space-y-4 border-t border-[var(--mano-border)] pt-4">
          <div>
            <h3 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              {activeGuide.titleFa}
            </h3>
            <p className="mt-1 text-xs leading-6 text-[var(--mano-muted)]">{activeGuide.subtitleFa}</p>
          </div>

          <div className="rounded-2xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3.5 text-xs leading-6 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
            <strong>نکته تفکیک کلیدی: </strong>
            {activeGuide.distinctionNoteFa}
          </div>

          <div className="rounded-2xl border border-[var(--mano-primary-border)]/60 bg-[var(--mano-surface-soft)] p-4 dark:border-[var(--mano-border)]">
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--mano-primary)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>چک‌لیست استفاده اصولی:</span>
            </h4>
            <ul className="mt-2 list-disc space-y-1.5 pr-5 text-xs leading-6">
              {activeGuide.checklistFa.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3.5 text-xs leading-6 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
              <div className="flex items-center gap-1.5 font-extrabold">
                <ShieldAlert className="h-4 w-4" />
                <span>خطای رایج والدین:</span>
              </div>
              <p className="mt-1">{activeGuide.commonMistakeFa}</p>
            </div>

            <div className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-bg)] p-3.5 text-xs leading-6 text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]">
              <div className="flex items-center gap-1.5 font-extrabold text-[var(--mano-info)]">
                <Wrench className="h-4 w-4" />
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] transition-colors hover:bg-[var(--mano-primary-hover)]"
            >
              <BookOpen className="h-4 w-4" />
              <span>مطالعه مقاله مرتبط</span>
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Practice Labs */}
      <InteractiveOralSyringeLabCard />
      <InteractiveThermometerLabCard />
      <ProductComparisonSection />
    </div>
  );
};
