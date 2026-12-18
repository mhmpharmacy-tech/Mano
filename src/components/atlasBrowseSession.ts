import { createContext } from 'react';

export type AtlasBrowseState = {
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
  snapshot: AtlasBrowseState | null;
  remember: (state: AtlasBrowseState) => void;
} | null>(null);
