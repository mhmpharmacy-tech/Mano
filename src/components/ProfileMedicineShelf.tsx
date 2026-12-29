import { exactProfilePack } from '../domain/medicineGuideVisuals.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

export function ProfileMedicineShelf({ names }: { names: string[] }) {
  if (!names.length) return <p>دارو یا مکمل ثبت نشده</p>;
  const photos = names.flatMap((name, index) => {
    if (names.indexOf(name) !== index) return [];
    const pack = exactProfilePack(name);
    return pack ? [{ ...pack, index }] : [];
  });

  return <div className="profile-pack-summary">
    <ol className="profile-meds">
      {names.map((name, i) => <li key={i}><bdi>{name}</bdi></li>)}
    </ol>
    {photos.length > 0 && <div className="profile-pack-shelf">
      {photos.map(photo => <figure key={photo.key}>
        <img src={photo.path} alt={photo.name}
          onError={e => { e.currentTarget.hidden = true; }}/>
        <figcaption>{toPersianDigits(photo.index + 1)}</figcaption>
      </figure>)}
    </div>}
  </div>;
}
