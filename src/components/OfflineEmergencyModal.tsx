import React, { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  PhoneCall,
  ShieldAlert,
  WifiOff,
  X,
} from 'lucide-react';
import {
  OFFLINE_EMERGENCY_BANNER_FA,
  OFFLINE_EMERGENCY_PROTOCOLS,
  buildEmergencyChildSummaryTextFa,
} from '../data/offlineEmergencyGuide.ts';
import { useMano } from '../state/ManoStore.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';

interface OfflineEmergencyModalProps {
  open: boolean;
  onClose: () => void;
}

export const OfflineEmergencyModal: React.FC<OfflineEmergencyModalProps> = ({ open, onClose }) => {
  const { childProfile, vaccineBirthDateEpochMs, timelineSnapshot, notify } = useMano();
  const [copied, setCopied] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const summaryText = useMemo(
    () =>
      buildEmergencyChildSummaryTextFa({
        childProfile,
        birthDateEpochMs: vaccineBirthDateEpochMs,
        timelineSnapshot,
      }),
    [childProfile, vaccineBirthDateEpochMs, timelineSnapshot],
  );

  if (!open) return null;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      notify('مشخصات فوری کودک برای اعلام به اورژانس ۱۱۵ کپی شد.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('امکان کپی خودکار نبود؛ مشخصات کودک روی صفحه نمایش داده شده است.', 'info');
    }
  };

  return (
    <AccessibleDialog
      id="mano-offline-emergency-dialog"
      role="alertdialog"
      label="راهنمای فوری بحران و اورژانس کودک"
      describedBy="mano-offline-emergency-subtitle"
      initialFocusRef={titleRef}
      fallbackFocusId="mano-main-content"
      onClose={onClose}
      closeOnBackdrop
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1618]/80 p-3 backdrop-blur-sm sm:p-5"
      panelClassName="max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-[24px] border-2 border-[#B84231] bg-[#FFFDFB] p-4 shadow-2xl outline-none dark:border-[#F49586] dark:bg-[#122226] sm:p-6"
    >
      <div data-testid="offline-emergency-modal" className="space-y-4">
        {/* Urgent Header */}
        <div className="flex items-start justify-between gap-3 rounded-[18px] bg-[#B84231] p-4 text-white shadow-sm dark:bg-[#9E3526]">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white/18 text-white">
              <AlertOctagon className="h-6 w-6" />
            </span>
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-bold">
                <WifiOff className="h-3 w-3" />
                <span>آفلاین و بدون نیاز به اینترنت</span>
              </div>
              <h2
                ref={titleRef}
                tabIndex={-1}
                className="font-display-fa mt-1.5 text-lg font-extrabold leading-snug outline-none sm:text-xl"
              >
                راهنمای سریع لحظه‌های اورژانسی کودک
              </h2>
              <p id="mano-offline-emergency-subtitle" className="mt-1 text-xs leading-5 text-white/92">
                {OFFLINE_EMERGENCY_BANNER_FA}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن راهنمای بحران"
            data-testid="emergency-close-btn"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[12px] bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Immediate 115 Call + Copy Child Summary Actions */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href="tel:115"
            data-testid="emergency-dial-115-btn"
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-[16px] bg-[#B84231] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#9E3526]"
          >
            <PhoneCall className="h-5 w-5 shrink-0" />
            <span>تماس فوری با اورژانس ۱۱۵</span>
          </a>

          <button
            type="button"
            onClick={handleCopySummary}
            data-testid="emergency-copy-child-summary-btn"
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-[16px] border border-[#0F5C58]/35 bg-[#E1F3F0] px-4 py-3 text-sm font-extrabold text-[#0F5C58] transition-colors hover:bg-[#D1ECE8] dark:border-[#66DFD1]/35 dark:bg-[#143232] dark:text-[#66DFD1]"
          >
            {copied ? <Check className="h-5 w-5 shrink-0" /> : <Copy className="h-5 w-5 shrink-0" />}
            <span>{copied ? 'مشخصات کودک کپی شد!' : 'کپی مشخصات فوری کودک'}</span>
          </button>
        </div>

        {/* Snapshot Box for Quick Reading to Paramedic */}
        <div
          data-testid="emergency-child-summary-box"
          className="rounded-[16px] border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 text-xs leading-6 text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
        >
          <div className="mb-1 flex items-center gap-1.5 font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>خلاصه آماده برای خواندن پشت تلفن با ۱۱۵:</span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs leading-6">{summaryText}</pre>
        </div>

        {/* 4 High-Contrast Crisis Protocols */}
        <div className="space-y-3">
          {OFFLINE_EMERGENCY_PROTOCOLS.map((protocol) => (
            <article
              key={protocol.id}
              data-testid={`emergency-protocol-${protocol.id}`}
              className={`space-y-3 rounded-[18px] border p-4 ${
                protocol.severity === 'critical'
                  ? 'border-[#F2C9BE] bg-[#FCECE7]/65 dark:border-[#6B3934] dark:bg-[#3A201E]/55'
                  : 'border-[#EAD19E] bg-[#FBF1DC]/65 dark:border-[#5C4624] dark:bg-[#332714]/55'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                    {protocol.titleFa}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
                    {protocol.subtitleFa}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center rounded-full bg-[#B84231] px-2.5 py-1 text-[11px] font-extrabold text-white">
                  {protocol.badgeFa}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-[14px] border border-[#C4E0C7] bg-white/95 p-3 dark:border-[#2B5C41] dark:bg-[#122226]">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#266B45] dark:text-[#7ED4A3]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>اقدام فوری (انجام دهید)</span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
                    {protocol.immediateDoFa.map((step, idx) => (
                      <li key={idx}>• {step}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[14px] border border-[#F2C9BE] bg-white/95 p-3 dark:border-[#6B3934] dark:bg-[#122226]">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#B84231] dark:text-[#F49586]">
                    <Ban className="h-4 w-4 shrink-0" />
                    <span>ممنوع (انجام ندهید)</span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
                    {protocol.neverDoFa.map((step, idx) => (
                      <li key={idx}>× {step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </AccessibleDialog>
  );
};
