package com.example.domain.util
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.decodeFromJsonElement

val iranEvidenceStatus = mapOf("pending" to "بررسی نشده","manufacturer_reference" to "مرجع سازنده؛ اولیه","retail_reference" to "مرجع فروشگاهی؛ اولیه","conflict" to "تعارض اطلاعات")
@Serializable data class IranEvidenceProduct(val id:String,val nameFa:String,val categoryId:String,val status:String,val manufacturer:String?,val manufacturerSku:String?,val pack:String?,val ingredients:List<String>,val sources:List<String>,val photoStatus:String,val photoReference:String?,val note:String,val irc:String?,val gtin:String?,val clinicalApproval:String?,val photoRights:String,val stock:String,val reviewGroup:String? = null,val reportedIdentityEvidence:JsonObject? = null)
@Serializable data class IranEvidenceLedger(val schemaVersion:Int,val revision:String,val mode:String,val retrievedOn:String,val products:List<IranEvidenceProduct>)
object IranProductEvidence {
 private fun link(s:String)=Regex("^https://[^\\s/]+.*$").matches(s)
 fun read(raw:String?):IranEvidenceLedger?=runCatching {
  val input=requireNotNull(raw)
  val root = Json.parseToJsonElement(input) as JsonObject
  val d = Json.decodeFromJsonElement<IranEvidenceLedger>(root)
  val rows = root.getValue("products") as JsonArray
  require(rows.all { validateBaseReportedIdentity(it as JsonObject).first })
  require(d.schemaVersion==1&&d.mode=="review_only"&&d.revision.isNotBlank()&&d.products.size==97)
  require(d.products.map{it.id}.toSet().size==d.products.size)
  require(d.products.all{p->
   p.id.isNotBlank()&&p.nameFa.isNotBlank()&&p.categoryId.isNotBlank()&&p.status in iranEvidenceStatus&&p.note.isNotBlank()&&
   listOf(p.manufacturer,p.manufacturerSku,p.pack).all{it==null||it.isNotBlank()}&&p.ingredients.all{it.isNotBlank()}&&p.sources.all(::link)&&
   (p.reviewGroup == null || (p.categoryId == "calcium_growth" && p.reviewGroup == "supplement") ||
    (p.categoryId == "infant_formula" && p.reviewGroup == "special_formula")) &&
   p.irc==null&&p.gtin==null&&p.clinicalApproval==null&&p.photoRights=="not_cleared"&&p.stock=="unknown"&&
   (if(p.status=="pending")p.sources.isEmpty() else p.sources.isNotEmpty())&&
   (if(p.photoStatus=="not_matched")p.photoReference==null else p.photoStatus=="front_match_candidate"&&p.photoReference?.let(::link)==true)
  })
  d
 }.getOrNull()
 private fun normalized(s:String)=s.trim().lowercase(java.util.Locale.ROOT).replace('ي','ی').replace('ك','ک').replace("\u200c"," ")
 fun filter(d:IranEvidenceLedger,query:String,status:String):List<IranEvidenceProduct>{
  val q=normalized(query)
  return d.products.filter{(status=="ALL"||(if(status=="RESEARCHED")it.status!="pending" else it.status==status))&&(q.isBlank()||normalized(it.nameFa).contains(q)||normalized(it.id).contains(q))}
 }
}

fun buildProductCounselingWorksheet(raw:String?,id:String):String? {
 val d=IranProductEvidence.read(raw)?:return null
 val p=d.products.find{it.id==id}?:return null
 val category=when(p.categoryId){
  "infant_formula"->listOf("نوع و ترکیب دقیق شیرخشک","نسبت آماده‌سازی و پیمانه دقیق سازنده","بهداشت، نگهداری و شرایط نیازمند بررسی پزشک")
  "baby_care"->listOf("نوع کالا و محل مصرف","ترکیبات، حساسیت و تحریک","روش استفاده و معیار مراجعه")
  else->listOf("مقدار ماده مؤثره در واحد مصرف برچسب","وسیله اندازه‌گیری و محدودیت سن","هم‌پوشانی با سایر مکمل‌ها و داروها")
 }
 val fields=listOf("نام دقیق، نوع فرآورده و شکل عرضه","شناسه IRC/GTIN و بسته واقعی","مرجع برچسب ایران، نسخه، تاریخ و بخش دقیق","ترکیبات و واحدهای برچسب","محدودیت سنی و کاربرد","احتیاط‌ها و معیار ارجاع","نگهداری قبل و بعد از بازکردن")+category+listOf("تطبیق عکس و مجوز مستقل انتشار","تعارض منابع و نتیجه بررسی","بازبین اول و تاریخ","بازبین مستقل و تاریخ","تاریخ بازبینی بعدی")
 return (listOf(
  "MANO • پیش‌نویس مستندسازی فرآورده؛ نه توصیه مصرف",
  "نسخه رجیستر: ${d.revision} | شناسه: ${p.id}",
  "نام ورودی: ${p.nameFa}","وضعیت: ${iranEvidenceStatus[p.status]}",
  "سازنده گزارش‌شده: ${p.manufacturer?:"نامعلوم"}","بسته گزارش‌شده: ${p.pack?:"نامعلوم"}",
  "ترکیبات اولیه (ناقص): ${p.ingredients.joinToString("، ").ifBlank{"نامعلوم"}}",
  "یادداشت: ${p.note}","منابع اولیه (نه تأیید):"
 )+p.sources.ifEmpty{listOf("نامعلوم")}+fields.map{"□ $it: …"}+listOf(
 "NEEDS_CLINICAL_REVIEW — انتشار ممنوع","بدون اطلاعات بیمار؛ هیچ امضا یا تأیید رسمی ثبت نمی‌شود."
 )).joinToString("\n")
}

private fun JsonObject.stringField(key: String): String? =
    (get(key) as? JsonPrimitive)?.takeIf { it.isString }?.content

internal fun validateBaseReportedIdentity(product: JsonObject): Pair<Boolean, JsonObject?> {
    if (!product.containsKey("reportedIdentityEvidence")) return true to null
    val invalid = false to null
    val allowedCategories = setOf("iron", "multivitamin", "zinc", "vitamin_ad", "probiotics", "omega3", "calcium_growth")
    if (product.stringField("status") != "manufacturer_reference" || product.stringField("categoryId") !in allowedCategories) return invalid
    val evidence = product["reportedIdentityEvidence"] as? JsonObject ?: return invalid
    val source = evidence.stringField("source") ?: return invalid
    val accessed = evidence.stringField("accessed") ?: return invalid
    val sources = product["sources"] as? JsonArray ?: return invalid
    if (evidence.size != 4 || evidence.stringField("status") != "REPORTED_NOT_VERIFIED" ||
        !Regex("""\d{4}-\d{2}-\d{2}""").matches(accessed) || JsonPrimitive(source) !in sources) return invalid

    val uri = runCatching { java.net.URI(source) }.getOrNull() ?: return invalid
    if (uri.scheme != "https" || uri.host.isNullOrBlank() || uri.userInfo != null) return invalid
    val identity = evidence["identity"] as? JsonObject ?: return invalid
    val fields = setOf("active", "form", "strength", "pack", "manufacturer", "authorizationHolder")
    if (identity.keys != fields || fields.any { identity[it] != JsonNull && identity.stringField(it).isNullOrBlank() } ||
        identity.stringField("active").isNullOrBlank() || identity.stringField("form").isNullOrBlank()) return invalid
    return true to identity
}
