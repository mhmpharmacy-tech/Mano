export const equipmentScenes: Readonly<Record<string, readonly string[]>>={
  measuring:['cup','spoon','dropper'],
  inhaler_spacer:['chamber','chamber','sealedMask','maskedActuation','leaflet','mouthRinse'],
  nasal_spray:['wash','prime','tilt','tilt','wipe'],
  antibiotic_suspension:['label','noWater','leaflet','shake','date'],
  eye_drops:['wash','wipe','eye','eyeDrop','close','wait'],
  ear_drops:['check','warm','ear','ear','earDrop'],
  multivitamin_drops:['label','check','dropper','leaflet'],
  vitamin_ad_d3:['label','units','dropper'],
  oral_syringe_dropper:['label','syringe','syringe','wipe','rinse'],
  thermometry:['thermometer','probe','record'],
  nebulizer_vs_spacer_humidifier:['chamber','nebulizer','mist'],
  oral_syringe_liquid:['syringe','shake','syringe'],
  nasal_wash:['saline','wait'],
  weight_height_measurement:['scale','ruler'],
  nasal_oral_inhaler_spacer:['tilt','sealedMask','maskedActuation','leaflet'],
  dropper_and_iron_dental_care:['dropper','wipe','label'],
};


/** Reuse the reviewed checklist text. Never animate a puff before the mask seal. */
export function equipmentFrames(id:string, steps:readonly string[]) {
  const sequence = equipmentScenes[id];
  if (!steps.length || !Array.isArray(sequence)) return null;
  let captions = steps;
  // The Device tab already has the correct order in a single sentence.
  // Show both parts separately, without adding a timer or rewriting the advice.
  if (id === 'nasal_oral_inhaler_spacer') {
    const combined = steps[1] ?? '';
    const splitAt = combined.indexOf('بعد یک پاف بزنید');
    if (steps.length !== 3 || splitAt <= 0 ||
        !combined.slice(0,splitAt).includes('اول ماسک') ||
        !combined.slice(0,splitAt).includes('نشت نکند')) return null;
    captions = [steps[0], combined.slice(0,splitAt).trim(), combined.slice(splitAt), steps[2]];
  }
  // Withhold the Academy animation for the older actuation-first checklist.
  if (id === 'inhaler_spacer' &&
      (!steps[2]?.includes('بدون نشت') || !steps[3]?.includes('یک پاف بزنید'))) return null;
  if (sequence.length !== captions.length) return null;
  return sequence.map((scene,index)=>({scene, caption:captions[index]}));
}
