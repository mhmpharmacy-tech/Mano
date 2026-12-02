package com.example.ui.screens

import org.json.JSONObject
import java.util.Locale

internal fun normalizeRecallLot(raw: String): String? {
 if (raw.length > 64) return null
 val s=raw.trim().map { ch -> when(ch) {
  in '۰'..'۹' -> ('0'.code+ch.code-'۰'.code).toChar()
  in '٠'..'٩' -> ('0'.code+ch.code-'٠'.code).toChar()
  else -> ch
 } }.joinToString("")
 return if (Regex("[A-Za-z0-9]{1,32}").matches(s)) s.uppercase(Locale.ROOT) else null
}

private fun recallDate(value:Any?):String? {
 val s=value as? String ?: return null
 if(!Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}").matches(s)) return null
 val format=java.text.SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).apply{isLenient=false;timeZone=java.util.TimeZone.getTimeZone("UTC")}
 return if(runCatching{format.format(format.parse(s)!!)==s}.getOrDefault(false)) s else null
}
private fun recallStrings(row:JSONObject,key:String):List<String>? {
 val a=row.optJSONArray(key) ?: return null
 return (0 until a.length()).map { a.opt(it) as? String ?: return null }
}
internal fun validateRecallRegistry(data:JSONObject?):Boolean {
 if(data==null || data.opt("schemaVersion")!=1 || data.opt("mode")!="historical_review_only") return false
 val checked=recallDate(data.opt("checkedDate")) ?: return false
 val rows=data.optJSONArray("notices") ?: return false
 if(rows.length()==0)return false
 val keys=mutableSetOf<String>()
 for(i in 0 until rows.length()){
  val n=rows.optJSONObject(i) ?: return false
  val key=n.opt("productKey") as? String ?: return false
  val noticeDate=recallDate(n.opt("noticeDate")) ?: return false
  if(!Regex("(base|family):[a-z0-9][a-z0-9-]*").matches(key)||!keys.add(key)||n.opt("market")!="IR"||noticeDate>checked)return false
  val primary=recallStrings(n,"confirmedInMultipleReports") ?: return false
  val additional=recallStrings(n,"additionalReported") ?: return false
  val lots=primary+additional
  if(primary.isEmpty()||lots.any{!Regex("[A-Z0-9]{1,32}").matches(it)}||lots.distinct().size!=lots.size)return false
  val sources=recallStrings(n,"sources") ?: return false
  if(sources.size<2||sources.distinct().size!=sources.size||sources.any{url->
   !runCatching{val u=java.net.URI(url);u.scheme.equals("https",ignoreCase=true)&&!u.host.isNullOrBlank()&&u.rawUserInfo==null}.getOrDefault(false)
  })return false
 }
 return true
}

internal fun checkHistoricalRecall(data: JSONObject?, productKey: String, raw: String): String {
 if(data==null || !validateRecallRegistry(data)) return "unavailable"
 val rows=data.optJSONArray("notices") ?: return "unavailable"
 val matches=(0 until rows.length()).mapNotNull{rows.optJSONObject(it)}.filter{it.optString("productKey")==productKey}
 if(matches.size!=1) return "unavailable"
 val lot=normalizeRecallLot(raw) ?: return "invalid"
 val n=matches.single()
 val primary=n.optJSONArray("confirmedInMultipleReports") ?: return "unavailable"
 val additional=n.optJSONArray("additionalReported") ?: return "unavailable"
 if((0 until primary.length()).any{primary.optString(it)==lot}) return "reported_match"
 if((0 until additional.length()).any{additional.optString(it)==lot}) return "additional_report"
 return "not_listed"
}
internal fun recallResultLabel(result:String)=when(result){
 "invalid" -> "شماره سری ساخت را دقیقاً مطابق بسته وارد کنید."
 "reported_match" -> "مطابق سری ساخت گزارش‌شده در فراخوان تاریخی؛ عرضه را متوقف و با ابلاغیه جاری تطبیق دهید."
 "additional_report" -> "در گزارش‌های دیگر فراخوان ذکر شده؛ عرضه را تا تطبیق اصل ابلاغیه متوقف کنید."
 "not_listed" -> "در فهرست تاریخی موجود یافت نشد؛ این نتیجه مجوز عرضه یا تأیید ایمنی نیست."
 else -> "داده فراخوان قابل بررسی نیست؛ وضعیت نامشخص است."
}
