import { useState, type FormEvent } from 'react';
import { CareInstructionFields, composeCareInstructions } from './CareInstructionFields.tsx';
import { CareCardPhotoSelect, selectedCareCardPhoto } from './CareCardPackagePhoto.tsx';
import { PrivateCardReview } from './PrivateCardReview.tsx';
import { CareReminderFields, selectedCareReminder, type CareReminderSelection } from './CareReminderFields.tsx';

type DraftItem={medicine:string;strength:string;instructions:string;followUp:string;attested:boolean;review:Record<string,unknown>;photo?:{key:string;confirmed:boolean};reminder?:CareReminderSelection};
type DraftRequest={items:DraftItem[];combinedReviewed:boolean;combinedNote:string};
type DraftResponse={status:string;count?:number;index?:number;issuable?:boolean};
const checks=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
const numbers=['weightKg','labelMg','labelMl','enteredMg','enteredMl'];
const errors:Record<string,string>={'incomplete':'اطلاعات یا تأییدها کامل نیست.','incomplete-item':'اطلاعات دارو کامل نیست.','liquid-mismatch':'مقدار و حجم داروی مایع با هم سازگار نیستند.','duplicate-item':'دارو تکراری است.','photo-mismatch':'تصویر و هویت دارو تطابق ندارند.','reminder-invalid':'ساعت‌ها یا بازه یادآور با دستور دارو سازگار نیستند.'};

export function MultiMedicineDraft({pharmacist,validate,issue}:{pharmacist:string;validate:(draft:DraftRequest)=>Promise<DraftResponse>;issue?:(draft:DraftRequest)=>Promise<void>}){
  const [items,setItems]=useState<DraftItem[]>([]);
  const [formVersion,setFormVersion]=useState(0);
  const [combinedReviewed,setCombinedReviewed]=useState(false);
  const [combinedNote,setCombinedNote]=useState('');
  const [feedback,setFeedback]=useState('');
  const [busy,setBusy]=useState(false);
  const [validated,setValidated]=useState<string|null>(null);
  const [issueConfirmed,setIssueConfirmed]=useState(false);
  const [issueAttempted,setIssueAttempted]=useState(false);
  function invalidate(){
    setCombinedReviewed(false);setFeedback('');setValidated(null);setIssueConfirmed(false);
  }
  function add(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||issueAttempted||items.length>=8)return;
    const body:Record<string,unknown>=Object.fromEntries(new FormData(event.currentTarget));
    try{
      const medicine=String(body.medicine??'').trim(),strength=String(body.strength??'').trim(),followUp=String(body.followUp??'').trim();
      if(!medicine||!strength||!followUp||body.attested!=='on'||!checks.every(k=>body[k]==='on'))throw Error('اطلاعات و تأییدهای دارو را کامل کنید.');
      const photo=selectedCareCardPhoto(body),reminder=selectedCareReminder(body);
      const review={mode:body.reviewMode,source:body.reviewSource,...Object.fromEntries(checks.map(k=>[k,body[k]==='on'])),
        liquid:body.reviewMode==='liquid'?Object.fromEntries(numbers.map(k=>[k,body['review_'+k]])):null};
      const item={medicine,strength,followUp,instructions:composeCareInstructions(body,pharmacist),attested:true,review,...(photo?{photo}:{}),...(reminder?{reminder}:{})};
      setItems(previous=>[...previous,item]);setFormVersion(v=>v+1);invalidate();
    }catch(error){setFeedback(error instanceof Error?error.message:'پیش‌نویس کامل نیست.');}
  }
  async function review(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||issueAttempted||items.length<2||!combinedReviewed||!combinedNote.trim())return;
    const body={items,combinedReviewed,combinedNote:combinedNote.trim()};
    if(new TextEncoder().encode(JSON.stringify(body)).byteLength>23*1024){
      setFeedback('حجم پیش‌نویس از حد مجاز بیشتر است. بدون حذف نکات ضروری، تعداد داروها را در این پیش‌نویس کاهش دهید.');return;
    }
    setBusy(true);setFeedback('');setValidated(null);setIssueConfirmed(false);
    try{
      const result=await validate(body);
      if(result.status==='recordable-draft'&&result.count===items.length){
        if(result.issuable===true)setValidated(JSON.stringify(body));
        setFeedback('ساختار همه داروهای پیش‌نویس بررسی شد. این نتیجه تأیید علمی یا صدور کارت نیست.'+(result.issuable===false?' صدور با محدودیت نمایش کامل در نسخه‌های قدیمی سازگار نیست؛ متن نباید بریده شود.':''));
      }
      else setFeedback((typeof result.index==='number'?'داروی '+(result.index+1).toLocaleString('fa-IR')+': ':'')+(errors[result.status]??'پیش‌نویس قابل بررسی نیست.'));
    }catch{setFeedback('بازبینی سرور انجام نشد. هیچ کارتی صادر نشده است.');}
    finally{setBusy(false);}
  }
  async function issueCard(){
    const body={items,combinedReviewed,combinedNote:combinedNote.trim()};
    if(!issue||busy||issueAttempted||!issueConfirmed||validated!==JSON.stringify(body))return;
    setBusy(true);setIssueAttempted(true);setFeedback('');
    try{await issue(body);setFeedback('کارت صادر شد. برای مشاهده، پرونده را به‌روزرسانی کنید.');}
    catch{setFeedback('نتیجه صدور قطعی نیست یا درخواست رد شده است. پیش از هر تلاش دیگر پرونده را به‌روزرسانی و وضعیت کارت را بررسی کنید.');}
    finally{setBusy(false);}
  }
  return <section className="space-y-3 rounded-xl border border-[var(--mano-hairline)] p-3" data-testid="multi-medicine-draft">
    <h4 className="font-bold">پیش‌نویس کارت چنددارویی</h4>
    <p className="text-xs leading-7">حداکثر ۸ دارو؛ فقط بازبینی ساختار. تا پیش از صدور، اطلاعات این فرم ذخیره یا برای خانواده ارسال نمی‌شوند و با خروج از این پرونده یا بارگذاری مجدد صفحه از بین می‌روند. فقط داروهای افزوده‌شده به فهرست بازبینی می‌شوند.</p>
    {items.map((item,index)=><article key={index} className="rounded-xl border p-3 space-y-2">
      <p className="font-bold">داروی {(index+1).toLocaleString('fa-IR')} · {item.medicine}</p>
      <p>{item.strength}</p><p className="whitespace-pre-line break-words text-sm">{item.instructions}</p>
      <p className="text-xs">پیگیری: {item.followUp}</p>{item.reminder&&<p className="text-xs">برنامه یادآوری: <bdi>{item.reminder.startDate}</bdi> تا <bdi>{item.reminder.endDate}</bdi>، ساعت <bdi>{item.reminder.times.join('، ')}</bdi> (تهران)</p>}
      <button type="button" disabled={busy||issueAttempted} className="mano-btn-outline" onClick={()=>{setItems(previous=>previous.filter((_,i)=>i!==index));invalidate();}}>حذف این دارو از پیش‌نویس</button>
    </article>)}
    {items.length<8&&<form key={formVersion} onSubmit={add} className="space-y-3" onChange={e=>{
      const target=e.target;
      if(!(target instanceof HTMLInputElement&&target.type==='checkbox'&&['attested',...checks].includes(target.name)))
        for(const name of ['attested',...checks]){const input=e.currentTarget.elements.namedItem(name);if(input instanceof HTMLInputElement)input.checked=false;}
      invalidate();
    }}>
      <fieldset disabled={busy||issueAttempted} className="space-y-3">
        <legend className="font-bold">افزودن داروی {(items.length+1).toLocaleString('fa-IR')}</legend>
        <label className="block text-sm">نام دارو<input className="mano-input" name="medicine" maxLength={120} required/></label>
        <label className="block text-sm">غلظت<input className="mano-input" name="strength" maxLength={100} required/></label>
        <CareCardPhotoSelect/><CareInstructionFields/><CareReminderFields/>
        <label className="block text-sm">پیگیری<input className="mano-input" name="followUp" maxLength={120} required/></label>
        <PrivateCardReview/>
        <label><input name="attested" type="checkbox" required/> دستور این دارو را شخصاً بررسی کردم.</label>
        <button className="mano-btn-outline" type="submit">افزودن به پیش‌نویس</button>
      </fieldset>
    </form>}
    {items.length>=2&&<form onSubmit={review} className="space-y-3">
      <fieldset disabled={busy||issueAttempted} className="space-y-2">
        <legend className="font-bold">بازبینی مجموع داروها</legend>
        <label className="block text-sm">نتیجه بررسی تداخل‌ها، هم‌پوشانی مواد مؤثره و هماهنگی برنامه مصرف<textarea className="mano-input" value={combinedNote} maxLength={600} required onChange={e=>{setCombinedNote(e.target.value);invalidate();}}/></label>
        <label className="block text-sm"><input type="checkbox" checked={combinedReviewed} required onChange={e=>{setCombinedReviewed(e.target.checked);setFeedback('');setValidated(null);setIssueConfirmed(false);}}/> مجموع درمان و محدودیت‌های کودک را بررسی کردم.</label>
        <button type="submit" className="mano-btn-outline" disabled={busy}>{busy?'در حال بازبینی ساختار':'بازبینی پیش‌نویس (بدون صدور)'}</button>
      </fieldset>
    </form>}
    {issue&&validated&&!issueAttempted&&<div className="space-y-2 border-t pt-3"><label className="block text-sm"><input type="checkbox" checked={issueConfirmed} disabled={busy} onChange={e=>setIssueConfirmed(e.target.checked)}/> دستور همه داروهای افزوده‌شده و صدور یک کارت غیرقابل‌ویرایش را تأیید می‌کنم.</label><button type="button" className="mano-btn-outline" disabled={busy||!issueConfirmed} onClick={()=>void issueCard()}>صدور نهایی کارت چنددارویی</button></div>}
    {feedback&&<p role="status" className="text-sm leading-7">{feedback}</p>}
  </section>;
}
