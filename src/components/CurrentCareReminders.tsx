import {useEffect,useRef,useState} from 'react';
type Result={count:number;scope:string};
export function CurrentCareReminders({context,check,onOpen}:{context:string;check:(signal:AbortSignal)=>Promise<Result>;onOpen:()=>void}){
  const [enabled,setEnabled]=useState(false);
  const [count,setCount]=useState<number|null>(null);
  const [unavailable,setUnavailable]=useState(false);
  const latest=useRef(check);
  useEffect(()=>{latest.current=check;},[check]);
  useEffect(()=>{
    if(!enabled)return;
    let active=true;
    let controller:AbortController|undefined;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const stop=()=>{
      controller?.abort();
      controller=undefined;
      if(timer!==undefined)clearTimeout(timer);
      timer=undefined;
    };
    async function poll(){
      stop();
      setCount(null);
      if(!active||document.visibilityState!=='visible')return;
      const request=new AbortController();
      controller=request;
      const timeout=setTimeout(()=>request.abort(),10000);
      try{
        const result=await latest.current(request.signal);
        if(!active||controller!==request||request.signal.aborted||document.visibilityState!=='visible')return;
        if(result.scope!=='current-workspace'||!Number.isInteger(result.count)||result.count<0||result.count>240)throw Error('Invalid reminder response');
        setCount(result.count);setUnavailable(false);
      }catch{
        if(active&&controller===request){setCount(null);setUnavailable(true);}
      }finally{
        clearTimeout(timeout);
        if(active&&controller===request&&document.visibilityState==='visible')timer=setTimeout(()=>void poll(),60000);
      }
    }
    const visibility=()=>{stop();setCount(null);if(document.visibilityState==='visible')void poll();};
    const offline=()=>{stop();setCount(null);setUnavailable(true);};
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('offline',offline);
    window.addEventListener('online',visibility);
    void poll();
    return()=>{active=false;stop();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('offline',offline);window.removeEventListener('online',visibility);};
  },[enabled,context]);
  return <section className="space-y-2 rounded-xl border border-[var(--mano-hairline)] p-3" data-testid="foreground-care-reminders">
    <h3 className="font-bold">یادآوری هنگام حضور در حساب</h3>
    <label className="block text-sm"><input type="checkbox" checked={enabled} onChange={e=>{setEnabled(e.target.checked);setCount(null);setUnavailable(false);}}/> بررسی نوبت‌های فعلی در این صفحه</label>
    <p className="text-xs leading-6">فقط در صفحه باز و متصل به اینترنت؛ اعلان پس‌زمینه یا تضمین دریافت نیست. صرفاً کارت‌های موجود در پرونده فعلی بررسی می‌شوند. نوبت گذشته را خودسرانه جبران نکنید.</p>
    {enabled&&unavailable&&<p role="status" className="text-xs">اعتبار نوبت‌ها اکنون قابل بررسی نیست؛ طبق آخرین دستور معتبر داروساز عمل کنید.</p>}
    {enabled&&count!==null&&count>0&&<div role="status" className="rounded-lg bg-[var(--mano-primary-soft)] p-3">
      <p className="font-bold">زمان بررسی یک یا چند نوبت مراقبت رسیده است.</p>
      <p className="text-xs">برای بررسی دستور معتبر به کارت مراقبت مراجعه کنید. این پیام به معنی ثبت مصرف نیست.</p>
      <button type="button" className="mano-btn-outline mt-2" onClick={onOpen}>مشاهده کارت مراقبت</button>
    </div>}
  </section>;
}
