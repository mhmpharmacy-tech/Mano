import React, { useState } from 'react';

const fields = [
  ['weightKg','وزن اندازه‌گیری‌شده (kg)'],
  ['labelMg','مقدار روی برچسب (mg)'],
  ['labelMl','حجم متناظر روی برچسب (mL)'],
  ['enteredMg','مقدار واردشده برای یک نوبت (mg)'],
  ['enteredMl','حجم واردشده برای همان نوبت (mL)'],
] as const;
type Result = { status: 'consistent' | 'mismatch' | 'invalid'; invalidFields?: string[] };
export function PrivateLiquidConsistency({ check }: { check: (data: Record<string, unknown>) => Promise<Result> }) {
  const [result,setResult] = useState<Result | null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy) return;
    const data=Object.fromEntries(new FormData(event.currentTarget));
    setResult(null);setError(false);setBusy(true);
    try { setResult(await check(data)); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  return <details className="rounded-xl border p-3" data-testid="private-liquid-consistency">
    <summary className="cursor-pointer font-bold">کنترل محاسبات mg و mL</summary>
    <p className="text-sm">ابزار آزمایشی ویژه داروساز؛ تنها سازگاری عددی را بررسی می‌کند. مناسب بودن دوز، وزن برای سن، فاصله مصرف و صحت غلظت روی محصول تأیید نمی‌شوند. اطلاعات ذخیره یا به خانواده ارسال نمی‌شود.</p>
    <form onSubmit={submit} onChange={()=>{setResult(null);setError(false);}}>
      <fieldset disabled={busy} className="space-y-2">
        {fields.map(([name,label])=><label key={name} className="block text-sm">{label}
          <input name={name} required type="text" inputMode="decimal" maxLength={10} dir="ltr" className="block w-full rounded-lg border bg-transparent p-2"/>
        </label>)}
        <p className="text-xs">عدد مثبت، حداکثر سه رقم اعشار، بدون واحد یا جداکننده هزارگان.</p>
        <button className="min-h-11 rounded-xl border px-3 text-sm font-bold">{busy?'در حال بررسی':'بررسی سازگاری عددی'}</button>
      </fieldset>
    </form>
    {error && <p role="alert">بررسی انجام نشد؛ نتیجه قابل اتکا نیست.</p>}
    {result && <div role="status" className="mt-2 rounded-lg border p-2">
      {result.status==='consistent'?'اعداد از نظر محاسباتی سازگارند؛ این تأیید دوز درمانی نیست.':
        result.status==='mismatch'?'عدم تطابق mg و mL؛ مقادیر را از روی دستور و برچسب دوباره بررسی کنید.':
        'ورودی نامعتبر است. '+fields.filter(([name])=>result.invalidFields?.includes(name)).map(([,label])=>label).join('، ')}
    </div>}
  </details>;
}
