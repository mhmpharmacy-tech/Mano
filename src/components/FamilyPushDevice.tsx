import { useState } from 'react';
export type PushDeviceStatus={registered:boolean;registrationEnabled:boolean;deliveryEnabled:false;publicKey?:string;reminderAvailable?:boolean;reminderEnabled?:boolean};
type Request={endpoint:string;keys:{p256dh:string;auth:string};consent:true}|{enabled:false}|{reminders:boolean};
const scope='/mano-push/';
function decodePublicKey(value:string){
  if(!/^[A-Za-z0-9_-]{87}$/.test(value))throw Error('Invalid key');
  const raw=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'=');
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  if(bytes.length!==65||bytes[0]!==4)throw Error('Invalid key');
  return bytes;
}
async function waitForActivation(registration:ServiceWorkerRegistration){
  if(registration.active?.state==='activated')return;
  const candidate=registration.installing??registration.waiting??registration.active;
  if(!candidate)throw Error('Worker unavailable');
  const worker:ServiceWorker=candidate;
  await new Promise<void>((resolve,reject)=>{
    const done=()=>{
      if(worker.state==='activated'){cleanup();resolve();}
      else if(worker.state==='redundant'){cleanup();reject(Error('Worker unavailable'));}
    };
    const timeout=setTimeout(()=>{cleanup();reject(Error('Worker timeout'));},10000);
    function cleanup(){clearTimeout(timeout);worker.removeEventListener('statechange',done);}
    worker.addEventListener('statechange',done);done();
  });
}
export function FamilyPushDevice({status,save}:{status:PushDeviceStatus;save:(request:Request)=>Promise<void>}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function register(){
    if(busy||!status.registrationEnabled||!status.publicKey)return;
    setBusy(true);setMessage('');
    try{
      if(!window.isSecureContext||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Unsupported device');
      const key=decodePublicKey(status.publicKey);
      if(await Notification.requestPermission()!=='granted'){
        setMessage('مجوز اعلان داده نشد؛ هیچ دستگاهی ثبت نشد.');return;
      }
      const registration=await navigator.serviceWorker.register('/mano-private-push.js',{scope});
      if(registration.scope!==new URL(scope,location.origin).href)throw Error('Unexpected scope');
      await waitForActivation(registration);
      const old=await registration.pushManager.getSubscription();
      if(old){
        const previous=old.options.applicationServerKey;
        if(!previous||new Uint8Array(previous).length!==key.length||!new Uint8Array(previous).every((v,i)=>v===key[i]))
          throw Error('Existing subscription uses a different provider key');
      }
      // Never silently unsubscribe or replace a subscription belonging to another session.
      const sub=old??await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      const json=sub.toJSON();
      if(!json.endpoint||!json.keys?.p256dh||!json.keys?.auth)throw Error('Invalid subscription');
      await save({endpoint:json.endpoint,keys:{p256dh:json.keys.p256dh,auth:json.keys.auth},consent:true});
      setMessage('ثبت دستگاه در سرور تأیید شد؛ ارسال اعلان هنوز فعال نیست.');
    }catch{setMessage('ثبت دستگاه تأیید نشد. وضعیت حساب، مجوز مرورگر یا اتصال را بررسی کنید. اگر نتیجه نامشخص است ابتدا پرونده را به‌روزرسانی کنید.');}
    finally{setBusy(false);}
  }
  async function revoke(){
    if(busy)return;
    setBusy(true);setMessage('');
    try{await save({enabled:false});setMessage('مجوز ارسال برای این نشست لغو شد.');}
    catch{setMessage('لغو مجوز تأیید نشد؛ دوباره وضعیت حساب را بررسی کنید یا از حساب خارج شوید.');}
    finally{setBusy(false);}
  }
  async function setReminders(enabled:boolean){
    if(busy||!status.registered||(!status.reminderAvailable&&enabled))return;
    setBusy(true);setMessage('');
    try{await save({reminders:enabled});setMessage(enabled?'رضایت یادآورهای زمان‌دار این نشست ثبت شد؛ دریافت اعلان تضمین‌شده نیست.':'رضایت یادآورها لغو شد.');}
    catch{setMessage('تغییر رضایت یادآورها تأیید نشد؛ وضعیت حساب را به‌روزرسانی کنید.');}
    finally{setBusy(false);}
  }
  return <section className="space-y-2 rounded-xl border border-[var(--mano-hairline)] p-3" data-testid="family-push-device">
    <h3 className="font-bold">اعلان دستگاه خانواده</h3>
    <p className="text-sm leading-7">ثبت اختیاری همین دستگاه برای پیام عمومی مانو؛ نام کودک و اطلاعات دارو در اعلان نمایش داده نمی‌شود. مجوز با پایان نشست یا خروج از حساب لغو می‌شود.</p>
    <p className="text-xs">ثبت دستگاه به معنی فعال بودن ارسال نیست؛ این نسخه هنوز اعلان پس‌زمینه ارسال نمی‌کند.</p>
    <p className="text-xs" role="status">{status.registered?'دستگاه برای این نشست ثبت شده است.':'دستگاه ثبت نشده است.'}</p>
    {status.registered?<button type="button" className="mano-btn-outline" disabled={busy} onClick={()=>void revoke()}>لغو ثبت دستگاه</button>:status.registrationEnabled&&<button type="button" className="mano-btn-outline" disabled={busy} onClick={()=>void register()}>موافقم؛ ثبت دستگاه برای اعلان</button>}
    {status.registered&&(status.reminderAvailable||status.reminderEnabled)&&<div className="space-y-2 border-t border-[var(--mano-hairline)] pt-2" data-testid="push-reminder-consent">
      <p className="text-sm">یادآورهای زمان‌دار فقط بر اساس برنامه صریح داروساز، به‌صورت پیام عمومی و تا زمان اعتبار همین نشست بررسی می‌شوند. پس از خروج یا انقضای نشست ارسال نمی‌شوند و جایگزین دستور مصرف نیستند.</p>
      <p className="text-xs" role="status">{status.reminderEnabled?'رضایت یادآورها ثبت شده است.':'رضایت مستقل یادآورها ثبت نشده است.'}</p>
      <button type="button" className="mano-btn-outline" disabled={busy} onClick={()=>void setReminders(!status.reminderEnabled)}>{status.reminderEnabled?'لغو رضایت یادآورهای زمان‌دار':'موافقم؛ ثبت رضایت یادآورهای زمان‌دار'}</button>
    </div>}
    {message&&<p role="status" className="text-xs leading-6">{message}</p>}
  </section>;
}
