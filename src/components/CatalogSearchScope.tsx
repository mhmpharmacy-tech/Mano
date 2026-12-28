import {createContext,useContext,useState,type ReactNode} from 'react';

// Drop the transient phrase as soon as the family leaves the two catalog routes.
const Search = createContext<[string, (value:string)=>void] | null>(null);
export function CatalogSearchScope({children}:{children:ReactNode}) {
  const state=useState('');
  return <Search.Provider value={state}>{children}</Search.Provider>;
}
export function useCatalogSearch(shared=true) {
  const local=useState('');
  const session=useContext(Search);
  return shared && session ? session : local;
}
