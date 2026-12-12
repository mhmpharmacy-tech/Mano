import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, Stethoscope, Users } from 'lucide-react';
import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';

type EntryRole = 'family' | 'pharmacist';
const cards = {
  "family": [
    [
      "پرونده کودک",
      "رشد، واکسیناسیون و سوابق مراقبت را در کنار هم مرور کنید."
    ],
    [
      "ایمنی دارو",
      "راهنمای داروها و تطبیق برچسب و غلظت؛ بدون جایگزینی نسخه پزشک."
    ],
    [
      "مراقبت پیوسته",
      "کارت مراقبت و پیگیری غیرفوری با داروساز، در حساب مستقل آزمایشی."
    ]
  ],
  "pharmacist": [
    [
      "مرجع تخصصی کودک",
      "بانک داروها، مکمل‌ها و ابزارهای تطبیق شکل و غلظت."
    ],
    [
      "مراقبت داروسازمحور",
      "بررسی درخواست‌های غیرفوری و صدور کارت در مسیر دارای احراز هویت."
    ],
    [
      "تداوم و ایمنی",
      "پیگیری ساختاریافته و تفکیک دسترسی حساب‌ها؛ امکانات آنلاین در پایلوت آزمایشی."
    ]
  ]
} as const;

export function isWelcomeEntry(path: string, hash: string, search: string) {
  return path === '/' && !hash && new URLSearchParams(search).get('autostart') !== '1';
}

export function WelcomeScreen() {
  const [role, setRole] = useState<EntryRole | null>(null);
  const [index, setIndex] = useState(0);
  const [cardTitle, cardText] = role ? cards[role][index] : ['', ''];
  const family = privateCareEnabled ? '/?autostart=1#/my-child?entry=family' : '/?autostart=1#/home';
  const pharmacist = privateCareEnabled ? '/?autostart=1#/ask-pharmacist?entry=pharmacist' : '/pharmacist/';
  const pick = (value: EntryRole) => { setRole(value); setIndex(0); };
  return <main dir="rtl" data-testid="welcome-screen" className="min-h-dvh bg-[#F7F8F4] px-4 py-8 text-[#163B34] sm:px-8 sm:py-14">
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6">
      <header className="flex flex-col items-center gap-3 text-center">
        <img src="/assets/images/mano-orbit-transparent.png" alt="کاراکتر مانو" width="104" height="104" className="h-24 w-24 object-contain" />
        <span dir="ltr" className="text-sm font-bold tracking-widest text-[#39766B]">MANO Kid</span>
        <h1 className="font-display-fa text-2xl font-extrabold sm:text-3xl">به مانو کید خوش آمدید</h1>
        <p className="text-sm leading-7 text-[#526961]">همراه خانواده، دستیار داروساز</p>
      </header>
      {!role ? <nav aria-label="انتخاب مسیر ورود" className="grid w-full gap-4 sm:grid-cols-2">
        <button type="button" data-testid="welcome-family" onClick={() => pick('family')} className="flex min-w-0 flex-col gap-3 rounded-3xl border border-[#BBD8CE] bg-white p-5 text-right shadow-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#26756A]">
          <Users aria-hidden="true" className="h-8 w-8 text-[#39766B]" /><span className="text-lg font-extrabold">ورود خانواده</span><span className="text-sm leading-7 text-[#526961]">پرونده کودک و پیگیری مراقبت</span>
          <span className="flex min-h-12 w-full items-center justify-between rounded-xl bg-[#286D5F] px-4 font-bold text-white">آشنایی و ورود <ArrowLeft aria-hidden="true" className="h-5 w-5" /></span>
        </button>
        <button type="button" data-testid="welcome-pharmacist" onClick={() => pick('pharmacist')} className="flex min-w-0 flex-col gap-3 rounded-3xl border border-[#D6CEE1] bg-white p-5 text-right shadow-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#655379]">
          <Stethoscope aria-hidden="true" className="h-8 w-8 text-[#655379]" /><span className="text-lg font-extrabold">ورود داروساز</span><span className="text-sm leading-7 text-[#526961]">میز تخصصی و ارتباط با خانواده</span>
          <span className="flex min-h-12 w-full items-center justify-between rounded-xl border border-[#655379] px-4 font-bold text-[#655379]">آشنایی و ورود <ArrowLeft aria-hidden="true" className="h-5 w-5" /></span>
        </button>
      </nav> : <section aria-label={role === 'family' ? 'معرفی خانواده' : 'معرفی داروساز'} className="w-full max-w-lg rounded-3xl border border-[#BBD8CE] bg-white p-5 shadow-sm sm:p-7">
        <button type="button" onClick={() => setRole(null)} className="flex min-h-11 items-center gap-2 text-sm font-bold text-[#286D5F]"><ArrowRight aria-hidden="true" className="h-4 w-4" /> تغییر مسیر ورود</button>
        <div aria-live="polite" data-testid="welcome-flashcard" className="my-4 min-h-40 rounded-2xl bg-[#EAF3EE] p-5">
          <p className="text-xs font-bold text-[#39766B]">{(index+1).toLocaleString('fa-IR')} از ۳ · {role === 'family' ? 'خانواده' : 'داروساز'}</p>
          <h2 className="mt-3 text-xl font-extrabold">{cardTitle}</h2><p className="mt-2 text-sm leading-7">{cardText}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" disabled={index===0} onClick={() => setIndex(i=>i-1)} className="min-h-11 rounded-xl border border-[#BBD8CE] px-4 text-sm font-bold disabled:opacity-40">قبلی</button>
          {index<2 ? <button type="button" data-testid="welcome-next" onClick={() => setIndex(i=>i+1)} className="min-h-11 rounded-xl bg-[#286D5F] px-5 font-bold text-white">ادامه</button> : null}
          <a data-testid="welcome-enter" href={role==='family'?family:pharmacist} className="inline-flex min-h-11 items-center rounded-xl border border-[#286D5F] px-4 text-sm font-bold text-[#286D5F]">{role==='family'?'ورود خانواده':'ورود داروساز'}</a>
        </div>
        <p className="mt-4 text-xs leading-6 text-[#526961]">{privateCareEnabled?'حساب مستقل در حالت آزمایشی است؛ اطلاعات واقعی وارد نکنید.':'امکانات آموزشی در دسترس‌اند؛ حساب مستقل واقعی هنوز فعال نیست.'}</p>
      </section>}
      <p className="flex max-w-lg items-start gap-2 text-xs leading-6 text-[#526961]"><ShieldCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0" /> انتخاب مسیر، احراز هویت یا مجوز داروسازی نیست. مانو جایگزین پزشک یا اورژانس ۱۱۵ نیست.</p>
    </div>
  </main>;
}
