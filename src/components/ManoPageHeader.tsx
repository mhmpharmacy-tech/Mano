import React from 'react';
import { ArrowRight } from 'lucide-react';

export type ManoHeaderAccentTone = 'emerald' | 'coral' | 'sky' | 'lavender' | 'olive' | 'gold';

const TONE_MAP: Record<
  ManoHeaderAccentTone,
  {
    borderClass: string;
    gradientClass: string;
    barClass: string;
    eyebrowClass: string;
    mascotBoxClass: string;
  }
> = {
  emerald: {
    borderClass: 'border-[#BCE2DC]/80 dark:border-[#265553]',
    gradientClass: 'bg-gradient-to-l from-[#E1F3F0]/80 via-white to-white dark:from-[#143232]/75 dark:via-[#122226] dark:to-[#122226]',
    barClass: 'bg-[#0F5C58] dark:bg-[#66DFD1]',
    eyebrowClass: 'text-[#0F5C58] dark:text-[#66DFD1]',
    mascotBoxClass: 'border-[#BCE2DC] bg-[#E1F3F0]/65 dark:border-[#265553] dark:bg-[#143232]',
  },
  coral: {
    borderClass: 'border-[#F2C9BE]/85 dark:border-[#6B3934]',
    gradientClass: 'bg-gradient-to-l from-[#FCECE7]/80 via-white to-white dark:from-[#3A201E]/65 dark:via-[#122226] dark:to-[#122226]',
    barClass: 'bg-[#B84231] dark:bg-[#F49586]',
    eyebrowClass: 'text-[#B84231] dark:text-[#F49586]',
    mascotBoxClass: 'border-[#F2C9BE] bg-[#FCECE7]/65 dark:border-[#6B3934] dark:bg-[#3A201E]',
  },
  sky: {
    borderClass: 'border-[#BCDCE9]/85 dark:border-[#28536B]',
    gradientClass: 'bg-gradient-to-l from-[#E1F1F7]/80 via-white to-white dark:from-[#142E3D]/70 dark:via-[#122226] dark:to-[#122226]',
    barClass: 'bg-[#124C66] dark:bg-[#75C9EE]',
    eyebrowClass: 'text-[#124C66] dark:text-[#75C9EE]',
    mascotBoxClass: 'border-[#BCDCE9] bg-[#E1F1F7]/65 dark:border-[#28536B] dark:bg-[#142E3D]',
  },
  lavender: {
    borderClass: 'border-[#D5CBEA]/85 dark:border-[#4B3F6E]',
    gradientClass: 'bg-gradient-to-l from-[#EFEBF8]/80 via-white to-white dark:from-[#27213B]/75 dark:via-[#122226] dark:to-[#122226]',
    barClass: 'bg-[#5B458B] dark:bg-[#C4B3F0]',
    eyebrowClass: 'text-[#5B458B] dark:text-[#C4B3F0]',
    mascotBoxClass: 'border-[#D5CBEA] bg-[#EFEBF8]/65 dark:border-[#4B3F6E] dark:bg-[#27213B]',
  },
  olive: {
    borderClass: 'border-[#C4E0C7]/85 dark:border-[#2B5C41]',
    gradientClass: 'bg-gradient-to-l from-[#E7F3E8]/80 via-white to-white dark:from-[#173224]/70 dark:via-[#122226] dark:to-[#122226]',
    barClass: 'bg-[#266B45] dark:bg-[#7ED4A3]',
    eyebrowClass: 'text-[#266B45] dark:text-[#7ED4A3]',
    mascotBoxClass: 'border-[#C4E0C7] bg-[#E7F3E8]/65 dark:border-[#2B5C41] dark:bg-[#173224]',
  },
  gold: {
    borderClass: 'border-[#EAD19E]/85 dark:border-[#5C4624]',
    gradientClass: 'bg-gradient-to-l from-[#FBF1DC]/80 via-white to-white dark:from-[#332714]/70 dark:via-[#122226] dark:to-[#122226]',
    barClass: 'bg-[#945B10] dark:bg-[#F0C674]',
    eyebrowClass: 'text-[#945B10] dark:text-[#F0C674]',
    mascotBoxClass: 'border-[#EAD19E] bg-[#FBF1DC]/65 dark:border-[#5C4624] dark:bg-[#332714]',
  },
};

interface ManoPageHeaderProps {
  titleFa: string;
  descriptionFa: string;
  accentTone?: ManoHeaderAccentTone;
  eyebrowFa?: string;
  onBackHome: () => void;
  backLabelFa?: string;
  actions?: React.ReactNode;
  withMascot?: boolean;
  className?: string;
  testId?: string;
}

export const ManoPageHeader: React.FC<ManoPageHeaderProps> = ({
  titleFa,
  descriptionFa,
  accentTone = 'emerald',
  eyebrowFa,
  onBackHome,
  backLabelFa = 'خانه',
  actions,
  withMascot = true,
  className = '',
  testId,
}) => {
  const tone = TONE_MAP[accentTone];

  return (
    <header
      data-testid={testId}
      className={`rounded-[22px] border ${tone.borderClass} ${tone.gradientClass} p-4 shadow-[0_4px_20px_rgba(18,43,42,0.04)] sm:p-5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span aria-hidden="true" className={`h-11 w-1 shrink-0 rounded-full ${tone.barClass}`} />

          {withMascot ? (
            <span
              aria-hidden="true"
              className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-[15px] border p-1.5 sm:flex ${tone.mascotBoxClass}`}
            >
              <img
                src="/assets/images/mano-orbit-transparent.png"
                alt=""
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
          ) : null}

          <div className="min-w-0 flex-1">
            {eyebrowFa ? (
              <div className={`text-[11px] font-extrabold ${tone.eyebrowClass}`}>{eyebrowFa}</div>
            ) : null}
            <h1 className="font-display-fa text-lg font-extrabold text-[#122B2A] dark:text-[#F6F4EE] sm:text-xl">
              {titleFa}
            </h1>
            <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">{descriptionFa}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          >
            <ArrowRight className="h-4 w-4" />
            <span>{backLabelFa}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
