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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
            تجهیزات پایش و مراقبت خانگی کودک
          </h1>
          <p className="mt-1 text-xs text-[#52675D] dark:text-[#B2C2BC]">
            اصول علمی استفاده از دماسنج دیجیتال، سرنگ خوراکی، اسپیسر، نبولایزر، بخور سرد و ترازوی رشد
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3DFD3] px-3 text-xs font-bold dark:border-[#2A4244]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Intro Banner */}
      <section className="grid grid-cols-1 items-center gap-5 rounded-[18px] border border-[#E3DFD3] bg-white p-5 dark:border-[#2A4244] dark:bg-[#172728] md:grid-cols-3">
        <div className="md:col-span-2 space-y-2.5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
            <Cpu className="h-5 w-5" />
            <span>انتخاب وسیله درست، نیمی از ایمنی درمان خانگی است</span>
          </h2>
          <p className="text-xs leading-6 text-[#52675D] dark:text-[#B2C2BC]">
            خطای قاشق آشپزخانه در دوز شربت، اشتباه گرفتن کاربرد دستگاه بخور سرد با نبولایزر دارویی یا استفاده از دماسنج نامناسب سن، از رایج‌ترین خطاهای خانگی هستند. راهنمای هر تجهیز را در ادامه ببینید و در آزمایشگاه تعاملی تمرین کنید.
          </p>
        </div>
        <img
          src="/assets/images/img_devices_kit.jpg"
          alt="تجهیزات خانگی مراقبت از کودک"
          className="h-40 w-full rounded-2xl border border-[#E3DFD3] object-cover dark:border-[#2A4244]"
        />
      </section>

      {/* Device Guides Selector & Active Card */}
      <section className="space-y-4 rounded-[18px] border border-[#E3DFD3] bg-white p-5 dark:border-[#2A4244] dark:bg-[#172728]">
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
                  ? 'border-[#426B59] bg-[#DCE8DF] text-[#426B59] dark:border-[#A7E1DF] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
                  : 'border-[#E3DFD3] bg-[#EDF4EF] text-[#52675D] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#B2C2BC]'
              }`}
            >
              {toPersianDigits(idx + 1)}. {guide.titleFa}
            </button>
          ))}
        </div>

        <div className="space-y-4 border-t border-[#E3DFD3] pt-4 dark:border-[#2A4244]">
          <div>
            <h3 className="text-base font-extrabold text-[#243D35] dark:text-[#F8F7F2]">{activeGuide.titleFa}</h3>
            <p className="mt-1 text-xs leading-6 text-[#52675D] dark:text-[#B2C2BC]">{activeGuide.subtitleFa}</p>
          </div>

          <div className="rounded-2xl border border-[#EEDBBE] bg-[#FDF5E6] p-3.5 text-xs leading-6 text-[#8A530B] dark:border-[#5A4929] dark:bg-[#332917] dark:text-[#E0C997]">
            <strong>نکته تفکیک کلیدی: </strong>
            {activeGuide.distinctionNoteFa}
          </div>

          <div className="rounded-2xl bg-[#EDF4EF] p-4 dark:bg-[#1F3436]">
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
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
            <div className="rounded-2xl border border-[#EABAC0] bg-[#FDECEE] p-3.5 text-xs leading-6 text-[#B93838] dark:border-[#72443B] dark:bg-[#4A1D22] dark:text-[#F28B95]">
              <div className="flex items-center gap-1.5 font-extrabold">
                <ShieldAlert className="h-4 w-4" />
                <span>خطای رایج والدین:</span>
              </div>
              <p className="mt-1">{activeGuide.commonMistakeFa}</p>
            </div>

            <div className="rounded-2xl border border-[#E3DFD3] bg-[#F8F7F2] p-3.5 text-xs leading-6 text-[#243D35] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]">
              <div className="flex items-center gap-1.5 font-extrabold text-[#426B59] dark:text-[#A7E1DF]">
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#426B59] px-4 text-xs font-bold text-white dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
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
