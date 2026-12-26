import React, { useState } from 'react';

export interface ProductFamilyGroup {
  familyKey: string;
  titleFa: string;
  primaryFormFa: string;
  representativePhotoPath: string;
  isRepresentativeImage: true;
  variantIds: readonly string[];
  strengthCautionFa?: string;
}

export const CORE_FAMILY_GROUPS: readonly ProductFamilyGroup[] = [
  {
    familyKey: 'grp_vit_ad',
    titleFa: 'قطره‌های ویتامین A و D3 کودکان',
    primaryFormFa: 'قطره خوراکی',
    representativePhotoPath: '/assets/images/products/vit-ad-representative.webp',
    isRepresentativeImage: true,
    variantIds: [
      'var_vit_ad_adokid', 'var_vit_ad_vivakids', 'var_vit_ad_camvit',
      'var_vit_ad_pediabest', 'var_vit_ad_dayonix', 'var_vit_ad_hph', 'var_vit_ad_eurhovital',
    ],
    strengthCautionFa: 'میزان واحد بین‌المللی (IU) بین برندها متفاوت است؛ برچسب همان بطری ملاک است.',
  },
  {
    familyKey: 'grp_vit_d3',
    titleFa: 'مکمل‌های ویتامین D3 کودکان',
    primaryFormFa: 'قطره / پاستیل',
    representativePhotoPath: '/assets/images/products/vit-d3-representative.webp',
    isRepresentativeImage: true,
    variantIds: ['var_vit_d3_pediabest_30', 'var_vit_d3_dearbear'],
    strengthCautionFa: 'قطره و پاستیل از نظر دوز و سن مجاز مصرف متفاوت‌اند.',
  },
  {
    familyKey: 'grp_iron_liposomal',
    titleFa: 'مکمل‌های آهن لیپوزومال و سوکروزومیال',
    primaryFormFa: 'قطره / ساشه / شربت',
    representativePhotoPath: '/assets/images/products/iron-liposomal-representative.webp',
    isRepresentativeImage: true,
    variantIds: [
      'var_iron_sideral', 'var_iron_liposofer', 'var_iron_liposofer_forte',
      'var_iron_lipiferr_forte', 'var_iron_lipoferrous', 'var_iron_felip_fort', 'var_iron_liposofer_multi',
    ],
    strengthCautionFa: 'مقدار آهن المنتال (mg/mL) بین فرم‌های عادی و فورت تفاوت دارد.',
  },
  {
    familyKey: 'grp_zinc_oxide',
    titleFa: 'کرم‌های محافظ پوشک حاوی زینک اکساید',
    primaryFormFa: 'کرم موضعی',
    representativePhotoPath: '/assets/images/img_hyg_instaheal_soducram.jpg',
    isRepresentativeImage: true,
    variantIds: ['hyg_instaheal_soducram', 'hyg_sivand_cz_cream', 'hyg_irox_vaseline_zinc', 'hyg_irox_pre_nappy_20'],
    strengthCautionFa: 'درصد زینک اکساید (۱۰٪ تا ۱۵٪) و افزودنی‌ها (کالاندولا/وازلین) مقایسه شوند.',
  },
];

interface Props {
  group: ProductFamilyGroup;
  renderVariant: (variantId: string) => React.ReactNode;
}

export const FamilyGroupAccordion: React.FC<Props> = ({ group, renderVariant }) => {
  const [open, setOpen] = useState(false);

  return (
    <section dir="rtl" className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 p-3 text-right hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={group.representativePhotoPath}
            alt={`تصویر نماینده خانواده ${group.titleFa}`}
            className="w-12 h-12 rounded-lg object-contain bg-white border border-slate-100 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">{group.titleFa}</h3>
            <p className="text-xs text-slate-600">
              {group.primaryFormFa} • {group.variantIds.length} فرآورده • تصویر نماینده خانواده
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-teal-700 shrink-0">
          {open ? 'بستن' : 'مقایسه برندها'}
        </span>
      </button>

      {open && (
        <div className="border-t border-slate-100 p-3 space-y-2 bg-slate-50/50">
          {group.strengthCautionFa && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2">
              {group.strengthCautionFa}
            </p>
          )}
          <div className="grid gap-2">
            {group.variantIds.map((id) => (
              <div key={id}>{renderVariant(id)}</div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
