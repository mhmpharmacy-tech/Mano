package com.example.domain.util

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

const val G6PD_UNKNOWN_FA = "طبقه‌بندی در این مجموعه یافت نشد؛ به معنی بی‌خطر بودن نیست."
@Serializable data class G6pdSource(val publisher:String,val edition:String,val doi:String,val url:String,val locator:String,val retrievedOn:String)
@Serializable data class G6pdEntry(val ingredient:String,val fa:String,val risk:String,val strength:String,val status:String)
@Serializable data class G6pdReviewData(val schemaVersion:Int,val revision:String,val mode:String,val source:G6pdSource,val entries:List<G6pdEntry>,val limitationsFa:List<String>,val reviewers:List<String>,val frozenEvidenceHash:String?)
object G6pdReview {
  fun load(raw:String?): G6pdReviewData? = runCatching {
    val d=Json.decodeFromString<G6pdReviewData>(requireNotNull(raw))
    require(d.schemaVersion==1 && d.mode=="REVIEW_ONLY" && d.revision.isNotBlank() && d.source.url=="https://pmc.ncbi.nlm.nih.gov/articles/PMC10281211/" && d.source.doi=="10.1002/cpt.2735")
    require(d.reviewers.isEmpty() && d.frozenEvidenceHash==null && d.limitationsFa.size>=5 && d.limitationsFa.all{it.isNotBlank()})
    require(d.entries.isNotEmpty() && d.entries.all{it.ingredient.isNotBlank() && it.fa.isNotBlank() && it.risk in setOf("HIGH","MEDIUM","LOW_TO_NO") && it.strength in setOf("STRONG","MODERATE","OPTIONAL") && it.status=="NEEDS_CLINICAL_REVIEW"})
    require(d.entries.map{it.ingredient}.toSet().size==d.entries.size && d.entries.map{it.fa}.toSet().size==d.entries.size)
    d
  }.getOrNull()
  private fun norm(q:String)=q.trim().lowercase(java.util.Locale.ROOT).replace('ي','ی').replace('ى','ی').replace('ك','ک').replace(Regex("[\\s\u200c]+")," ")
  fun find(data:G6pdReviewData?,query:String):G6pdEntry? {
    val q=norm(query)
    if(q.isBlank()) return null
    return data?.entries?.firstOrNull{norm(it.ingredient)==q || norm(it.fa)==q}
  }
}
