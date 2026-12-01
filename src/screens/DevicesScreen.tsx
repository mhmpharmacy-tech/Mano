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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#BCDCE9]/80 bg-gradient-to-l from-[#E1F1F7] via-[#FBF9F4] to-white p-4 shadow-xs dark:border-[#28536B]/80 dark:from-[#142E3D]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E1F1F7] px-2.5 py-0.5 text-[11px] font-bold text-[#124C66] dark:bg-[#142E3D] dark:text-[#75C9EE]">
            آزمایشگاه تجهیزات خانگی
          </span>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            تجهیزات پایش و مراقبت خانگی کودک
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            اصول علمی استفاده از دماسنج دیجیتال، سرنگ خوراکی، اسپیسر، نبولایزر، بخور سرد و ترازوی رشد
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#165E7D] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Intro Banner */}
      <section className="grid grid-cols-1 items-center gap-5 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226] md:grid-cols-3">
        <div className="space-y-2.5 md:col-span-2">
          <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[#165E7D] dark:text-[#75C9EE]">
            <Cpu className="h-5 w-5" />
            <span>انتخاب وسیله درست، نیمی از ایمنی درمان خانگی است</span>
          </h2>
          <p className="text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
            خطای قاشق آشپزخانه در دوز شربت، اشتباه گرفتن کاربرد دستگاه بخور سرد با نبولایزر دارویی یا استفاده از دماسنج نامناسب سن، از رایج‌ترین خطاهای خانگی هستند. راهنمای هر تجهیز را در ادامه ببینید و در آزمایشگاه تعاملی تمرین کنید.
          </p>
        </div>
        <img
          src="/assets/images/img_devices_kit.jpg"
          alt="تجهیزات خانگی مراقبت از کودک"
          className="h-40 w-full rounded-2xl border border-[#BCDCE9] object-cover dark:border-[#28536B]"
        />
      </section>

      {/* Device Guides Selector & Active Card */}
      <section className="space-y-4 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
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
                  ? 'border-[#165E7D] bg-[#E1F1F7] text-[#124C66] dark:border-[#75C9EE] dark:bg-[#142E3D] dark:text-[#75C9EE]'
                  : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] hover:border-[#BCDCE9] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
              }`}
            >
              {toPersianDigits(idx + 1)}. {guide.titleFa}
            </button>
          ))}
        </div>

        <div className="space-y-4 border-t border-[#E5E0D5] pt-4 dark:border-[#264148]">
          <div>
            <h3 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              {activeGuide.titleFa}
            </h3>
            <p className="mt-1 text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">{activeGuide.subtitleFa}</p>
          </div>

          <div className="rounded-2xl border border-[#EAD19E] bg-[#FBF1DC] p-3.5 text-xs leading-6 text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]">
            <strong>نکته تفکیک کلیدی: </strong>
            {activeGuide.distinctionNoteFa}
          </div>

          <div className="rounded-2xl border border-[#BCE2DC]/60 bg-[#F1F7F5] p-4 dark:border-[#264148] dark:bg-[#192F34]">
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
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
            <div className="rounded-2xl border border-[#F2C9BE] bg-[#FCECE7] p-3.5 text-xs leading-6 text-[#8E2B1E] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
              <div className="flex items-center gap-1.5 font-extrabold">
                <ShieldAlert className="h-4 w-4" />
                <span>خطای رایج والدین:</span>
              </div>
              <p className="mt-1">{activeGuide.commonMistakeFa}</p>
            </div>

            <div className="rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-xs leading-6 text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]">
              <div className="flex items-center gap-1.5 font-extrabold text-[#165E7D] dark:text-[#75C9EE]">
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0B4643] dark:bg-[#4CC9B8] dark:text-[#0B1618]"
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
