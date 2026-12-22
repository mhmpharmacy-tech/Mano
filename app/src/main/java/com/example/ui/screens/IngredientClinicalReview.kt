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

private fun isSafeHttpsUrl(raw:String):Boolean{
 if(!raw.startsWith("https://"))return false
 val uri=runCatching{java.net.URI(raw)}.getOrNull()?:return false
 return uri.scheme=="https"&&!uri.host.isNullOrBlank()&&uri.userInfo==null
}

internal fun validateInternationalDossierRegistry(data:JSONObject?):Boolean{
 if(data==null||data.optInt("schemaVersion")!=1||data.optString("mode")!="international_reference_dossier_review_only")return false
 val dossiers=data.optJSONArray("dossiers")?:return false
 if(dossiers.length()==0)return false
 val seenIds=mutableSetOf<String>()
 val seenKeys=mutableSetOf<String>()
 for(i in 0 until dossiers.length()){
  val d=dossiers.optJSONObject(i)?:return false
  if(d.opt("iranLabelVerified")!=false||d.opt("clinicalApproved")!=false||d.opt("doseCalculationEligible")!=false)return false
  val requiredStrings=listOf("id","classNameFa","scopeFa","ageRestrictionFa","administrationFa")
  if(requiredStrings.any{(d.opt(it) as? String).isNullOrBlank()})return false
  if(!seenIds.add(d.getString("id")))return false
  val keys=d.optJSONArray("productKeys")?:return false
  if(keys.length()==0)return false
  for(k in 0 until keys.length()){
   val key=(keys.opt(k) as? String)?:return false
   if(!Regex("^(base|family):[a-z0-9][a-z0-9-]*$").matches(key)||!seenKeys.add(key))return false
  }
  val warnings=d.optJSONArray("warningsFa")?:return false
  val interactions=d.optJSONArray("interactionsFa")?:return false
  val sources=d.optJSONArray("sources")?:return false
  if(warnings.length()<2||interactions.length()==0||sources.length()<2)return false
  if((0 until warnings.length()).any{(warnings.opt(it) as? String).isNullOrBlank()})return false
  if((0 until interactions.length()).any{(interactions.opt(it) as? String).isNullOrBlank()})return false
  for(s in 0 until sources.length()){
   val src=sources.optJSONObject(s)?:return false
   if((src.opt("authority") as? String).isNullOrBlank()||(src.opt("title") as? String).isNullOrBlank()||!isSafeHttpsUrl(src.optString("url")))return false
  }
 }
 return true
}

internal fun internationalDossierFor(data:JSONObject?,p:JSONObject):JSONObject?{
 if(p.optString("group") !in setOf("medicine","cough","supplement")||p.opt("clinicalApproved")!=false||p.opt("labelVerified")!=false)return null
 if(!validateInternationalDossierRegistry(data))return null
 val targetKey=p.optString("key")
 val dossiers=data!!.getJSONArray("dossiers")
 val matches=(0 until dossiers.length()).mapNotNull{dossiers.optJSONObject(it)}.filter{d->
  val keys=d.getJSONArray("productKeys")
  (0 until keys.length()).any{keys.optString(it)==targetKey}
 }
 return matches.singleOrNull()
}

