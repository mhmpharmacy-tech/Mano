package com.example
import com.example.ui.screens.nativeClinicalReviewGaps
import com.example.ui.screens.ingredientReviewFor
import com.example.ui.screens.ingredientSourceLinks
import com.example.ui.screens.baseReportedIdentityNative
import com.example.ui.screens.validatedNativeProductRows
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import android.app.Application
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class IngredientClinicalReviewTest {
 private fun load(name:String):JSONObject=JSONObject(listOf(File("../src/data/clinical-rules/$name"),File("src/data/clinical-rules/$name")).first{it.isFile}.readText())
 @Test fun allDeclaredLinksMatchExactActiveAndForm(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val queue=JSONObject(listOf(File("../docs/review/clinical-coverage-reconciliation-20261203.json"),File("docs/review/clinical-coverage-reconciliation-20261203.json")).first{it.isFile}.readText())
  val counts=queue.getJSONObject("counts")
  val profiles=registry.getJSONArray("profiles")
  assertEquals(counts.getInt("linked"),items.count{ingredientReviewFor(registry,it)!=null})
  assertEquals(counts.getInt("profiles"),profiles.length())
  for(i in 0 until profiles.length()){
   val profile=profiles.getJSONObject(i)
   val keys=profile.getJSONArray("productKeys")
   for(j in 0 until keys.length()){
    val row=items.single{it.getString("key")==keys.getString(j)}
    assertEquals(profile.getString("id"),ingredientReviewFor(registry,row)?.getString("id"))
   }
  }
  val p=items.first{it.getString("key")=="family:tylofen-exir"}
  val r=ingredientReviewFor(registry,p)
  assertNotNull(r);assertTrue(r!!.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"))
  val altered=JSONObject(p.toString());altered.getJSONObject("reportedIdentity").put("form","شیاف")
  assertNull(ingredientReviewFor(registry,altered))
  for (status in listOf("conflict","pending")) {
   assertNull(ingredientReviewFor(registry,JSONObject(p.toString()).put("sourceStatus",status)))
  }
  val combo=items.first{it.getString("key")=="family:stadin-g-raha-200"}
  assertEquals("acetaminophen-guaifenesin-phenylephrine",ingredientReviewFor(registry,combo)?.getString("id"))
  assertNull(ingredientReviewFor(registry,JSONObject(combo.toString()).put("reportedIdentity",p.getJSONObject("reportedIdentity"))))
  assertNull(ingredientReviewFor(null,p))
 }

 @Test fun montelukastAndFamotidineSafetyWarningsAreReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  fun ref(key:String)=ingredientReviewFor(registry,items.first{it.getString("key")==key})
  val m=ref("family:actolukast-4-gran")!!
  assertTrue(m.getJSONArray("warnings").toString().contains("Boxed Warning"))
  assertEquals(m.getString("id"),ref("family:actolukast-5-chew")!!.getString("id"))
  val f=ref("family:famotidine-shayegan")!!
  assertTrue(f.getJSONArray("warnings").toString().contains("QT"))
  assertTrue(f.isNull("dose"));assertFalse(f.getBoolean("clinicalApproved"))
  assertEquals("desloratadine-oral",ref("family:dezokid-alhavi-120")!!.getString("id"))
  val expected = mapOf("family:lactulose-kimazi-120" to "lactulose-syrup",
    "family:neotadine-abidi-120" to "desloratadine-oral",
    "family:cetirizine-abidi-60" to "cetirizine-oral",
    "family:nystatin-kimazi" to "nystatin-oral-powder")
  for ((key,profile) in expected) {
    val r=ref(key)!!
    assertEquals(profile,r.getString("id"))
    assertTrue(r.isNull("dose"))
    assertFalse(r.getBoolean("clinicalApproved"))
  }
  for ((key,profile) in mapOf("family:sinatears-sina-10" to "polyvinyl-alcohol-ophthalmic","family:phenolglycerin-kimiagar-10" to "phenol-glycerin-otic-review","family:phenolglycerin-hannan-10" to "phenol-glycerin-otic-review")) {
    val r=ref(key)!!
    assertEquals(profile,r.getString("id"))
    assertTrue(r.isNull("dose"))
    assertFalse(r.getBoolean("clinicalApproved"))
  }

 }
 @Test fun prioritySafetyReferencesRemainReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:tylofen-exir" to "زیر دو سال","family:adwikid-alhavi" to "زیر شش ماه","family:metoclopramide-daroupakhsh-15" to "4 mg/mL","family:domperidone-sinapishgam-120" to "فئوکروموسیتوم")
  for((key,fragment) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings = r.getJSONArray("warnings")
   assertTrue("Missing warning for $key: $fragment", (0 until warnings.length()).any { warnings.getString(it).contains(fragment) })
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"))
  }
 }
 @Test fun allergyAndCoughAgeLimitsRemainReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:cetirizine-amin" to "زیر ۶ ماه","family:dezokid-alhavi-120" to "رینیت فصلی","family:kidofast-alhavi-120" to "جدول OTC","family:dextromethorphan-exir-60" to "زیر ۴ سال")
  for((key,fragment) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it).contains(fragment)})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"))
  }
 }
 @Test fun antibioticReferenceBoundariesRemainReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:amoxicillin-kowsar" to "فارنژیت ویروسی","family:clavicillin-kowsar" to "جزء آموکسی‌سیلین","family:loprax-exir" to "200 mg/5 mL","family:cephalexin-dana-125" to "حساسیت فوری","family:zimexir-exir" to "نباید ادغام شوند","family:metronidazole-emad" to "آمیبیاز")
  for((key,fragment) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it).contains(fragment)})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun gastrointestinalAndAntiviralReferencesRemainReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:ondansetron-exir" to "راهنمای CPS برای گاستروانتریت حاد در اورژانس: از ۶ ماهگی، کم‌آبی خفیف تا متوسط یا شکست ORS، یک نوبت؛ در اسهال متوسط تا شدید غالب، مصرف روتین توصیه نمی‌شود. رژیم خارج بیمارستان یا تکرار خودکار دوز از این مرجع استنباط نشود.","family:famotidine-shayegan" to "برچسب آمریکا برای GERD در زیر ۳ ماه و ۳ تا کمتر از ۱۲ ماه فاصله مصرف متفاوت دارد. دوز ایمن و مؤثر در کودکان مبتلا به اختلال کلیوی تثبیت نشده است؛ جدول بزرگسالان استفاده نشود.","family:asflu-dorna-75" to "در CDC، درمان و پیشگیری آنفلوانزا فاصله و مدت متفاوت دارند؛ دوز شیرخوار نارس براساس سن پس از قاعدگی نیازمند مرجع جداگانه است. پیشگیری زیر ۳ ماه جز وضعیت بحرانی توصیه نمی‌شود.","family:oseltamivir-mahhakim-60" to "در CDC، درمان و پیشگیری آنفلوانزا فاصله و مدت متفاوت دارند؛ دوز شیرخوار نارس براساس سن پس از قاعدگی نیازمند مرجع جداگانه است. پیشگیری زیر ۳ ماه جز وضعیت بحرانی توصیه نمی‌شود.","family:lactulose-exir" to "اثر ملین فوری نیست؛ در صورت عدم بهبود پس از ۲ تا ۳ روز با پزشک مشورت شود. افزایش دوز خودکار در سامانه مجاز نیست.","family:nystat-jaber" to "دوره تجویزشده کامل شود؛ بهبود علائم به تنهایی معیار قطع نیست. دستور بازسازی پودر، غلظت پس از بازسازی و محل مصرف باید از برچسب همان فرآورده تأیید شود.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun respiratoryEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:loterix-kimazi-4-gran" to "در برچسب Singulair آمریکا حداقل سن برحسب اندیکاسیون متفاوت است: آسم ۱۲ ماه، رینیت فصلی ۲ سال، رینیت دائمی ۶ ماه و برونکواسپاسم ناشی از ورزش ۶ سال. گرانول و قرص جویدنی قابل جایگزینی خودکار نیستند؛ هشدار روان‌پزشکی و محدودیت مصرف برای رینیت حفظ شود.","family:salbutamol-jaber-mdi-200" to "در برچسب منتخب آمریکا برای سن حداقل ۴ سال، مقدار تحویلی از دهانه معادل 90 mcg سالبوتامول پایه است؛ مقدار نمک و مقدار اندازه‌گیری‌شده در شیر متفاوت‌اند. تعداد پاف بدون تطبیق برچسب دستگاه ایرانی منتقل نشود.","family:pulmicort-cobel-neb-05" to "در برچسب Pulmicort Respules برای ۱۲ ماه تا ۸ سال سقف دوز نگهدارنده به درمان پیشین وابسته است. مقدار mg در کل نبول با mg/mL یکسان نیست؛ برای حمله حاد جایگزین داروی نجات‌بخش نشود.","family:salbutamol-ghazi-neb-2p5" to "برچسب محلول نبولایزر منتخب برای سن ۲ تا ۱۲ سال و قدرت‌های 0.63 یا 1.25 mg است؛ رژیم آن به نبول 2.5 mg ایرانی یا پروتکل حمله حاد تعمیم داده نشود. نیاز به رقیق‌سازی از بسته واقعی تعیین شود.","family:fluticomax-nasal-200" to "مرجع منتخب برای رینیت غیرآلرژیک دائمی از ۴ سالگی است؛ مقدار هر اسپری و تعداد سوراخ‌های بینی در محاسبه دوز روزانه لحاظ شوند. رژیم اسپری بینی به استنشاق ریوی تعمیم داده نشود.","family:flutizox-jaber-mdi-50" to "مرجع Flovent HFA برای سن ۴ تا ۱۱ سال قدرت تحویلی 44 mcg در هر پاف را به کار می‌برد؛ تعداد پاف این مرجع به اسپری 50 یا 125 mcg ایرانی منتقل نشود و مبنای مقدار اندازه‌گیری‌شده یا تحویلی بررسی شود.","family:catosin-plus-sina-mdi-25-125" to "برچسب Advair HFA آمریکا برای سن ۱۲ سال به بالا است؛ این حد برای سایر دستگاه‌ها قابل تعمیم نیست. ترکیب حاوی سالمترول برای MART یا تسکین فوری حمله استفاده نشود.","family:salbutamol-daroupakhsh-120" to "راهنمای GINA 2026 برای کودکان ۶ تا ۱۱ سال سالبوتامول خوراکی را به علت افزایش خطر عوارض توصیه نمی‌کند. وجود شربت در بازار یا اندیکاسیون برچسب قدیمی، توصیه درمانی خودکار نیست.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun localAndAntiparasiticEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:mebendazole-mehr-100" to "در انتروبیاز طبق CDC تکرار درمان پس از دو هفته برای کرم‌های تازه خارج‌شده از تخم ضروری است؛ در کودک زیر دو سال ارزیابی سود و زیان لازم است. رژیم سایر انگل‌ها متفاوت است.","family:albendazole-cipla-400" to "رژیم انتروبیاز با رژیم عفونت بافتی یکسان نیست؛ CDC برای انتروبیاز مصرف ناشتا و تکرار پس از دو هفته را ذکر می‌کند. در کودک زیر دو سال سود و زیان بررسی شود؛ رژیم برنامه‌های جمعیتی به درمان فردی تعمیم داده نشود.","family:ciplex-sina-5" to "در برچسب آمریکایی پماد چشمی سیلوکسان، ایمنی و اثربخشی زیر دو سال ثابت نشده است. رژیم قطره و پماد و نیز زخم قرنیه و کونژکتیویت جداگانه‌اند؛ نوزاد با ترشح یا قرمزی چشم نیازمند ارزیابی فوری است.","family:ciprosonate-sina-otic" to "مرجع آمریکا برای سوسپانسیون گوشی 0.3%/0.1% از شش ماهگی در اوتیت خارجی یا اوتیت میانی حاد همراه لوله تهویه است. مسیر گوشی فقط؛ برای چشم یا هر درد گوش استفاده خودکار نشود.","family:hydrocortisone-irandarou-cream-15" to "NHS برای مصرف خودمراقبتی هیدروکورتیزون پوستی زیر ده سال مشورت حرفه‌ای و برای مصرف بیش از هفت روز دستور پزشک یا داروساز را لازم می‌داند. این محدودیت عمومی بریتانیا تأیید نمک استات یا برچسب ایران نیست.","family:afirocin-oint-15" to "در برچسب پماد ۲٪ آمریکا شواهد اطفال از دو ماهگی برای زردزخم وجود دارد. پایه پلی‌اتیلن گلیکول در سطح آسیب‌دیده وسیع، به‌خصوص اختلال کلیوی متوسط یا شدید، خطر جذب دارد؛ پایه ایرانی باید تأیید شود. پماد پوستی برای داخل بینی نیست.","family:clotrimazole-betamethasone-caspian-15" to "برچسب منتخب آمریکا برای ترکیب کلوتریمازول و بتامتازون دی‌پروپیونات از ۱۷ سالگی است؛ مصرف زیر ۱۷ سال و در درماتیت پوشک توصیه نمی‌شود. این محدودیت خارجی مستقل از مجوز ایران است.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun coughAndColdEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:guaiaphax-kharazmi-60" to "هشدار برچسب منتخب گایافنزین 100 mg/5 mL آمریکا: سرفه بیش از هفت روز، عود سرفه یا همراهی با تب، بثورات یا سردرد پایدار نیازمند ارزیابی است. مصرف تکراری گایافنزین از شربت‌های ترکیبی بررسی شود؛ برچسب ایرانی مستقل است.","family:bromhexine-kharazmi-60" to "Medsafe نیوزیلند مصرف داروهای خوراکی سرفه و سرماخوردگی از جمله برم‌هگزین را به سن شش سال به بالا محدود می‌کند. EMA خطر کم اما مهم واکنش حساسیتی شدید و واکنش پوستی شدید را گزارش کرده است؛ بثورات پیشرونده نیازمند قطع و ارزیابی فوری است.","family:behestan-prospan-cherry-100" to "EMA مصرف عشقه زیر دو سال را به علت خطر تشدید علائم تنفسی منع می‌کند. نوع عصاره، نسبت استخراج و مقدار ماده خشک فرآورده ایرانی باید بررسی شوند؛ دوز یک عصاره به عصاره دیگر منتقل نشود.","family:dextromethorphan-exir-60" to "هم‌پوشانی دکسترومتورفان با Stadin DC و Stadex و دیگر فرآورده‌های ترکیبی باید پیش از هر توصیه بررسی شود؛ این شناسایی از هویت گزارش‌شده بازار است، نه برچسب تأییدشده.","family:cofex-toliddaru-60" to "قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: guaifenesin + chlorpheniramine + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست.","family:stadin-g-raha-200" to "قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: acetaminophen + guaifenesin + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست.","family:stadin-dc-raha-200" to "قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: acetaminophen + chlorpheniramine + dextromethorphan + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست.","family:stadin-d-raha-200" to "قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: acetaminophen + diphenhydramine + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست.","family:stadex-raha-200" to "قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: dextromethorphan + guaifenesin + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun batchEightEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:loratadine-tehranchemie-60" to "برچسب محلول خوراکی OTC آمریکا با غلظت 5 mg/5 mL برای سن ۲ تا کمتر از ۶ سال و سن ۶ سال به بالا رژیم جداگانه دارد؛ زیر ۲ سال یا در بیماری کلیوی یا کبدی تعیین دوز نیازمند نظر پزشک است. حجم مصرف از برچسب واقعی ایران تأیید شود.","family:momenix-jaber-nasal-15" to "برچسب OTC آمریکا برای اسپری بینی 50 mcg/spray در سن ۲ تا ۱۱ سال رژیم مشخص دارد؛ غلظت 0.05% به تنهایی مقدار تحویلی هر پاف را تعیین نمی‌کند. دستگاه و برچسب ایرانی باید بررسی شوند.","family:cloviraz-razan-120" to "رژیم خوراکی آبله‌مرغان در برچسب آمریکا از دو سالگی و در مطالعات با شروع درمان طی ۲۴ ساعت از بروز بثورات بررسی شده است. این رژیم برای هر کودک مبتلا به آبله‌مرغان، HSV نوزادی یا زونا قابل تعمیم نیست.","family:exidel-aburaihan-cream-30" to "برچسب آمریکا کرم پیمکرولیموس ۱٪ را از دو سالگی به عنوان خط دوم درمان درماتیت آتوپیک خفیف تا متوسط در افراد بدون نقص ایمنی معرفی می‌کند؛ مصرف مداوم طولانی‌مدت توصیه نمی‌شود.","family:tacril-tehranchemie-003-30" to "در برچسب آمریکا برای کودک ۲ تا ۱۵ سال فقط پماد 0.03% به عنوان خط دوم درماتیت آتوپیک متوسط تا شدید ذکر شده است؛ قدرت 0.1% به این گروه سنی تعمیم داده نشود. زیر دو سال اندیکاسیون تأییدشده ندارد.","family:mixacort-sina-5" to "در برچسب سوسپانسیون گوشی نئومایسین + پلی‌میکسین B + هیدروکورتیزون آمریکا خطر آسیب دائمی شنوایی ذکر شده است؛ پارگی پرده صماخ منع مصرف و حداکثر مدت درمان ۱۰ روز است. شکل و برچسب ایرانی جداگانه بررسی شوند.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun batchNineEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:ketotifen-alborz" to "در SmPC ایرلند محلول خوراکی Zaditen 1 mg/5 mL برای علائم آلرژی، رژیم از دو سالگی ارائه شده است؛ این حد سنی با برخی منابع قدیمی متفاوت است. در صرع و مصرف همزمان داروهای خوراکی ضددیابت منع مصرف ذکر شده است؛ برای اختلال کلیوی یا کبدی داده کافی وجود ندارد.","family:ketoftalmic-sina-5" to "برچسب OTC آمریکا غلظت 0.025% کتوتیفن پایه معادل 0.035% فومارات را ذکر می‌کند؛ از سه سالگی رژیم مشخص دارد و زیر سه سال نیازمند پزشک است. مبنای غلظت نمک یا پایه در بسته ایرانی بررسی شود.","family:simethicone-amin" to "برچسب منتخب آمریکا برای 20 mg/0.3 mL و علائم گاز، حداکثر ۱۲ نوبت در روز را ذکر می‌کند؛ حجم و ابزار آن به قطره‌های با غلظت متفاوت ایران منتقل نشود. وجود گاز یا گریه شیرخوار به تنهایی تشخیص کولیک نیست.","family:picolaxin-behsa-15" to "مرجع آموزشی بریتانیا پیکوسولفات را بخشی از برنامه درمان یبوست پس از ملین اسمزی توصیف می‌کند. شروع اثر حدود ۶ تا ۱۲ ساعت است؛ ضعف عضلانی، تپش قلب و نشانه‌های کم‌آبی نیازمند ارزیابی هستند. دوز قطره ایرانی از محلول 5 mg/5 mL استنباط نشود.","family:clobiotic-sina-5" to "بازبینی MHRA در ۲۰۲۱ محدودیت ناشی از بافر بورات در قطره کلرامفنیکل را برای صفر تا دو سال برطرف کرد، در صورت اندیکاسیون و تجویز مناسب. این نتیجه مجوز خوددرمانی یا تأیید همه برندهای ایرانی نیست؛ نوزاد مبتلا به ترشح یا قرمزی چشم نیازمند ارزیابی فوری است.","family:olantin-sina-5" to "برچسب آمریکا برای اولوپاتادین 0.1% از دو سالگی رژیم دوبار در روز دارد؛ این تعداد دفعات به غلظت‌های 0.2% یا 0.7% تعمیم داده نشود. زیر دو سال نیازمند نظر پزشک است.","family:betamethasone-aburaihan-cream-15" to "در SmPC بریتانیا برای کرم Betnovate، زیر یک سال منع مصرف و دوره درمان کودک حداکثر پنج روز بدون پانسمان بسته ذکر شده است. محدودیت همان کرم به پماد یا سایر قدرت‌ها بدون تطبیق برچسب منتقل نشود.","family:mometasone-irandarou-cream-15" to "برچسب کرم مومتازون 0.1% آمریکا از دو سالگی مصرف یک بار در روز را ذکر می‌کند؛ در محل پوشک، صورت، کشاله و زیربغل استفاده نشود. در عدم پاسخ پس از دو هفته تشخیص بازبینی شود.","family:janonide-desonide-oint-15" to "برچسب منتخب آمریکا برای پماد دزوناید 0.05% ایمنی و اثربخشی در اطفال را تثبیت‌شده نمی‌داند؛ حداقل سن ژل یا فوم به پماد تعمیم داده نشود. دوز بزرگسال برای کودک استنباط نشود.","family:triamcinolone-irandarou-oint-15" to "برچسب پماد تریامسینولون آمریکا خطر سرکوب محور HPA، سندرم کوشینگ، اختلال رشد و افزایش فشار داخل جمجمه را در کودکان شرح می‌دهد. سطح وسیع و پوشاندن پوست جذب را افزایش می‌دهند؛ کمترین مقدار مؤثر و ارزیابی حرفه‌ای ضروری است.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun batchTenEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:iprasal-sina-neb-2p5" to "برچسب ترکیب ثابت آمریکا برای COPD بزرگسالان است و ایمنی و اثربخشی زیر ۱۸ سال ثابت نشده است؛ از پروتکل تخصصی تشدید آسم کودک، دوز ترکیب ثابت استنباط نشود.","family:saline-ani-spray-065" to "FDA سالین بینی و تخلیه ملایم ترشحات با پوآر را از اقدامات حمایتی کودک معرفی می‌کند؛ غلظت، استریلیتی و روش مصرف هر بسته جداگانه بررسی شوند. رژیم حجمی واحد برای تمام اسپری‌ها و قطره‌ها تعیین نشود.","family:carbomer-sina-gel-10" to "در SmPC ژل تک‌دوز کربومر بریتانیا، شواهد اطفال بر تجربه بالینی متکی است و داده کارآزمایی وجود ندارد؛ ژل بعد از سایر فرآورده‌های چشمی با فاصله حداقل پنج دقیقه مصرف می‌شود. دستور تک‌دوز به تیوب ایرانی تعمیم داده نشود.","family:otisept-sina-10" to "برچسب محلول گوشی هیدروکورتیزون ۱٪ و استیک اسید ۲٪ آمریکا، ایمنی و اثربخشی زیر سه سال را تثبیت‌شده نمی‌داند؛ پارگی پرده صماخ منع مصرف است. غلظت و مجوز ایران مستقل بررسی شوند.","family:clotrimazole-tehranchemie-cream-15" to "مرجع آموزشی اطفال بریتانیا استعمال موضعی برای عفونت قارچی پوست را معمولاً دو تا سه بار در روز توصیف می‌کند؛ مدت و شکل دقیق باید مطابق تشخیص و برچسب تعیین شوند. رژیم پوست به چشم، گوش یا مخاط منتقل نشود.","family:ketoconazole-daroupakhsh-cream-30" to "راهنمای NHS مصرف شامپو کتوکونازول را از ۱۲ سالگی ذکر می‌کند؛ این حد سنی به کرم و لوسیون قابل تعمیم نیست. دفعات و مدت درمان وابسته به تشخیص و شکل فرآورده است.","family:fusidin-behestan-cream-15" to "راهنمای NICE برای زردزخم موضعی غیرتاولی در شرایط مشخص، فوزیدیک اسید ۲٪ را در صورت نامناسب بودن یا عدم اثربخشی هیدروژن پراکسید موضعی معرفی می‌کند؛ سه بار در روز برای پنج روز در جدول ذکر شده است. رژیم به سایر عفونت‌ها تعمیم داده نشود.","family:zinc-irandarou-oint-30" to "برچسب پماد محافظ پوست آمریکا استعمال هنگام تعویض پوشک را ذکر می‌کند؛ پوست تمیز و خشک باشد. درمان عفونت قارچی یا باکتریایی از این مرجع استنباط نشود.","family:clotrimazole-hydrocortisone-tolid-15" to "SmPC بریتانیا برای کرم کلوتریمازول و هیدروکورتیزون استات حداکثر هفت روز درمان را ذکر می‌کند؛ زیر پوشک یا پانسمان بسته و سطح وسیع مصرف نشود. نسبت ماده پایه و نمک استات و مجوز ایران مستقل بررسی شوند.","family:combistil-sinapishgam-5" to "برچسب سوسپانسیون چشمی ۰٫۳٪/۰٫۱٪ آمریکا، ایمنی و اثربخشی زیر دو سال را تثبیت‌شده نمی‌داند. خطر افزایش فشار داخل چشم و تأخیر ترمیم وجود دارد؛ برای قرمزی چشم بدون تشخیص تخصصی توصیه نشود.","family:sinatears-sina-10" to "برچسب روان‌کننده چشمی پلی‌وینیل الکل ۱٫۴٪ آمریکا در صورت درد، تغییر دید یا تداوم علائم بیش از ۷۲ ساعت ارزیابی پزشکی را توصیه می‌کند؛ از آن سن مجاز یا دوز اختصاصی کودک ایرانی استنباط نشود.","family:phenolglycerin-kimiagar-10" to "راهنمای عمومی جرم گوش، استفاده از نرم‌کننده جرم گوش را زیر سه سال و در پرده صماخ غیرسالم توصیه نمی‌کند؛ این راهنما تأیید اختصاصی فنل و گلیسرین نیست. هیچ دوز کودک برای دو برند ایرانی تعیین نشود.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun nutrientEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:vivakids-ferosis-drops-30" to "مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند.","family:kimazi-lipiferr-drops-30" to "مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند.","family:hihealth-felip-fort-30" to "مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند.","family:vitane-vitaglobin-drops-30" to "مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند.","family:eadeh-sunactin-forte-30" to "مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند.","family:vitabiotics-wellkid-liposomal-iron-200" to "مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند.","family:pediabest-d3-30" to "ویتامین D باید از همه مکمل‌ها و شیرخشک محاسبه شود؛ IU در هر قطره و IU در هر میلی‌لیتر قابل جایگزینی نیستند. حدود بالای دریافت تغذیه‌ای، دوز درمان کمبود نیستند. مغایرت واحدهای گزارش‌شده Kid3 Forte تا تطبیق برچسب و قطره‌چکان حل‌نشده باقی می‌ماند.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun probioticEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:farabiotic-ramnoflor-drops-5" to "نام گونه L. rhamnosus برای اثبات هویت LGG کافی نیست.","family:farabiotic-ramnoflor-sachet-10" to "LGG گزارش‌شده باید با شناسه سویه و مقدار CFU تأیید شود؛ شواهد پیشگیری اسهال مرتبط با آنتی‌بیوتیک به سایر سویه‌ها تعمیم داده نشود.","family:farabiotic-atoflor-drops-5" to "ترکیب دو گونه به معنی اثربخشی هر سویه یا اثربخشی ترکیب مطالعه‌شده نیست.","family:farabiotic-sabular-sachet-10" to "برای S. boulardii شواهد پیشگیری اسهال مرتبط با آنتی‌بیوتیک وجود دارد؛ هویت و مقدار فرآورده ایرانی و خطر عفونت مخمری نیازمند ارزیابی‌اند.","family:farabiotic-reuteflor-sachet-10" to "شواهد کولیک شیرخوار شیرمادرخوار مربوط به L. reuteri DSM 17938 است، نه همه سویه‌های L. reuteri.","family:arta-baby-synbiotic-30" to "شواهد BB-12 در کولیک شیرخوار شیرمادرخوار به فرمول ترکیبی با FOS بدون تطبیق سویه و مقدار تعمیم داده نشود.","family:zist-bbcare-15" to "تا تعیین سویه و مقدار هر جزء هیچ اندیکاسیون اختصاصی تعیین نشود.","family:zist-wellgut-d3-15" to "شناسه DSM 17938 و مقدار ویتامین D از برچسب تأیید شوند؛ دریافت تجمعی ویتامین D بررسی شود.","family:zist-wellgut-one-15" to "تا تعیین سویه و مقدار هر جزء هیچ اندیکاسیون اختصاصی تعیین نشود.","family:zist-wellgut-eczema-30" to "نام تجاری مرتبط با اگزما اثبات اثربخشی درمان اگزما نیست؛ سویه و شواهد همان فرمول بررسی شوند.","family:zist-wellgut-gum-gut-30" to "سن مجاز قرص جویدنی و توانایی جویدن بدون خطر خفگی بررسی شوند.","family:zist-wellgut-multi-kids-30" to "مقدار ویتامین و مواد معدنی به تفکیک از CFU بررسی شود؛ دریافت تجمعی ریزمغذی‌ها و سن مناسب قرص جویدنی تأیید شوند.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it).contains("نوزاد نارس")})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }
 @Test fun boneAndGrowthEvidenceRemainsReviewOnly(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  val checks=mapOf("family:eurhovital-calcikid-200" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:alltone-albone-150" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:vitane-calcisure-200" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:kharazmi-calcicare-200" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:arian-calcipower-300" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:apovital-calcium-saft-150" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:coral-calcium-d-citrate-180" to "مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است.","family:kasra-vitargin-200" to "مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است.","family:abian-liquo-up-250" to "مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است.","family:vitamediq-tallfactor-240" to "مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است.","family:buddy-baby-arginine-multi-200" to "مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است.","family:eurhovital-argi-plus-200" to "مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است.","family:smartymax-arginine-lysine-150" to "مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است.")
  for((key,warning) in checks){
   val r=ingredientReviewFor(registry,items.single{it.getString("key")==key})!!
   val warnings=r.getJSONArray("warnings")
   assertTrue(key,(0 until warnings.length()).any{warnings.getString(it)==warning})
   assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"));assertFalse(r.getBoolean("labelVerified"))
  }
 }

 @Test fun sourceLinksAreIndependentDeduplicatedAndHttpsOnly(){
  val primary="https://example.org/primary"
  assertEquals(listOf(primary,"https://example.org/article?q=a%2Cb#page=2","https://example.org/other"),ingredientSourceLinks(primary,"Section; $primary; https://example.org/article?q=a%2Cb#page=2; (https://example.org/other)."))
  assertTrue(ingredientSourceLinks("javascript:alert(1)","http://example.org/insecure https://user:secret@example.org/unsafe").isEmpty())
  val rows=load("ingredient-clinical-review.json").getJSONArray("profiles")
  for(i in 0 until rows.length()){
   val p=rows.getJSONObject(i)
   val links=ingredientSourceLinks(p.getString("source"),p.getString("sourceSection"))
   assertTrue(p.getString("id"),links.contains(p.getString("source")))
   assertEquals(links.size,links.toSet().size)
  }
 }

 @Test fun legacyIdentityRequiresSameProductSourceAndNeverApprovesDose(){
  val base=load("iran-product-evidence.json")
  val family=load("family-care-intake.json")
  val catalog=load("unified-product-review.json")
  val validated=validatedNativeProductRows(catalog,base,family)
  assertEquals(550,validated.size)
  val p=validated.single{it.getString("key")=="base:bsk-liposofer"}
  assertTrue(p.getJSONObject("reportedIdentity").isNull("strength"))
  val r=ingredientReviewFor(load("ingredient-clinical-review.json"),p)!!
  assertEquals("supplement-iron-3",r.getString("id"))
  assertTrue(r.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"))
  val products=base.getJSONArray("products")
  val source=(0 until products.length()).map{products.getJSONObject(it)}.single{it.getString("id")=="bsk-liposofer"}
  assertTrue(baseReportedIdentityNative(source).first)
  source.getJSONObject("reportedIdentityEvidence").put("source","https://example.org/other")
  assertFalse(baseReportedIdentityNative(source).first)
  assertTrue(validatedNativeProductRows(catalog,base,family).isEmpty())
  p.getJSONObject("reportedIdentity").put("strength","99 mg/mL")
  assertTrue(validatedNativeProductRows(catalog,load("iran-product-evidence.json"),family).isEmpty())
 }

 @Test fun ironForteAndMultiRemainDistinctReviewOnly(){
  val catalog=load("unified-product-review.json")
  val rows=validatedNativeProductRows(catalog,load("iran-product-evidence.json"),load("family-care-intake.json"))
  assertEquals(550,rows.size)
  val registry=load("ingredient-clinical-review.json")
  val forte=rows.single{it.getString("key")=="base:kimiakala-lipiferr-forte"}
  val multi=rows.single{it.getString("key")=="family:liposofer-multi"}
  assertEquals("supplement-iron-2",ingredientReviewFor(registry,forte)?.getString("id"))
  assertEquals("supplement-iron-multivitamin-drops-review",ingredientReviewFor(registry,multi)?.getString("id"))
  for(p in listOf(forte,multi)){
   assertTrue(p.getJSONObject("reportedIdentity").isNull("strength"))
   assertTrue(ingredientReviewFor(registry,p)!!.isNull("dose"))
   assertFalse(p.getBoolean("clinicalApproved"))
  }
  assertNull(ingredientReviewFor(registry,JSONObject(multi.toString()).put("reportedIdentity",forte.getJSONObject("reportedIdentity"))))
 }

 @Test fun speciesOnlyProbioticAndHoneySyrupRemainReviewOnly(){
  val rows=validatedNativeProductRows(load("unified-product-review.json"),load("iran-product-evidence.json"),load("family-care-intake.json"))
  assertEquals(550,rows.size)
  val registry=load("ingredient-clinical-review.json")
  fun p(key:String)=rows.single{it.getString("key")==key}
  assertEquals("supplement-reuteri-unidentified-strain-sachet",ingredientReviewFor(registry,p("base:parsilact-kidiflora"))?.getString("id"))
  assertEquals("pelargonium-honey-syrup-review",ingredientReviewFor(registry,p("family:pelargin-kids"))?.getString("id"))
  assertNull(ingredientReviewFor(registry,p("family:pelargin-drops")))
 }

 @Test fun newAntipyreticIdentitiesRemainUnapprovedAndUnlinked(){
   val rows=validatedNativeProductRows(load("unified-product-review.json"),load("iran-product-evidence.json"),load("family-care-intake.json"))
   val registry=load("ingredient-clinical-review.json")
   val expected=mapOf("acetagrophen-drops-100" to ("100 mg/mL" to "قطره خوراکی"),"ibuprofen-kharazmi-40" to ("40 mg/mL" to "سوسپانسیون خوراکی"),"ibuprofen-daroupakhsh-40" to ("40 mg/mL" to "سوسپانسیون خوراکی"),"bropain-amin-40" to ("40 mg/mL" to "سوسپانسیون خوراکی"),"ibuprofen-pharmachemi-100" to ("100 mg/5 mL" to "سوسپانسیون خوراکی"),"acetaminophen-pharmachemi-rectal-125" to ("125 mg" to "شیاف مقعدی"),"acetaminophen-pharmachemi-rectal-325" to ("325 mg" to "شیاف مقعدی"),"acetaminophen-daroupakhsh-rectal-325" to ("325 mg" to "شیاف مقعدی"))
   for((id,identity) in expected){
    val p=rows.single{it.getString("key")=="family:"+id}
    assertEquals(identity.first,p.getJSONObject("reportedIdentity").getString("strength"))
    assertEquals(identity.second,p.getJSONObject("reportedIdentity").getString("form"))
    assertFalse(p.getBoolean("clinicalApproved"));assertFalse(p.getBoolean("labelVerified"));assertFalse(p.getBoolean("photoApproved"));assertTrue(p.isNull("irc"));assertNull(ingredientReviewFor(registry,p))
   }
  }

  @Test fun nativeClinicalGapFiltersSeparateMissingStrengthAndMissingReference(){
  val registry=load("ingredient-clinical-review.json")
  val rows=validatedNativeProductRows(load("unified-product-review.json"),load("iran-product-evidence.json"),load("family-care-intake.json"))
  assertEquals(550,rows.size)
  val gaps=nativeClinicalReviewGaps(rows,registry)!!
  val unlinked=gaps.getValue("clinical_unlinked")
  val missing=gaps.getValue("linked_missing_strength")
  assertEquals(84,unlinked.size)
  assertTrue(unlinked.contains("family:rasip-raha"))
  assertEquals(65,missing.size)
  assertTrue(unlinked.intersect(missing).isEmpty())
  assertEquals(59,rows.count{it.getString("key") in missing && it.getString("group")=="supplement"})
  assertEquals(6,rows.count{it.getString("key") in missing && it.getString("group")=="cough"})
  assertEquals(0,rows.count{it.getString("key") in missing && it.getString("group")=="medicine"})
  assertTrue(rows.filter{it.getString("key") in unlinked}.all{ingredientReviewFor(registry,it)==null})
  assertTrue(rows.filter{it.getString("key") in missing}.all{ingredientReviewFor(registry,it)!=null && (it.optJSONObject("reportedIdentity")?.opt("strength") as? String).isNullOrBlank()})
  assertTrue(rows.filter{it.getString("key") in unlinked || it.getString("key") in missing}.all{!it.getBoolean("clinicalApproved")&&!it.getBoolean("labelVerified")})
  assertNull(nativeClinicalReviewGaps(rows,null))
  assertNull(nativeClinicalReviewGaps(rows,JSONObject()))
  assertNull(nativeClinicalReviewGaps(rows,JSONObject(registry.toString()).put("profiles",org.json.JSONArray())))
 }
}
