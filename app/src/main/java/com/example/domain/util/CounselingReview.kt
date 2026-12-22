package com.example.domain.util
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable data class CounselingReviewField(val id:String,val title:String)
@Serializable data class CounselingReviewRegistry(val schemaVersion:Int,val mode:String,val revision:String,val fields:List<CounselingReviewField>)
data class CounselingReviewSection(val status:String="unknown",val note:String="",val source:String="")
data class CounselingReviewDraft(val product:String="",val identity:String="",val label:String="",val sections:Map<String,CounselingReviewSection> = emptyMap())
object CounselingReview{
 fun read(raw:String?):CounselingReviewRegistry?=runCatching{
  val d=Json.decodeFromString<CounselingReviewRegistry>(requireNotNull(raw))
  require(d.schemaVersion==1&&d.mode=="review_only"&&d.revision.isNotBlank())
  require(d.fields.map{it.id}==listOf("administration","food","missed","interactions","adverse","urgent","storage","followup"))
  require(d.fields.all{it.title.isNotBlank()})
  d
 }.getOrNull()
 private fun validText(s:String)=s.isNotBlank()&&s.length<=1000&&!s.contains('\r')&&!s.contains('\n')
 fun build(registry:CounselingReviewRegistry,d:CounselingReviewDraft,confirmed:Boolean):String?{
  if(!confirmed||!listOf(d.product,d.identity,d.label).all(::validText)||d.sections.keys.any{k->registry.fields.none{it.id==k}})return null
  var documented=0;var unknown=0;var notApplicable=0
  val lines=mutableListOf<String>()
  for(f in registry.fields){
   val s=d.sections[f.id]?:CounselingReviewSection()
   if(s.status=="unknown"){
    if(s.note.isNotBlank()||s.source.isNotBlank())return null
    unknown++;lines.add(f.title+": نامعلوم؛ نیازمند بررسی");continue
   }
   if(s.status !in listOf("documented","not_applicable")||!validText(s.note)||!validText(s.source))return null
   if(s.status=="documented")documented++ else notApplicable++
   val status=if(s.status=="documented")"رونویسی اولیه" else "عدم کاربرد گزارش‌شده؛ نیازمند تأیید"
   lines.add(f.title+" — "+status+": "+s.note.trim()+" | مرجع: "+s.source.trim())
  }
  return (listOf("MANO • پیش‌نویس مشاوره اختصاصی فرآورده؛ نه دستور درمان","نسخه قالب: "+registry.revision,"نام دقیق: "+d.product.trim(),"شناسه و شکل/غلظت بسته: "+d.identity.trim(),"مرجع برچسب: "+d.label.trim(),"مستند اولیه: $documented | نامعلوم: $unknown | عدم کاربرد گزارش‌شده: $notApplicable")+lines+listOf("تطبیق نسخه واقعی، شرایط کودک و بررسی مستقل هنوز لازم است.","NEEDS_CLINICAL_REVIEW — انتقال خودکار به کارت مراقبت و انتشار ممنوع","بدون اطلاعات بیمار؛ امضا یا تأیید رسمی ثبت نشده است.")).joinToString("\n")
 }
}
