import {getCatalogReferenceProfile,atlasAfterOpeningDisplayNoteFa} from '../domain/catalogReferenceProfiles.ts';

export default function AtlasComparisonNotes({keys}:{keys:string[]}) {
  const profiles=keys.map(getCatalogReferenceProfile);
  const rows = [
    ['هشدارها',profiles.map(p=>p && [p.recallNoticeFa,p.identityConflictFa,p.g6pdRiskFa,p.redFlagsFa,p.warningsFa].filter(Boolean).join(' · '))],
    ['رده سنی درج‌شده',profiles.map(p=>p?.ageGroupFa)],
    ['نحوه مصرف',profiles.map(p=>p?.administrationFa)],
    ['نگهداری',profiles.map(p=>p && [p.storageExact?'':'شرایط دقیق نیازمند تطبیق با بروشور',p.storageFa,atlasAfterOpeningDisplayNoteFa(p.afterOpeningNoteFa)].filter(Boolean).join(' · '))],
  ] as const;
  return <>{rows.map(([title,values])=><tr key={title}>
    <th scope="row" className="sticky start-0 bg-[var(--mano-surface)] p-2 text-xs">{title}</th>
    {values.map((value,i)=>{
      const profile=profiles[i];
      const held=profile?.identityConflictFa||profile?.recallNoticeFa;
      return <td key={keys[i]} className="border-t p-2 align-top text-xs leading-6 [overflow-wrap:anywhere]">
        {held && title!=='هشدارها'?'نیازمند بررسی داروساز':value||'نامشخص'}
      </td>;
    })}
  </tr>)}</>;
}
