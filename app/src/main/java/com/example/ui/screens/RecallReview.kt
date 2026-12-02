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

internal fun checkHistoricalRecall(data: JSONObject?, productKey: String, raw: String): String {
 if(data==null || data.optInt("schemaVersion")!=1 || data.optString("mode")!="historical_review_only") return "unavailable"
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
