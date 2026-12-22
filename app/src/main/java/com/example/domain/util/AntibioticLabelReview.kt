package com.example.domain.util

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable data class AntibioticLabelDrug(val id:String,val title:String,val ingredients:List<String>,val sources:List<String>)
@Serializable data class AntibioticLabelField(val id:String,val label:String)
@Serializable data class AntibioticLabelRegistry(val schemaVersion:Int,val mode:String,val revision:String,val drugs:List<AntibioticLabelDrug>,val fields:List<AntibioticLabelField>)
object AntibioticLabelReview {
 fun read(raw:String?):AntibioticLabelRegistry?=runCatching {
  val d=Json.decodeFromString<AntibioticLabelRegistry>(requireNotNull(raw))
  require(d.schemaVersion==1&&d.mode=="review_only"&&d.revision.isNotBlank())
  require(d.drugs.size==4&&d.drugs.map{it.id}.toSet()==setOf("susp_amoxicillin","susp_co_amoxiclav","susp_azithromycin","susp_cefixime"))
  require(d.drugs.all{it.title.isNotBlank()&&it.ingredients.size==(if(it.id=="susp_co_amoxiclav")2 else 1)&&it.ingredients.all{n->n.isNotBlank()}&&it.sources.isNotEmpty()&&it.sources.all{url->url.startsWith("https://")}})
  require(d.fields.map{it.id}==listOf("product","labelRef","strength1","strength2","basisMl","waterMl","finalMl","preparation","storage","discard","counseling"))
  require(d.fields.all{it.label.isNotBlank()})
  d
 }.getOrNull()
 fun positive(raw:String):Double?{
  val s=raw.map{ch->when(ch){in '۰'..'۹'->('0'.code+ch.code-'۰'.code).toChar();in '٠'..'٩'->('0'.code+ch.code-'٠'.code).toChar();'٫'->'.';else->ch}}.joinToString("").trim()
  if(!Regex("""\d+(?:\.\d+)?""").matches(s))return null
  return s.toDoubleOrNull()?.takeIf{it.isFinite()&&it>0&&it<=9007199254740991.0}
 }
 fun draft(d:AntibioticLabelRegistry,id:String,values:Map<String,String>,confirmed:Boolean):String?{
  val drug=d.drugs.find{it.id==id}?:return null
  if(!confirmed)return null
  val fields=d.fields.filter{it.id!="strength2"||drug.ingredients.size==2}
  if(fields.any{it.id!="waterMl"&&(values[it.id].isNullOrBlank()||(values[it.id]?.length?:0)>1000)})return null
  if(drug.ingredients.size==1&&!values["strength2"].isNullOrBlank())return null
  val numeric=listOf("strength1","basisMl","finalMl")+(if(drug.ingredients.size==2)listOf("strength2") else emptyList())
  if(numeric.any{positive(values[it].orEmpty())==null})return null
  if(!values["waterMl"].isNullOrBlank()&&positive(values["waterMl"].orEmpty())==null)return null
  return (listOf("MANO • پیش‌نویس رونویسی برچسب آنتی‌بیوتیک؛ نه دستور مصرف یا آماده‌سازی","نسخه: ${d.revision} | ${drug.title} | ${drug.id}","مواد مؤثره مورد انتظار در این گروه: "+drug.ingredients.joinToString("، "))+
   fields.map{it.label+": "+values[it.id].orEmpty().trim().ifBlank{"نامعلوم؛ از حجم نهایی استنباط نشود"}}+
   listOf("منابع خارجی نمونه (نه برچسب ایران):")+drug.sources+
   listOf("نیازمند تطبیق مستقل بسته، ترکیبات، غلظت، حلال، پایداری و نسخه واقعی توسط داروساز.","NEEDS_CLINICAL_REVIEW — انتقال به کارت مراقبت و انتشار ممنوع","بدون اطلاعات بیمار؛ رونویسی خوداظهاری است و امضای رسمی ثبت نشده است.")).joinToString("\n")
 }
}
