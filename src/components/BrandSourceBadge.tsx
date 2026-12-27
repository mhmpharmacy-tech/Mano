import React from 'react';

export type BrandSourceVerificationStatus =
  | 'verified_international'
  | 'verified_iran_irc'
  | 'pending_pharmacist';

const BADGE_STYLES: Record<BrandSourceVerificationStatus, { label: string; cls: string }> = {
  verified_international: {
    label: 'مرجع بین‌المللی (FDA/USP/CPIC/NHS)',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  verified_iran_irc: {
    label: 'تأیید‌شده با برچسب ایران / IRC',
    cls: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  pending_pharmacist: {
    label: 'در انتظار تأیید برچسب ایران / داروساز بالینی',
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
  },
};

export const BrandSourceBadge: React.FC<{
  status: BrandSourceVerificationStatus;
  sourceUrl?: string;
}> = ({ status, sourceUrl }) => {
  const { label, cls } = BADGE_STYLES[status];
  const content = (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full border ${cls}`}>
      {label}
    </span>
  );
  return sourceUrl ? (
    <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
      {content}
    </a>
  ) : (
    content
  );
};
