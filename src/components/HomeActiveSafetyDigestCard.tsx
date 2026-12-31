import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BriefcaseMedical,
  CalendarClock,
  CheckCircle2,
  Droplets,
  ShieldAlert,
} from 'lucide-react';
import {
  evaluateSuspensionBottle,
  loadTrackedSuspensions,
  toPersianDigits,
} from '../domain/suspensionDiscardTracker.ts';
import {
  auditHomeMedicineCabinet,
  loadHomeMedicineCabinet,
} from '../domain/homeMedicineCabinet.ts';
import { loadLatestOrsAssessment } from '../domain/pediatricOrsEngine.ts';
import {
  auditCabinetForG6pd,
  loadG6pdShieldEnabled,
} from '../domain/g6pdActiveShield.ts';
import { FEATURES } from '../navigation/featureCatalog.ts';
import { useMano } from '../state/ManoStore.tsx';
import { useSafetyClock } from '../hooks/useSafetyClock.ts';

export const HomeActiveSafetyDigestCard: React.FC<{ embedded?: boolean; urgentOnly?: boolean }> = ({ embedded = false, urgentOnly = false }) => {
  const { navigate } = useMano();

  const now = useSafetyClock();
  const digest = useMemo(() => {
    const suspensions = loadTrackedSuspensions().map((b) => evaluateSuspensionBottle(b, now));
    const cabinetItems = loadHomeMedicineCabinet();
    const cabinetAudit = auditHomeMedicineCabinet(cabinetItems, now);
    const latestOrs = loadLatestOrsAssessment(now);
    const g6pdEnabled = loadG6pdShieldEnabled();
    const g6pdCabinetFlags = auditCabinetForG6pd(cabinetItems, g6pdEnabled);

    const urgentItems: { id: string; textFa: string; target: 'medicines' | 'symptoms' }[] = [];
    const cautionItems: { id: string; textFa: string; target: 'medicines' | 'symptoms' }[] = [];
    const activeItems: { id: string; textFa: string; target: 'medicines' | 'symptoms' }[] = [];

    if (latestOrs?.tier === 'SEVERE_RED_FLAG') {
      urgentItems.push({
        id: 'ors_urgent',
        textFa: `اورژانس کم‌آبی امروز: ${latestOrs.headlineFa}`,
        target: 'symptoms',
      });
    } else if (latestOrs?.tier === 'MILD_MODERATE') {
      cautionItems.push({
        id: 'ors_plan_b',
        textFa: `پایش ORS امروز: ${latestOrs.badgeFa}`,
        target: 'symptoms',
      });
    }

    suspensions.forEach((ev) => {
      if (ev.status === 'expired') {
        urgentItems.push({
          id: `susp_${ev.bottle.id}`,
          textFa: `${ev.bottle.drugNameFa}: مهلت دورریزی گذشته است (${ev.discardJalaliFa}) — دور بریزید`,
          target: 'medicines',
        });
      } else if (ev.status === 'expiring_today' || ev.status === 'expiring_soon') {
        cautionItems.push({
          id: `susp_${ev.bottle.id}`,
          textFa: `${ev.bottle.drugNameFa}: ${ev.countdownLabelFa} (دورریزی ${ev.discardJalaliFa})`,
          target: 'medicines',
        });
      } else {
        activeItems.push({
          id: `susp_${ev.bottle.id}`,
          textFa: `${ev.bottle.drugNameFa}: ${toPersianDigits(ev.remainingDays)} روز باقی‌مانده (تا ${ev.discardJalaliFa})`,
          target: 'medicines',
        });
      }
    });

    cabinetAudit.overlaps.forEach((ov) => {
      if (ov.severity === 'critical') {
        urgentItems.push({
          id: ov.id,
          textFa: ov.titleFa,
          target: 'medicines',
        });
      } else {
        cautionItems.push({
          id: ov.id,
          textFa: ov.titleFa,
          target: 'medicines',
        });
      }
    });

    if (cabinetAudit.expiredCount > 0) {
      urgentItems.push({
        id: 'cabinet_expired',
        textFa: `${toPersianDigits(cabinetAudit.expiredCount)} قلم داروی منقضی در کمد خانگی ثبت شده است — بررسی و دورریزی`,
        target: 'medicines',
      });
    } else if (cabinetAudit.expiringSoonCount > 0) {
      cautionItems.push({
        id: 'cabinet_expiring_soon',
        textFa: `${toPersianDigits(cabinetAudit.expiringSoonCount)} قلم دارو در کمد خانگی نزدیک تاریخ انقضا است`,
        target: 'medicines',
      });
    }

    if (g6pdEnabled) {
      g6pdCabinetFlags.forEach((flag) => {
        if (flag.severity === 'critical') {
          urgentItems.push({
            id: `g6pd_cab_${flag.itemId}`,
            textFa: flag.titleFa,
            target: 'medicines',
          });
        } else {
          cautionItems.push({
            id: `g6pd_cab_${flag.itemId}`,
            textFa: flag.titleFa,
            target: 'medicines',
          });
        }
      });
      activeItems.push({
        id: 'g6pd_shield_active',
        textFa: 'سپر فعال فاویسم (G6PD) روشن است — پرهیز از باقلا، نفتالین، حنا و داروهای همولیتیک',
        target: 'medicines',
      });
    }

    return { urgentItems, cautionItems, activeItems };
  }, [now]);

  const hasAlerts =
    digest.urgentItems.length > 0 ||
    digest.cautionItems.length > 0 ||
    digest.activeItems.length > 0;

  const openTarget = (target: 'medicines' | 'symptoms') => {
    navigate(target === 'medicines' ? FEATURES.medicines.route : FEATURES.symptoms.route);
  };

  if (urgentOnly) {
    if (digest.urgentItems.length === 0) return null;
    return (
      <section aria-label="هشدارهای فوری ثبت‌شده" data-testid="home-urgent-safety-strip"
        className="rounded-2xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-[var(--mano-danger-ink)]">
        <h2 className="text-sm font-extrabold">هشدارهای فوری ثبت‌شده</h2>
        <ul className="mt-1 flex flex-wrap gap-2">
          {digest.urgentItems.map(item => (
            <li key={item.id}>
              <button type="button" onClick={() => openTarget(item.target)}
                className="min-h-[44px] rounded-lg px-2 text-start text-xs font-bold leading-6 underline underline-offset-2 focus-visible:outline-2">
                {item.textFa}
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const toneClass =
    digest.urgentItems.length > 0
      ? embedded
        ? 'bg-[var(--mano-danger-soft)]/55'
        : 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/55'
      : digest.cautionItems.length > 0
        ? embedded
          ? 'bg-[var(--mano-gold-soft)]/45'
          : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/45'
        : embedded
          ? 'bg-transparent'
          : 'border-[var(--mano-border)] bg-[var(--mano-surface)]';

  return (
    <section
      data-testid="home-active-safety-digest"
      className={`${embedded ? 'mano-sheet-section' : 'rounded-[18px] border'} ${
        hasAlerts ? (embedded ? 'space-y-3' : 'space-y-3 p-4 sm:p-5') : embedded ? 'space-y-2' : 'space-y-2.5 px-4 py-3.5'
      } ${toneClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${
              digest.urgentItems.length > 0
                ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                : digest.cautionItems.length > 0
                  ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                  : 'bg-[var(--mano-success-soft)] text-[var(--mano-success-ink)]'
            }`}
          >
            {digest.urgentItems.length > 0 ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </span>
          <div>
            <h2 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">
              پایش ایمنی امروز و سوسپانسیون‌های فعال
            </h2>
            <p className="text-xs leading-5 text-[var(--mano-muted)]">
              {hasAlerts
                ? 'وضعیت زنده سوسپانسیون‌ها، کمد داروی خانگی و کم‌آبی/ORS کودک'
                : 'در داده‌های ثبت‌شده هشدار فعالی یافت نشد؛ این نتیجه تأیید ایمنی یا سلامت کودک نیست.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openTarget('medicines')}
            data-testid="home-digest-open-medicines"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)]/90 px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary-border)]"
          >
            <BriefcaseMedical className="h-3.5 w-3.5 text-[var(--mano-primary)]" />
            <span>کمد و سوسپانسیون</span>
          </button>
          <button
            type="button"
            onClick={() => openTarget('symptoms')}
            data-testid="home-digest-open-ors"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] px-3.5 text-xs font-bold text-[var(--mano-info-ink)] transition-colors hover:bg-[var(--mano-info-soft-hover)]"
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>ارزیاب کم‌آبی / ORS</span>
          </button>
        </div>
      </div>

      {hasAlerts ? (
        <div className="mano-list-divided rounded-[14px] border border-[var(--mano-hairline)] bg-[var(--mano-surface)]/80">
          {digest.urgentItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openTarget(item.target)}
              className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-extrabold text-[var(--mano-danger)] transition-colors hover:bg-[var(--mano-danger-soft)]/50"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{item.textFa}</span>
            </button>
          ))}
          {digest.cautionItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openTarget(item.target)}
              className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-bold text-[var(--mano-gold-ink)] transition-colors hover:bg-[var(--mano-gold-soft)]/50"
            >
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span>{item.textFa}</span>
            </button>
          ))}
          {digest.activeItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openTarget(item.target)}
              className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-xs font-semibold text-[var(--mano-success-ink)] transition-colors hover:bg-[var(--mano-success-soft)]/50"
            >
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span>{item.textFa}</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
};
