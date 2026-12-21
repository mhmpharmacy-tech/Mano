import {compareAtlasIdentities,compareAtlasField} from './upstream/atlasComparison.ts';
const keys=['active','form','strength','route','release'];
const statuses=['available','unavailable','unknown'];
const categories=['medicine','supplement','formula'];
const validId=x=>typeof x==='string'&&/^SYN-[A-Z0-9-]+$/.test(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const known=x=>text(x)&&compareAtlasField(x,x)==='same_text';
const isProduct=p=>p&&validId(p.id)&&categories.includes(p.category)&&keys.every(k=>typeof p[k]==='string')&&typeof p.pack==='string'&&typeof p.manufacturer==='string'&&typeof p.labelChecked==='boolean';
// This fixture-only guard is not real access control. Never connect to patient data.
export function inspect(input){
 const deny=reason=>({status:'blocked',reason,rows:[],flags:[reason],automaticSubstitution:false,canDispense:false});
 if(!input||input.synthetic!==true||!validId(input.requestId))return deny('synthetic-only');
 const {requested,candidate,stock,now}=input;
 if(!isProduct(requested)||!Number.isFinite(now))return deny('invalid-request');
 if(candidate!==null&&!isProduct(candidate))return deny('invalid-candidate');
 if(!stock||!statuses.includes(stock.state)||!(stock.at===null||Number.isFinite(stock.at)))return deny('invalid-stock');
 const flags=[];
 if(stock.at===null||stock.at>now||now-stock.at>3600000||stock.state==='unknown')flags.push('stock-unconfirmed');
 else if(stock.state==='unavailable')flags.push('stock-unavailable');
 if(!candidate)flags.push('no-candidate');
 const rows=candidate?[...compareAtlasIdentities(requested,candidate),...['route','release'].map(key=>({key,left:requested[key],right:candidate[key],status:compareAtlasField(requested[key],candidate[key])}))]:[];
 if(!requested.labelChecked||!keys.every(k=>known(requested[k]))||candidate&&(!candidate.labelChecked||!keys.every(k=>known(candidate[k]))))flags.push('identity-unverified');
 if(candidate&&requested.category!==candidate.category)flags.push('category-difference');
 if(candidate&&(requested.category!=='medicine'||candidate.category!=='medicine'))flags.push('special-category-review');
 for(const r of rows)if(keys.includes(r.key)&&r.status==='different_text')flags.push('different-'+r.key);
 if(candidate&&rows.some(r=>r.key==='pack'&&r.status==='different_text'))flags.push('pack-difference');
 if(candidate&&rows.some(r=>r.key==='manufacturer'&&r.status==='different_text'))flags.push('manufacturer-difference');
 const critical=flags.some(f=>!['manufacturer-difference','pack-difference'].includes(f));
 return {status:critical?'review-required':'text-match-only',rows,flags,automaticSubstitution:false,canDispense:false};
}
// Only a deliberate, anonymous synthetic unmet-demand event; no patient/contact fields.
export function recordDemand(input,ledger,reason){
 const r=inspect(input);if(r.status==='blocked'||!Array.isArray(ledger)||!['unavailable','unverified','referred','other-unresolved'].includes(reason))return {status:'rejected',ledger};
 if(ledger.some(x=>x.requestId===input.requestId))return {status:'duplicate',ledger};
 return {status:'recorded',ledger:[...ledger,{requestId:input.requestId,productKey:input.requested.id,category:input.requested.category,reason}]};
}
export function demandCounts(ledger){return Object.entries(ledger.reduce((a,x)=>(a[x.productKey]=(a[x.productKey]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);}
