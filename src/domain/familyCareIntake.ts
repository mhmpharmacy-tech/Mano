import registry from '../data/clinical-rules/family-care-intake.json';
export const familyCareRegistry=registry;
export const familyCareCategories:Record<string,string>={food:'سرلاک و غذای کمکی',cough:'سرفه و سرماخوردگی',medicine:'دارو',supplement:'مکمل'};
export function comparePrintedLabRange(value:string,low:string,high:string,unit:string,confirmed:boolean):'below'|'within'|'above'|null{
 if(!confirmed||!unit.trim()||unit.length>40)return null;
 const parse=(v:string)=>{const a=v.trim().replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/٫/g,'.');if(!/^-?\d+(?:\.\d+)?$/.test(a)||a.length>24)return null;const n=Number(a);return Number.isFinite(n)?n:null;};
 const v=parse(value),l=parse(low),h=parse(high);
 if(v===null||l===null||h===null||l>=h)return null;
 return v<l?'below':v>h?'above':'within';
}
export const labRangeLabel={below:'کمتر از حد پایین چاپ‌شده',within:'در محدوده عددی چاپ‌شده',above:'بیشتر از حد بالای چاپ‌شده'} as const;
