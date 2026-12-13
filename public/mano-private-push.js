/* Dedicated notice worker script; not registered until push is enabled.
 * No caching, background sync, account details, or remote navigation.
 */
self.addEventListener('push',event=>{
  let payload;
  try{payload=event.data?.json();}catch{return;}
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||
     Object.keys(payload).length!==2||payload.version!==1||payload.type!=='care-check')return;
  event.waitUntil(self.registration.showNotification('مانو کید',{
    body:'برای بررسی پیام‌ها و برنامه مراقبت، وارد حساب مانو شوید.',
    tag:'mano-private-care-check',renotify:false,
    icon:'/assets/images/mano-orbit-transparent.png'
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const url=new URL('/',self.location.origin).href;
    for(const client of windows){
      if(new URL(client.url).origin===self.location.origin&&'focus' in client){await client.focus();return;}
    }
    await self.clients.openWindow(url);
  })());
});
