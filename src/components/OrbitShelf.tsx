import {orbitPackageKeys} from '../domain/orbitShelfKeys.ts';

declare const __MANO_SHELF__: {key:string;src:string;sizes?:string}[];
const shelfLabels = ['آدوکید', 'نئوزینک', 'پدی‌لاکت', 'لیپوزوفر'];

export function OrbitShelf() {
  return <span className="orbit-shelf">{__MANO_SHELF__.map(photo =>
    <span key={photo.key}>
      <img src={photo.src} alt="" srcSet={photo.sizes} sizes="80px" decoding="async"
        onError={event=>{
          const img=event.currentTarget;
          if(img.hasAttribute('srcset')) img.removeAttribute('srcset');
          else img.hidden=true;
        }}/>
      <small>{shelfLabels[orbitPackageKeys.indexOf(photo.key)]}</small>
    </span>)}</span>;
}
