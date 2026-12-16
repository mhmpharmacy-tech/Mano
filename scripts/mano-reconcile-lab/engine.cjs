/* Synthetic-only documentation comparison. Not a clinical engine. */
const normal = s => typeof s==='string' ? s.normalize('NFKC').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase() : '';
const keyFields=['ingredient','form','strength','route'];
const equal = (a,b)=>keyFields.every(k=>normal(a[k])&&normal(a[k])===normal(b[k]));
function compare(c){
 const flags=[];const add=(code,row='')=>{if(!flags.some(f=>f.code===code&&f.row===row))flags.push({code,row});};
 if(c.child!==c.reportChild){add('wrong-child');return flags;}
 if(c.cardState!=='current'){add('card-not-current');return flags;}
 const cards=new Map(c.card.map(r=>[r.id,r]));const seen=new Set();const ingredients=new Map();
 for(const h of c.home){
  if(h.status==='unknown')add('use-unknown',h.id);
  if(h.status==='not-started'||h.status==='stopped')add('use-different',h.id);
  if(!keyFields.every(k=>normal(h[k]))||h.labelChecked!==true)add('identity-unverified',h.id);
  const p=cards.get(h.link);if(!p){add('additional-item',h.id);}else{
   seen.add(p.id);
   for(const k of keyFields)if(normal(h[k])&&normal(p[k])&&normal(h[k])!==normal(p[k]))add('different-'+k,h.id);
   if(!keyFields.every(k=>normal(p[k])))add('identity-unverified',p.id);
  }
  if(h.status==='taking'&&h.labelChecked===true&&normal(h.ingredient)){
   const ingredient=normal(h.ingredient);if(ingredients.has(ingredient))add('possible-duplicate',h.id);else ingredients.set(ingredient,h.id);
  }
 }
 // Delivery discrepancies are independent of whether the family reports taking the item.
 for(const p of c.card){
  if(p.delivered && !equal(p,p.delivered))add('delivery-difference',p.id);
  if(!p.delivered)add('delivery-unknown',p.id);
  if(!seen.has(p.id))add('missing-report',p.id);
 }
 return flags;
}
if(typeof module!=='undefined')module.exports={compare};
