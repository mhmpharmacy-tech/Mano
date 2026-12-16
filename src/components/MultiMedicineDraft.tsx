import {CareInstructionFields} from './CareInstructionFields.tsx';
import {structuredCareDirections} from '../domain/structuredCareDirections.ts';
import {FollowupScheduleFields,type FollowupSelection} from './FollowupSchedule.tsx';
import {CareReminderFields,selectedCareReminder,type CareReminderSelection} from './CareReminderFields.tsx';
import { CareCardPhotoSelect,CareCardPackagePhoto,selectedCareCardPhoto,type CarePhotoSelection } from './CareCardPackagePhoto.tsx';
import { useState, type FormEvent } from 'react';
import { PrivateCardReview } from './PrivateCardReview.tsx';
import { selectedPatientSnapshot } from '../domain/carePatientSnapshot.ts';
import { selectedOralSyringe } from '../domain/oralSyringe.ts';
import { composeCareInstructions, CARE_INSTRUCTION_LIMIT, LIQUID_DIRECTION_LIMIT } from '../domain/careHandover.ts';

type Item={medicine:string;strength:string;instructions:string;followUp:string;attested:boolean;review:Record<string,unknown>;photo?:CarePhotoSelection;reminder?:CareReminderSelection};
type Draft={items:Item[];combinedReviewed:boolean;combinedNote:string;followupSchedule?:FollowupSelection};
type Result={status:string;count?:number;index?:number;issuable?:boolean};
type DraftActions={validate:(draft:Draft)=>Promise<Result>;issue:(draft:Draft)=>Promise<void>};
const checks=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
const numbers=['weightKg','labelMg','labelMl','enteredMg','enteredMl'];
const errors:Record<string,string>={'incomplete':'بازبینی کامل نیست.','incomplete-item':'اطلاعات دارو کامل نیست.','liquid-mismatch':'مقدار و حجم داروی مایع سازگار نیستند.','duplicate-item':'دارو تکراری است.','instruction-mismatch':'مقدار هر نوبت با اطلاعات بازبینی‌شده هماهنگ نیست.','photo-mismatch':'تطبیق تصویر با بسته دارو تأیید نشد.','reminder-mismatch':'برنامه یادآور با دستور دارو سازگار نیست.','followup-schedule-invalid':'زمان پیگیری تأیید نشده است.','legacy-limit':'متن کامل کارت از محدودیت نسخه فعلی بیشتر است؛ دستور ضروری را حذف نکنید.'};
export function MultiMedicineDraft({validate,issue}:DraftActions){
  const [open,setOpen]=useState(false);
  return <section className="space-y-2 rounded-xl border p-3">
    <button type="button" className="mano-btn-outline" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'بستن و پاک کردن پیش‌نویس':'پیش‌نویس چنددارویی (آزمایشی)'}</button>
    {open&&<DraftEditor validate={validate} issue={issue}/>}
  </section>;
}
function DraftEditor({validate,issue}:DraftActions){
  const [items,setItems]=useState<Item[]>([]);
  const [version,setVersion]=useState(0);
  const [mode,setMode]=useState('');
  const [syringeRevision,setSyringeRevision]=useState(0);
  const [combinedReviewed,setCombinedReviewed]=useState(false);
  const [combinedNote,setCombinedNote]=useState('');
  const [followupSchedule,setFollowupSchedule]=useState<FollowupSelection|undefined>();
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState('');
  const [validated,setValidated]=useState<string|null>(null);
  const [issueConfirmed,setIssueConfirmed]=useState(false);
  const [issueAttempted,setIssueAttempted]=useState(false);
  function clearValidation(){setValidated(null);setIssueConfirmed(false);setFeedback('');}
  function invalidate(){setCombinedReviewed(false);clearValidation();}
  function add(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||issueAttempted||items.length>=8)return;
    const body=Object.fromEntries(new FormData(event.currentTarget));
    const medicine=String(body.medicine??'').trim(),strength=String(body.strength??'').trim(),followUp=String(body.followUp??'').trim();
    const instructions=composeCareInstructions(body.reviewMode,structuredCareDirections(body),body.review_enteredMg,body.review_enteredMl);
    if(!medicine||!strength||!followUp||!instructions||body.attested!=='on'||!checks.every(k=>body[k]==='on')){
      setFeedback('اطلاعات و تأییدهای این دارو را تکمیل کنید.');return;
    }
    const review:Record<string,unknown>={mode:body.reviewMode,source:body.reviewSource,...Object.fromEntries(checks.map(k=>[k,body[k]==='on'])),
      liquid:body.reviewMode==='liquid'?Object.fromEntries(numbers.map(k=>[k,body['review_'+k]])):null};
    try{const syringe=selectedOralSyringe(body);if(syringe)review.oralSyringe=syringe;const snapshot=selectedPatientSnapshot(body);if(snapshot)review.patientSnapshot=snapshot;}catch(error){setFeedback(error instanceof Error?error.message:'مشخصات کودک نامعتبر است.');return;}
    let photo:CarePhotoSelection|undefined;
    try{photo=selectedCareCardPhoto(body);}catch(error){setFeedback(error instanceof Error?error.message:'تطبیق تصویر تأیید نشد.');return;}
    body.instructions=instructions;
    let reminder:CareReminderSelection|undefined;
    try{reminder=selectedCareReminder(body);}catch(error){setFeedback(error instanceof Error?error.message:'برنامه یادآور معتبر نیست.');return;}
    setItems(previous=>[...previous,{medicine,strength,instructions,followUp,attested:true,review,...(photo?{photo}:{}),...(reminder?{reminder}:{})}]);
    setVersion(v=>v+1);setMode('');invalidate();
  }
  async function review(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||issueAttempted||items.length<2||!combinedReviewed||!combinedNote.trim())return;
    const draft={items,combinedReviewed,combinedNote:combinedNote.trim(),...(followupSchedule?{followupSchedule}:{})};
    if(new TextEncoder().encode(JSON.stringify(draft)).byteLength>23*1024){setFeedback('حجم پیش‌نویس بیش از حد مجاز است.');return;}
    setBusy(true);clearValidation();
    try{
      const result=await validate(draft);
      if(result.status==='recordable-draft'&&result.count===items.length){
        if(result.issuable===true)setValidated(JSON.stringify(draft));
        setFeedback('ساختار پیش‌نویس بررسی شد؛ این نتیجه تأیید بالینی نیست و هنوز هیچ کارتی صادر نشده است.'+
          (result.issuable===true?' در صورت تأیید نهایی داروساز امکان صدور وجود دارد.':' صدور چنددارویی در این سرور غیرفعال است.'));
      }else setFeedback((Number.isInteger(result.index)?'داروی '+((result.index??0)+1).toLocaleString('fa-IR')+': ':'')+(errors[result.status]??'پیش‌نویس قابل بررسی نیست.'));
    }catch{setFeedback('بازبینی سرور انجام نشد. هیچ کارتی صادر نشده است.');}
    finally{setBusy(false);}
  }
  async function issueCard(){
    const draft={items,combinedReviewed,combinedNote:combinedNote.trim(),...(followupSchedule?{followupSchedule}:{})};
    if(busy||issueAttempted||!issueConfirmed||validated!==JSON.stringify(draft))return;
    setIssueAttempted(true);setBusy(true);setFeedback('');
    try{await issue(draft);setFeedback('کارت صادر شد؛ برای مشاهده وضعیت به‌روز پرونده را بررسی کنید.');}
    catch{setFeedback('صدور تأیید نشد یا نتیجه نامشخص است. ابتدا پرونده را به‌روزرسانی کنید؛ دوباره کارت صادر نکنید.');}
    finally{setBusy(false);}
  }
  return <div data-testid="multi-medicine-draft" className="space-y-3">
    <p className="text-sm">فقط اطلاعات ساختگی پایلوت؛ ۲ تا ۸ دارو. پیش‌نویس تا صدور نهایی موقت است. بستن فرم پیش‌نویس را پاک می‌کند، نه کارت ثبت‌شده.</p>
    {items.map((item,index)=><article key={index} className="rounded-xl border p-3 space-y-2">
      <p className="font-bold">{item.medicine} · {item.strength}</p><p className="whitespace-pre-wrap">{item.instructions}</p><p>پیگیری: {item.followUp}</p>
      <CareCardPackagePhoto photo={item.photo} medicine={item.medicine} strength={item.strength}/>
      {item.reminder&&<p className="text-xs">برنامه پیشنهادی یادآور: <bdi>{item.reminder.startDate}</bdi> تا <bdi>{item.reminder.endDate}</bdi>، {item.reminder.times.join('، ')} به وقت تهران</p>}
      <button type="button" disabled={busy||issueAttempted} className="mano-btn-outline" onClick={()=>{setItems(previous=>previous.filter((_,i)=>i!==index));if(items.length<=2)setFollowupSchedule(undefined);invalidate();}}>حذف دارو</button>
    </article>)}
    {items.length<8&&<form key={version} onSubmit={add} className="space-y-3" onChange={e=>{
      const target=e.target;
      if(target instanceof HTMLInputElement&&['medicine','strength'].includes(target.name))setSyringeRevision(v=>v+1);
      const body=new FormData(e.currentTarget);setMode(String(body.get('reviewMode')??''));
      if(!(target instanceof HTMLInputElement&&target.type==='checkbox'&&['attested','care_photoConfirmed','care_reminderConfirmed',...checks].includes(target.name)))
        for(const name of ['attested',...checks]){const field=e.currentTarget.elements.namedItem(name);if(field instanceof HTMLInputElement)field.checked=false;}
      invalidate();
    }}><fieldset disabled={busy||issueAttempted} className="space-y-2">
      <legend className="font-bold">افزودن دارو</legend>
      <label className="block">نام دارو<input className="mano-input" required name="medicine" maxLength={120}/></label>
      <label className="block">غلظت<input className="mano-input" required name="strength" maxLength={100}/></label>
      <label className="block">{mode==='liquid'?'زمان‌بندی و هشدارها، بدون تکرار مقدار هر نوبت':'دستور مصرف'}<textarea className="mano-input" required name="instructions" maxLength={mode==='liquid'?LIQUID_DIRECTION_LIMIT:CARE_INSTRUCTION_LIMIT}/></label>
      <label className="block">پیگیری<input className="mano-input" required name="followUp" maxLength={120}/></label>
      <CareInstructionFields/>
      <CareCardPhotoSelect/>
      <CareReminderFields/>
      <PrivateCardReview syringeRevision={syringeRevision}/>
      <label><input type="checkbox" required name="attested"/> دستور این دارو را شخصاً بررسی کردم.</label>
      <button className="mano-btn-outline" type="submit">افزودن به پیش‌نویس</button>
    </fieldset></form>}
    {items.length>=2&&<form onSubmit={review} className="space-y-2"><fieldset disabled={busy||issueAttempted} className="space-y-2">
      <legend className="font-bold">بازبینی مجموع داروها</legend>
      <FollowupScheduleFields onChange={value=>{setFollowupSchedule(value);clearValidation();}}/>
      <label className="block">بررسی تداخل‌ها و هم‌پوشانی مواد مؤثره<textarea className="mano-input" required maxLength={600} value={combinedNote} onChange={e=>{setCombinedNote(e.target.value);invalidate();}}/></label>
      <label><input type="checkbox" required checked={combinedReviewed} onChange={e=>{setCombinedReviewed(e.target.checked);clearValidation();}}/> مجموع درمان و محدودیت‌های کودک را بررسی کردم.</label>
      <button className="mano-btn-outline" type="submit">{busy?'در حال بازبینی':'بازبینی ساختار (بدون صدور)'}</button>
    </fieldset></form>}
    {validated&&!issueAttempted&&<div className="space-y-2 border-t pt-3">
      <label className="block"><input type="checkbox" checked={issueConfirmed} disabled={busy} onChange={e=>setIssueConfirmed(e.target.checked)}/> همه داروها و دستورها را بازبینی کردم و صدور یک کارت غیرقابل‌ویرایش را تأیید می‌کنم.</label>
      <button type="button" className="mano-btn-outline" disabled={busy||!issueConfirmed} onClick={()=>void issueCard()}>صدور نهایی کارت چنددارویی</button>
    </div>}
    {feedback&&<p role="status">{feedback}</p>}
  </div>;
}
