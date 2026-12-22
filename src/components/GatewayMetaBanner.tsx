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
    ? 'نیازمند اطلاعات بیشتر'
    : isReview
      ? meta.fallbackUsed
        ? 'پاسخ ایمن آفلاین — نیازمند بررسی والد یا پزشک'
        : 'نیازمند بررسی دقیق والد یا پزشک'
      : 'پیش‌نویس راهنما — نیازمند تأیید';

  const containerStyle = isUnknown || isReview
    ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-banner-ink)]'
    : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)]';

  return (
    <div
      data-testid="ai-gateway-meta-banner"
      className={`rounded-[18px] border p-3 text-xs leading-5 space-y-1 ${containerStyle}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
        <span className="inline-flex items-center gap-1.5">
          {meta.fallbackUsed ? (
            <WifiOff className="h-4 w-4 shrink-0" />
          ) : isReview ? (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
          )}
          <span>{badgeLabel}</span>
        </span>
        <span className="text-[11px] opacity-80">
          شناسه پیگیری: <span dir="ltr">{meta.auditId}</span> · {meta.modelUsed === 'NONE' ? 'حالت آفلاین' : 'کمک‌یار هوشمند'}
        </span>
      </div>

      {policyError ? <p className="font-semibold text-[var(--mano-danger)]">{policyError}</p> : null}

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
