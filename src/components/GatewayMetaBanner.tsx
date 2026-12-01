import React from 'react';
import { ShieldCheck, ShieldAlert, WifiOff } from 'lucide-react';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';

interface GatewayMetaBannerProps {
  meta: GatewayResponseMeta;
  policyError?: string | null;
}

export const GatewayMetaBanner: React.FC<GatewayMetaBannerProps> = ({ meta, policyError }) => {
  const isUnknown = meta.verificationState === 'UNKNOWN';
  const isReview = meta.verificationState === 'REQUIRE_REVIEW' || meta.fallbackUsed;

  const badgeLabel = isUnknown
    ? 'نامشخص / نیازمند اطلاعات بیشتر (UNKNOWN)'
    : isReview
      ? meta.fallbackUsed
        ? 'نسخه ایمن آفلاین — نیازمند بررسی (REQUIRE_REVIEW)'
        : 'نیازمند بررسی دقیق والد یا پزشک (REQUIRE_REVIEW)'
      : 'پیش‌نویس دستیار — نیازمند تایید (ASSISTANT_DRAFT)';

  const containerStyle = isUnknown || isReview
    ? 'border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F8E3B8]'
    : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#122B2A] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]';

  return (
    <div
      data-testid="ai-gateway-meta-banner"
      className={`rounded-2xl border p-3 text-[11px] leading-5 space-y-1 ${containerStyle}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
        <span className="inline-flex items-center gap-1.5">
          {meta.fallbackUsed ? (
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
          ) : isReview ? (
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0F5C58] dark:text-[#66DFD1]" />
          )}
          <span>{badgeLabel}</span>
        </span>
        <span className="font-mono text-[10px] opacity-80" dir="ltr">
          Audit: {meta.auditId} · {meta.modelUsed === 'NONE' ? 'OFFLINE_ENGINE' : meta.modelUsed}
        </span>
      </div>

      {policyError ? <p className="font-semibold text-[#B84231] dark:text-[#F49586]">{policyError}</p> : null}

      {meta.warningsFa.length > 0 ? (
        <ul className="list-disc pr-4 space-y-0.5 opacity-90">
          {meta.warningsFa.map((w, idx) => (
            <li key={idx}>{w}</li>
          ))}
        </ul>
      ) : null}

      <p className="opacity-80">{meta.disclaimerFa}</p>
    </div>
  );
};
