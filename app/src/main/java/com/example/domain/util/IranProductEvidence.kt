package com.example.domain.util
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

val iranEvidenceStatus = mapOf("pending" to "بررسی نشده","manufacturer_reference" to "مرجع سازنده؛ اولیه","retail_reference" to "مرجع فروشگاهی؛ اولیه","conflict" to "تعارض اطلاعات")
@Serializable data class IranEvidenceProduct(val id:String,val nameFa:String,val categoryId:String,val status:String,val manufacturer:String?,val manufacturerSku:String?,val pack:String?,val ingredients:List<String>,val sources:List<String>,val photoStatus:String,val photoReference:String?,val note:String,val irc:String?,val gtin:String?,val clinicalApproval:String?,val photoRights:String,val stock:String)
@Serializable data class IranEvidenceLedger(val schemaVersion:Int,val revision:String,val mode:String,val retrievedOn:String,val products:List<IranEvidenceProduct>)
object IranProductEvidence {
 private fun link(s:String)=Regex("^https://[^\\s/]+.*$").matches(s)
 fun read(raw:String?):IranEvidenceLedger?=runCatching {
  val d=Json.decodeFromString<IranEvidenceLedger>(requireNotNull(raw))
  require(d.schemaVersion==1&&d.mode=="review_only"&&d.revision.isNotBlank()&&d.products.size==97)
  require(d.products.map{it.id}.toSet().size==d.products.size)
  require(d.products.all{p->
   p.id.isNotBlank()&&p.nameFa.isNotBlank()&&p.categoryId.isNotBlank()&&p.status in iranEvidenceStatus&&p.note.isNotBlank()&&
   listOf(p.manufacturer,p.manufacturerSku,p.pack).all{it==null||it.isNotBlank()}&&p.ingredients.all{it.isNotBlank()}&&p.sources.all(::link)&&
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
