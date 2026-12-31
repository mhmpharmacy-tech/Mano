import { PharmacistStorageReferences, type StorageReference } from '../components/PharmacistStorageReferences.tsx';
import { groupPharmacistQueue } from '../domain/pharmacistCareQueue.ts';
import {CareInstructionFields} from '../components/CareInstructionFields.tsx';
import {structuredCareDirections,clearStructuredCareFields} from '../domain/structuredCareDirections.ts';
import {FollowupScheduleFields,FollowupScheduleDisplay,selectedFollowupSchedule,type FollowupSchedule} from '../components/FollowupSchedule.tsx';
import {FamilyPushDevice,type PushDeviceStatus} from '../components/FamilyPushDevice.tsx';
import { CareReminderFields,CareReminderDisplay,selectedCareReminder,type CareReminderPlan } from '../components/CareReminderFields.tsx';
import { CurrentCareReminders } from '../components/CurrentCareReminders.tsx';
import { CareCardPhotoSelect,CareCardPackagePhoto,CarePackageMatch,selectedCareCardPhoto,type CarePhotoBinding } from '../components/CareCardPackagePhoto.tsx';
import { MultiMedicineDraft } from '../components/MultiMedicineDraft.tsx';
import { ConsultationNotifications } from '../components/ConsultationNotifications.tsx';
import { ChildTrackingPanel, type TrackingRecord } from '../components/ChildTrackingPanel.tsx';
import { LabRangeWorksheet } from '../components/FamilyCareIntake.tsx';
import { ChildProfileRevisionPanel, type ProfileRevision } from '../components/ChildProfileRevisionPanel.tsx';
import { UnifiedProductReviewDesk } from '../components/UnifiedProductReviewDesk.tsx';
import React, { useEffect, useRef, useState } from 'react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Printer,
  ShieldAlert,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { atlasQuestionDraft } from '../domain/publicAtlasProduct.ts';
import { explicitCareEntryRole, routeToHash } from '../navigation/routes.ts';
import { familyEntryQr } from '../domain/familyEntryQr.ts';
import { familySmsDraft } from '../domain/familySmsDraft.ts';
import type { CareSurface } from '../components/PrivateCarePanel.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { PrivateLiquidConsistency } from '../components/PrivateLiquidConsistency.tsx';
import { CARE_INSTRUCTION_LIMIT, composeCareInstructions, LIQUID_DIRECTION_LIMIT } from '../domain/careHandover.ts';
import { PrivateCardReview } from '../components/PrivateCardReview.tsx';
import { issuedLiquidDoseDisplay, type IssuedLiquidDose } from '../domain/issuedLiquidDose.ts';
import { selectedPatientSnapshot, snapshotFormKeys, type CarePatientSnapshot } from '../domain/carePatientSnapshot.ts';
import { selectedOralSyringe, syringeFormKeys, type OralSyringe } from '../domain/oralSyringe.ts';
import { OralSyringeGuide, OralVolumeUnitsGuide } from '../components/OralSyringeGuide.tsx';
import { careCaseHistory, type HistoryEvent } from '../domain/careCaseHistory.ts';
import { FamilyEmailLogin } from '../components/FamilyEmailLogin.tsx';
import { StaffEmailLogin } from '../components/StaffEmailLogin.tsx';
import { FamilyPhoneLogin,FamilyPhoneBinding } from '../components/FamilyPhoneAccess.tsx';

type Account = { role: 'family' | 'pharmacist'; label: string; context: string };
type Child = { id: string; alias: string; ageMonths: number; ageRecordedAt?: string };
type CardItem = { oralSyringe?: OralSyringe; patientSnapshot?: CarePatientSnapshot; liquidDose?: IssuedLiquidDose; medicine: string; strength: string; instructions: string; followUp: string; photo?: CarePhotoBinding; reminder?: CareReminderPlan };
type Card = CardItem & { issuerLabel?: string; issuedAt: string; items?: CardItem[]; followupSchedule?: FollowupSchedule };
type Row = {
  id: string; childId: string; alias: string; ageMonths: number; ageRecordedAt?: string; pharmacy: string; question: string; sharedAt: string; withdrawn: boolean;
  isReplacement: boolean; replacementRequested: boolean;
  card: Card | null; recall: { reason: string; recalledAt: string; acknowledgedAt: string | null } | null; messages: { id: string; role: Account['role']; text: string; at: string }[];
};
type LabRecord = {
  id: string; childId: string; alias: string;
  panelId: 'cbc' | 'crp' | 'urine' | 'electrolytes' | 'bilirubin' | 'thyroid' | 'other';
  panelLabel: string; summaryText: string; urgency: 'routine' | 'physician_review' | 'urgent_115';
  measuredDate: string; createdAt: string;
};
type FollowupRecord = {
  id: string; childId: string; alias: string; caseId: string | null;
  symptomTrend: 'improving' | 'unchanged' | 'worsening';
  adherence: 'as_directed' | 'missed_or_partial' | 'refused_or_vomited' | 'not_started';
  actionLevel: 'continue_home_monitoring' | 'pharmacist_review' | 'physician_today' | 'emergency_115';
  noteText: string; createdAt: string; shareConsentVersion?: string | null; acknowledgedAt?: string; reply?: {messageId:string;text:string;at:string};
};
type NoticeEmailPreference = { verified: boolean; enabled: boolean; reminderEnabled?: boolean };
type NoticeEmailState = { caseId: string; kind: 'card'|'replacement'|'recall'|'message'|'reminder'; state: 'pending'|'cancelled'|'sending'|'accepted'|'uncertain'; createdAt: string };
const noticeKinds: Record<NoticeEmailState['kind'],string> = {card:'کارت مراقبت',replacement:'کارت اصلاحی',recall:'هشدار ابطال',message:'پیام داروساز',reminder:'یادآور برنامه مراقبت'};
const noticeStates: Record<NoticeEmailState['state'],string> = {pending:'در صف',cancelled:'لغو شد',sending:'در حال ارسال',accepted:'پذیرفته‌شده توسط سرویس ایمیل',uncertain:'نتیجه ارسال نامشخص'};
type HandoverEvent = {caseId:string;source:'family'|'pharmacist';decision:'granted'|'revoked';version:'handover-v1';createdAt:string};
type Workspace = { followupRepliesAvailable?:boolean; followupReceiptsAvailable?:boolean; handoverAuditAvailable?:boolean; handoverConsentEvents?:HandoverEvent[]; pushDevice?: PushDeviceStatus; noticeEmailPreference?: NoticeEmailPreference; noticeEmailStates?: NoticeEmailState[]; children: Child[]; pharmacies: { id: string; name: string }[]; cases: Row[]; labs?: LabRecord[]; followups?: FollowupRecord[]; profileRevisions?: ProfileRevision[]; trackingRecords?: TrackingRecord[] };
const titles = { profile: 'حساب مستقل مراقبت داروخانه', desk: 'درخواست و پیگیری با داروساز', cards: 'کارت‌ها و پیگیری‌های داروخانه' };
const surfaceDescriptions: Record<CareSurface, string> = {
  profile: 'مدیریت پرونده کودک، کلید عبور و ارتباط مستقیم با داروخانه',
  desk: 'ثبت درخواست غیرفوری، بررسی ایمنی غلظت داروساز و پیگیری پاسخ',
  cards: 'مرور کارت‌های مراقبت صادرشده، خلاصه آزمایش‌ها و پیگیری ساختارمند منزل',
};
const button = 'inline-flex items-center justify-center gap-1.5 min-h-11 rounded-xl border border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] px-3.5 text-sm font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-primary-soft-hover)]';
const section = 'mano-sheet-section space-y-3';
const inputStyle = 'mano-input mt-1';
const labels = { alias: 'لقب کودک', ageMonths: 'سن هنگام ثبت (ماه)', question: 'پرسش غیرفوری', medicine: 'نام دارو', strength: 'غلظت یا قدرت', instructions: 'دستور مصرف', followUp: 'برنامه پیگیری', text: 'متن پیام', reason: 'علت ابطال و اقدام بعدی', panelLabel: 'عنوان آزمایش یا پنل', measuredDate: 'تاریخ انجام آزمایش', summaryText: 'خلاصه مقادیر و مشاهده والد', noteText: 'یادداشت پیگیری در منزل' };
const cardFields = ['medicine', 'strength', 'instructions', 'followUp'] as const;
const labPanelLabels: Record<LabRecord['panelId'], string> = { cbc: 'CBC / خون‌شناسی', crp: 'CRP / التهاب', urine: 'آزمایش و کشت ادرار', electrolytes: 'الکترولیت‌ها', bilirubin: 'بیلی‌روبین نوزاد', thyroid: 'تیروئید (TSH/T4)', other: 'سایر آزمایش‌ها' };
const labUrgencyLabels: Record<LabRecord['urgency'], string> = { routine: 'مرور عادی در ویزیت بعدی', physician_review: 'نیازمند بررسی پزشک', urgent_115: 'علائم هشدار / اورژانس اطفال' };
const trendLabels: Record<FollowupRecord['symptomTrend'], string> = { improving: 'رو به بهبود', unchanged: 'بدون تغییر', worsening: 'بدتر شدن علائم' };
const adherenceLabels: Record<FollowupRecord['adherence'], string> = { as_directed: 'طبق دستور مصرف شده', missed_or_partial: 'نوبت فراموش‌شده یا ناقص', refused_or_vomited: 'امتناع یا استفراغ پس از مصرف', not_started: 'هنوز شروع نشده' };
const actionLabels: Record<FollowupRecord['actionLevel'], string> = { continue_home_monitoring: 'ادامه پایش در منزل', pharmacist_review: 'مشورت با داروساز', physician_today: 'ویزیت پزشک امروز', emergency_115: 'مراجعه فوری / اورژانس' };
const dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short', timeStyle: 'short' });
const ageDateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });
function ageRecordedLabel(value?: string) {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? `تاریخ ثبت سن: ${ageDateFormat.format(date)}` : 'تاریخ ثبت سن نامشخص است';
}

function getLabUrgencyBadgeClass(urgency: LabRecord['urgency']): string {
  switch (urgency) {
    case 'urgent_115':
      return 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]';
    case 'physician_review':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';
    default:
      return 'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]';
  }
}

function getTrendBadgeClass(trend: FollowupRecord['symptomTrend']): string {
  switch (trend) {
    case 'worsening':
      return 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]';
    case 'unchanged':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';
    default:
      return 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]';
  }
}

function getActionBadgeClass(action: FollowupRecord['actionLevel']): string {
  switch (action) {
    case 'emergency_115':
      return 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]';
    case 'physician_today':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]';
    case 'pharmacist_review':
      return 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]';
    default:
      return 'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]';
  }
}

function Field({ name, max, placeholder, initialValue }: { name: keyof typeof labels; max: number; placeholder?: string; initialValue?: string }) {
  const multiline = name === 'instructions' || name === 'question' || name === 'text' || name === 'reason' || name === 'summaryText' || name === 'noteText';
  return <label className="block text-sm">{labels[name]}
    {multiline ? <textarea name={name} required maxLength={max} placeholder={placeholder} defaultValue={initialValue} className={inputStyle} /> :
      <input name={name} required maxLength={max} placeholder={placeholder} type={name === 'ageMonths' ? 'number' : 'text'}
        min={name === 'ageMonths' ? 0 : undefined} max={name === 'ageMonths' ? 215 : undefined} className={inputStyle} />}
  </label>;
}

function CareIssueForm({ onSubmit, guestMode=false, guestAutoEnabled=false }: { onSubmit: React.FormEventHandler<HTMLFormElement>; guestMode?:boolean; guestAutoEnabled?:boolean }) {
  const [mode, setMode] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [syringeRevision,setSyringeRevision]=useState(0);
  return <form className="min-w-0 space-y-4 rounded-2xl border border-[var(--mano-plum-border)] bg-[var(--mano-surface)] p-3 sm:p-4" data-testid="private-care-issue-form" onChange={e => {
    const target=e.target;
    if(target instanceof HTMLInputElement&&['medicine','strength'].includes(target.name))setSyringeRevision(v=>v+1);
    if (target instanceof HTMLInputElement && target.type === 'checkbox' && !['structuredCareEnabled','care_snapshotEnabled','care_syringeEnabled'].includes(target.name)) return;
    const values=new FormData(e.currentTarget);
    setMode(String(values.get('reviewMode') ?? ''));
    setPreview(composeCareInstructions(values.get('reviewMode'), structuredCareDirections(Object.fromEntries(values)), values.get('review_enteredMg'), values.get('review_enteredMl')));
    for (const name of ['attested','patientReviewed','productReviewed','regimenReviewed','riskReviewed']) {
      const input=e.currentTarget.elements.namedItem(name);
      if (input instanceof HTMLInputElement) input.checked=false;
    }
  }} onSubmit={onSubmit}>
    <div className="rounded-xl bg-[var(--mano-primary-soft)] p-3 space-y-1" data-testid="quick-handover-guide">
      <h5 className="font-extrabold text-[var(--mano-primary)]">صدور کارت هنگام تحویل دارو</h5>
      <p className="text-xs leading-6">۱. تطبیق فرآورده و غلظت · ۲. ثبت دستور و پیگیری · ۳. بازبینی و صدور. نام و غلظت را می‌توانید از مرجع تصویری به فرم منتقل کنید.</p>
      <p className="text-xs leading-6">سن و وزن فعلی کودک و خود بسته دارو را در داروخانه بررسی کنید.</p>
    </div>
    {guestMode?<div className="space-y-2"><label className="block text-sm">شماره همراه تأییدشده خانواده<input name="guestPhone" type="tel" dir="ltr" autoComplete="off" required maxLength={16} className={inputStyle}/></label><label className="flex min-h-11 items-start gap-2 text-sm"><input required name="guestConsent" type="checkbox"/> شماره را با خانواده بررسی کردم و خانواده با ارسال لینک و کد به همین شماره موافقت کرده است.</label>{guestAutoEnabled&&<label className="flex min-h-11 items-start gap-2 text-sm"><input name="guestAutoSms" type="checkbox"/>ارسال خودکار همین پیامک، بدون اطلاعات دارویی</label>}<p className="text-xs">سن، وزن و تاریخ اندازه‌گیری در بخش بازبینی الزامی است. فقط داده آزمایشی تا تأیید نهایی سرویس.</p></div>:<CareCardPhotoSelect />}
    <div className="grid min-w-0 gap-3 sm:grid-cols-2"><Field name="medicine" max={120} /><Field name="strength" max={100} /></div>
    <label className="block text-sm">
      {mode === 'liquid' ? 'زمان‌بندی، روش مصرف و هشدارها (بدون تکرار مقدار هر نوبت)' : 'دستور مصرف'}
      <textarea name="instructions" required maxLength={mode === 'liquid' ? LIQUID_DIRECTION_LIMIT : CARE_INSTRUCTION_LIMIT} className={inputStyle}/>
    </label>
    <CareInstructionFields />
    <Field name="followUp" max={120} />
    {!guestMode&&<><CareReminderFields /><FollowupScheduleFields /></>}
    <PrivateCardReview syringeRevision={syringeRevision} />
    <section className="space-y-1 rounded-xl border p-3" aria-label="پیش‌نمایش دستور خانواده و برچسب">
      <h5 className="font-bold">پیش‌نمایش دستور خانواده و برچسب</h5>
      <p className="min-w-0 whitespace-pre-wrap break-words text-base leading-7" data-testid="private-care-instructions-preview">{preview ?? 'برای دیدن پیش‌نمایش، دستور مصرف و مقادیر لازم را وارد کنید.'}</p>
      <p className="text-xs">نمایش پیش‌نویس به معنی تأیید بالینی نیست. متن و قدرت دارو را پیش از صدور تطبیق دهید.</p>
    </section>
    <label className="flex min-h-[48px] items-start gap-3 rounded-xl border border-[var(--mano-plum-border)] p-3 text-sm leading-6"><input required type="checkbox" name="attested" className="mt-1 h-5 w-5 shrink-0 accent-[var(--mano-primary)]" /> <span>پرونده و دستور این کارت را شخصاً بررسی و تأیید کردم.</span></label>
    <button type="submit" className={button + " w-full min-h-[48px] sm:w-auto"} >{guestMode?'صدور کارت مهمان و آماده‌سازی پیامک':'صدور کارت مراقبت'}</button>
  </form>;
}

const historyLabels:Record<HistoryEvent['kind'],string>={
  request:'ثبت درخواست مراقبت',
  'replacement-request':'ثبت درخواست کارت اصلاحی',
  issued:'صدور کارت توسط داروساز',
  recalled:'ابطال کارت مراقبت',
  'recall-ack':'ثبت تأیید دریافت هشدار',
  followup:'ثبت گزارش پیگیری خانواده',
};

function CaseHistory({row,followups}:{row:Row;followups:FollowupRecord[]}){
  const events=careCaseHistory(row,followups);
  return <section className="rounded-2xl border border-[var(--mano-border)] p-4 space-y-3" data-testid="case-care-history">
    <h5 className="font-extrabold">تاریخچه این پرونده</h5>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">فقط رویدادهای موجود در پرونده فعلی نمایش داده می‌شوند؛ تاریخچه به معنی تأیید مصرف یا اجازه تکرار درمان نیست.</p>
    {row.withdrawn && <p className="text-sm font-bold">سابقه لغو دسترسی (زمان دقیق در دسترس نیست)</p>}
    {row.replacementRequested && <p className="text-sm font-bold">درخواست کارت اصلاحی ثبت شده؛ وضعیت کارت قبلی تغییر نمی‌کند.</p>}
    {events.length ? <ol className="space-y-3 border-s-2 border-[var(--mano-border)] ps-4">{events.map(event=><li key={event.key} className="relative">
      <span className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[var(--mano-primary)]" aria-hidden="true"/>
      <p className={'text-sm font-semibold '+(event.kind==='recalled'?'text-[var(--mano-danger)]':'')}>{historyLabels[event.kind]}</p>
      <time className="text-xs text-[var(--mano-muted)]" dateTime={event.at}>{new Date(event.at).toLocaleString('fa-IR',{timeZone:'Asia/Tehran'})}</time>
    </li>)}</ol>:<p className="text-sm">رویداد دارای تاریخ در دسترس نیست.</p>}
    <p className="text-xs leading-6 text-[var(--mano-muted)]">زمان‌ها به وقت تهران هستند. گزارش خصوصی خانواده یا پرونده دیگر در این مسیر نمایش داده نمی‌شود.</p>
  </section>;
}

function HandoverAudit({events,available}:{events:HandoverEvent[];available:boolean}){
  return <div data-testid="handover-audit" className="space-y-2">
    {!available?<p className="text-xs">ثبت رضایت در این سرور در دسترس نیست.</p>:events.length===0?<p className="text-xs">هنوز رضایتی ثبت نشده است.</p>:<details open={events[0].decision==='revoked'}>
      <summary className="text-sm font-bold">{events[0].decision==='granted'?'رضایت ثبت شده':'رضایت پس گرفته شده'} · {events[0].source==='family'?'توسط خانواده':'به گزارش داروساز'}</summary>
      <ol className="mt-2 space-y-1 text-xs">{events.map((event,i)=><li key={event.createdAt+':'+i}>{event.decision==='granted'?'ثبت رضایت':'پس گرفتن رضایت'} · {event.source==='family'?'خانواده':'گزارش داروساز'} · <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString('fa-IR',{timeZone:'Asia/Tehran'})}</time></li>)}</ol>
      <p className="text-xs">آخرین ۲۰ رویداد موجود، به وقت تهران</p>
    </details>}
  </div>;
}

// Copy-only handoff. No SMS SDK, phone collection or automatic provider call.
// The case variant is displayed only in the consent-gated issued-card section.
function FamilySmsCopy({caseId}:{caseId?:string}) {
  const [smsConsent,setSmsConsent]=useState(false);
  const [status,setStatus]=useState('');
  let draft: string;
  try {draft=familySmsDraft(caseId===undefined?'invite':'card',caseId);}
  catch {return <p role="status" className="text-xs">لینک معتبر نیست؛ پیامک آماده نشد.</p>;}
  return <details className="no-print rounded-xl border border-[var(--mano-border)] p-3 space-y-3" data-testid={caseId?'card-sms-draft':'family-invite-sms-draft'}>
    <summary className="cursor-pointer min-h-11 font-bold">{caseId?'پیامک لینک همین کارت':'دعوت خانواده به مانو با پیامک'}</summary>
    <p className="text-sm leading-7">{caseId?'جزئیات کارت فقط پس از ورود صاحب همان پرونده دیده می‌شود.':'این دعوت عمومی برای خانواده‌ای است که هنوز حساب ندارد؛ کارت خصوصی به حساب تازه به‌طور خودکار متصل نمی‌شود.'}</p>
    <p className="text-xs leading-6">ارسال دستی از پنل پیامک؛ هیچ پیامکی خودکار ارسال نمی‌شود. ابتدا شماره را با خود خانواده تطبیق دهید و رضایت مستقل پیامکی بگیرید. در محیط آزمایشی فقط داده ساختگی.</p>
    <label className="flex items-start gap-2 min-h-11 text-sm"><input type="checkbox" checked={smsConsent} onChange={e=>{setSmsConsent(e.target.checked);setStatus('');}}/> خانواده برای همین پیامک رضایت داده و شماره مقصد تطبیق داده شده است.</label>
    {smsConsent && <>
      <label className="block text-xs">متن آماده پیامک<textarea readOnly dir="auto" rows={3} value={draft} className="mano-input mt-1 w-full" onFocus={e=>e.currentTarget.select()}/></label>
      <button type="button" className="mano-btn-primary min-h-11 w-full" onClick={async()=>{
        try {await navigator.clipboard.writeText(draft);setStatus('متن کپی شد؛ هنوز ارسال نشده است.');}
        catch {setStatus('کپی خودکار ممکن نشد؛ متن را دستی کپی کنید.');}
      }}>کپی متن پیامک</button>
    </>}
    {status&&<p role="status" className="text-xs">{status}</p>}
  </details>;
}

function FamilyHandoverLink({events,available,record,caseId}:{events:HandoverEvent[];available:boolean;record:()=>void;caseId:string}) {
  const [consent,setConsent]=useState(false);
  const [status,setStatus]=useState('');
  // Deliberately generic: no case identifier, token, patient data or session.
  const link=new URL(routeToHash({name:'care-cards',loginEntry:'family'}),window.location.origin+'/').href;
  const granted=available&&events[0]?.decision==='granted';
  const revoked=events[0]?.decision==='revoked';
  const qr=consent&&granted?familyEntryQr(link):null;
  return <section className="no-print rounded-2xl border border-[var(--mano-primary-border)] p-4 space-y-3" data-testid="quick-family-handover">
    <h5 className="font-extrabold">تحویل کارت مراقبت به خانواده</h5>
    <p className="text-sm leading-7">کارت در حساب خانواده ثبت شده است. خانواده می‌تواند بدون نصب برنامه، با ورود به حساب خودش کارت را مشاهده کند.</p>
    <p className="text-xs leading-6">این لینک عمومی ورود به کارت‌هاست و هیچ نام، دارو، شناسه پرونده یا مجوز دسترسی در آن نیست. دریافت لینک به معنی مشاهده کارت یا تأیید مصرف نیست.</p>
    <HandoverAudit events={events} available={available}/>
    {available&&!revoked&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);setStatus('');}}/> خانواده برای دریافت لینک اعلام رضایت کرده است.</label>}
    {available&&!revoked&&consent&&!granted&&<button type="button" className="mano-btn-primary" onClick={record}>ثبت رضایت اعلام‌شده خانواده</button>}
    {revoked&&<p className="text-sm">خانواده رضایت را پس گرفته است؛ فقط خانواده می‌تواند دوباره آن را ثبت کند.</p>}
    {consent && granted && <div className="space-y-2">
      {qr && <figure className="mx-auto max-w-[240px] rounded-2xl border border-[var(--mano-border)] bg-white p-2 text-slate-900" data-testid="family-entry-qr">
        <svg viewBox="0 0 41 41" width="224" height="224" className="h-auto w-full" shapeRendering="crispEdges" role="img" aria-label="کد QR ورود امن خانواده به حساب مانو">
          <rect width="41" height="41" fill="white"/>
          <path fill="black" d={qr.map((row,y)=>Array.from(row,(cell,x)=>cell==='1'?'M'+x+' '+y+'h1v1h-1z':'').join('')).join('')}/>
        </svg>
        <figcaption className="px-2 pb-2 text-center text-xs leading-6">با دوربین گوشی اسکن کنید؛ مشاهده کارت نیازمند ورود به حساب خانواده است.</figcaption>
      </figure>}
      {!qr && <p className="text-xs leading-6 text-[var(--mano-muted)]">در این نشانی، QR فعال نیست. از لینک متنی همین محیط استفاده کنید.</p>}
      <label className="block text-xs">لینک ورود خانواده<input readOnly dir="ltr" value={link} className="mano-input mt-1" onFocus={e=>e.currentTarget.select()}/></label>
      <button type="button" className="mano-btn-primary min-h-11 w-full" onClick={async()=>{
        try { await navigator.clipboard.writeText(link); setStatus('لینک ورود کپی شد.'); }
        catch { setStatus('کپی خودکار ممکن نشد؛ لینک را دستی کپی کنید.'); }
      }}>کپی لینک ورود خانواده</button>
      <FamilySmsCopy caseId={caseId}/>
    </div>}
    {status && <p role="status" className="text-xs">{status}</p>}
  </section>;
}

function printCareLabel(card: CardItem, childAlias: string, pharmacy: string, issuerLabel?: string) {
  const tab = window.open('', '_blank', 'popup');
  if (!tab) return false;
  tab.opener = null;
  const doc = tab.document;
  doc.documentElement.lang = 'fa';
  doc.documentElement.dir = 'rtl';
  doc.title = 'برچسب دارو | مانو';
  doc.body.style.cssText = 'padding:1rem;max-width:32rem;font:16px/1.8 sans-serif;color:#111;overflow-wrap:anywhere';
  for (const [title, value] of [['لقب کودک', childAlias], ['داروخانه', pharmacy], ['دارو', card.medicine], ['غلظت یا قدرت', card.strength], ['دستور مصرف', card.instructions], ...(issuerLabel ? [['داروساز صادرکننده (نام ثبت‌شده)', issuerLabel]] : [])]) {
    const heading = doc.createElement('strong');
    heading.textContent = title;
    const row = doc.createElement('p');
    row.style.whiteSpace = 'pre-wrap';
    row.textContent = value;
    doc.body.append(heading, row);
  }
  tab.addEventListener('afterprint', () => tab.close(), { once: true });
  tab.focus();
  tab.print();
  return true;
}

function FollowupRecordForm({ children, cases, onSubmit, initialTarget }: {
  children: Child[];
  cases: Row[];
  initialTarget?: {childId:string;caseId:string};
  onSubmit: React.FormEventHandler<HTMLFormElement>;
}) {
  const [childId, setChildId] = useState(initialTarget?.childId ?? (children.length === 1 ? children[0].id : ''));
  const [caseId, setCaseId] = useState(initialTarget?.caseId ?? '');
  const [trend, setTrend] = useState('');
  const [action, setAction] = useState('');
  const [shareConsent, setShareConsent] = useState(false);
  const urgent = trend === 'worsening' || action === 'physician_today' || action === 'emergency_115';
  const selectedChild = children.find((child) => child.id === childId);
  const shareableCases = selectedChild ? cases.filter((row) => row.childId === childId && !row.withdrawn) : [];
  const selectedCase = shareableCases.find((row) => row.id === caseId);
  const unavailableCase = Boolean(caseId && !selectedCase);

  return <form className={'no-print ' + section} data-testid="private-followup-form" onChange={(event) => {
    if (!(event.target instanceof HTMLInputElement && event.target.name === 'shareConsent')) setShareConsent(false);
  }} onSubmit={(event) => {
    if (!selectedChild || unavailableCase || (caseId && (urgent || !shareConsent))) {
      event.preventDefault();
      return;
    }
    onSubmit(event);
  }}>
    <h4 className="text-xs font-extrabold">ثبت پیگیری منزل</h4>
    <label className="block text-sm">کودک
      <select required name="childId" value={selectedChild?.id ?? ''} className={inputStyle} onChange={(event) => {
        setChildId(event.target.value);
        setCaseId('');
        setTrend(''); setAction(''); setShareConsent(false);
      }}>
        <option value="">انتخاب کودک</option>
        {children.map((child) => <option key={child.id} value={child.id}>{child.alias} · {child.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</option>)}
      </select>
    </label>
    {children.length > 1 && <p className="text-xs text-[var(--mano-muted)]">تغییر کودک، پیش‌نویس این فرم را پاک می‌کند.</p>}
    <fieldset key={childId} disabled={!selectedChild} className="space-y-3">
      <label className="block text-sm">اشتراک این پیگیری با داروخانهٔ پرونده (اختیاری)
        <select name="caseId" value={caseId} className={inputStyle} onChange={(event) => setCaseId(event.target.value)}>
          <option value="">خصوصی در حساب خانواده</option>
          {unavailableCase && <option value={caseId} disabled>پروندهٔ انتخاب‌شده در دسترس نیست</option>}
          {shareableCases.map((row) => <option key={row.id} value={row.id}>
            {row.pharmacy} · {dateFormat.format(new Date(row.sharedAt))}
          </option>)}
        </select>
      </label>
      {selectedCase && <p className="break-words text-xs text-[var(--mano-muted)]">پرسش پروندهٔ انتخاب‌شده: {selectedCase.question}</p>}
      {unavailableCase && <p role="status" className="text-xs text-[var(--mano-danger-ink)]">دسترسی به پروندهٔ انتخاب‌شده برقرار نیست. مقصد دیگری انتخاب کنید.</p>}
      <label className="block text-sm">روند علائم
        <select required name="symptomTrend" value={trend} onChange={e=>setTrend(e.target.value)} className={inputStyle}>
          <option value="">انتخاب کنید</option>
          {Object.entries(trendLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="block text-sm">وضعیت مصرف دستور فعلی
        <select required name="adherence" defaultValue="" className={inputStyle}>
          <option value="">انتخاب کنید</option>
          {Object.entries(adherenceLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="block text-sm">اقدام بعدی والد
        <select required name="actionLevel" value={action} onChange={e=>setAction(e.target.value)} className={inputStyle}>
          <option value="">انتخاب کنید</option>
          {Object.entries(actionLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      {urgent && <p role="alert" data-testid="private-followup-urgent" className="font-bold text-[var(--mano-danger-ink)]">منتظر تکمیل فرم یا پاسخ آنلاین نمانید. برای ارزیابی پزشکی اقدام کنید؛ در وضعیت اورژانسی به نزدیک‌ترین مرکز اورژانس مراجعه کنید. این گزارش وارد صف عادی داروخانه نمی‌شود. برای ثبت خصوصی، مقصد را به حساب خانواده تغییر دهید.</p>}
      <Field name="noteText" max={1000} placeholder="تغییر تب، اشتها، مصرف مایعات یا علائم جدید" />
      {selectedCase && !urgent && <div className="space-y-2 rounded-xl border p-3" data-testid="private-followup-share-preview">
        <p className="text-xs">مقصد: {selectedCase.pharmacy} · کودک: {selectedChild?.alias}. روند علائم، وضعیت مصرف، اقدام انتخابی و متن یادداشت همین فرم با داروخانهٔ این پرونده به اشتراک گذاشته می‌شود؛ ثبت به معنی مشاهده یا پاسخ داروساز نیست.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="shareConsent" value="followup-share-v1" checked={shareConsent} onChange={e=>setShareConsent(e.target.checked)} required /> با اشتراک همین اطلاعات با داروخانهٔ مشخص‌شده موافقم.</label>
      </div>}
      <button className={button} disabled={unavailableCase || Boolean(caseId && (urgent || !shareConsent))}>ثبت پیگیری منزل</button>
    </fieldset>
  </form>;
}

type GuestDirectoryCursor={before:string;digest:string};
type GuestDirectoryPage={items:{id:string;medicine:string;strength:string;createdAt:string;expiresAt:string|null;saved?:boolean}[];nextCursor:GuestDirectoryCursor|null};
function GuestDirectory({load,cancel,onRevoked}:{load:(cursor:GuestDirectoryCursor|null)=>Promise<GuestDirectoryPage>;cancel:(id:string)=>Promise<{ok:true}>;onRevoked:()=>void}){
  const [page,setPage]=useState<GuestDirectoryPage|null>(null);
  const [busy,setBusy]=useState(false);
  const [selected,setSelected]=useState<string|null>(null);
  const [status,setStatus]=useState('');
  async function refresh(cursor:GuestDirectoryCursor|null){
    setBusy(true);setSelected(null);setStatus('');
    try{const result=await load(cursor);if(!Array.isArray(result.items))throw Error();setPage(result);}
    catch{setPage(null);setStatus('فهرست تأیید نشد؛ اتصال را بررسی و دوباره به‌روزرسانی کنید.');}
    finally{setBusy(false);}
  }
  async function revoke(id:string){
    setBusy(true);setStatus('');setSelected(null);
    try{
      const result=await cancel(id);if(result.ok!==true)throw Error();
      onRevoked();setPage(await load(null));setStatus('دسترسی به همین دستور لغو شد؛ نسخه ذخیره‌شده نیز در صورت وجود بی‌اعتبار است.');
    }catch{setPage(null);setStatus('وضعیت لغو مشخص نیست؛ ابتدا فهرست را دوباره بررسی کنید.');}
    finally{setBusy(false);}
  }
  return <details className="space-y-3 rounded-xl border border-[var(--mano-border)] p-3" data-testid="guest-directory-panel">
    <summary className="min-h-11 cursor-pointer font-extrabold">دستورهای مهمان، سوابق ذخیره‌شده و لغو دسترسی</summary>
    <p className="text-sm leading-7">فقط دستورهای صادرشده توسط همین حساب. لغو دسترسی، لینک مهمان و نسخه ذخیره‌شده در حساب خانواده را بی‌اعتبار می‌کند؛ برای اصلاح دستور تازه صادر کنید.</p>
    <button className="mano-btn-secondary min-h-11" disabled={busy} type="button" onClick={()=>void refresh(null)}>به‌روزرسانی فهرست</button>
    {page&&<>{page.items.length===0?<p className="text-sm">دستور فعال مهمان وجود ندارد.</p>:<ul className="space-y-2">{page.items.map(item=><li key={item.id} className="space-y-2 rounded-lg border border-[var(--mano-border)] p-3">
      <p className="font-bold">{item.medicine} {item.strength}</p><p className="text-xs">زمان صدور: <bdi>{item.createdAt}</bdi> · {item.saved?'سابقه ذخیره‌شده در حساب خانواده':<>پایان دسترسی: <bdi>{item.expiresAt}</bdi></>}</p>
      {selected===item.id?<div className="space-y-2"><p className="text-sm font-bold">دسترسی خانواده به همین دستور لغو شود؟</p><button className="mano-btn-secondary min-h-11" type="button" disabled={busy} onClick={()=>void revoke(item.id)}>تأیید لغو دسترسی</button><button className="mano-btn-secondary min-h-11" type="button" onClick={()=>setSelected(null)}>انصراف</button></div>:<button className="mano-btn-secondary min-h-11" type="button" disabled={busy} onClick={()=>setSelected(item.id)}>لغو دسترسی</button>}
    </li>)}</ul>}{page.nextCursor&&<button className="mano-btn-secondary min-h-11" type="button" disabled={busy} onClick={()=>void refresh(page.nextCursor)}>صفحهٔ بعد</button>}</>}
    {status&&<p role="status" className="text-sm">{status}</p>}
  </details>;
}

type GuestHistoryCard={medicine:string;strength:string;instructions:string;followUp:string;issuerLabel:string;issuedAt:string;patientSnapshot:{ageMonths:number;weightGrams:number;weightDate:string}};
type GuestHistoryPage={items:{id:string;savedAt:string;status:'saved'|'withdrawn'|'unavailable';card?:GuestHistoryCard}[];nextCursor:GuestDirectoryCursor|null};
function GuestFamilyHistory({context,options,load,discard}:{context:string;options:()=>Promise<{enabled:boolean}>;load:(cursor:GuestDirectoryCursor|null)=>Promise<GuestHistoryPage>;discard:(id:string)=>Promise<{ok:true}>}){
 const [enabled,setEnabled]=useState(false),[page,setPage]=useState<GuestHistoryPage|null>(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState<string|null>(null);
 const active=useRef(false),revision=useRef(0),working=useRef(false),loaded=useRef(false),cursorRef=useRef<GuestDirectoryCursor|null>(null);
 async function refresh(cursor:GuestDirectoryCursor|null,quiet=false){
  if(working.current)return;
  working.current=true;const token=++revision.current;
  if(!quiet)setBusy(true);setSelected(null);
  try{
   const next=await load(cursor);
   if(active.current&&token===revision.current&&document.visibilityState==='visible'){
    if(!Array.isArray(next.items))throw Error();
    cursorRef.current=cursor;loaded.current=true;setPage(next);setStatus('');
   }
  }catch{if(active.current&&token===revision.current){setPage(null);loaded.current=false;setStatus('سابقه از سرور تأیید نشد؛ دوباره بررسی کنید.');}}
  finally{working.current=false;if(active.current)setBusy(false);}
 }
 useEffect(()=>{
  active.current=true;
  void options().then(r=>{if(active.current)setEnabled(r.enabled===true);}).catch(()=>{});
  const hide=()=>{if(document.visibilityState!=='visible'){revision.current++;loaded.current=false;setPage(null);setSelected(null);setStatus('');}};
  document.addEventListener('visibilitychange',hide);
  const timer=window.setInterval(()=>{if(loaded.current&&document.visibilityState==='visible'&&!working.current)void refresh(cursorRef.current,true);},20000);
  return()=>{active.current=false;revision.current++;loaded.current=false;document.removeEventListener('visibilitychange',hide);window.clearInterval(timer);};
 },[context]);
 async function remove(id:string){
  if(working.current||selected!==id)return;
  working.current=true;const token=++revision.current;setBusy(true);setPage(null);loaded.current=false;setSelected(null);
  try{
   if((await discard(id)).ok!==true)throw Error();
   if(active.current&&token===revision.current){setStatus('سابقه از این حساب حذف شد.');working.current=false;await refresh(null);}
  }catch{if(active.current&&token===revision.current)setStatus('حذف تأیید نشد؛ سابقه را دوباره بررسی کنید.');}
  finally{working.current=false;if(active.current)setBusy(false);}
 }
 if(!enabled)return null;
 return <details className="space-y-3 rounded-xl border border-[var(--mano-border)] p-3" data-testid="guest-family-history">
  <summary className="min-h-11 cursor-pointer font-extrabold">سابقه دستورهای مهمان ذخیره‌شده</summary>
  <p className="text-sm leading-7">این موارد سابقهٔ دستور قبلی هستند، نه درمان فعال یا نسخهٔ جدید. برای تکرار مصرف یا تغییر سن، وزن و وضعیت کودک از داروساز راهنمایی بگیرید.</p>
  <button type="button" className="mano-btn-secondary min-h-11" disabled={busy} onClick={()=>void refresh(null)}>نمایش و به‌روزرسانی سابقه</button>
  {page&&(page.items.length===0?<p className="text-sm">سابقه‌ای ذخیره نشده است.</p>:<ul className="space-y-2">{page.items.map(item=><li key={item.id} className="rounded-xl border p-3 space-y-2">
    {item.status==='saved'&&item.card?<details><summary className="min-h-11 cursor-pointer font-bold">{item.card.medicine} {item.card.strength}</summary><p className="text-xs">دستور تاریخی · داروساز: {item.card.issuerLabel} · تاریخ: <bdi>{item.card.issuedAt}</bdi></p><p className="text-xs">سن و وزن ثبت‌شده: {item.card.patientSnapshot.ageMonths} ماه، {item.card.patientSnapshot.weightGrams/1000} کیلوگرم؛ تاریخ وزن {item.card.patientSnapshot.weightDate}</p><p className="whitespace-pre-wrap break-words leading-7">{item.card.instructions}</p><p className="whitespace-pre-wrap text-sm">پیگیری قبلی: {item.card.followUp}</p></details>:<p className="text-sm">{item.status==='withdrawn'?'این دستور توسط داروساز لغو شده است.':'این سابقه اکنون قابل تأیید نیست.'}</p>}
    {selected===item.id?<div className="space-y-2"><p className="text-sm">این سابقه از حساب حذف شود؟</p><button className="mano-btn-secondary min-h-11" type="button" disabled={busy} onClick={()=>void remove(item.id)}>تأیید حذف سابقه</button><button className="mano-btn-secondary min-h-11" type="button" onClick={()=>setSelected(null)}>انصراف</button></div>:<button className="mano-btn-secondary min-h-11" type="button" disabled={busy} onClick={()=>setSelected(item.id)}>حذف از سابقه</button>}
  </li>)}</ul>)}
  {page?.nextCursor&&<button type="button" className="mano-btn-secondary min-h-11" disabled={busy} onClick={()=>void refresh(page.nextCursor)}>صفحهٔ بعد</button>}
  {status&&<p role="status" className="text-sm">{status}</p>}
 </details>;
}
export function IndependentAccount({ surface }: { surface: CareSurface }) {
  const { navigate, route } = useMano();
  const [user, setUser] = useState<Account | null>(null);
  const requestedRole = explicitCareEntryRole(route);
  const entryRole: Account['role'] = requestedRole ?? 'family';
  function switchEntry(role: Account['role']) {
    const loginEntry=role==='family'?'family':'professional';
    if(loginEntry==='family')navigate({name:'my-child',loginEntry});
    else navigate({name:'ask-pharmacist',loginEntry});
  }
  const [data, setData] = useState<Workspace | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [guestIssueAvailability,setGuestIssueAvailability]=useState<{context:string;enabled:boolean;directoryEnabled:boolean;inviteDeliveryEnabled:boolean}|null>(null);
  const [guestInvitation,setGuestInvitation]=useState<{context:string;text:string}|null>(null);
  const guestIssueEnabled=user?.role==='pharmacist'&&surface==='desk'&&guestIssueAvailability?.context===user.context&&guestIssueAvailability?.enabled===true;
  const guestAutoEnabled=guestIssueEnabled&&guestIssueAvailability?.inviteDeliveryEnabled===true;
  const guestDirectoryEnabled=user?.role==='pharmacist'&&surface==='desk'&&guestIssueAvailability?.context===user.context&&guestIssueAvailability?.directoryEnabled===true;
  const guestInviteText=guestInvitation&&guestInvitation.context===user?.context?guestInvitation.text:'';
  const guestIssueAttempt=useRef<{signature:string;id:string}|null>(null);
  const [sessionCheck, setSessionCheck] = useState<'checking' | 'signed-out' | 'unavailable' | 'confirmed'>('checking');
  const [showLabForm, setShowLabForm] = useState(false);
  const [showFollowupForm, setShowFollowupForm] = useState(false);
  const [followupTarget,setFollowupTarget]=useState<{childId:string;caseId:string}|undefined>(undefined);
  const active = useRef(true);
  const current = useRef('');
  const revision = useRef(0);
  const pending = useRef(false);
  const refreshSequence = useRef(0);
  const attempts = useRef(new WeakMap<HTMLFormElement, { signature: string; id: string }>());
  const consentAttempts=useRef(new Map<string,string>());

  function clear() {
    revision.current++;
    current.current = '';
    consentAttempts.current.clear();
    setUser(null);
    setData(null);
    setGuestIssueAvailability(null);setGuestInvitation(null);guestIssueAttempt.current=null;
    setSessionCheck('signed-out');
    setShowLabForm(false);
    setShowFollowupForm(false);setFollowupTarget(undefined);
  }

  async function api<T>(path: string, body?: object, context = current.current, signal?: AbortSignal): Promise<T> {
    let response: Response;
    try {
      response = await fetch('/api/care/' + path, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { 'x-mano-care': '1', 'x-mano-context': context, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, signal: signal ?? AbortSignal.timeout(15000),
      });
    } catch {
      throw Error(body && !path.startsWith('auth/') ? 'نتیجه ثبت مشخص نیست؛ ممکن است ثبت انجام شده باشد. اگر همین فرم باز است، بدون تغییر اطلاعات دوباره تلاش کنید؛ در غیر این صورت ابتدا پرونده‌ها را بررسی کنید.' : 'ارتباط با سرور برقرار نشد. اتصال را بررسی و دوباره تلاش کنید.');
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (path !== 'session' && active.current && current.current === context && (response.status === 401 || error.code === 'SESSION_CHANGED')) {
        clear();
        if (error.code === 'SESSION_CHANGED') setSessionCheck('unavailable');
      }
      if (response.status === 401) throw Object.assign(Error((path.startsWith('auth/family/') || path.startsWith('auth/staff/')) ? 'ایمیل، رمز یا کد معتبر نیست؛ کد ممکن است منقضی یا قبلاً استفاده شده باشد.' : path.startsWith('auth/') ? 'ورود یا دعوت‌نامه برای مسیر انتخاب‌شده تأیید نشد. نوع حساب و کلید عبور را بررسی کنید.' : 'ورود یا دعوت‌نامه معتبر لازم است.'), { status: 401 });
      if (error.code === 'PASSWORD_POLICY') throw Error('رمز باید ۱۵ تا ۱۲۸ نویسه داشته باشد و بسیار رایج نباشد.');
      if (error.code === 'EMAIL_UNAVAILABLE' || error.code === 'FAMILY_AUTH_DISABLED') throw Error('ارسال کد ایمیلی اکنون در دسترس نیست. کمی بعد دوباره تلاش کنید یا با داروخانه تماس بگیرید.');
      if (response.status === 429) throw Error('پس از یک دقیقه دوباره تلاش کنید.');
      if (error.code === 'LIQUID_MISMATCH') throw Error('صدور کارت متوقف شد: مقادیر mg و mL با غلظت واردشده سازگار نیستند.');
      if (error.code === 'INSTRUCTION_MISMATCH') throw Error('صدور کارت متوقف شد: مقدار هر نوبت در متن با مقدار بازبینی‌شده هماهنگ نیست.');
      if (error.code === 'REVIEW_INCOMPLETE') throw Error('بازبینی داروساز یا ثبت مرجع کامل نیست.');
      throw Error('درخواست تأیید نشد. وضعیت پرونده و اتصال را بررسی کنید.');
    }
    return response.json() as Promise<T>;
  }

  async function refresh() {
    const ctx = current.current;
    const version = revision.current;
    const sequence = ++refreshSequence.current;
    try {
      const rows = await api<Workspace>('workspace', undefined, ctx, AbortSignal.timeout(10000));
      if (active.current && document.visibilityState !== 'hidden' && ctx === current.current && version === revision.current && sequence === refreshSequence.current) setData(rows);
    } catch (error) {
      if (active.current && ctx === current.current && version === revision.current && sequence === refreshSequence.current) {
        setData(null);
        setNotice('وضعیت به‌روز کارت‌ها تأیید نشد. برای مشاهده دستور معتبر دوباره متصل شوید.');
      }
      throw error;
    }
  }

  async function load() {
    const version = ++revision.current;
    let account: Account;
    try {
      account = await api<Account>('session');
      if (!account || !['family', 'pharmacist'].includes(account.role) || typeof account.label !== 'string' || typeof account.context !== 'string' || !account.context) throw Error('Invalid session');
    } catch (error) {
      if (!active.current || document.visibilityState === 'hidden' || version !== revision.current) return;
      clear();
      const signedOut = error instanceof Error && 'status' in error && error.status === 401;
      setSessionCheck(signedOut ? 'signed-out' : 'unavailable');
      return;
    }
    if (!active.current || document.visibilityState === 'hidden' || version !== revision.current) return;
    if (current.current !== account.context) {
      setData(null);
      setShowLabForm(false);
      setShowFollowupForm(false);setFollowupTarget(undefined);
    }
    current.current = account.context;
    setUser(account);
    setSessionCheck('confirmed');
    await refresh();
  }

  useEffect(() => {
    active.current = true;
    void load().catch(() => {});
    const check = () => {
      if (document.visibilityState === 'hidden') { clear(); setSessionCheck('checking'); setNotice(''); }
      else void load().catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && current.current) void refresh().catch(() => {});
    }, 30000);
    const offline = () => { revision.current++; setData(null); if (!current.current) setSessionCheck('unavailable'); setNotice('اتصال قطع است؛ اعتبار کارت مراقبت قابل بررسی نیست.'); };
    const online = () => { if (document.visibilityState === 'visible') { if (current.current) void refresh().catch(() => {}); else void load().catch(() => {}); } };
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    return () => {
      active.current = false;
      current.current = '';
      revision.current++;
      document.removeEventListener('visibilitychange', check);
      window.clearInterval(interval);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
    };
    // Requests validate account context on both the client and server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(fn: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setNotice('');
    try { await fn(); }
    catch (error) {
      if (active.current) setNotice(error instanceof DOMException && error.name === 'NotAllowedError' ?
        'تأیید کلید عبور کامل نشد. می‌توانید دوباره تلاش کنید.' : error instanceof Error ? error.message : 'عملیات کامل نشد.');
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }

  async function login() {
    const optionsJSON = await api<Parameters<typeof startAuthentication>[0]['optionsJSON']>('auth/login/begin', {});
    const response = await startAuthentication({ optionsJSON });
    await api('auth/login/finish', { response, role: entryRole });
    await load();
  }

  function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const invitation = new FormData(form).get('invitation');
    void run(async () => {
      const optionsJSON = await api<Parameters<typeof startRegistration>[0]['optionsJSON']>('auth/register/begin', { invitation, role: entryRole });
      const response = await startRegistration({ optionsJSON });
      await api('auth/register/finish', { response, role: entryRole });
      form.reset();
      if (active.current) setNotice('کلید ثبت شد. ورود با کلید عبور را انتخاب کنید.');
    });
  }

  function send(event: React.FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const context = current.current;
    const body: Record<string, unknown> = Object.fromEntries(new FormData(form));
    if ('ageMonths' in body) {
      const rawAge = String(body.ageMonths).trim();
      const age = Number(rawAge);
      const alias = String(body.alias ?? '').trim();
      if (!rawAge || !Number.isInteger(age) || age < 0 || age > 215 || !alias || alias.length > 80) {
        setNotice('نام مستعار کودک و سن صحیح از ۰ تا ۲۱۵ ماه را وارد کنید.');
        return;
      }
      body.ageMonths = age;
      body.alias = alias;
    }
    if (path === 'child-profile-revisions') {
      const toAscii = (value: string) =>
        value
.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
.replace(/[٫،]/g, '.');
      const rawExactAge = toAscii(String(body.exactAgeMonths ?? '').trim());
      if (rawExactAge) {
        const parsedAge = Number(rawExactAge);
        if (!/^\d{1,3}$/.test(rawExactAge) || !Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 215) {
          setNotice('سن دقیق را با عدد صحیح از ۰ تا ۲۱۵ ماه وارد کنید.');
          return;
        }
        body.exactAgeMonths = parsedAge;
      } else {
        body.exactAgeMonths = null;
      }
      const kg = toAscii(String(body.weightKg ?? '').trim());
      if (kg && !/^\d{1,3}(?:\.\d{1,3})?$/.test(kg)) { setNotice('وزن را با حداکثر سه رقم اعشار به کیلوگرم وارد کنید.'); return; }
      const grams = kg ? Math.round(Number(kg)*1000) : null;
      const weightDate = String(body.weightDate ?? '').trim() || null;
      if ((grams === null) !== (weightDate === null) || (grams !== null && (grams < 1 || grams > 300000))) { setNotice('وزن معتبر و تاریخ اندازه‌گیری باید با هم ثبت شوند.'); return; }
      body.weightGrams = grams;
      body.weightDate = weightDate;
      body.birthDate = String(body.birthDate ?? '').trim() || null;
      body.profileAlias = String(body.profileAlias ?? '').trim();
      const entries = new FormData(form);
      const names = entries.getAll('allergen').map(value=>String(value).trim());
      const reactions = entries.getAll('reaction').map(value=>String(value).trim() || null);
      const allergies = body.allergyStatus === 'reported' ? names.map((allergen,i)=>({allergen,reaction:reactions[i] ?? null})) : [];
      if (!body.profileAlias || (body.allergyStatus === 'reported' && (allergies.length<1 || allergies.length>20 || names.length!==reactions.length || allergies.some(item=>!item.allergen)))) { setNotice('لقب و نام تمام مواد حساسیت‌زا را وارد کنید.'); return; }
      if (new Set(allergies.map(item=>item.allergen.normalize('NFKC').toLocaleLowerCase('fa-IR'))).size!==allergies.length) { setNotice('مواد حساسیت‌زا را بدون تکرار ثبت کنید.'); return; }
      body.allergies = allergies;
      const pastHistoryStatus = String(body.pastHistoryStatus ?? 'unknown');
      if (!['unknown', 'none_reported', 'reported'].includes(pastHistoryStatus)) {
        setNotice('وضعیت سابقه بیماری‌های قبلی معتبر نیست.');
        return;
      }
      const pastMedicalHistory = String(body.pastMedicalHistory ?? '').trim();
      if (pastHistoryStatus === 'reported' && (!pastMedicalHistory || pastMedicalHistory.length > 600)) {
        setNotice('شرح سابقه بیماری‌های قبلی را وارد کنید (حداکثر ۶۰۰ نویسه).');
        return;
      }
      body.pastHistoryStatus = pastHistoryStatus;
      body.pastMedicalHistory = pastHistoryStatus === 'reported' ? pastMedicalHistory : null;
      delete body.allergen;
      delete body.reaction;
      delete body.weightKg;
    }
    if (path === 'child-tracking-records') {
      const kind=body.kind;
      const raw=String(body.measurement??'').trim();
      const vaccine=kind==='vaccine';
      if (!vaccine && (kind!=='weight' && kind!=='height' || !(kind==='weight'?/^\d{1,3}(?:\.\d{1,3})?$/:/^\d{1,3}(?:\.\d)?$/).test(raw))) { setNotice('مقدار اندازه‌گیری را به‌درستی وارد کنید.'); return; }
      const units=vaccine?null:Math.round(Number(raw)*(kind==='weight'?1000:10));
      if (!vaccine && (units===null || units<1 || units>(kind==='weight'?300000:2500))) {setNotice('مقدار اندازه‌گیری خارج از محدوده ثبت است.');return;}
      body.valueUnits=units;
      body.vaccineLabel=vaccine?String(body.vaccineLabel??'').trim():null;
      delete body.measurement;
      if (!body.eventDate || (vaccine&&!body.vaccineLabel)) {setNotice('تاریخ و نام دقیق واکسن را ثبت کنید.');return;}
    }
    if ('attested' in body) body.attested = true;
    if ('confirmed' in body) body.confirmed = true;
    if (path.endsWith('/card')) {
      const keys=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
      const numbers=['weightKg','labelMg','labelMl','enteredMg','enteredMl'];
      const mode=body.reviewMode;
      const instructions=composeCareInstructions(mode,structuredCareDirections(body),body.review_enteredMg,body.review_enteredMl);
      if (!instructions) {
        setNotice('دستور و مقادیر معتبر لازم برای صدور کارت را تکمیل کنید.');
        return;
      }
      body.instructions=instructions;
      clearStructuredCareFields(body);
      body.review={mode,source:body.reviewSource,...Object.fromEntries(keys.map(k=>[k,body[k]==='on'])),
        liquid:mode==='liquid'?Object.fromEntries(numbers.map(k=>[k,body['review_'+k]])):null};
      try {
        const syringe=selectedOralSyringe(body);
        if(syringe)body.review={...(body.review as Record<string,unknown>),oralSyringe:syringe};
        const snapshot=selectedPatientSnapshot(body);
        if(snapshot)body.review={...(body.review as Record<string,unknown>),patientSnapshot:snapshot};
        const photo=selectedCareCardPhoto(body);
        if(photo)body.photo=photo;
        const reminder=selectedCareReminder(body);
        if(reminder)body.reminder=reminder;
        const schedule=selectedFollowupSchedule(body);
        if(schedule)body.followupSchedule=schedule;
      } catch(error) {
        setNotice(error instanceof Error?error.message:'تطبیق تصویر تأیید نشد.');
        return;
      }
      for(const k of [...syringeFormKeys,...snapshotFormKeys,...keys,...numbers.map(k=>'review_'+k),'reviewMode','reviewSource','care_photoKey','care_photoHash','care_photoConfirmed','care_reminderEnabled','care_reminderStart','care_reminderEnd','care_reminderConfirmed','followupScheduleDays','followupScheduleConfirmed',...Array.from({length:4},(_,i)=>'care_reminderTime'+i)]) delete body[k];
    }
    if (path === 'followups') {
      body.caseId = typeof body.caseId === 'string' && body.caseId.trim() ? body.caseId.trim() : null;
    }
    if (path === 'child-tracking-records' || path === 'child-profile-revisions' || path === 'children' || path === 'cases' || path === 'labs' || path === 'followups' || path.endsWith('/message') || path.endsWith('/replacement')) {
      const signature = JSON.stringify([context, path, body]);
      let attempt = attempts.current.get(form);
      if (attempt?.signature !== signature) {
        attempt = { signature, id: crypto.randomUUID() };
        attempts.current.set(form, attempt);
      }
      body.id = attempt.id;
    }
    void run(async () => {
      await api(path, body, context);
      if (!active.current || current.current !== context) return;
      form.reset();
      attempts.current.delete(form);
      if (path === 'labs') setShowLabForm(false);
      if (path === 'followups') {setShowFollowupForm(false);setFollowupTarget(undefined);}
      setNotice(path === 'children' ? 'پرونده کودک در حساب ثبت شد.' : path === 'child-profile-revisions' ? 'نسخه جدید مشخصات خصوصی ثبت شد.' : 'ثبت شد.');
      try { await refresh(); }
      catch {
        if (active.current && current.current === context) setNotice('ثبت انجام شد، اما نمایش پرونده به‌روز نشد. پس از اتصال، پرونده‌ها را به‌روزرسانی کنید؛ دوباره ثبت نکنید.');
      }
    });
  }

  useEffect(()=>{
    let valid=true;guestIssueAttempt.current=null;
    if(user?.role==='pharmacist'&&surface==='desk'){
      void api<{enabled:boolean;issueEnabled?:boolean;directoryEnabled?:boolean;inviteDeliveryEnabled?:boolean}>('auth/guest/options',undefined,user.context).then(result=>{
        if(valid&&current.current===user.context)setGuestIssueAvailability({context:user.context,enabled:result.enabled===true&&result.issueEnabled===true,directoryEnabled:result.enabled===true&&result.directoryEnabled===true,inviteDeliveryEnabled:result.enabled===true&&result.inviteDeliveryEnabled===true});
      }).catch(()=>{});
    }
    return ()=>{valid=false;};
  },[user?.context,user?.role,surface]);
  function issueGuest(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!guestIssueEnabled||user?.role!=='pharmacist')return;
    const context=user.context,form=event.currentTarget,raw=Object.fromEntries(new FormData(form));
    try{
      const phone=String(raw.guestPhone??'').trim();
      const consent=raw.guestConsent==='on'?'guest-sms-v1':'';
      const automatic=guestAutoEnabled&&raw.guestAutoSms==='on';
      const keys=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
      const numbers=['weightKg','labelMg','labelMl','enteredMg','enteredMl'],mode=raw.reviewMode;
      const snapshot=selectedPatientSnapshot(raw),syringe=selectedOralSyringe(raw);
      const instructions=composeCareInstructions(mode,structuredCareDirections(raw),raw.review_enteredMg,raw.review_enteredMl);
      if(!phone||!consent||!instructions||!snapshot||raw.attested!=='on'||keys.some(k=>raw[k]!=='on'))throw Error('شماره، رضایت، سن و وزن، دستور و بازبینی داروساز را تکمیل کنید.');
      const card={medicine:String(raw.medicine??''),strength:String(raw.strength??''),instructions,followUp:String(raw.followUp??''),attested:true,
        review:{mode,source:raw.reviewSource,...Object.fromEntries(keys.map(k=>[k,true])),liquid:mode==='liquid'?Object.fromEntries(numbers.map(k=>[k,raw['review_'+k]])):null,patientSnapshot:snapshot,...(syringe?{oralSyringe:syringe}:{})}};
      const signature=JSON.stringify([context,phone,card,consent,automatic]);
      if(guestIssueAttempt.current?.signature!==signature)guestIssueAttempt.current={signature,id:crypto.randomUUID()};
      const requestId=guestIssueAttempt.current.id;
      void run(async()=>{
        const result=await api<{message?:string;delivery?:string}>('guest-issue',{phone,card,consent,requestId,...(automatic?{delivery:'sms'}:{})},context);
        if(!active.current||current.current!==context)return;
        if(automatic){
          if(!['pending','sending','accepted','uncertain','cancelled'].includes(result.delivery??''))throw Error('وضعیت ارسال نامشخص است؛ بدون بررسی دوباره ارسال نکنید.');
          setGuestInvitation(null);guestIssueAttempt.current=null;form.reset();
          setNotice(result.delivery==='accepted'?'پذیرش پیامک در سامانه پیامک ثبت شده؛ تحویل به گوشی هنوز تأیید نشده است.':result.delivery==='uncertain'?'نتیجه ارسال نامشخص است؛ دوباره ارسال نکنید و با خانواده بررسی کنید.':result.delivery==='cancelled'?'ارسال لغو شده است.':'درخواست ارسال پیامک ثبت شد؛ تحویل هنوز تأیید نشده است.');
          return;
        }
        if(typeof result.message!=='string'||!/https:\/\/manokid\.com\/#\/guest-care\?invite=[A-Za-z0-9_-]{43}$/.test(result.message))throw Error('پیوند معتبر آماده نشد؛ وضعیت را بررسی کنید.');
        setGuestInvitation({context,text:result.message});guestIssueAttempt.current=null;form.reset();
        setNotice('کارت مهمان ثبت شد؛ پیامک هنوز ارسال نشده است.');
      });
    }catch(error){setNotice(error instanceof Error?error.message:'دستور مهمان معتبر نیست.');}
  }

  const family = user?.role === 'family';
  const linkedCardWrongRole = route.name==='care-cards' && Boolean(route.linkedCaseId) && user?.role==='pharmacist';
  if(user && requestedRole && user.role!==requestedRole){
    return <section className="mano-sheet-section space-y-3" aria-label="حساب فعال در مسیر دیگر" data-testid={linkedCardWrongRole?'family-card-role-mismatch':undefined}>
      <h2 className="font-bold">حساب دیگری فعال است</h2>
      <p className="text-sm">{linkedCardWrongRole?'این پیوند مخصوص حساب خانواده است. برای مشاهده کارت ابتدا از حساب داروساز خارج شوید و با حساب خانواده وارد شوید.':'برای ورود به این بخش ابتدا از حساب فعلی خارج شوید.'}</p>
      <button className={button} disabled={busy} onClick={()=>void run(async()=>{await api('logout',{});clear();})}>خروج از حساب مستقل</button>
      <button className={button} onClick={()=>switchEntry(user.role)}>{linkedCardWrongRole?'بازگشت به میز داروساز':'بازگشت به حساب فعلی'}</button>
      {notice && <p role="status">{notice}</p>}
    </section>;
  }
  const labs = data?.labs ?? [];
  const followups = data?.followups ?? [];
  const familyCards = family && surface === 'cards' && Boolean(data);
  const allCases = data?.cases ?? [];
  const availableCards = familyCards ? allCases.filter(c => c.card && !c.recall && !c.withdrawn) : [];
  const safetyCards = familyCards ? allCases.filter(c => c.recall || c.withdrawn) : [];
  const pharmacistDesk = !family && surface === 'desk' && Boolean(data);
  const queueGroups = groupPharmacistQueue(allCases);
  const queueSections = [
    { key: 'recall-unacknowledged', title: 'ابطال بدون تأیید دریافت', note: 'نیازمند پیگیری مستقیم', rows: queueGroups['recall-unacknowledged'] },
    { key: 'followup-due', title: 'موعد پیگیری امروز یا گذشته', note: 'گزارش موعد ثبت نشده؛ بررسی عملیاتی، نه فوریت بالینی', rows: queueGroups['followup-due'] },
    { key: 'awaiting-card', title: 'در انتظار صدور کارت', note: 'درخواست‌های بدون کارت', rows: queueGroups['awaiting-card'] },
    { key: 'issued', title: 'کارت صادرشده', note: 'بدون موعد پیگیری رسیده و گزارش‌نشده یا ابطال ثبت‌شده', rows: queueGroups.issued },
    { key: 'history', title: 'سوابق', note: 'ابطال تأییدشده یا لغو دسترسی', rows: queueGroups.history },
  ];
  const linkedCaseId=familyCards && route.name==='care-cards' ? route.linkedCaseId : undefined;
  const visibleCases = linkedCaseId ? allCases.filter(c=>c.id===linkedCaseId && (c.card || c.recall || c.withdrawn)) : familyCards ? [...safetyCards, ...availableCards, ...allCases.filter(c => !c.card && !c.recall && !c.withdrawn)] : pharmacistDesk ? queueSections.flatMap(g => g.rows) : allCases;
  function jumpToCareRecord(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  function acknowledgeFollowup(item:FollowupRecord){
    if(!user||user.role!=='pharmacist'||!data?.followupReceiptsAvailable||pending.current||item.acknowledgedAt||
!visibleCases.some(row=>row.id===item.caseId&&row.childId===item.childId&&!row.withdrawn))return;
    if(!window.confirm('مشاهده این گزارش ثبت شود؟ این اقدام به معنی تأیید درمان یا پاسخ بالینی نیست.'))return;
    const context=user.context;
    void run(async()=>{
      await api('followup-receipt',{followupId:item.id,confirmed:true},context);
      if(!active.current||current.current!==context)return;
      try{await refresh();}catch{
        if(active.current&&current.current===context)setNotice('مشاهده ثبت شد، اما نمایش به‌روز نشد؛ پرونده را به‌روزرسانی کنید.');
        return;
      }
      if(active.current&&current.current===context)setNotice('مشاهده گزارش ثبت شد؛ پاسخ بالینی جداگانه ارسال می‌شود.');
    });
  }
  function sendFollowupReply(event:React.FormEvent<HTMLFormElement>,item:FollowupRecord){
    event.preventDefault();
    if(!user||user.role!=='pharmacist'||!data?.followupRepliesAvailable||pending.current||!item.acknowledgedAt||item.reply||!item.caseId||
!visibleCases.some(row=>row.id===item.caseId&&row.childId===item.childId&&row.card&&!row.recall&&!row.withdrawn))return;
    const form=event.currentTarget;
    const fields=new FormData(form);
    const text=String(fields.get('replyText')??'').trim();
    if(!text||text.length>1000||fields.get('confirmed')!=='on')return;
    const context=user.context;
    const path='cases/'+item.caseId+'/followup-reply';
    const body={followupId:item.id,text,confirmed:true};
    const signature=JSON.stringify([context,path,body]);
    let attempt=attempts.current.get(form);
    if(attempt?.signature!==signature){attempt={signature,id:crypto.randomUUID()};attempts.current.set(form,attempt);}
    const id=attempt.id;
    void run(async()=>{
      await api(path,{...body,id},context);
      if(!active.current||current.current!==context)return;
      form.reset();
      attempts.current.delete(form);
      try{await refresh();}catch{
        if(active.current&&current.current===context)setNotice('پاسخ ثبت شد، اما نمایش به‌روز نشد؛ پرونده را به‌روزرسانی کنید و دوباره ارسال نکنید.');
        return;
      }
      if(active.current&&current.current===context)setNotice('پاسخ به همین گزارش ثبت شد.');
    });
  }
  function caseFollowupLink(c: Row) {
    if ((!familyCards && !pharmacistDesk) || c.withdrawn) return null;
    const linked = followups.filter(item => item.caseId === c.id && item.childId === c.childId);
    if (!linked.length) return null;
    return <div className="no-print rounded-xl border border-[var(--mano-border)] p-3 space-y-2" data-testid="case-linked-followups">
      <p className="text-sm font-bold">{linked.length.toLocaleString('fa-IR')} گزارش پیگیری مرتبط با این پرونده</p>
      <p className="text-xs leading-6 text-[var(--mano-muted)]">گزارش خانواده است؛ به معنی بررسی داروساز یا تأیید درمان نیست.</p>
      <button type="button" className={button} onClick={() => jumpToCareRecord('followup-record-'+linked[0].id)}>مشاهده گزارش مرتبط</button>
    </div>;
  }
  function recordHandoverConsent(c:Row,decision:'granted'|'revoked'){
    if(!user||pending.current)return;
    const context=user.context;
    const key=context+':'+c.id+':'+decision;
    const eventId=consentAttempts.current.get(key)??crypto.randomUUID();
    consentAttempts.current.set(key,eventId);
    void run(async()=>{
      await api('cases/'+c.id+'/handover-consent',{id:eventId,decision,version:'handover-v1'},context);
      if(!active.current||current.current!==context)return;
      await refresh();
      if(!active.current||current.current!==context)return;
      consentAttempts.current.delete(key);
      setNotice('رویداد رضایت ثبت شد.');
    });
  }
  function openCardFollowup(c: Row) {
    setFollowupTarget({childId:c.childId,caseId:c.id});
    setShowFollowupForm(true);
    requestAnimationFrame(() => document.querySelector('[data-testid="private-care-labs-followups"]')?.scrollIntoView({block:'start'}));
  }
  function medicineDirections(item: CardItem) {
    const dose = issuedLiquidDoseDisplay(item.liquidDose,item.instructions);
    return <dl className="grid min-w-0 gap-2" data-testid="family-care-directions">
      <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3">
        <dt className="text-xs font-semibold text-[var(--mano-muted)]">نام دارو</dt>
        <dd className="break-words text-base font-extrabold">{item.medicine}</dd>
        <dt className="mt-2 text-xs font-semibold text-[var(--mano-muted)]">غلظت یا قدرت تأییدشده</dt>
        <dd className="break-words text-lg font-extrabold tabular-nums text-[var(--mano-primary)]" dir="auto">{item.strength}</dd>
      </div>
      {item.patientSnapshot && <div className="rounded-xl border border-[var(--mano-border)] p-3 space-y-1" data-testid="care-patient-snapshot">
        <dt className="font-bold">مشخصات ثبت‌شده هنگام صدور</dt>
        <dd className="text-sm">سن: {item.patientSnapshot.ageMonths.toLocaleString('fa-IR')} ماه · تاریخ بررسی: <bdi>{item.patientSnapshot.ageDate}</bdi></dd>
        <dd className="text-sm">وزن: {(item.patientSnapshot.weightGrams/1000).toLocaleString('fa-IR',{maximumFractionDigits:3})} کیلوگرم · تاریخ اندازه‌گیری: <bdi>{item.patientSnapshot.weightDate}</bdi></dd>
        <dd className="text-xs leading-6 text-[var(--mano-muted)]">تاریخ‌ها میلادی‌اند. این مقادیر تاریخی هستند؛ برای درمان جدید سن و وزن فعلی را بررسی کنید.</dd>
      </div>}
      {dose && <div className="rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4" data-testid="issued-liquid-dose">
        <dt className="text-sm font-bold text-[var(--mano-primary)]">حجم هر نوبت طبق دستور ثبت‌شده</dt>
        <dd className="mt-2 flex flex-wrap items-baseline gap-2"><bdi className="text-4xl font-extrabold tabular-nums">{dose.ml}</bdi><span className="text-lg font-bold">میلی‌لیتر</span></dd>
        <dd className="mt-1 text-sm">معادل {dose.mg} میلی‌گرم</dd>
        <dd className="mt-2 text-xs leading-6 text-[var(--mano-muted)]">این مقدار از دستور داروساز نمایش داده می‌شود، نه محاسبه مجدد. نوع و درجه‌بندی وسیله اندازه‌گیری باید با داروساز تطبیق داده شود.</dd>
      </div>}
      {dose && item.oralSyringe && <div><dt className="sr-only">راهنمای اندازه‌گیری حجم</dt><dd><OralSyringeGuide device={item.oralSyringe} dose={item.liquidDose} instructions={item.instructions}/></dd></div>}
      {dose && <div><dt className="sr-only">آموزش واحدهای حجم دارو</dt><dd><OralVolumeUnitsGuide/></dd></div>}
      <div className="rounded-xl bg-[var(--mano-primary-soft)] p-4">
        <dt className="mb-1 text-xs font-extrabold text-[var(--mano-primary)]">دستور مصرف تأییدشده</dt>
        <dd className="whitespace-pre-wrap break-words text-base font-semibold leading-8 text-[var(--mano-ink)]">{item.instructions}</dd>
      </div>
      <div className="rounded-xl border border-[var(--mano-border)] p-3">
        <dt className="text-xs font-semibold text-[var(--mano-muted)]">برنامه پیگیری</dt>
        <dd className="whitespace-pre-wrap break-words text-sm leading-7">{item.followUp}</dd>
      </div>
    </dl>;
  }
  return <section className="mano-sheet" aria-label={titles[surface]} data-testid={'private-care-' + surface}>
    <ManoPageHeader
      titleFa={titles[surface]}
      descriptionFa={surfaceDescriptions[surface]}
      accentTone={surface === 'cards' ? 'emerald' : 'lavender'}
      eyebrowFa="مراقبت مستقل • پرونده خصوصی کودک"
      variant="sheet"
      onBackHome={() => navigate({ name: 'home' })}
      withMascot={false}
      className="no-print"
    />
    <div className="mano-list-divided">
    <div className="mano-sheet-section space-y-3">
      <p className="no-print flex items-start gap-2 rounded-xl bg-[var(--mano-band-warm)] px-3 py-2 text-xs font-semibold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]" role="note"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>حساب خصوصی مراقبت داروخانه؛ اطلاعات ثبت‌شده برای هماهنگی غیرفوری با داروخانه است و جایگزین معاینه حضوری یا اورژانس اطفال نیست.</span></p>
      {notice && <p role="status" className="no-print rounded-xl bg-[var(--mano-info-soft)] px-3 py-2 text-xs font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">{notice}</p>}
    </div>
    <fieldset disabled={busy} className="mano-list-divided">
      {!user ? <div className={section}>
        {sessionCheck === 'checking' && <p role="status" data-testid="private-session-checking">در حال بررسی وضعیت حساب…</p>}
        {sessionCheck === 'unavailable' && <div className="space-y-2" data-testid="private-session-unavailable"><p role="status" className="text-sm leading-6">وضعیت حساب از سرور تأیید نشد. این به معنی خروج از حساب یا حذف پرونده نیست.</p><button type="button" className={button} onClick={() => { setSessionCheck('checking'); void run(load); }}>بررسی دوباره وضعیت حساب</button></div>}
        <div className="space-y-2">
          <h3 className="text-base font-extrabold">ورود به مانوکید</h3>
          <div role="group" aria-label="نوع حساب" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" aria-pressed={entryRole === 'family'} data-testid="care-entry-family" disabled={sessionCheck !== 'signed-out'} className={button + ' flex-col items-start py-3 ' + (entryRole === 'family' ? 'ring-2 ring-[var(--mano-primary)]' : 'opacity-80')} onClick={() => { switchEntry('family'); }}><span>ورود بیمار و خانواده</span><span className="text-xs font-normal">پرونده فرزندان و کارت مراقبت</span></button>
            <button type="button" aria-pressed={entryRole === 'pharmacist'} data-testid="care-entry-pharmacy" disabled={sessionCheck !== 'signed-out'} className={button + ' flex-col items-start py-3 ' + (entryRole === 'pharmacist' ? 'ring-2 ring-[var(--mano-primary)]' : 'opacity-80')} onClick={() => { switchEntry('pharmacist'); }}><span>ورود داروساز</span><span className="text-xs font-normal">پنل اختصاصی داروساز</span></button>
          </div>
          <h4 className="text-sm font-bold">{entryRole === 'family' ? 'ورود یا فعال‌سازی حساب خانواده' : 'ورود یا فعال‌سازی حساب داروساز'}</h4>
          <p className="text-xs leading-6 text-[var(--mano-muted)]">{entryRole === 'family' ? 'یک حساب برای همه فرزندان.' : 'حساب اختصاصی داروساز با مجوز اپراتور.'}</p>
        </div>
        {entryRole === 'family' && <FamilyEmailLogin key={sessionCheck === 'signed-out' ? 'ready' : 'waiting'} api={api} run={run} onLogin={load} onNotice={setNotice} disabled={sessionCheck !== 'signed-out'} />}
        {entryRole === 'family' && sessionCheck==='signed-out' && <FamilyPhoneLogin disabled={busy} onLogin={load}/>}
        {entryRole === 'pharmacist' && <StaffEmailLogin key={sessionCheck === 'signed-out' ? 'staff-ready' : 'staff-waiting'} api={api} run={run} onLogin={load} onNotice={setNotice} disabled={sessionCheck !== 'signed-out'} />}
        <div className="no-print flex flex-wrap items-center gap-2">
          <button type="button" disabled={sessionCheck !== 'signed-out'} className={entryRole==='family'?'mano-btn-outline min-h-11 rounded-xl':button} onClick={() => void run(login)}>ورود با کلید عبور</button>
        </div>
        <form key={entryRole} onSubmit={register} className="no-print space-y-2.5 border-t border-[var(--mano-hairline)] pt-3">
          <label className="block text-sm font-bold">{entryRole === 'family' ? 'کد دعوت داروخانه' : 'کد دعوت داروساز'}<input name="invitation" disabled={sessionCheck !== 'signed-out'} required autoComplete="off" className={inputStyle} /></label>
          <button disabled={sessionCheck !== 'signed-out'} className={button}>ثبت کلید عبور</button>
        </form>
      </div> : <>
        <div className="mano-sheet-section flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">{family ? 'حساب بیمار و خانواده' : 'پنل داروخانه و داروساز'} · {user.label}</p>
          <div className="no-print flex flex-wrap gap-2">
            <button className={button} onClick={() => void run(refresh)}>به‌روزرسانی پرونده‌ها</button>
            <button className={button} onClick={() => void run(async () => { await api('logout', {}); clear(); })}>خروج از حساب مستقل</button>
          </div>
        </div>
        {family && data && <CurrentCareReminders key={'reminders:'+user.context} context={user.context}
          check={signal=>api<{count:number;scope:string}>('current-reminders',undefined,user.context,signal)}
          onOpen={()=>{if(surface!=='cards')navigate({name:'care-cards'});else document.getElementById('care-cases-list')?.scrollIntoView({block:'start'});}}/>}
        {!family && data && <ConsultationNotifications key={'consultation-notices:'+user.context} context={user.context} api={api} onOpen={caseId => {
          if (surface !== 'desk') navigate({ name: 'ask-pharmacist', loginEntry: 'professional' });
          else document.getElementById('consultation-' + caseId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }} />}
        {surface === 'desk' && !family && data && guestIssueEnabled && <details className={section} data-testid="guest-issue-panel"><summary className="min-h-11 cursor-pointer font-extrabold">صدور دستور برای خانواده بدون حساب</summary><CareIssueForm guestMode guestAutoEnabled={guestAutoEnabled} onSubmit={issueGuest}/>{guestInviteText&&<div className="space-y-2"><label className="block text-sm">پیامک آماده ارسال<textarea readOnly value={guestInviteText} dir="auto" rows={3} className={inputStyle}/></label><button type="button" className={button} onClick={async()=>{try{await navigator.clipboard.writeText(guestInviteText);setNotice('پیامک کپی شد؛ از پنل پیامک ارسال دستی کنید.');}catch{setNotice('متن را دستی کپی کنید.');}}}>کپی پیامک نخست</button><button type="button" className={button} onClick={()=>setGuestInvitation(null)}>بستن متن پیامک</button><p className="text-xs">اطلاعات دارویی در پیامک نیست؛ مشاهده از طریق کد تأیید شماره است.</p></div>}</details>}
        {surface==='desk'&&!family&&data&&guestDirectoryEnabled&&<GuestDirectory key={'guest-directory:'+user.context} load={cursor=>api<GuestDirectoryPage>('guest-directory',{cursor},user.context)} cancel={id=>api<{ok:true}>('guest-revoke',{id},user.context)} onRevoked={()=>setGuestInvitation(null)}/>}
        {surface === 'desk' && !family && data && <div className={section}><UnifiedProductReviewDesk /></div>}
        {surface === 'desk' && !family && data && <div className={section}><PrivateLiquidConsistency key={'liquid-check:'+user.context}
          check={body=>api<{status:'consistent'|'mismatch'|'invalid';invalidFields?:string[]}>('liquid-consistency',body,user.context)}/></div>}
        {surface === 'profile' && family && !data && <p role="status" className="mano-sheet-section text-sm leading-6">فهرست پرونده‌ها هنوز از سرور تأیید نشده است. برای جلوگیری از ثبت تکراری، ابتدا اتصال را بررسی و پرونده‌ها را به‌روزرسانی کنید.</p>}
        {surface==='cards'&&family&&data&&<GuestFamilyHistory key={'guest-history:'+user.context} context={user.context}
          options={()=>api<{enabled:boolean}>('guest-history/options',undefined,user.context)}
          load={cursor=>api<GuestHistoryPage>('guest-history',{cursor},user.context)}
          discard={id=>api<{ok:true}>('guest-history-discard',{id},user.context)}/>}
        {surface==='profile'&&family&&data&&<FamilyPhoneBinding key={'phone:'+user.context} context={user.context}/>}
        {surface === 'profile' && family && data && <>
          {data.pushDevice && (data.pushDevice.registered||data.pushDevice.registrationEnabled) && <FamilyPushDevice key={'push-device:'+user.context} status={data.pushDevice} save={async request=>{
            const context=user.context;
            if(pending.current||!active.current||current.current!==context||document.visibilityState==='hidden')throw Error('Session changed');
            pending.current=true;setBusy(true);
            try{
              await api('push-device',request,context);
              if(!active.current||current.current!==context)throw Error('Session changed');
              await refresh();
            }finally{pending.current=false;if(active.current)setBusy(false);}
          }}/>}
          {data.noticeEmailPreference && <section className={section} aria-label="اطلاع‌رسانی ایمیلی خانواده">
            <h3 className="font-bold">اطلاع‌رسانی ایمیلی</h3>
            <p className="text-sm leading-6">با رضایت شما، آماده‌شدن کارت، پیام داروساز یا هشدار ابطال از طریق ایمیل اطلاع داده می‌شود. نام کودک، دارو، دوز و متن دستور در ایمیل ارسال نمی‌شود. جزئیات را پس از ورود به حساب مشاهده کنید.</p>
            <p role="status">{data.noticeEmailPreference.enabled?'رضایت برای اطلاع‌رسانی ثبت شده است. این وضعیت تضمین ارسال یا دریافت ایمیل نیست.':'اطلاع‌رسانی ایمیلی غیرفعال است.'}</p>
            {!data.noticeEmailPreference.verified && <p className="text-sm">برای فعال‌سازی، ابتدا با کد ایمیلی وارد حساب خانواده شوید.</p>}
            <button type="button" className={button} disabled={!data.noticeEmailPreference.enabled&&!data.noticeEmailPreference.verified}
              onClick={()=>void run(async()=>{
                const enabled=!data.noticeEmailPreference?.enabled;
                const context=user.context;
                if(current.current!==context)throw Error('Session changed');
                await api('notice-email-preference',{enabled},context);
                if(!active.current||current.current!==context)return;
                setNotice(enabled?'رضایت اطلاع‌رسانی ایمیلی ثبت شد.':'رضایت لغو شد؛ ایمیل‌های در صف لغو می‌شوند.');
                await refresh();
              })}>{data.noticeEmailPreference.enabled?'لغو رضایت دریافت ایمیل':'رضایت و فعال‌سازی اطلاع‌رسانی ایمیلی'}</button>
            {typeof data.noticeEmailPreference.reminderEnabled==='boolean' && <div className="space-y-2 border-t border-[var(--mano-hairline)] pt-3" data-testid="email-reminder-consent">
              <p className="text-sm leading-6">با رضایت جداگانه، حتی پس از خروج از حساب، یادآور عمومی بررسی برنامهٔ تأییدشده داروساز به ایمیل تأییدشده شما ارسال می‌شود. نام کودک، دارو، دوز و زمان مصرف در ایمیل درج نمی‌شود. ایمیل ممکن است دیر برسد؛ تنها برنامه معتبر داخل حساب را بررسی کنید.</p>
              <p role="status">{data.noticeEmailPreference.reminderEnabled?'رضایت یادآور ایمیلی ثبت شده است؛ ارسال تضمین‌شده نیست.':'یادآور ایمیلی مستقل غیرفعال است.'}</p>
              <button type="button" className={button} disabled={busy||(!data.noticeEmailPreference.reminderEnabled&&(!data.noticeEmailPreference.enabled||!data.noticeEmailPreference.verified))}
                onClick={()=>void run(async()=>{
                  const enabled=!data.noticeEmailPreference?.reminderEnabled,context=user.context;
                  if(current.current!==context)throw Error('Session changed');
                  await api('notice-reminder-preference',{enabled},context);
                  if(!active.current||current.current!==context)return;
                  setNotice(enabled?'رضایت مستقل یادآور ایمیلی ثبت شد.':'رضایت یادآور ایمیلی لغو شد.');
                  await refresh();
                })}>{data.noticeEmailPreference.reminderEnabled?'لغو رضایت یادآور ایمیلی':'موافقم؛ یادآور ایمیلی پس از خروج'}</button>
            </div>}
            <p className="text-xs">برای وضعیت فوری منتظر ایمیل نمانید؛ ایمیل‌های قبلاً ارسال‌شده قابل بازپس‌گیری نیستند.</p>
          </section>}
          <details className="mano-disclosure px-4 py-3.5 text-xs leading-6 sm:px-6" data-testid="private-care-privacy-notice"><summary className="cursor-pointer font-bold">حریم خصوصی و نگهداری سوابق</summary><p className="mt-2">در این پایلوت برای تمام فیلدها، از جمله تاریخ تولد، وزن و حساسیت، فقط اطلاعات کاملاً ساختگی وارد کنید؛ نام واقعی، کد ملی، شماره تماس، تصویر گزارش پزشکی یا سایر اطلاعات شناسایی را وارد نکنید.</p><p>لغو دسترسی داروخانه، حذف پرونده یا پیام‌ها نیست. حذف دائمی داده، مدت نگهداری و حذف از نسخه‌های پشتیبان هنوز در این سامانه فعال یا تعیین نشده‌اند. از این پایلوت برای اطلاعات واقعی استفاده نکنید.</p></details>
          <section aria-label="فرزندان حساب خانواده" className={section}>
            <h3 className="text-base font-extrabold">پرونده‌های فرزندان</h3><p className="text-xs leading-6 text-[var(--mano-muted)]">سن نمایش‌داده‌شده مربوط به زمان ایجاد پرونده است، نه سن فعلی. برای هر ارزیابی، سن و وزن فعلی باید جداگانه تأیید شود.</p>
            {data.children.length > 0 ? <ul className="mano-list-divided">{data.children.map(c => <li key={c.id} className="break-words py-2.5"><span className="font-bold">{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</span><p className="mt-1 text-xs text-[var(--mano-muted)]">{ageRecordedLabel(c.ageRecordedAt)}</p></li>)}</ul> : <p className="text-sm text-[var(--mano-muted)]">هنوز پرونده‌ای در این حساب ثبت نشده است.</p>}
          </section>
          <form data-testid="private-child-create-form" aria-describedby="private-care-pilot-warning" key={'create-child:'+user.context} className={'no-print ' + section} onSubmit={e => send(e, 'children')}>
            <h3 className="text-base font-extrabold">{data.children.length ? 'افزودن فرزند دیگر' : 'ایجاد اولین پرونده کودک'}</h3>
            <p id="private-care-pilot-warning" data-testid="private-care-pilot-warning" className="rounded-[12px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-sm font-semibold leading-6 text-[var(--mano-danger-ink)]">فقط دادهٔ ساختگی وارد کنید. این حساب آزمایشی است؛ نام، تاریخ تولد، وزن، حساسیت یا سابقهٔ واقعی کودک را اینجا وارد نکنید.</p>
            <p className="text-xs leading-6 text-[var(--mano-muted)]">نام مستعار و سن کودک را در زمان ثبت وارد کنید. پس از ثبت کودک، می‌توانید سن دقیق، وزن، حساسیت‌های دارویی و سابقه بیماری‌های قبلی را در بخش پرونده تکمیلی پایین ثبت کنید.</p>
            <Field name="alias" max={80} placeholder="مثلاً نازنین یا کودک اول" /><Field name="ageMonths" max={3} placeholder="مثلاً ۱۸" />
            <button type="submit" className={button}>ثبت کودک در حساب</button>
          </form>
          {data.children.length > 0 && Array.isArray(data.profileRevisions) && <div className={section}><ChildProfileRevisionPanel key={'child-revision:'+user.context} children={data.children} revisions={data.profileRevisions} onSubmit={e=>send(e,'child-profile-revisions')} /></div>}
          {data.children.length > 0 && Array.isArray(data.trackingRecords) && <div className={section}><ChildTrackingPanel key={'child-tracking:'+user.context} children={data.children} records={data.trackingRecords} onSubmit={e=>send(e,'child-tracking-records')} /></div>}
          <LabRangeWorksheet key={'lab-worksheet:'+user.context} embedded />
        </>}
        <div className="mano-sheet-section no-print flex flex-wrap gap-2">
          {surface !== 'desk' && <button className={button} onClick={() => navigate({ name: 'ask-pharmacist' })}>{family ? 'درخواست از داروخانه' : 'ورود به میز داروساز'}</button>}
          {surface !== 'cards' && <button className={button} onClick={() => navigate({ name: 'care-cards' })}>مشاهده کارت‌ها و پیگیری</button>}
        </div>
        {surface === 'desk' && family && data && (data.children.length === 0 ?
          <div className={section}><button className={button} onClick={() => navigate({ name: 'my-child' })}>ثبت کودک برای درخواست مراقبت</button></div> :
          data.pharmacies.length === 0 ? <p className={section}>در حال حاضر داروخانه‌ای برای پذیرش درخواست در دسترس نیست.</p> :
          <form className={section} onSubmit={e => send(e, 'cases')}>
            <label>کودک <select required name="childId" defaultValue={data.children.length === 1 ? data.children[0].id : ''} key={data.children.map(c => c.id).join(',')}><option value="">انتخاب کودک</option>{data.children.map(c => <option key={c.id} value={c.id}>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</option>)}</select></label>
            <label>داروخانه <select required name="pharmacyId" defaultValue=""><option value="">انتخاب داروخانه</option>{data.pharmacies.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <Field key={route.name==='ask-pharmacist'?route.initialTopic:undefined} name="question" max={600} initialValue={route.name==='ask-pharmacist'?atlasQuestionDraft(route.initialTopic):undefined} />
            <p className="text-xs leading-6">پرسش غیرفوری خود را روشن و دقیق بنویسید؛ لغو دسترسی داروخانه در آینده سوابق ثبت‌شده را حذف نمی‌کند.</p>
            <label><input required type="checkbox" name="consent" value="care-v1" /> با ارسال لقب، سن و پرسش به داروخانهٔ انتخابی موافقم.</label>
            <button className={button}>ارسال درخواست مراقبت</button>
          </form>
        )}
        {surface !== 'profile' && data && <>
          <div id="care-cases-list" className="mano-sheet-section space-y-2">
            {familyCards ? <div className="space-y-3 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-4" data-testid="family-care-workspace-summary">
              <p className="text-xs font-bold text-[var(--mano-primary)]">MANO CARE • ادامه مراقبت در منزل</p>
              <h3 className="font-display-fa text-xl font-extrabold">برنامه‌های مراقبت کودک</h3>
              <p className="text-sm leading-7">دستور داروساز، تطبیق دارو و ثبت وضعیت کودک در یک مسیر.</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--mano-surface)] p-3"><strong className="block text-2xl tabular-nums">{availableCards.length.toLocaleString('fa-IR')}</strong><span className="text-xs">کارت صادرشده و بدون ابطال ثبت‌شده</span></div>
                <div className="rounded-xl bg-[var(--mano-surface)] p-3"><strong className="block text-2xl tabular-nums">{safetyCards.length.toLocaleString('fa-IR')}</strong><span className="text-xs">سوابق نیازمند بررسی اعتبار</span></div>
              </div>
              <p className="text-xs leading-6 text-[var(--mano-muted)]">وجود کارت به معنی فعال بودن درمان یا مجاز بودن مصرف مجدد نیست. زمان و دستور تأییدشده را بررسی کنید.</p>
            </div> : <h3 className="font-display-fa text-sm font-extrabold">{family ? 'درخواست‌های خانواده' : 'صندوق داروخانه'}</h3>}
            {pharmacistDesk && user.role === 'pharmacist' && (
              <PharmacistStorageReferences key={user.context} load={() => api<StorageReference[]>('storage-references', undefined, user.context)} />
            )}
            {pharmacistDesk && <FamilySmsCopy key={user.context+':invite-sms'}/>}
            {pharmacistDesk && <section className="space-y-3 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4" aria-label="صف کاری داروساز" data-testid="pharmacist-care-queue">
              <h3 className="font-display-fa text-lg font-extrabold">MANO PRO · صف کاری داروساز</h3>
              <p className="text-xs leading-6 text-[var(--mano-muted)]">ترتیب عملیاتی بر اساس وضعیت ثبت‌شده است؛ جایگزین ارزیابی بالینی یا تشخیص فوریت نیست.</p>
              <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                {queueSections.map(g => <button key={g.key} type="button" disabled={!g.rows.length} data-testid={'pharmacist-queue-'+g.key}
                  className={'min-h-[88px] min-w-0 rounded-xl border p-3 text-start disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 ' + (g.key === 'recall-unacknowledged' && g.rows.length > 0 ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]' : 'border-[var(--mano-border)] bg-[var(--mano-surface)]')}
                  onClick={() => { if (g.rows.length) jumpToCareRecord('consultation-'+g.rows[0].id); }}>
                  <span className="block break-words text-sm font-bold leading-6">{g.title}</span>
                  <strong className="block text-2xl tabular-nums">{g.rows.length.toLocaleString('fa-IR')}</strong>
                  <span className="block text-xs leading-5 text-[var(--mano-muted)]">{g.note}</span>
                </button>)}
              </div>
            </section>}
            {data.cases.length === 0 && <p className="text-xs text-[var(--mano-muted)]">هنوز درخواستی ثبت نشده است.</p>}
          </div>
          {linkedCaseId && <div className="space-y-2">
            {visibleCases.length===0 && <p role="status">این کارت برای حساب فعلی در دسترس نیست یا دیگر قابل نمایش نیست.</p>}
            <button type="button" className={button} onClick={()=>navigate({name:'care-cards',loginEntry:'family'})}>نمایش همهٔ کارت‌های حساب</button>
          </div>}
          {visibleCases.map(c => <article className={section + " min-w-0 break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]" + (familyCards ? ' !space-y-4' : '')} key={c.id} id={'consultation-' + c.id} tabIndex={-1}>
            <h4 className={familyCards ? 'text-base font-extrabold' : undefined}>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت · {c.pharmacy}</h4><p className="text-xs leading-6 text-[var(--mano-muted)]">{ageRecordedLabel(c.ageRecordedAt)}؛ این سن فعلی یا مبنای تعیین دوز نیست. سن و وزن فعلی را تأیید کنید.</p>
            <p className={familyCards ? 'whitespace-pre-wrap break-words text-sm text-[var(--mano-muted)]' : undefined}>{c.question}</p>
            {caseFollowupLink(c)}
            {!family && !c.withdrawn && data.noticeEmailStates && <details className="rounded-xl border p-3">
              <summary className="cursor-pointer font-bold text-sm">وضعیت اطلاع‌رسانی ایمیلی</summary>
              {data.noticeEmailStates.filter(n=>n.caseId===c.id).length===0?<p className="text-xs mt-2">برای این پرونده اعلان ایمیلی ثبت نشده است.</p>:<ul className="space-y-2 mt-2">{data.noticeEmailStates.filter(n=>n.caseId===c.id).map((n,index)=><li className="text-xs" key={n.kind+':'+n.createdAt+':'+index}>{noticeKinds[n.kind]} — {noticeStates[n.state]} · <time dateTime={n.createdAt}>{dateFormat.format(new Date(n.createdAt))}</time></li>)}</ul>}
              <p className="text-xs mt-2">پذیرش توسط سرویس ایمیل، به معنی دریافت یا خواندن توسط خانواده نیست. در هشدارهای مهم تماس مستقیم لازم است.</p>
            </details>}
            {c.isReplacement && <p className="font-bold">درخواست کارت اصلاحی · بررسی مستقل داروساز</p>}
            {c.recall ? <div role="alert" className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
              <p className="font-bold">این کارت باطل شده است؛ دستور قبلی معتبر نیست.</p>
              <p>{c.recall.reason}</p>
              <time dateTime={c.recall.recalledAt}>{dateFormat.format(new Date(c.recall.recalledAt))}</time>
              <p>برای دستور جایگزین با داروساز یا پزشک تماس بگیرید. تغییر خودسرانه درمان توصیه نمی‌شود.</p>
              {c.recall.acknowledgedAt ? <p>دریافت هشدار توسط خانواده ثبت شده است. <time dateTime={c.recall.acknowledgedAt}>{dateFormat.format(new Date(c.recall.acknowledgedAt))}</time></p> :
                family ? <form onSubmit={e => send(e, 'cases/' + c.id + '/ack-recall')}>
                  <label><input type="checkbox" name="confirmed" required /> هشدار ابطال را خواندم؛ این تأیید به معنی تغییر یا قطع درمان نیست.</label>
                  <button className={button}>تأیید دریافت هشدار</button>
                </form> : <p className="font-bold">دریافت هشدار هنوز تأیید نشده؛ پیگیری مستقیم لازم است.</p>}

              {c.replacementRequested ? <p>درخواست کارت اصلاحی ثبت شده است؛ کارت قبلی همچنان باطل است.</p> : family && <details>
                <summary className="cursor-pointer font-bold">درخواست کارت اصلاحی</summary>
                <form className="space-y-2" onSubmit={e => send(e, 'cases/' + c.id + '/replacement')}>
                  <Field name="question" max={600} />
                  <label><input required type="checkbox" name="consent" value="care-v1" /> با ارسال مجدد لقب، سن و پرسش به همین داروخانه موافقم.</label>
                  <p>این درخواست جایگزین تماس مستقیم در وضعیت فوری نیست و دستور مصرف جدید ایجاد نمی‌کند.</p>
                  <button className={button}>ارسال درخواست کارت اصلاحی</button>
                </form>
              </details>}
            </div> : c.withdrawn ? <div role="note" className="rounded-xl border border-current p-3">
              <p className="font-bold">اعتبار دستور قبلی پس از لغو دسترسی قابل بررسی نیست.</p>
              <p>برای بررسی دستور مصرف با داروساز یا پزشک تماس بگیرید. صرفاً به دلیل لغو دسترسی، درمان را خودسرانه تغییر ندهید یا قطع نکنید.</p>
            </div> : c.card ? <>
              <p className={familyCards ? 'flex flex-wrap items-center gap-2 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3 text-sm font-bold text-[var(--mano-primary)]' : undefined}>{familyCards && <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true"/>}کارت تأییدشدهٔ داروساز · <time dateTime={c.card.issuedAt}>{dateFormat.format(new Date(c.card.issuedAt))}</time></p>
              {familyCards && <p className="text-xs leading-6 text-[var(--mano-muted)]">داروخانه صادرکننده: {c.pharmacy} · غلظت روی بسته را با مقدار نوشته‌شده در کارت تطبیق دهید. تصویر به تنهایی مبنای شناسایی غلظت نیست.</p>}
              <section className="rounded-xl border border-[var(--mano-border)] p-3 space-y-1" data-testid="care-issuer-signature">
                <h5 className="text-sm font-extrabold">مسئول صدور کارت</h5>
                {c.card.issuerLabel?<><p className="font-bold">{c.card.issuerLabel}</p><p className="text-xs">نام ثبت‌شده حساب داروساز هنگام صدور</p></>:<p className="text-sm">نام صادرکننده در نسخه قدیمی کارت ثبت نشده است.</p>}
                <p className="text-xs">داروخانه: {c.pharmacy}</p>
                <p className="text-xs leading-6 text-[var(--mano-muted)]">این اطلاعات سابقه صدور از حساب داروساز است؛ امضای دیجیتال گواهی‌شده یا تأیید مستقل بالینی نیست.</p>
              </section>
              {c.card.items && c.card.items.length>=2 ? <>
                <h5 className="font-bold">کارت مراقبت چنددارویی · {c.card.items.length.toLocaleString('fa-IR')} دارو</h5>
                {c.card.items.map((item,index)=><section key={index} className="space-y-2 rounded-xl border p-3" aria-label={'داروی '+(index+1).toLocaleString('fa-IR')}>
                  <h6 className="font-bold">داروی {(index+1).toLocaleString('fa-IR')}</h6>
                  {familyCards && medicineDirections(item)}
                  <CareCardPackagePhoto photo={item.photo} medicine={item.medicine} strength={item.strength}/>
                  {familyCards && <CarePackageMatch key={JSON.stringify([c.card?.issuedAt,item.medicine,item.strength,item.photo])} photo={item.photo} medicine={item.medicine} strength={item.strength}/>}
                  <CareReminderDisplay plan={item.reminder}/>
                  {!familyCards && <dl>{cardFields.map(k=><div key={k}><dt>{labels[k]}</dt><dd className="whitespace-pre-wrap">{item[k]}</dd></div>)}</dl>}
                  {!family&&surface==='desk'&&!c.withdrawn&&<button type="button" className={button} onClick={()=>{
                    if(!printCareLabel(item,c.alias,c.pharmacy,c.card?.issuerLabel))setNotice('مرورگر پنجره چاپ را مسدود کرد؛ اجازه باز شدن پنجره را بررسی کنید.');
                  }}>چاپ برچسب همین دارو</button>}
                </section>)}
              </> : <>
                {familyCards && medicineDirections(c.card)}
                <CareCardPackagePhoto photo={c.card.photo} medicine={c.card.medicine} strength={c.card.strength}/>
                {familyCards && <CarePackageMatch key={JSON.stringify([c.card.issuedAt,c.card.medicine,c.card.strength,c.card.photo])} photo={c.card.photo} medicine={c.card.medicine} strength={c.card.strength}/>}
                <CareReminderDisplay plan={c.card.reminder}/>
                {!familyCards && <dl>{cardFields.map(k => <div key={k}><dt>{labels[k]}</dt><dd className="whitespace-pre-wrap">{c.card![k]}</dd></div>)}</dl>}
                {!family && surface === 'desk' && !c.withdrawn &&
                  <button type="button" className={button} onClick={() => {
                    if (c.card && !printCareLabel(c.card,c.alias,c.pharmacy,c.card.issuerLabel)) setNotice('مرورگر پنجره چاپ را مسدود کرد؛ اجازه باز شدن پنجره را بررسی کنید.');
                  }}>چاپ برچسب دارو</button>}
              </>}
            </> : !family && surface === 'desk' && !c.withdrawn ?
              <><CareIssueForm onSubmit={e => send(e, 'cases/' + c.id + '/card')}/>
              <MultiMedicineDraft key={user.context+':'+c.id} validate={draft=>api<{status:string;count?:number;index?:number;issuable?:boolean}>('cases/'+c.id+'/multi-medicine-draft',draft,user.context)}
                issue={async draft=>{
                  const context=user.context;
                  if(pending.current||!active.current||current.current!==context||document.visibilityState==='hidden')throw Error('Session changed');
                  pending.current=true;setBusy(true);setNotice('');
                  try{
                    await api('cases/'+c.id+'/multi-card',{draft,confirmed:true},context);
                    if(!active.current||current.current!==context)return;
                    setNotice('کارت چنددارویی ثبت شد.');
                    try{await refresh();}catch{
                      if(active.current&&current.current===context)setNotice('کارت ثبت شد، اما نمایش به‌روز نشد؛ پرونده را به‌روزرسانی کنید و دوباره صادر نکنید.');
                    }
                  }finally{
                    pending.current=false;
                    if(active.current)setBusy(false);
                  }
                }}/></> : !c.withdrawn && <p>در انتظار بررسی داروساز</p>}
            {!family && surface==='desk' && c.card && !c.withdrawn && !c.recall && <FamilyHandoverLink key={user.context+':handover:'+c.id+':'+c.card.issuedAt} caseId={c.id} events={(data.handoverConsentEvents??[]).filter(event=>event.caseId===c.id)} available={data.handoverAuditAvailable===true} record={()=>recordHandoverConsent(c,'granted')}/>}
            {c.card?.followupSchedule&&!c.withdrawn&&!c.recall&&<FollowupScheduleDisplay schedule={c.card.followupSchedule}
              onReport={family&&surface==='cards'?()=>openCardFollowup(c):undefined}/>}
            {familyCards && c.card && !c.recall && !c.withdrawn && <div className="no-print space-y-2 rounded-2xl border border-[var(--mano-primary-border)] p-3" data-testid="family-card-quick-followup">
              <h5 className="font-display-fa text-base font-extrabold">وضعیت کودک چگونه است؟</h5>
              <p className="text-xs leading-6">گزارش وضعیت و مصرف به همین پرونده متصل می‌شود. در وضعیت فوری منتظر پاسخ داروخانه نمانید.</p>
              <button type="button" className="mano-btn-primary min-h-[48px] w-full whitespace-normal" onClick={()=>openCardFollowup(c)}>ثبت پیگیری این کارت</button>
            </div>}
            {familyCards && <section className="no-print rounded-xl border p-3 space-y-2" data-testid="family-handover-consent">
              <h5 className="font-bold">رضایت دریافت لینک ورود</h5>
              <p className="text-xs leading-6">این انتخاب فقط درباره تحویل لینک یا QR عمومی ورود به حساب است. دسترسی به پرونده، ارسال ایمیل و اعتبار دستور دارو را تغییر نمی‌دهد.</p>
              <HandoverAudit events={(data.handoverConsentEvents??[]).filter(event=>event.caseId===c.id)} available={data.handoverAuditAvailable===true}/>
              {data.handoverAuditAvailable&&c.card&&!c.recall&&!c.withdrawn&&<div className="flex flex-wrap gap-2">
                <button type="button" className={button} onClick={()=>recordHandoverConsent(c,'granted')}>ثبت رضایت توسط خانواده</button>
                <button type="button" className={button} onClick={()=>recordHandoverConsent(c,'revoked')}>پس گرفتن رضایت دریافت لینک</button>
              </div>}
            </section>}
            {!family && surface === 'desk' && c.card && !c.withdrawn && <details>
              <summary className="cursor-pointer font-bold">ابطال ایمنی کارت</summary>
              <form className="space-y-2" onSubmit={e => send(e, 'cases/' + c.id + '/recall')}>
                <Field name="reason" max={600} />
                <label><input required type="checkbox" name="confirmed" /> ابطال دائمی کارت را تأیید می‌کنم.</label>
                <button className={button}>ابطال کارت مراقبت</button>
              </form>
            </details>}
            {familyCards && <CaseHistory row={c} followups={followups}/>}
            {(c.recall || c.withdrawn) && c.messages.length > 0 && <p>پیام‌های زیر سابقه گفتگو هستند، نه دستور مصرف معتبر.</p>}
            {c.messages.map(m => <div key={m.id}><p>{m.role === 'family' ? 'خانواده' : 'داروساز'} · {m.text}</p><time className="text-xs" dateTime={m.at}>{dateFormat.format(new Date(m.at))}</time></div>)}
            {(c.card || c.recall) && !c.withdrawn && <form onSubmit={e => send(e, 'cases/' + c.id + '/message')}>
              <Field name="text" max={1000} /><button className={button}>ارسال پیام پیگیری</button>
            </form>}
            {c.withdrawn ? <><p>دسترسی داروخانه لغو شده است.</p><p className="text-xs">سوابق ثبت‌شده حذف نشده‌اند.</p></> : family && <button className={'no-print ' + button} onClick={() => {
              if (window.confirm('دسترسی این داروخانه به درخواست لغو شود؟ این اقدام سوابق ثبت‌شده را حذف نمی‌کند و به معنی قطع درمان نیست.')) void run(async () => {
                await api('cases/' + c.id + '/withdraw', { confirmed: true });
                await refresh();
              });
            }}>لغو دسترسی داروخانه</button>}
          </article>)}
        </>}
        {data && (family ? surface === 'cards' : surface === 'desk') && (
          <section className={'rx-paper ' + section} data-testid="private-care-labs-followups" aria-label={family ? 'خلاصه آزمایش‌ها و پیگیری منزل' : 'پیگیری‌های به‌اشتراک‌گذاشته‌شده'}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display-fa flex items-center gap-1.5 text-sm font-extrabold text-[var(--mano-ink)]">
                    <FlaskConical className="h-4 w-4 text-[var(--mano-primary)]" />
                    <span>{family ? 'خلاصه آزمایش‌ها و پیگیری منزل' : 'پیگیری‌های به‌اشتراک‌گذاشته‌شده'}</span>
                  </h3>
                  {family && <span className="rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--mano-primary)] tabular-nums">
                    {labs.length.toLocaleString('fa-IR')} آزمایش
                  </span>}
                  <span className="rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--mano-plum)] tabular-nums">
                    {followups.length.toLocaleString('fa-IR')} پیگیری
                  </span>
                </div>
                <p className="text-xs text-[var(--mano-muted)]">
                  {family ? 'خلاصهٔ آزمایش در حساب شما می‌ماند. پیگیری را می‌توانید با داروخانهٔ پرونده به اشتراک بگذارید.' : 'پیگیری‌هایی که خانواده به پروندهٔ فعال این داروخانه پیوند داده است.'}
                </p>
              </div>
              <div className="no-print flex flex-wrap gap-2">
                {family && data.children.length > 0 && (
                  <>
                    <button type="button" className={button} data-testid="private-lab-toggle-btn" onClick={() => setShowLabForm((v) => !v)}>
                      <FlaskConical className="h-4 w-4" />
                      <span>{showLabForm ? 'بستن فرم آزمایش' : 'ثبت خلاصه آزمایش'}</span>
                    </button>
                    <button type="button" className={button} data-testid="private-followup-toggle-btn" onClick={() => {setFollowupTarget(undefined);setShowFollowupForm((v) => !v);}}>
                      <ClipboardCheck className="h-4 w-4" />
                      <span>{showFollowupForm ? 'بستن فرم پیگیری' : 'ثبت پیگیری منزل'}</span>
                    </button>
                  </>
                )}
                <button type="button" className={button} data-testid="private-print-summary-btn" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  <span>{family ? 'چاپ خلاصه مراقبت و آزمایش' : 'چاپ خلاصه پیگیری'}</span>
                </button>
              </div>
            </div>

            {family && data.children.length > 0 && showLabForm && (
              <form className={'no-print ' + section} data-testid="private-lab-form" onSubmit={(e) => send(e, 'labs')}>
                <h4 className="text-xs font-extrabold">ثبت خلاصه جدید آزمایش کودک</h4>
                <p className="text-xs text-[var(--mano-muted)]">خلاصه آزمایش در حساب خانواده می‌ماند و مبنای تشخیص خودکار نیست.</p>
                <label className="block text-sm">کودک
                  <select required name="childId" defaultValue={data.children.length === 1 ? data.children[0].id : ''} className={inputStyle}>
                    <option value="">انتخاب کودک</option>
                    {data.children.map((c) => <option key={c.id} value={c.id}>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</option>)}
                  </select>
                </label>
                <label className="block text-sm">گروه آزمایش
                  <select required name="panelId" defaultValue="cbc" className={inputStyle}>
                    {Object.entries(labPanelLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <Field name="panelLabel" max={120} placeholder="مثلاً آزمایش خون و التهاب" />
                <Field name="measuredDate" max={40} placeholder="مثلاً ۱۴۰۴/۰۱/۱۵" />
                <label className="block text-sm">سطح پیگیری گزارش‌شده توسط پزشک/آزمایشگاه
                  <select required name="urgency" defaultValue="" className={inputStyle}>
                    <option value="">انتخاب کنید</option>
                    {Object.entries(labUrgencyLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <Field name="summaryText" max={1200} placeholder="مقادیر روی برگه را دقیقاً نقل کنید؛ سیستم تشخیص نمی‌دهد." />
                <button className={button}>ذخیره خلاصه آزمایش</button>
              </form>
            )}

            {family && data.children.length > 0 && showFollowupForm &&
              <FollowupRecordForm key={followupTarget?.caseId??'manual'} initialTarget={followupTarget} children={data.children} cases={data.cases} onSubmit={(e) => send(e, 'followups')} />}

            <div className={family ? 'mano-split-grid border-t border-[var(--mano-hairline)]' : 'border-t border-[var(--mano-hairline)]'}>
              {family && <div className="space-y-2 py-3 lg:pe-4">
                <h4 className="flex items-center gap-1.5 text-xs font-extrabold">
                  <FlaskConical className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                  <span>سوابق آزمایش ({labs.length.toLocaleString('fa-IR')})</span>
                </h4>
                {labs.length === 0 ? (
                  <p className="text-xs text-[var(--mano-muted)]">هنوز خلاصه آزمایش ثبت نشده است.</p>
                ) : <div className="mano-list-divided">{labs.map((lab) => (
                  <article key={lab.id} className="space-y-1.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 font-bold">
                      <span>{lab.alias} · {lab.panelLabel}</span>
                      <span className="rounded-full bg-[var(--mano-surface-soft)] px-2.5 py-0.5 text-xs text-[var(--mano-primary)]">{labPanelLabels[lab.panelId]}</span>
                    </div>
                    <p className="leading-5">{lab.summaryText}</p>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                      <span className="text-xs text-[var(--mano-muted)]">تاریخ برگه: {lab.measuredDate}</span>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getLabUrgencyBadgeClass(lab.urgency)}`}>
                        {lab.urgency === 'urgent_115' ? (
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                        ) : lab.urgency === 'physician_review' ? (
                          <Stethoscope className="h-4 w-4 shrink-0" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                        )}
                        <span>{labUrgencyLabels[lab.urgency]}</span>
                      </span>
                    </div>
                  </article>
                ))}</div>}
              </div>}

              <div className={`space-y-2 py-3 ${family ? 'lg:ps-4' : ''}`}>
                <h4 className="flex items-center gap-1.5 text-xs font-extrabold">
                  <ClipboardCheck className="h-4 w-4 shrink-0 text-[var(--mano-plum)]" />
                  <span>پیگیری‌های منزل ({followups.length.toLocaleString('fa-IR')})</span>
                </h4>
                {followups.length === 0 ? (
                  <p className="text-xs text-[var(--mano-muted)]">هنوز پیگیری ساختارمندی ثبت نشده است.</p>
                ) : <div className="mano-list-divided">{followups.map((item) => (
                  <article key={item.id} id={'followup-record-'+item.id} tabIndex={-1} className="space-y-1.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 font-bold">
                      <span>{item.alias}</span>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getTrendBadgeClass(item.symptomTrend)}`}>
                          <TrendingUp className="h-4 w-4 shrink-0" />
                          <span>{trendLabels[item.symptomTrend]}</span>
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${getActionBadgeClass(item.actionLevel)}`}>
                          {item.actionLevel === 'emergency_115' && <AlertTriangle className="h-4 w-4 shrink-0" />}
                          <span>{actionLabels[item.actionLevel]}</span>
                        </span>
                      </div>
                    </div>
                    <p className="text-[var(--mano-muted)]">مصرف دارو: {adherenceLabels[item.adherence]}</p>
                    <p className="leading-5">{item.noteText}</p>
                    {item.caseId && <p className="text-[var(--mano-muted)]" data-testid="followup-consent-evidence">{item.shareConsentVersion==='followup-share-v1'?'رضایت اشتراک هنگام ثبت گزارش ثبت شده است.':'مدرک نسخه رضایت این گزارش در دسترس نیست.'}</p>}
                    {data.followupReceiptsAvailable&&item.caseId&&visibleCases.some(row=>row.id===item.caseId&&row.childId===item.childId&&!row.withdrawn)&&<div className="no-print space-y-2 rounded-lg border p-2" data-testid="followup-receipt-status">
                      {item.acknowledgedAt?<p>مشاهده توسط داروساز ثبت شد. <time dateTime={item.acknowledgedAt}>{dateFormat.format(new Date(item.acknowledgedAt))}</time></p>:<p>هنوز تأیید مشاهده ثبت نشده است.</p>}
                      <p className="text-[var(--mano-muted)]">این وضعیت به معنی پاسخ بالینی، تأیید درمان یا رفع خطر نیست. در وضعیت فوری منتظر پاسخ نمانید.</p>
                      {!family&&!item.acknowledgedAt&&<button type="button" className={button} disabled={busy} onClick={()=>acknowledgeFollowup(item)}>ثبت مشاهده گزارش</button>}
                    </div>}
                    {data.followupRepliesAvailable&&item.caseId&&visibleCases.some(row=>row.id===item.caseId&&row.childId===item.childId&&!row.withdrawn)&&<div className="no-print space-y-2 rounded-lg border p-2" data-testid="followup-linked-reply">
                      {item.reply?<><p className="font-bold">پاسخ اختصاصی داروساز</p><p className="whitespace-pre-wrap break-words">{item.reply.text}</p><time dateTime={item.reply.at}>{dateFormat.format(new Date(item.reply.at))}</time><p>این پیام جایگزین کارت مراقبت یا ارزیابی فوری نیست.</p></>:<p>هنوز پاسخ اختصاصی ثبت نشده است.</p>}
                      {!family&&item.acknowledgedAt&&!item.reply&&visibleCases.some(row=>row.id===item.caseId&&row.childId===item.childId&&row.card&&!row.recall&&!row.withdrawn)&&<form className="space-y-2" onSubmit={event=>sendFollowupReply(event,item)}>
                        <label className="block font-bold">متن پاسخ به همین گزارش<textarea name="replyText" required maxLength={1000} className="mano-input w-full"/></label>
                        <label className="block"><input name="confirmed" type="checkbox" required/> پاسخ به همین گزارش را بررسی کرده‌ام؛ تغییر دستور نیازمند مسیر اصلاح کارت است.</label>
                        <button className={button} disabled={busy}>ثبت پاسخ اختصاصی</button>
                      </form>}
                    </div>}
                    {item.caseId && visibleCases.some(row=>row.id===item.caseId && row.childId===item.childId && !row.withdrawn) && <button type="button" className={'no-print '+button} data-testid="followup-open-case" onClick={()=>jumpToCareRecord('consultation-'+item.caseId)}>بازگشت به پرونده مرتبط</button>}
                    <time className="block text-xs text-[var(--mano-muted)]" dateTime={item.createdAt}>
                      {dateFormat.format(new Date(item.createdAt))}
                    </time>
                  </article>
                ))}</div>}
              </div>
            </div>
          </section>
        )}
      </>}
    </fieldset>
    </div>
  </section>;
}
