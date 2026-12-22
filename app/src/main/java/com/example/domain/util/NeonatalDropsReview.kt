package com.example.domain.util
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
@Serializable data class DropsSource(val id:String,val title:String,val url:String)
@Serializable data class DropsEntry(val id:String,val titleFa:String,val unitFa:String,val reviewFa:String,val sourceIds:List<String>,val status:String)
@Serializable data class DropsData(val schemaVersion:Int,val mode:String,val revision:String,val reviewers:List<String>,val sources:List<DropsSource>,val entries:List<DropsEntry>)
object NeonatalDropsReview {
 fun load(raw:String?):DropsData?=runCatching{
 val d=Json.decodeFromString<DropsData>(requireNotNull(raw))
 require(d.schemaVersion==1&&d.mode=="REVIEW_ONLY"&&d.revision.isNotBlank()&&d.reviewers.isEmpty())
 val ids=d.sources.map{it.id}.toSet()
 require(ids.size==d.sources.size&&d.sources.all{it.title.isNotBlank()&&it.url.startsWith("https://")})
 require(d.entries.size==5&&d.entries.map{it.id}.toSet()==setOf("d3","ad","iron","probiotic","simethicone")&&d.entries.all{it.status=="NEEDS_CLINICAL_REVIEW"&&listOf(it.titleFa,it.unitFa,it.reviewFa).all{s->s.isNotBlank()}&&it.sourceIds.isNotEmpty()&&it.sourceIds.all{id->id in ids}})
 d
 }.getOrNull()
 private fun number(raw:String):Double?{
 val s=raw.trim().map{ch->when(ch){in '۰'..'۹'->('0'.code+ch.code-'۰'.code).toChar();in '٠'..'٩'->('0'.code+ch.code-'٠'.code).toChar();'٫'->'.';else->ch}}.joinToString("")
 if(!Regex("""\d+(?:\.\d+)?""").matches(s))return null
 return s.toDoubleOrNull()?.takeIf{it.isFinite()&&it>0&&it<=9007199254740991.0}
 }
 fun theoreticalCount(product:String,device:String,source:String,confirmed:Boolean,volumeMl:String,dropsPerMl:String):Double?{
 if(!confirmed||listOf(product,device,source).any{it.isBlank()})return null
 val ml=number(volumeMl)?:return null
 val factor=number(dropsPerMl)?:return null
 return (ml*factor).takeIf{it.isFinite()&&it>0&&it<=9007199254740991.0}
 }
}
