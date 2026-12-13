import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface DayNightCapsuleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  testId?: string;
}

/**
 * Persistent Top-Bar Sun/Moon Segmented Capsule.
 * Always visible across phones, tablets, and desktops on every screen.
 * Uses calibrated 18px icons (Mano Optical Icon Scale sm) inside a >=44px accessible touch target.
 */
export const DayNightCapsule: React.FC<DayNightCapsuleProps> = ({
  theme,
  onToggle,
  testId = 'topbar-theme-toggle',
}) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={onToggle}
      data-testid={testId}
      aria-label={isDark ? 'تغییر به حالت روز' : 'تغییر به حالت شب کم‌نور'}
      title={isDark ? 'حالت شب فعال است — تغییر به روز' : 'حالت روز فعال است — تغییر به شب'}
      className="group relative inline-flex min-h-[44px] shrink-0 items-center gap-0.5 rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-[4px] text-xs font-bold transition-colors duration-200 hover:border-[var(--mano-primary-border)] focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
    >
      {/* Day Segment */}
      <span
        className={`inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full px-[5px] transition-all duration-200 sm:px-3 ${
          !isDark
            ? 'bg-[var(--mano-surface)] text-[var(--mano-gold-ink)] shadow-sm ring-1 ring-[var(--mano-gold-border)]/70'
            : 'text-[var(--mano-muted)]'
        }`}
      >
        <Sun
          aria-hidden="true"
          className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 ${
            !isDark ? 'text-[#C57B14] scale-105' : 'text-[var(--mano-muted)]'
          }`}
        />
        <span className="hidden sm:inline">روز</span>
      </span>

      {/* Night Segment */}
      <span
        className={`inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full px-[5px] transition-all duration-200 sm:px-3 ${
          isDark
            ? 'bg-[var(--mano-primary-soft)] text-[var(--mano-gold)] shadow-sm ring-1 ring-[var(--mano-primary-border)]'
            : 'text-[var(--mano-muted)]'
        }`}
      >
        <Moon
          aria-hidden="true"
          className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 ${
            isDark ? 'text-[var(--mano-gold)] scale-105' : 'text-[var(--mano-muted)]'
          }`}
        />
        <span className="hidden sm:inline">شب</span>
      </span>
    </button>
  );
};
