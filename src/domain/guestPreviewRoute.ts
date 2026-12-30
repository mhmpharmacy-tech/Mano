const locatorPattern=/^[A-Za-z0-9_-]{43}$/;
export function isGuestPreviewHash(hash:string):boolean{
 return /^#\/?guest-care(?:\?|$)/.test(hash);
}
export function guestPreviewLocator(hash:string):string|null{
 if(!isGuestPreviewHash(hash))return null;
 const split=hash.split('?');
 if(split.length!==2)return null;
 const q=new URLSearchParams(split[1]);
 const ids=q.getAll('invite');
 if(ids.length!==1||Array.from(q.keys()).length!==1||!locatorPattern.test(ids[0]))return null;
 return ids[0];
}
