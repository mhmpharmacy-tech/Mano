import { useState } from 'react';
import { exactProfilePack } from '../domain/medicineGuideVisuals.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

function ShelfPhoto({ photo }: { photo: NonNullable<ReturnType<typeof exactProfilePack>> & { index: number } }) {
  const [failed, setFailed] = useState(false);
  return <figure>
    {failed ? <span role="status" className="profile-pack-unavailable">تصویر بارگیری نشد</span> :
      <img src={photo.path} alt={photo.name} width={1600} height={1600} loading="lazy" decoding="async" onError={() => setFailed(true)}/>}
    <figcaption>{toPersianDigits(photo.index + 1)}</figcaption>
  </figure>;
}

export function ProfileMedicineShelf({ names }: { names: string[] }) {
  if (!names.length) return <p>دارو یا مکمل ثبت نشده</p>;
  const packs = names.map(name => exactProfilePack(name));
  const photos = packs.flatMap((pack, index) => {
    if (!pack || packs.findIndex(p => p?.key === pack.key) !== index) return [];
    return [{ ...pack, index }];
  });

  return <div className="profile-pack-summary">
    <ol className="profile-meds">
      {names.map((name, i) => <li key={i}><bdi>{name}</bdi>
        {!packs[i] && <small className="block text-[var(--mano-muted)]">عکس دقیق در پرونده قابل تطبیق نیست</small>}
      </li>)}
    </ol>
    {photos.length > 0 && <div className="profile-pack-shelf">
      {photos.map(photo => <ShelfPhoto key={photo.key + ':' + photo.path} photo={photo}/>)}
    </div>}
  </div>;
}
