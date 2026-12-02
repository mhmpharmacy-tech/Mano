package com.example.domain.util
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
const val COUGH_UNKNOWN_FA="ماده دقیق در رجیستر یافت نشد؛ ایمنی و مناسب‌بودن مصرف نامعلوم است."
@Serializable data class CoughSource(val id:String,val title:String,val url:String,val locator:String)
@Serializable data class CoughEntry(val ingredient:String,val fa:String,val group:String,val roleFa:String,val ageEvidenceFa:String,val warningFa:String,val sourceIds:List<String>,val status:String)
@Serializable data class CoughData(val schemaVersion:Int,val revision:String,val mode:String,val retrievedOn:String,val sources:List<CoughSource>,val entries:List<CoughEntry>,val reviewers:List<String>,val frozenEvidenceHash:String?,val limitationsFa:List<String>)
object CoughReview{
 private val expected=setOf("dextromethorphan","guaifenesin","codeine","hydrocodone","diphenhydramine","pseudoephedrine","ambroxol","bromhexine","hedera helix","pelargonium sidoides","honey")
 fun load(raw:String?):CoughData?=runCatching{
  val d=Json.decodeFromString<CoughData>(requireNotNull(raw))
  require(d.schemaVersion==1&&d.mode=="REVIEW_ONLY"&&d.revision.isNotBlank()&&d.reviewers.isEmpty()&&d.frozenEvidenceHash==null&&d.limitationsFa.size>=4&&d.limitationsFa.all{it.isNotBlank()})
  val ids=d.sources.map{it.id}.toSet()
  require(ids.size==d.sources.size&&d.sources.all{it.title.isNotBlank()&&it.locator.isNotBlank()&&it.url.startsWith("https://")})
  require(d.entries.size==expected.size&&d.entries.map{it.ingredient}.toSet()==expected&&d.entries.all{it.fa.isNotBlank()&&it.group in setOf("CHEMICAL","HERBAL","FOOD")&&it.status=="NEEDS_CLINICAL_REVIEW"&&listOf(it.roleFa,it.ageEvidenceFa,it.warningFa).all{s->s.isNotBlank()}&&it.sourceIds.isNotEmpty()&&it.sourceIds.all{id->id in ids}})
  d
 }.getOrNull()
 private fun norm(q:String)=q.trim().lowercase(java.util.Locale.ROOT).replace('ي','ی').replace('ى','ی').replace('ك','ک').replace(Regex("[\\s\u200c]+")," ")
 fun find(d:CoughData?,query:String):CoughEntry?{val q=norm(query);return if(q.isBlank())null else d?.entries?.firstOrNull{norm(it.ingredient)==q||norm(it.fa)==q}}
}
