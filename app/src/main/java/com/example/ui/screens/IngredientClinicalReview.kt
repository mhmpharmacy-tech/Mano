package com.example.ui.screens

import org.json.JSONObject

internal fun ingredientReviewFor(data:JSONObject?,p:JSONObject):JSONObject?{
 if(data==null||data.optInt("schemaVersion")!=1||data.optString("mode")!="ingredient_reference_review_only"||p.optString("group") !in setOf("medicine","cough","supplement")||p.opt("clinicalApproved")!=false||p.opt("labelVerified")!=false)return null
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
