const now=Date.UTC(2026,11,17,8,0), base={id:'SYN-P1',category:'medicine',active:'ماده آزمایشی A',form:'سوسپانسیون',strength:'۱۰ واحد آزمایشی/حجم',route:'خوراکی',release:'معمولی',pack:'بسته ۱',manufacturer:'شرکت آزمایشی A',labelChecked:true};
const c=(n,title,edit,expected)=>{let x={synthetic:true,requestId:'SYN-REQ-'+n,requested:{...base},candidate:{...base,id:'SYN-P2'},stock:{state:'available',at:now-60000},now};edit(x);return {id:n,title,input:x,expected};};
export const fixtures=[
c('01','مطابقت متنی کامل، بدون تأیید جایگزینی',x=>{},[]),
c('02','تفاوت شرکت سازنده',x=>x.candidate.manufacturer='شرکت آزمایشی B',['manufacturer-difference']),
c('03','غلظت متفاوت',x=>x.candidate.strength='۲۰ واحد آزمایشی/حجم',['different-strength']),
c('04','شکل و مسیر متفاوت',x=>{x.candidate.form='کرم';x.candidate.route='موضعی'},['different-form','different-route']),
c('05','ماده مؤثره متفاوت',x=>x.candidate.active='ماده آزمایشی B',['different-active']),
c('06','هویت ناقص یا برچسب تأییدنشده',x=>{x.candidate.strength='نامشخص';x.candidate.labelChecked=false},['identity-unverified']),
c('07','موجودی قدیمی',x=>x.stock.at=now-3600001,['stock-unconfirmed']),
c('08','موجودی نامعلوم',x=>{x.stock.state='unknown';x.stock.at=null},['stock-unconfirmed']),
c('09','محصول موجود نیست',x=>{x.stock.state='unavailable';x.candidate=null},['stock-unavailable','no-candidate']),
c('10','تفاوت رهش',x=>x.candidate.release='آهسته رهش',['different-release']),
c('11','شیرخشک ویژه، بدون پیشنهاد جایگزینی',x=>{x.requested.category='formula';x.candidate.category='formula'},['special-category-review']),
c('12','ثبت تقاضای ناموفق و جلوگیری از شمارش دوباره',x=>{x.stock.state='unavailable'},['stock-unavailable'])
];
