import React from 'react';
import { Clock, Droplets, Fish, FlaskConical, Sun } from 'lucide-react';
import {
  DAILY_SUPPLEMENT_TIMING_SLOTS,
  type SupplementTimingScheduleSlot,
  type SupplementTopicId,
} from '../domain/supplementTimingCatalog.ts';

interface SupplementTimingSummaryCardProps {
  selectedTopicId: SupplementTopicId;
  onSelectTopic: (topicId: SupplementTopicId) => void;
  embedded?: boolean;
}

function TimingSlotIcon({ iconKey }: { iconKey: SupplementTimingScheduleSlot['iconKey'] }) {
  switch (iconKey) {
    case 'morning_sun':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]">
          <Sun className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case 'iron_drop':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]">
          <Droplets className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case 'probiotic_flask':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case 'omega_meal':
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
          <Fish className="h-4 w-4" aria-hidden="true" />
        </span>
      );
  }
}

export const SupplementTimingSummaryCard: React.FC<SupplementTimingSummaryCardProps> = ({
  selectedTopicId,
  onSelectTopic,
  embedded = false,
}) => {
  return (
    <section
      data-testid="supplement-daily-timing-card"
      className={
        embedded
          ? 'space-y-3'
          : 'space-y-3 rounded-[18px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)]/55 p-4 dark:bg-[var(--mano-surface)]'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--mano-surface)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              برنامه یکپارچه بهترین زمان مصرف مکمل‌ها و فاصله تداخل‌ها
            </h2>
            <p className="text-xs text-[var(--mano-muted)]">
              روی هر نوبت بزنید تا مکمل‌های همان گروه در پایین فیلتر شوند
            </p>
          </div>
        </div>
        {selectedTopicId !== 'all' ? (
          <button
            type="button"
            data-testid="supplement-timing-reset-btn"
            onClick={() => onSelectTopic('all')}
            className="min-h-[44px] rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3.5 text-xs font-bold text-[var(--mano-primary)]"
          >
            نمایش همه گروه‌ها
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {DAILY_SUPPLEMENT_TIMING_SLOTS.map((slot) => {
          const isActive =
            selectedTopicId !== 'all' &&
            (slot.relatedTopicIds as readonly string[]).includes(selectedTopicId);
          const primaryTopic = slot.relatedTopicIds[0];

          return (
            <button
              key={slot.id}
              type="button"
              data-testid={`supplement-timing-slot-${slot.id}`}
              onClick={() => onSelectTopic(isActive ? 'all' : primaryTopic)}
              className={`min-h-[48px] space-y-1.5 rounded-[14px] border p-3 text-right transition-colors ${
                isActive
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)]/45'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface)]/90 hover:border-[var(--mano-primary)]/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <TimingSlotIcon iconKey={slot.iconKey} />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                    {slot.windowTitleFa}
                  </div>
                  <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)]">
                    {slot.supplementsLabelFa}
                  </div>
                </div>
              </div>
              <p className="text-xs leading-5 text-[var(--mano-muted)]">{slot.interactionRuleFa}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
