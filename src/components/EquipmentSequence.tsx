import {useState} from 'react';
import {BookOpenCheck,CalendarCheck,Clock3,Hand,ShieldCheck,Scale,Wind,GlassWater,NotebookPen,ScanLine,Timer,SoapDispenserDroplet} from 'lucide-react';

import { equipmentScenes } from '../domain/equipmentScenes.ts';

const icons:Record<string,typeof Hand>={
  wash:SoapDispenserDroplet,check:ShieldCheck,leaflet:BookOpenCheck,wait:Clock3,
  date:CalendarCheck,record:NotebookPen,scale:Scale,wipe:Hand,rinse:GlassWater,
  label:ScanLine,units:BookOpenCheck,warm:Hand,nebulizer:Wind,probe:Timer,
};

function Plate({scene}:{scene:string}) {
  const Icon=icons[scene];
  const eye=['eye','eyeDrop','close'].includes(scene);
  const ear=scene==='ear'||scene==='earDrop';
  const pump=['prime','spray','tilt'].includes(scene);
  const bottle=['date','label','units','check','warm','shake','noWater','leaflet'].includes(scene);
  const drops=['eyeDrop','earDrop','dropper','saline'].includes(scene);
  const syringe=scene==='syringe'||scene==='rinse';
  return <svg aria-hidden="true" viewBox="0 0 300 136" className="mx-auto w-full max-w-sm" fill="none" stroke="#164d50" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <style>{'@media (prefers-reduced-motion: no-preference) { .eq-flow,.eq-drop,.eq-reveal { animation: mano-eq-reveal .6s ease-out both; } .eq-shake { transform-origin: center; transform-box: fill-box; animation: mano-eq-shake .6s ease-out both; } @keyframes mano-eq-reveal { from { opacity:.4; } to { opacity:1; } } @keyframes mano-eq-shake { 0%,100% { transform:rotate(0); } 35% { transform:rotate(-5deg); } 65% { transform:rotate(5deg); } } }'}</style>
    <rect width="300" height="136" rx="20" fill="#eef9f6" stroke="none"/>
    <ellipse cx="150" cy="119" rx="85" ry="5" fill="#d5ebe5" stroke="none"/>
    {scene==='cup'&&<g>
      <path d="M95 25H205L192 109H108Z" fill="white"/>
      {[35,47,59,71,83,95].map(y=><path key={y} d={'M126 '+y+'h22'}/>)}
      <path className="eq-flow" d="M154 60H181" stroke="#087e76" strokeWidth="6"/>
      <text x="155" y="89" stroke="none" fill="#164d50" fontSize="16" direction="ltr">mL</text>
    </g>}
    {scene==='spoon'&&<g>
      <path d="M120 59H238Q257 69 238 79H120C85 110 41 96 41 69S85 28 120 59Z" fill="white"/>
      <path className="eq-flow" d="M67 54V84M81 59V79M95 54V84"/>
      <text x="152" y="74" stroke="none" fill="#164d50" fontSize="16" direction="ltr">mL</text>
    </g>}
    {bottle && <g className={scene==='shake'?'eq-shake':''}>
      <path d="M100 40V30H134V40Q152 46 152 62V105Q152 114 144 114H90Q82 114 82 105V62Q82 46 100 40Z" fill="#fce4ba"/>
      <rect x="95" y="18" width="44" height="16" rx="4" fill="#46b7a5"/>
      <rect x="82" y="59" width="70" height="39" fill="white"/>
      <path d="M94 71H139M94 82H121"/>
      {scene==='noWater' && <g><path d="M206 35Q166 94 206 94Q246 94 206 35" fill="#b7e3ff"/><path d="M179 39L236 98" stroke="#b43141" strokeWidth="6"/></g>}
    </g>}
    {eye && <g><path d="M92 94Q150 119 208 94" fill="white"/>{scene!=='close' && <><path d="M92 94Q150 57 208 94" fill="white"/><circle cx="150" cy="92" r="10" fill="#4bafa3"/></>}</g>}
    {ear && <path d="M107 107C76 77 112 69 136 76S211 53 215 86S166 109 136 110Q107 111 112 91Q121 79 140 91" fill="#fee2c7"/>}
    {drops && <g transform={eye||ear?'translate(180 8) rotate(32)':'translate(176 12) rotate(20)'}>
      <rect x="-10" y="0" width="20" height="24" rx="9" fill="#57b7b3"/>
      <path d="M-16 18H16V27H6V46L0 51L-6 46V27H-16Z" fill="white"/>
      {[32,38,44].map(y=><path key={y} d={'M-5 '+y+'h5'}/>)}
    </g>}
    {drops && <circle className="eq-drop" cx={eye||ear?153:159} cy={eye||ear?54:64} r="4" stroke="none" fill="#097f95"/>}
    {pump && <g transform="rotate(20 150 72)">
      <rect x="131" y="70" width="38" height="46" rx="8" fill="white"/>
      <path d="M144 70V47H156V70M125 58H175M145 47L147 30H153L155 47" fill="#4ebbaa"/>
      {scene!=='tilt'&&<path className="eq-flow" d="M150 22V9M144 24L134 12M156 24L166 12" stroke="#087792"/>}
    </g>}
    {syringe && <g>
      <path d="M51 62H72V47H195V89H72V74H51Z" fill="white"/>
      <path d="M195 36V100M200 68H239M239 49V87" strokeWidth="7"/>
      {Array.from({length:13},(_,i)=><path key={i} d={'M'+(80+9*i)+' 48v'+(i%3?8:15)}/>)}
      <path className="eq-flow" d="M80 82H181" stroke="#008878" strokeWidth="4"/>
    </g>}
    {['probe','thermometer','ruler'].includes(scene)&&<g transform="rotate(-18 150 68)">
      <rect x="67" y="51" width="166" height="34" rx="12" fill="white"/>
      {scene==='ruler'?Array.from({length:15},(_,i)=><path key={i} d={'M'+(80+i*10)+' 52v'+(i%5?9:20)}/>):<>
        <path d="M67 64H35Q26 68 35 72H67" fill="#85c1bf"/>
        <rect x="109" y="57" width="53" height="22" rx="5" fill="#d9f4ed"/>
        <path className="eq-flow" d="M118 68H151"/>
      </>}
    </g>}
    {['chamber','sealedMask','maskedActuation'].includes(scene)&&<g><path d="M64 79V36H82V55H101V44H192V57Q210 57 228 33V103Q210 79 192 79V91H101V79Z" fill="#c0e8ee"/>{scene!=='chamber'&&<path d="M234 36V101" stroke="#087e76" strokeWidth="6"/>}{scene==='maskedActuation'&&<path className="eq-flow" d="M97 66H181" stroke="#087e76" strokeWidth="4" strokeDasharray="5 8"/>}</g>}
    {['mist','nebulizer'].includes(scene)&&<g>
      <rect x="92" y="62" width="98" height="50" rx="13" fill="white"/>
      <circle cx="119" cy="89" r="9" fill="#4ab4ac"/>
      {scene==='mist'?<path className="eq-flow" d="M128 54Q146 44 128 26M150 54Q168 44 150 19" stroke="#187d9b"/>:<path d="M190 88Q239 97 218 53L206 28L236 20L224 51Z"/>}
    </g>}
    {Icon && <g className="eq-reveal"><Icon x={bottle?178:scene==='probe'?198:scene==='nebulizer'||syringe?126:119} y={scene==='probe'||scene==='nebulizer'||syringe?9:38} size={scene==='probe'||scene==='nebulizer'||syringe?32:59} strokeWidth={1.6}/></g>}
  </svg>;
}

export function EquipmentSequence({id,steps,title}:{id:string;steps:readonly string[];title:string}){
  const [index,change]=useState(0);
  const sequence=equipmentScenes[id];
  if(!steps.length||!sequence||sequence.length!==steps.length)return null;
  // Only render masked actuation after clinical copy has been corrected on main.
  if(id==='inhaler_spacer' && !(steps[2]?.includes('بدون نشت') && steps[3]?.includes('یک پاف بزنید'))) return null;
  return <details className="rounded-2xl border border-[var(--mano-border)] p-3" data-testid={'equipment-sequence-'+id}>
    <summary className="min-h-11 cursor-pointer text-sm font-bold">نمایش مرحله‌ای · {title}</summary>
    <div data-equipment-scene={sequence[index]}><Plate key={index} scene={sequence[index]}/></div>
    <p className="mt-2 text-xs text-[var(--mano-muted)]">طرح شماتیک؛ تصویر برای اندازه‌گیری، تعیین تعداد قطره یا زمان مصرف نیست.</p>
    <p aria-live="polite" className="py-3 text-sm leading-7">{(index+1).toLocaleString('fa-IR')} از {steps.length.toLocaleString('fa-IR')} · {steps[index]}</p>
    <div className="flex justify-between gap-3">
      <button type="button" className="mano-btn-outline min-h-11" disabled={!index} onClick={()=>change(i=>Math.max(0,i-1))}>قبلی</button>
      <button type="button" className="mano-btn-primary min-h-11" onClick={()=>change(i=>(i+1)%steps.length)}>{index===steps.length-1?'از ابتدا':'مرحله بعد'}</button>
    </div>
  </details>;
}
