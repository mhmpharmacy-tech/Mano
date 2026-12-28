import { loadPersistedState, type PersistedState, type HomeViewStyle } from './persistedState.ts';
import { createEncryptedLocalBackup, prepareLocalBackupForRestore, type LocalBackupSnapshot } from '../domain/localBackup.ts';
import { checkedChecklistItemsToday, toggleChecklistItemToday } from '../domain/dailyChecklist.ts';
import { getRouteTitleFa, parseHashToRoute, routeToHash, type AppRoute } from '../navigation/routes.ts';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CareCardEntry,
  ChildProfile,
  GrowthMeasurementEntry,
  NutritionPlan,
  PharmacistConsultation,
  SavedCareFollowUpRecord,
  SavedLabReviewRecord,
  SavedSyrupScan,
  SavedVisitDraft,
  TimelineDosePoint,
  TimelineTempPoint,
  VaccineDashboardSummary,
  VaccineRecord,
  VaccineReminderSettings,
} from '../domain/models.ts';
import type { ClinicalSignOffRecord } from '../domain/pharmacotherapyKb.ts';
import type { CheckpointObservationStatus, DevelopmentalPreVisitState } from '../domain/developmentalCheckpoints.ts';
import {
  buildTimelineSnapshot,
  formatTempC,
  type FeverDoseTimelineSnapshot,
} from '../domain/feverDoseTimelineEngine.ts';
import {
  currentDayKey,
  currentTimeFa,
  normalizePlanForToday,
  type PediatricTreatmentPlan,
  type TreatmentMedicationItem,
} from '../domain/treatmentPlan.ts';
import { resolveVaccineSchedule } from '../domain/vaccinationScheduleEngine.ts';
import { ageBandFromMonths, resolveClinicalAge, shouldShowFeverAlert } from '../domain/clinicalAge.ts';
import {
  clearLocalSnapshot, currentStorageEpoch, persistLocalSnapshot, replaceLocalSnapshot,
  STORAGE_EPOCH_KEY, STORAGE_KEY, STORAGE_RESTORE_KEY, STORAGE_LOCK_NAME, type StorageLock,
} from './localPersistence.ts';

export type { AppRoute } from '../navigation/routes.ts';

export type { HomeViewStyle } from './persistedState.ts';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'danger';
}

export type ManoWorkspaceRole = 'family' | 'pharmacist';

interface ManoContextValue {
  dataGeneration: string;
  persistenceIssue: string | null;
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  workspaceRole: ManoWorkspaceRole;
  enterPharmacistWorkspace: () => void;
  returnToFamilyWorkspace: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  homeViewStyle: HomeViewStyle;
  setHomeViewStyle: (style: HomeViewStyle) => void;
  onboardingSeen: boolean;
  completeOnboarding: () => void;
  childProfile: ChildProfile;
  updateChildProfile: (patch: Partial<ChildProfile>) => void;
  feverLogs: TimelineTempPoint[];
  doseLogs: TimelineDosePoint[];
  timelineSnapshot: FeverDoseTimelineSnapshot;
  activeHighFeverAlert: TimelineTempPoint | null;
  dismissHighFeverAlert: () => void;
  addTempLog: (input: { tempCelsius: number; siteFa: string; caregiverFa: string; noteFa: string; measuredAtMs?: number }) => void;
  deleteTempLog: (id: string) => void;
  addDoseLog: (input: {
    medicationSlug: string;
    medicationNameFa: string;
    dosageFormFa: string;
    volumeMlText: string;
      reportedLiquidLabel?: TimelineDosePoint['reportedLiquidLabel'];
    caregiverFa?: string;
    noteFa: string;
    administeredAtMs?: number;
  }) => void;
  deleteDoseLog: (id: string) => void;
  growthMeasurements: GrowthMeasurementEntry[];
  addGrowthMeasurement: (entry: GrowthMeasurementEntry) => void;
  deleteGrowthMeasurement: (id: string) => void;
  checkedMilestones: string[];
  toggleMilestone: (id: string) => void;
  developmentalPreVisit: DevelopmentalPreVisitState;
  setDevelopmentalCheckpointStatus: (itemId: string, status: CheckpointObservationStatus | null) => void;
  setDevelopmentalRegressionConcern: (concern: boolean) => void;
  setDevelopmentalParentNotes: (notesFa: string) => void;
  vaccineBirthDateEpochMs: number | null;
  setVaccineBirthDateEpochMs: (epochMs: number | null) => void;
  vaccineRecords: Record<string, VaccineRecord>;
  markVaccineAdministered: (vaccineId: string, administeredDateEpochMs: number, facilityNameFa?: string) => void;
  clearVaccineRecord: (vaccineId: string) => void;
  toggleVaccineDeferred: (vaccineId: string) => void;
  vaccineReminders: VaccineReminderSettings;
  setVaccineReminders: (next: VaccineReminderSettings) => void;
  vaccineSummary: VaccineDashboardSummary;
  checkedMedSafetyIds: string[];
  toggleMedSafetyItem: (id: string) => void;
  checkedHygieneIds: string[];
  toggleHygieneItem: (id: string) => void;
  bookmarkedSlugs: string[];
  toggleBookmark: (slug: string) => void;
  treatmentPlan: PediatricTreatmentPlan;
  toggleTreatmentSlot: (medId: string, slotIndex: number) => void;
  upsertTreatmentMedication: (med: TreatmentMedicationItem) => void;
  deleteTreatmentMedication: (medId: string) => void;
  toggleTreatmentReminders: () => void;
  resetTreatmentToday: () => void;
  savedVisitDrafts: SavedVisitDraft[];
  saveVisitDraft: (titleFa: string, draftTextFa: string) => void;
  deleteVisitDraft: (id: string) => void;
  nutritionPlans: NutritionPlan[];
  saveNutritionPlan: (plan: NutritionPlan) => void;
  savedSyrupScans: SavedSyrupScan[];
  saveSyrupScan: (scan: SavedSyrupScan) => void;
  pharmacistConsultations: PharmacistConsultation[];
  addPharmacistConsultation: (c: PharmacistConsultation) => void;
  replyPharmacistConsultation: (id: string, replyFa: string) => void;
  careCards: CareCardEntry[];
  addCareCard: (card: CareCardEntry) => void;
  deleteCareCard: (id: string) => void;
  savedLabReviews: SavedLabReviewRecord[];
  saveLabReview: (record: SavedLabReviewRecord) => void;
  deleteLabReview: (id: string) => void;
  savedCareFollowUps: SavedCareFollowUpRecord[];
  saveCareFollowUp: (record: SavedCareFollowUpRecord) => void;
  deleteCareFollowUp: (id: string) => void;
  clinicalSignOffs: ClinicalSignOffRecord[];
  saveClinicalSignOff: (record: ClinicalSignOffRecord) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  clearAllSavedLocalData: () => Promise<void>;
  createLocalBackup: (passphrase: string) => Promise<string>;
  restoreLocalBackup: (snapshot: LocalBackupSnapshot, expectedEpoch: string) => Promise<void>;
}

const ManoContext = createContext<ManoContextValue | null>(null);

const browserStorageLock: StorageLock = (operation) => {
  if (!window.navigator.locks) return Promise.reject(new Error('Storage locking is unavailable'));
  return window.navigator.locks.request(STORAGE_LOCK_NAME, operation);
};

export const ManoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loaded, setLoaded] = useState(() => loadPersistedState());
  const state = loaded.state;
  const recoveryIssue = loaded.issue;
  const recoveryIssueRef = useRef(recoveryIssue);
  // Recovery fallback is a read-only view, never a replacement for unreadable
  // records. Keep this guard stable so all existing mutation callbacks share it.
  const setState: React.Dispatch<React.SetStateAction<PersistedState>> = useCallback((action) => {
    if (recoveryIssueRef.current) return;
    setLoaded((previous) => {
      if (recoveryIssueRef.current) return previous;
      const next = typeof action === 'function' ? action(previous.state) : action;
      return { state: next, issue: previous.issue };
    });
  }, []);
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashToRoute(window.location.hash) : { name: 'home' },
  );
  const [workspaceRole, setWorkspaceRole] = useState<ManoWorkspaceRole>(() => {
    const initialRoute = typeof window !== 'undefined' ? parseHashToRoute(window.location.hash) : { name: 'home' as const };
    return initialRoute.name === 'pharmacist-portal' || ('loginEntry' in initialRoute && initialRoute.loginEntry === 'professional')
      ? 'pharmacist'
      : 'family';
  });
  const [activeHighFeverAlert, setActiveHighFeverAlert] = useState<TimelineTempPoint | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [persistenceIssue, setPersistenceIssue] = useState<string | null>(null);
  const [timelineNowMs, setTimelineNowMs] = useState(() => Date.now());
  const currentEpochRef = useRef(state.storageEpoch);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    // A blocked save must never be followed by an apparent success toast.
    if (recoveryIssueRef.current && tone !== 'danger') return;
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const pendingProfile = useRef<ChildProfile | null>(null);

  const resetToEpoch = useCallback((epoch: string) => {
    if (currentEpochRef.current === epoch) return;
    pendingProfile.current = null;
    const next = loadPersistedState({ fallbackEpoch: epoch });
    currentEpochRef.current = next.state.storageEpoch;
    recoveryIssueRef.current = next.issue;
    next.state.onboardingSeen = true;
    setLoaded(next);
    setPersistenceIssue(null);
    setActiveHighFeverAlert(null);
    setSearchOpen(false);
    setToasts([]);
  }, []);

  // Sync dark/light class and browser theme-color on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#0F1413' : '#0F5C58');
    }
  }, [state.theme]);

  // A cross-tab lock and deletion generation prevent stale snapshots from
  // restoring deleted clinical data. Never persist without the lock.
  useEffect(() => {
    if (recoveryIssueRef.current) return;
    let active = true;
    void (async () => {
      try {
        const result = await persistLocalSnapshot(window.localStorage, browserStorageLock, state);
        if (!active) return;
        if (!result.saved) resetToEpoch(result.epoch);
        else if (pendingProfile.current && pendingProfile.current !== state.childProfile &&
                 currentEpochRef.current === result.epoch) {
          pendingProfile.current = null;
          notify('مشخصات کودک در حافظه همین دستگاه ذخیره شد.', 'success');
        }
        setPersistenceIssue(null);
      } catch {
        if (active) setPersistenceIssue('ذخیرهٔ تغییرات در این مرورگر انجام نشد. پیش از بستن صفحه از اطلاعات موردنیاز نسخه بردارید.');
      }
    })();
    return () => { active = false; };
  }, [state, recoveryIssue, resetToEpoch, notify]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      try {
        if (event.storageArea !== window.localStorage ||
            (event.key !== STORAGE_EPOCH_KEY && event.key !== STORAGE_KEY && event.key !== STORAGE_RESTORE_KEY && event.key !== null)) return;
        if (event.key === null) {
          // A browser-wide clear also needs a tombstone for surviving tabs.
          void clearLocalSnapshot(window.localStorage, browserStorageLock, crypto.randomUUID())
            .then(resetToEpoch)
            .catch(() => setPersistenceIssue('پاک‌سازی اطلاعات در تب‌های باز تأیید نشد؛ تب‌های دیگر را ببندید و دوباره تلاش کنید.'));
          return;
        }
        resetToEpoch(currentStorageEpoch(window.localStorage));
      } catch {
        setPersistenceIssue('همگام‌سازی حذف اطلاعات در مرورگر انجام نشد. صفحه را دوباره باز کنید.');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [resetToEpoch]);

  useEffect(() => {
    const refresh = () => setTimelineNowMs(Date.now());
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  // Sync browser document title with active Persian route
  useEffect(() => {
    document.title = getRouteTitleFa(route);
  }, [route]);

  // Listen to browser hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashToRoute(window.location.hash);
      setRoute(next);
      if (next.name === 'pharmacist-portal' || ('loginEntry' in next && next.loginEntry === 'professional')) {
        setWorkspaceRole('pharmacist');
      } else if (next.name === 'home' || ('loginEntry' in next && next.loginEntry === 'family')) {
        setWorkspaceRole('family');
      }
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    if (next.name === 'pharmacist-portal' || ('loginEntry' in next && next.loginEntry === 'professional')) {
      setWorkspaceRole('pharmacist');
    } else if (next.name === 'home' || ('loginEntry' in next && next.loginEntry === 'family')) {
      setWorkspaceRole('family');
    }
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, []);


  const enterPharmacistWorkspace = useCallback(() => {
    setWorkspaceRole('pharmacist');
    navigate({ name: 'pharmacist-portal' });
  }, [navigate]);

  const returnToFamilyWorkspace = useCallback(() => {
    setWorkspaceRole('family');
    navigate({ name: 'home' });
  }, [navigate]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, [setState]);

  const setHomeViewStyle = useCallback((homeViewStyle: HomeViewStyle) => {
    setState((prev) => ({ ...prev, homeViewStyle }));
  }, [setState]);

  const completeOnboarding = useCallback(() => {
    setState((prev) => ({ ...prev, onboardingSeen: true }));
  }, [setState]);

  const updateChildProfile = useCallback(
    (patch: Partial<ChildProfile>) => {
      if (recoveryIssueRef.current) return;
      pendingProfile.current = state.childProfile;
      setState((prev) => ({
        ...prev,
        childProfile: {
          ...prev.childProfile,
          ...patch,
          updatedAtLabelFa: `به‌روزرسانی ${currentTimeFa()}`,
        },
        vaccineBirthDateEpochMs:
          patch.birthDateEpochMs !== undefined ? patch.birthDateEpochMs : prev.vaccineBirthDateEpochMs,
      }));
    },
    [state.childProfile, setState],
  );

  const addTempLog = useCallback(
    (input: { tempCelsius: number; siteFa: string; caregiverFa: string; noteFa: string; measuredAtMs?: number }) => {
      const now = Date.now();
      const measuredAtMs = input.measuredAtMs ?? now;
      if (!Number.isFinite(input.tempCelsius) || input.tempCelsius < 34 || input.tempCelsius > 43 ||
          !input.siteFa.trim() || !Number.isFinite(measuredAtMs) || measuredAtMs <= 0 || measuredAtMs > now) {
        notify('دمای واقعی، روش اندازه‌گیری و زمان معتبر ثبت شود.', 'danger');
        return;
      }
      const entry: TimelineTempPoint = {
        id: `temp_${crypto.randomUUID()}`,
        tempCelsius: input.tempCelsius,
        timestampMs: measuredAtMs,
        recordedAtMs: now,
        timeLabelFa: currentTimeFa(measuredAtMs),
        siteFa: input.siteFa,
        caregiverFa: input.caregiverFa.trim() || 'ثبت‌کننده مشخص نشده',
        noteFa: input.noteFa.trim(),
      };
      setTimelineNowMs(now);
      setState((prev) => ({ ...prev, feverLogs: [...prev.feverLogs, entry] }));
      if (shouldShowFeverAlert(input.tempCelsius, resolveClinicalAge(state.childProfile, state.vaccineBirthDateEpochMs))) {
        setActiveHighFeverAlert(entry);
      } else {
        notify(`دمای ${formatTempC(input.tempCelsius)} ثبت شد.`, 'success');
      }
    },
    [notify, state.childProfile, state.vaccineBirthDateEpochMs, setState],
  );

  const deleteTempLog = useCallback((id: string) => {
    setState((prev) => ({ ...prev, feverLogs: prev.feverLogs.filter((t) => t.id !== id) }));
  }, [setState]);

  const addDoseLog = useCallback(
    (input: {
      medicationSlug: string;
      medicationNameFa: string;
      dosageFormFa: string;
      volumeMlText: string;
      reportedLiquidLabel?: TimelineDosePoint['reportedLiquidLabel'];
      caregiverFa?: string;
      noteFa: string;
      administeredAtMs?: number;
    }) => {
      const now = Date.now();
      const administeredAtMs = input.administeredAtMs ?? now;
      if (!input.medicationSlug.trim() || !input.medicationNameFa.trim() || !input.dosageFormFa.trim() ||
          !input.volumeMlText.trim() || !Number.isFinite(administeredAtMs) || administeredAtMs <= 0 || administeredAtMs > now) {
        notify('دارو، غلظت، مقدار واقعاً مصرف‌شده و زمان معتبر ثبت شود.', 'danger');
        return;
      }
      const cleanCaregiver = input.caregiverFa?.trim();
      const entry: TimelineDosePoint = {
        id: `dose_${crypto.randomUUID()}`,
        medicationSlug: input.medicationSlug,
        medicationNameFa: input.medicationNameFa,
        dosageFormFa: input.dosageFormFa,
        volumeMlText: input.volumeMlText,
        ...(input.reportedLiquidLabel !== undefined ? { reportedLiquidLabel: input.reportedLiquidLabel } : {}),
        timestampMs: administeredAtMs,
        recordedAtMs: now,
        givenAtLabelFa: currentTimeFa(administeredAtMs),
        ...(cleanCaregiver ? { caregiverFa: cleanCaregiver } : {}),
        noteFa: input.noteFa.trim(),
      };
      setTimelineNowMs(now);
      setState((prev) => ({ ...prev, doseLogs: [...prev.doseLogs, entry] }));
      notify(`مصرف ${input.medicationNameFa} در جدول ۲۴ ساعته ثبت شد.`, 'success');
    },
    [notify, setState],
  );

  const deleteDoseLog = useCallback((id: string) => {
    setState((prev) => ({ ...prev, doseLogs: prev.doseLogs.filter((d) => d.id !== id) }));
  }, [setState]);

  const timelineSnapshot = useMemo(
    () => buildTimelineSnapshot(state.feverLogs, state.doseLogs, timelineNowMs),
    [state.feverLogs, state.doseLogs, timelineNowMs],
  );

  const addGrowthMeasurement = useCallback(
    (entry: GrowthMeasurementEntry) => {
      setState((prev) => ({
        ...prev,
        growthMeasurements: [entry, ...prev.growthMeasurements],
      }));
      notify('اندازه‌گیری جدید روی نمودار رشد WHO ثبت شد.', 'success');
    },
    [notify, setState],
  );

  const deleteGrowthMeasurement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      growthMeasurements: prev.growthMeasurements.filter((g) => g.id !== id),
    }));
  }, [setState]);

  const toggleMilestone = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.checkedMilestones.includes(id);
      return {
        ...prev,
        checkedMilestones: exists
          ? prev.checkedMilestones.filter((m) => m !== id)
          : [...prev.checkedMilestones, id],
      };
    });
  }, [setState]);

  const setDevelopmentalCheckpointStatus = useCallback(
    (itemId: string, status: CheckpointObservationStatus | null) => {
      setState((prev) => {
        const cur = prev.developmentalPreVisit ?? {
          statuses: {},
          regressionConcern: false,
          parentNotesFa: '',
        };
        const nextStatuses = { ...cur.statuses };
        if (status === null) {
          delete nextStatuses[itemId];
        } else {
          nextStatuses[itemId] = status;
        }
        return {
          ...prev,
          developmentalPreVisit: {
            ...cur,
            statuses: nextStatuses,
            updatedAtLabelFa: `امروز ${currentTimeFa()}`,
          },
        };
      });
    },
    [setState],
  );

  const setDevelopmentalRegressionConcern = useCallback(
    (concern: boolean) => {
      setState((prev) => {
        const cur = prev.developmentalPreVisit ?? {
          statuses: {},
          regressionConcern: false,
          parentNotesFa: '',
        };
        return {
          ...prev,
          developmentalPreVisit: {
            ...cur,
            regressionConcern: concern,
            updatedAtLabelFa: `امروز ${currentTimeFa()}`,
          },
        };
      });
    },
    [setState],
  );

  const setDevelopmentalParentNotes = useCallback(
    (notesFa: string) => {
      setState((prev) => {
        const cur = prev.developmentalPreVisit ?? {
          statuses: {},
          regressionConcern: false,
          parentNotesFa: '',
        };
        return {
          ...prev,
          developmentalPreVisit: {
            ...cur,
            parentNotesFa: notesFa.slice(0, 1500),
            updatedAtLabelFa: `امروز ${currentTimeFa()}`,
          },
        };
      });
    },
    [setState],
  );

  const setVaccineBirthDateEpochMs = useCallback(
    (epochMs: number | null) => {
      const age = resolveClinicalAge({ ageMonthsExact: null, birthDateEpochMs: epochMs, birthDateOrAgeFa: '' });
      if (epochMs !== null && age.status !== 'known') {
        notify(age.messageFa || 'تاریخ تولد معتبر کودک را ثبت کنید.', 'danger');
        return;
      }
      setState((prev) => ({
        ...prev,
        vaccineBirthDateEpochMs: epochMs,
        childProfile: {
          ...prev.childProfile,
          birthDateEpochMs: epochMs,
          ...(epochMs !== null ? {
            ageMonthsExact: null,
            birthDateOrAgeFa: '',
            ageBand: ageBandFromMonths(age.ageMonths) ?? prev.childProfile.ageBand,
          } : {}),
        },
      }));
      if (epochMs) {
        notify('تاریخ تولد و زمان‌بندی واکسیناسیون به‌روزرسانی شد.', 'success');
      }
    },
    [notify, setState],
  );

  const markVaccineAdministered = useCallback(
    (vaccineId: string, administeredDateEpochMs: number, facilityNameFa?: string) => {
      setState((prev) => ({
        ...prev,
        vaccineRecords: {
          ...prev.vaccineRecords,
          [vaccineId]: {
            ...(prev.vaccineRecords[vaccineId] || { vaccineId }),
            vaccineId,
            administeredDateEpochMs,
            isDeferred: false,
            facilityNameFa,
            updatedAtMs: Date.now(),
          },
        },
      }));
      notify('تزریق واکسن ثبت شد.', 'success');
    },
    [notify, setState],
  );

  const clearVaccineRecord = useCallback((vaccineId: string) => {
    setState((prev) => {
      const next = { ...prev.vaccineRecords };
      delete next[vaccineId];
      return { ...prev, vaccineRecords: next };
    });
  }, [setState]);

  const toggleVaccineDeferred = useCallback((vaccineId: string) => {
    setState((prev) => {
      const cur = prev.vaccineRecords[vaccineId];
      return {
        ...prev,
        vaccineRecords: {
          ...prev.vaccineRecords,
          [vaccineId]: {
            ...(cur || { vaccineId }),
            vaccineId,
            isDeferred: !cur?.isDeferred,
            updatedAtMs: Date.now(),
          },
        },
      };
    });
  }, [setState]);

  const setVaccineReminders = useCallback((vaccineReminders: VaccineReminderSettings) => {
    setState((prev) => ({ ...prev, vaccineReminders }));
  }, [setState]);

  const vaccineSummary = useMemo(
    () =>
      resolveVaccineSchedule(
        Object.values(state.vaccineRecords),
        state.vaccineBirthDateEpochMs,
        state.vaccineReminders,
      ),
    [state.vaccineRecords, state.vaccineBirthDateEpochMs, state.vaccineReminders],
  );

  const toggleMedSafetyItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checkedMedSafetyIds: prev.checkedMedSafetyIds.includes(id)
        ? prev.checkedMedSafetyIds.filter((x) => x !== id)
        : [...prev.checkedMedSafetyIds, id],
    }));
  }, [setState]);

  const toggleHygieneItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checkedHygieneIds: toggleChecklistItemToday(prev.checkedHygieneIds, id),
    }));
  }, [setState]);

  const checkedHygieneIds = useMemo(
    () => checkedChecklistItemsToday(state.checkedHygieneIds, timelineNowMs),
    [state.checkedHygieneIds, timelineNowMs],
  );

  const toggleBookmark = useCallback(
    (slug: string) => {
      setState((prev) => {
        const exists = prev.bookmarkedSlugs.includes(slug);
        notify(exists ? 'از فهرست نشان‌شده‌ها حذف شد.' : 'مطلب ذخیره و نشان شد.', 'info');
        return {
          ...prev,
          bookmarkedSlugs: exists
            ? prev.bookmarkedSlugs.filter((s) => s !== slug)
            : [...prev.bookmarkedSlugs, slug],
        };
      });
    },
    [notify, setState],
  );

  const toggleTreatmentSlot = useCallback((medId: string, slotIndex: number) => {
    setState((prev) => {
      const plan = normalizePlanForToday(prev.treatmentPlan);
      const nextMeds = plan.medications.map((med) => {
        if (med.id !== medId) return med;
        const nextSlots = { ...med.completedSlotTimesFa };
        if (nextSlots[slotIndex]) {
          delete nextSlots[slotIndex];
        } else {
          nextSlots[slotIndex] = currentTimeFa();
        }
        return { ...med, completedSlotTimesFa: nextSlots };
      });
      return {
        ...prev,
        treatmentPlan: {
          ...plan,
          lastCheckoffDayKey: currentDayKey(),
          medications: nextMeds,
        },
      };
    });
  }, [setState]);

  const upsertTreatmentMedication = useCallback(
    (med: TreatmentMedicationItem) => {
      setState((prev) => {
        const plan = normalizePlanForToday(prev.treatmentPlan);
        const exists = plan.medications.some((m) => m.id === med.id);
        const nextMeds = exists
          ? plan.medications.map((m) => (m.id === med.id ? med : m))
          : [...plan.medications, med];
        return { ...prev, treatmentPlan: { ...plan, medications: nextMeds } };
      });
      notify('فهرست دارویی برنامه درمانی به‌روزرسانی شد.', 'success');
    },
    [notify, setState],
  );

  const deleteTreatmentMedication = useCallback(
    (medId: string) => {
      setState((prev) => ({
        ...prev,
        treatmentPlan: {
          ...prev.treatmentPlan,
          medications: prev.treatmentPlan.medications.filter((m) => m.id !== medId),
        },
      }));
      notify('دارو از برنامه درمانی حذف شد.', 'info');
    },
    [notify, setState],
  );

  const toggleTreatmentReminders = useCallback(() => {
    setState((prev) => ({
      ...prev,
      treatmentPlan: {
        ...prev.treatmentPlan,
        smartRemindersEnabled: !prev.treatmentPlan.smartRemindersEnabled,
      },
    }));
  }, [setState]);

  const resetTreatmentToday = useCallback(() => {
    setState((prev) => ({
      ...prev,
      treatmentPlan: {
        ...prev.treatmentPlan,
        lastCheckoffDayKey: currentDayKey(),
        medications: prev.treatmentPlan.medications.map((m) => ({
          ...m,
          completedSlotTimesFa: {},
        })),
      },
    }));
    notify('تیک نوبت‌های امروز بازنشانی شد.', 'info');
  }, [notify, setState]);

  const saveVisitDraft = useCallback(
    (titleFa: string, draftTextFa: string) => {
      const entry: SavedVisitDraft = {
        id: `visit_${Date.now()}`,
        titleFa,
        draftTextFa,
        createdAtLabelFa: `امروز ${currentTimeFa()}`,
      };
      setState((prev) => ({ ...prev, savedVisitDrafts: [entry, ...prev.savedVisitDrafts] }));
      notify('خلاصه ویزیت پزشک ذخیره شد.', 'success');
    },
    [notify, setState],
  );

  const deleteVisitDraft = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedVisitDrafts: prev.savedVisitDrafts.filter((d) => d.id !== id),
    }));
  }, [setState]);

  const saveNutritionPlan = useCallback(
    (plan: NutritionPlan) => {
      setState((prev) => ({ ...prev, nutritionPlans: [plan, ...prev.nutritionPlans.slice(0, 9)] }));
      notify('برنامه غذایی در تاریخچه ذخیره شد.', 'success');
    },
    [notify, setState],
  );

  const saveSyrupScan = useCallback(
    (scan: SavedSyrupScan) => {
      setState((prev) => ({ ...prev, savedSyrupScans: [scan, ...prev.savedSyrupScans.slice(0, 14)] }));
      notify('ثبت شربت اسکن‌شده ذخیره شد.', 'success');
    },
    [notify, setState],
  );

  const addPharmacistConsultation = useCallback(
    (consultation: PharmacistConsultation) => {
      setState((prev) => ({
        ...prev,
        pharmacistConsultations: [consultation, ...prev.pharmacistConsultations],
      }));
      notify('پرسش شما در حافظه همین دستگاه ثبت شد (ارسال ابری فعال نیست).', 'info');
    },
    [notify, setState],
  );

  const replyPharmacistConsultation = useCallback(
    (id: string, replyFa: string) => {
      setState((prev) => ({
        ...prev,
        pharmacistConsultations: prev.pharmacistConsultations.map((item) =>
          item.id === id
            ? {
                ...item,
                pharmacistReplyFa: replyFa,
                statusFa: 'پاسخ‌داده‌شده (ثبت محلی)',
                repliedAtLabelFa: `امروز ${currentTimeFa()}`,
              }
            : item,
        ),
      }));
      notify('یادداشت پاسخ در میز داروساز ذخیره شد.', 'success');
    },
    [notify, setState],
  );

  const addCareCard = useCallback(
    (card: CareCardEntry) => {
      setState((prev) => ({ ...prev, careCards: [card, ...prev.careCards] }));
      notify('کارت مراقبت جدید ساخته شد.', 'success');
    },
    [notify, setState],
  );

  const deleteCareCard = useCallback((id: string) => {
    setState((prev) => ({ ...prev, careCards: prev.careCards.filter((c) => c.id !== id) }));
  }, [setState]);

  const saveLabReview = useCallback(
    (record: SavedLabReviewRecord) => {
      setState((prev) => ({
        ...prev,
        savedLabReviews: [record, ...prev.savedLabReviews.filter((r) => r.id !== record.id)].slice(0, 60),
      }));
      notify('گزارش ساختاریافته آزمایش در پرونده کودک ذخیره شد.', 'success');
    },
    [notify, setState],
  );

  const deleteLabReview = useCallback((id: string) => {
    setState((prev) => ({ ...prev, savedLabReviews: prev.savedLabReviews.filter((r) => r.id !== id) }));
  }, [setState]);

  const saveCareFollowUp = useCallback(
    (record: SavedCareFollowUpRecord) => {
      setState((prev) => ({
        ...prev,
        savedCareFollowUps: [record, ...prev.savedCareFollowUps.filter((r) => r.id !== record.id)].slice(0, 60),
      }));
      notify(
        record.sentToPharmacistQueue
          ? 'پیگیری در پرونده کودک ذخیره و به صف بازبینی داروساز ارسال شد.'
          : 'گزارش پیگیری در پرونده کودک ذخیره شد.',
        'success',
      );
    },
    [notify, setState],
  );

  const deleteCareFollowUp = useCallback((id: string) => {
    setState((prev) => ({ ...prev, savedCareFollowUps: prev.savedCareFollowUps.filter((r) => r.id !== id) }));
  }, [setState]);

  const saveClinicalSignOff = useCallback(
    (record: ClinicalSignOffRecord) => {
      setState((prev) => ({
        ...prev,
        clinicalSignOffs: [record, ...prev.clinicalSignOffs.filter((r) => r.drugId !== record.drugId)].slice(0, 100),
      }));
      notify('امضای بازبینی بالینی در دفترچه ممیزی این نسخه ثبت شد.', 'success');
    },
    [notify, setState],
  );

  const clearAllSavedLocalData = useCallback(async () => {
    try {
      const epoch = await clearLocalSnapshot(window.localStorage, browserStorageLock, crypto.randomUUID());
      resetToEpoch(epoch);
      setPersistenceIssue(null);
      notify('اطلاعات محلی حذف شد؛ فرم‌ها و تب‌های باز نیز بازنشانی شدند.', 'info');
    } catch {
      setPersistenceIssue('حذف اطلاعات انجام نشد. دسترسی مرورگر به فضای ذخیره‌سازی را بررسی و دوباره تلاش کنید.');
      notify('حذف اطلاعات تأیید نشد.', 'danger');
    }
  }, [notify, resetToEpoch]);

  const createLocalBackup = useCallback(async (passphrase: string) => {
    if (recoveryIssueRef.current) throw new Error('LOCAL_DATA_RECOVERY_REQUIRED');
    const { storageEpoch, ...snapshot } = state;
    if (currentStorageEpoch(window.localStorage) !== storageEpoch) throw new Error('LOCAL_DATA_CHANGED');
    const encrypted = await createEncryptedLocalBackup(snapshot, passphrase);
    if (currentEpochRef.current !== storageEpoch || currentStorageEpoch(window.localStorage) !== storageEpoch) {
      throw new Error('LOCAL_DATA_CHANGED');
    }
    return encrypted;
  }, [state]);

  const restoreLocalBackup = useCallback(async (snapshot: LocalBackupSnapshot, expectedEpoch: string) => {
    const reviewed = prepareLocalBackupForRestore(snapshot);
    const replacement: PersistedState = {
      ...reviewed,
      savedLabReviews: reviewed.savedLabReviews ?? [],
      savedCareFollowUps: reviewed.savedCareFollowUps ?? [],
      clinicalSignOffs: reviewed.clinicalSignOffs ?? [],
      developmentalPreVisit: reviewed.developmentalPreVisit ?? {
        statuses: {},
        regressionConcern: false,
        parentNotesFa: '',
      },
      storageEpoch: crypto.randomUUID(),
      onboardingSeen: true,
      treatmentPlan: normalizePlanForToday(reviewed.treatmentPlan),
    };
    const epoch = await replaceLocalSnapshot(window.localStorage, browserStorageLock, expectedEpoch, replacement);
    resetToEpoch(epoch);
    setPersistenceIssue(null);
    notify('فایل پشتیبان جایگزین اطلاعات محلی شد. سن، وزن و برچسب داروها را دوباره بررسی کنید.', 'info');
  }, [notify, resetToEpoch]);

  const value: ManoContextValue = {
    dataGeneration: state.storageEpoch,
    persistenceIssue: recoveryIssue ?? persistenceIssue,
    route,
    navigate,
    workspaceRole,
    enterPharmacistWorkspace,
    returnToFamilyWorkspace,
    theme: state.theme,
    toggleTheme,
    homeViewStyle: state.homeViewStyle,
    setHomeViewStyle,
    onboardingSeen: state.onboardingSeen,
    completeOnboarding,
    childProfile: state.childProfile,
    updateChildProfile,
    feverLogs: state.feverLogs,
    doseLogs: state.doseLogs,
    timelineSnapshot,
    activeHighFeverAlert,
    dismissHighFeverAlert: () => setActiveHighFeverAlert(null),
    addTempLog,
    deleteTempLog,
    addDoseLog,
    deleteDoseLog,
    growthMeasurements: state.growthMeasurements,
    addGrowthMeasurement,
    deleteGrowthMeasurement,
    checkedMilestones: state.checkedMilestones,
    toggleMilestone,
    developmentalPreVisit: state.developmentalPreVisit ?? {
      statuses: {},
      regressionConcern: false,
      parentNotesFa: '',
    },
    setDevelopmentalCheckpointStatus,
    setDevelopmentalRegressionConcern,
    setDevelopmentalParentNotes,
    vaccineBirthDateEpochMs: state.vaccineBirthDateEpochMs,
    setVaccineBirthDateEpochMs,
    vaccineRecords: state.vaccineRecords,
    markVaccineAdministered,
    clearVaccineRecord,
    toggleVaccineDeferred,
    vaccineReminders: state.vaccineReminders,
    setVaccineReminders,
    vaccineSummary,
    checkedMedSafetyIds: state.checkedMedSafetyIds,
    toggleMedSafetyItem,
    checkedHygieneIds,
    toggleHygieneItem,
    bookmarkedSlugs: state.bookmarkedSlugs,
    toggleBookmark,
    treatmentPlan: state.treatmentPlan,
    toggleTreatmentSlot,
    upsertTreatmentMedication,
    deleteTreatmentMedication,
    toggleTreatmentReminders,
    resetTreatmentToday,
    savedVisitDrafts: state.savedVisitDrafts,
    saveVisitDraft,
    deleteVisitDraft,
    nutritionPlans: state.nutritionPlans,
    saveNutritionPlan,
    savedSyrupScans: state.savedSyrupScans,
    saveSyrupScan,
    pharmacistConsultations: state.pharmacistConsultations,
    addPharmacistConsultation,
    replyPharmacistConsultation,
    careCards: state.careCards,
    addCareCard,
    deleteCareCard,
    savedLabReviews: state.savedLabReviews,
    saveLabReview,
    deleteLabReview,
    savedCareFollowUps: state.savedCareFollowUps,
    saveCareFollowUp,
    deleteCareFollowUp,
    clinicalSignOffs: state.clinicalSignOffs,
    saveClinicalSignOff,
    searchOpen,
    setSearchOpen,
    toasts,
    notify,
    clearAllSavedLocalData,
    createLocalBackup,
    restoreLocalBackup,
  };

  return <ManoContext.Provider value={value}>{children}</ManoContext.Provider>;
};

export function useMano() {
  const ctx = useContext(ManoContext);
  if (!ctx) throw new Error('useMano must be used inside ManoProvider');
  return ctx;
}

export function useOptionalMano() {
  return useContext(ManoContext);
}
