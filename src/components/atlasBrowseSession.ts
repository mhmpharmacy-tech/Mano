import type { AtlasProduct } from '../domain/publicAtlasProduct.ts';
import { createContext, type Dispatch, type SetStateAction } from 'react';

export type AtlasBrowseState = {
  form?: string;
  query: string;
  filter: string;
  subCategory: string;
  showMissing: boolean;
  page: number;
  layout: 'compact' | 'grid';
  catalogPage: number;
  familyLimit: number;
};

// This provider is scoped to the mounted Atlas screen. No URL or storage persistence.
export const AtlasBrowseSession = createContext<{
  selected: readonly AtlasProduct[];
  setSelected: Dispatch<SetStateAction<readonly AtlasProduct[]>>;
  compare: () => void;
  snapshot: AtlasBrowseState | null;
  remember: (state: AtlasBrowseState) => void;
} | null>(null);
