const base={ingredient:'ماده ساختگی A',form:'مایع',strength:'۱۰ واحد آزمایشی/حجم',route:'خوراکی'};
const p={id:'P1',...base,delivered:{...base}};
const h={id:'H1',link:'P1',...base,status:'taking',labelChecked:true};
const copy=x=>JSON.parse(JSON.stringify(x));
const c=(id,title,change,expected)=>{const x={id,title,child:'SYN-CHILD-1',reportChild:'SYN-CHILD-1',cardState:'current',card:[copy(p)],home:[copy(h)],expected};change(x);return x;};
const fixtures=[
 c('01','مطابقت اطلاعات ثبت‌شده',()=>{},[]),
 c('02','تفاوت غلظت گزارش‌شده',x=>x.home[0].strength='۲۰ واحد آزمایشی/حجم',['different-strength']),
 c('03','تفاوت شکل و مسیر',x=>{x.home[0].form='کرم';x.home[0].route='موضعی'},['different-form','different-route']),
 c('04','داروی کارت در گزارش خانواده نیست',x=>x.home=[],['missing-report']),
 c('05','مکمل خارج از کارت',x=>x.home.push({...h,id:'H2',link:null,ingredient:'ماده ساختگی B',form:'قطره',strength:'۵ واحد آزمایشی',route:'خوراکی'}),['additional-item']),
 c('06','اطمینان نداشتن از مصرف',x=>x.home[0].status='unknown',['use-unknown']),
 c('07','دو فرآورده با ماده ثبت‌شده یکسان',x=>x.home.push({...h,id:'H2',link:null}),['additional-item','possible-duplicate']),
 c('08','توقف مصرف گزارش‌شده',x=>x.home[0].status='stopped',['use-different']),
 c('09','کارت ابطال‌شده',x=>x.cardState='recalled',['card-not-current']),
 c('10','گزارش متعلق به کودک دیگری است',x=>x.reportChild='SYN-CHILD-2',['wrong-child']),
 c('11','برچسب و هویت ناقص',x=>{x.home[0].labelChecked=false;x.home[0].strength=''},['identity-unverified']),
 c('12','مغایرت فرآورده تحویلی و شروع‌نشدن مصرف',x=>{x.card[0].delivered.strength='۲۰ واحد آزمایشی/حجم';x.home[0].status='not-started'},['delivery-difference','use-different'])
];
if(typeof module!=='undefined')module.exports={fixtures};
