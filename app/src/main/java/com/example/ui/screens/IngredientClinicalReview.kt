package com.example.ui.screens

import org.json.JSONObject

internal fun ingredientReviewFor(data:JSONObject?,p:JSONObject):JSONObject?{
 if(data==null||data.optInt("schemaVersion")!=1||data.optString("mode")!="ingredient_reference_review_only"||p.optString("group") !in setOf("medicine","cough","supplement")||p.opt("clinicalApproved")!=false||p.opt("labelVerified")!=false||p.optString("sourceStatus") !in setOf("manufacturer_reference","market_reference","retail_reference"))return null
 val identity=p.optJSONObject("reportedIdentity")?:return null
 if(listOf("active","form").any { (identity.opt(it) as? String).isNullOrBlank() }) return null
 val rows=data.optJSONArray("profiles")?:return null
 val matches=(0 until rows.length()).mapNotNull{rows.optJSONObject(it)}.filter{r->
  val keys=r.optJSONArray("productKeys")
  keys!=null&&(0 until keys.length()).any{keys.optString(it)==p.optString("key")}
 }
 val r=matches.singleOrNull()?:return null
 if(r.optString("status")!="NEEDS_CLINICAL_REVIEW"||r.opt("labelVerified")!=false||r.opt("clinicalApproved")!=false||!r.has("dose")||!r.isNull("dose")||r.optString("active")!=identity.optString("active"))return null
 val forms=r.optJSONArray("forms")?:return null
 if(!(0 until forms.length()).any{forms.optString(it)==identity.optString("form")})return null
 return r
}

/** Review-only citations; no link implies clinical approval. */
internal fun ingredientSourceLinks(source:String,sourceSection:String):List<String>{
 val candidates=listOf(source)+Regex("""https://[^\s<>"'،؛]+""").findAll(sourceSection).map{it.value}.toList()
 return candidates.mapNotNull{raw->
  var value=raw.trim().trimEnd('.',',',';')
  while(value.endsWith(")")&&value.count{it==')'}>value.count{it=='('})value=value.dropLast(1)
  val uri=runCatching{java.net.URI(value)}.getOrNull()
  if(uri?.scheme=="https"&&!uri.host.isNullOrBlank()&&uri.userInfo==null)value else null
 }.distinct()
}
