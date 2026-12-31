import { createContext, useContext, useState } from 'react';
import { Scale, Check } from 'lucide-react';
import { findActiveAtlasProduct, type AtlasProduct } from '../domain/publicAtlasProduct.ts';
import { MAX_ATLAS_COMPARE_PRODUCTS, toggleAtlasSelection } from '../domain/atlasComparison.ts';

export function usePackageSelection() {
  const [selected, setSelected] = useState<readonly AtlasProduct[]>([]);
  const [category, setCategory] = useState('');
  return { selected, setSelected, category, setCategory };
}

export const PackageSelection = createContext<(ReturnType<typeof usePackageSelection> & { open: () => void }) | null>(null);

export function AtlasQuickCompare({productKey}: {productKey: string}) {
  const session = useContext(PackageSelection);
  if (!session) return null;
  const product = findActiveAtlasProduct(productKey);
  if (!product || product.packageIdentificationOnly) return null;
  const {selected, setSelected, setCategory, open} = session;
  const picked = selected.some(item => item.key === productKey);
  const mismatch = selected.length > 0 && selected[0].group !== product.group;
  const full = !picked && selected.length >= MAX_ATLAS_COMPARE_PRODUCTS;
  const Icon = picked ? Check : Scale;
  return <div className="atlas-quick-compare">
    <button type="button" aria-pressed={picked} disabled={mismatch || full}
      data-compare-key={productKey}
      aria-label={(picked ? 'برداشتن از مقایسه ' : 'افزودن به مقایسه ') + product.name}
      onClick={() => {
        setCategory(product.group);
        setSelected(previous => toggleAtlasSelection(previous, product, product.group));
      }}>
      <Icon aria-hidden="true" size={16}/>
      {picked ? 'انتخاب شد' : mismatch ? 'گروه متفاوت' : full ? '۴ انتخاب کامل' : 'مقایسه'}
    </button>
    {(picked || mismatch || full) && <button type="button" onClick={open}>
      {selected.length < 2 ? 'انتخاب بعدی' : 'مشاهده مقایسه'} ({selected.length.toLocaleString('fa-IR')})
    </button>}
  </div>;
}
