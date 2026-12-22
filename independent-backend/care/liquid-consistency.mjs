// Arithmetic only. Never determines whether a drug or dose is clinically appropriate.
const fields=['weightKg','labelMg','labelMl','enteredMg','enteredMl'];
function scaledPositive(raw) {
  if(typeof raw!=='string'||raw.length>10) return null;
  const value=raw.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x06f0))
    .replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x0660)).replace(/٫/g,'.');
  if(!/^(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,3})?$/.test(value)) return null;
  const [whole,part='']=value.split('.');
  const scaled=BigInt(whole)*1000n+BigInt(part.padEnd(3,'0'));
  return scaled>0n?scaled:null;
}
export function checkLiquidConsistency(input) {
  if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).length!==fields.length||fields.some(k=>!Object.hasOwn(input,k))) {
    return {status:'invalid',invalidFields:[]};
  }
  const values=Object.fromEntries(fields.map(k=>[k,scaledPositive(input[k])]));
  const invalidFields=fields.filter(k=>values[k]===null);
  if(invalidFields.length) return {status:'invalid',invalidFields};
  // weight is recorded as an input sanity check only, never as a dose recommendation.
  // Exact cross multiplication avoids float rounding or implicit unit conversion.
  return {status:values.enteredMg*values.labelMl===values.enteredMl*values.labelMg?'consistent':'mismatch'};
}
