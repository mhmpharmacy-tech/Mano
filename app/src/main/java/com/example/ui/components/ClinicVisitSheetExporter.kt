package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import java.util.Calendar

data class ClinicVisitSheetBundle(
  val generatedJalaliFa: String,
  val g6pdWarningFa: String?,
  val suspensionLinesFa: List<String>,
  val cabinetSummaryLinesFa: List<String>,
  val overlapWarningLinesFa: List<String>,
  val orsStatusLineFa: String?,
  val fullPlainTextFa: String,
  val printableHtmlFa: String,
)

object ClinicVisitSheetExporter {

  fun escapeHtml(raw: String): String {
    val sb = StringBuilder(raw.length + 16)
    for (ch in raw) {
      when (ch) {
        '&' -> sb.append("&amp;")
        '<' -> sb.append("&lt;")
        '>' -> sb.append("&gt;")
        '"' -> sb.append("&quot;")
        '\'' -> sb.append("&#39;")
        else -> sb.append(ch)
      }
    }
    return sb.toString()
  }

  fun build(
    summary: PharmacyClinicSummaryData,
    suspensions: List<TrackedSuspensionBottle>,
    cabinetItems: List<HomeCabinetItem>,
    latestOrs: StoredOrsDigest?,
    g6pdShieldEnabled: Boolean = false,
    nowMs: Long = System.currentTimeMillis(),
  ): ClinicVisitSheetBundle {
    val cal = Calendar.getInstance().apply { timeInMillis = nowMs }
    val generatedJalaliFa = SuspensionDiscardTrackerEngine.formatJalaliLongFa(
      SuspensionDiscardTrackerEngine.gregorianToJalali(
        cal.get(Calendar.YEAR),
        cal.get(Calendar.MONTH) + 1,
        cal.get(Calendar.DAY_OF_MONTH),
      ),
    )

    val suspensionLines = suspensions.map { bottle ->
      val ev = SuspensionDiscardTrackerEngine.evaluate(bottle, nowMs)
      "${ev.bottle.drugNameFa} — ${ev.statusBadgeFa} (آماده‌سازی: ${ev.mixedJalaliFa} · دورریزی: ${ev.discardJalaliFa})"
    }

    val cabinetAudit = HomeMedicineCabinetEngine.audit(cabinetItems, nowMs)
    val cabinetLines = cabinetAudit.evaluations.map { ev ->
      "${ev.item.productNameFa} — ${ev.statusBadgeFa} (انقضا: ${ev.expiryLabelFa})"
    }
    val overlapLines = cabinetAudit.overlaps.map { ov ->
      "${ov.titleFa}: ${ov.bodyFa}"
    }

    val orsLine = latestOrs?.let { "${it.headlineFa} (${it.badgeFa})" }
    val g6pdWarningFa = if (g6pdShieldEnabled) {
      "هشدار حیاتی فاویسم (کمبود آنزیم G6PD): کودک مبتلا به فاویسم است — پیش از تجویز هر دارو بررسی شود."
    } else {
      null
    }

    val extra = mutableListOf<String>()
    if (g6pdWarningFa != null) {
      extra.add("")
      extra.add("!!! $g6pdWarningFa")
    }
    if (suspensionLines.isNotEmpty()) {
      extra.add("")
      extra.add("سوسپانسیون‌های آماده ثبت‌شده:")
      suspensionLines.forEach { extra.add("• $it") }
    }
    if (cabinetLines.isNotEmpty()) {
      extra.add("")
      extra.add("اقلام ثبت‌شده در کمد داروی خانگی:")
      cabinetLines.forEach { extra.add("• $it") }
    }
    if (overlapLines.isNotEmpty()) {
      extra.add("")
      extra.add("هشدارهای هم‌پوشانی کمد خانگی:")
      overlapLines.forEach { extra.add("! $it") }
    }
    if (orsLine != null) {
      extra.add("")
      extra.add("ارزیابی کم‌آبی و ORS امروز: $orsLine")
    }

    val fullText = buildList {
      add("تاریخ تنظیم برگ خلاصه: $generatedJalaliFa")
      add(summary.plainTextFa)
      addAll(extra)
    }.joinToString("\n")

    fun renderList(rows: List<String>, emptyText: String): String {
      if (rows.isEmpty()) return "<p class=\"muted\">${escapeHtml(emptyText)}</p>"
      return "<ul>" + rows.joinToString("") { "<li>${escapeHtml(it)}</li>" } + "</ul>"
    }

    val g6pdHtml = g6pdWarningFa?.let {
      "<div class=\"alert danger\"><strong>هشدار حیاتی فاویسم (G6PD):</strong> ${escapeHtml(it)}</div>"
    }.orEmpty()

    val redFlagHtml = summary.redFlagNoticeFa?.let {
      "<div class=\"alert danger\"><strong>هشدار بالینی فعال:</strong> ${escapeHtml(it)}</div>"
    }.orEmpty()

    val overlapHtml = if (overlapLines.isNotEmpty()) {
      "<div class=\"alert warn\"><strong>هشدار هم‌پوشانی کمد خانگی:</strong>${renderList(overlapLines, "")}</div>"
    } else {
      ""
    }

    val orsHtml = orsLine?.let {
      "<section class=\"box\"><h2>وضعیت کم‌آبی و ORS امروز</h2><p>${escapeHtml(it)}</p></section>"
    }.orEmpty()

    val peakSuffix = summary.peakFeverLabelFa?.let { " (بیشینه: ${escapeHtml(it)})" }.orEmpty()

    val html = """
      <!doctype html>
      <html lang="fa" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <title>کارت خلاصه کودک مانوکید</title>
        <style>
          body { font-family: sans-serif; color: #162B2A; background: #ffffff; margin: 18px; line-height: 1.7; font-size: 13px; }
          header { border-bottom: 2px solid #17675B; padding-bottom: 8px; margin-bottom: 12px; }
          h1 { margin: 0; font-size: 17px; color: #17675B; }
          h2 { margin: 0 0 6px; font-size: 14px; color: #0F5148; }
          .meta { font-size: 11px; color: #546A68; }
          .box { border: 1px solid #D3E2DF; border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; }
          .alert { border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; }
          .alert.danger { border: 1px solid #D94E4E; background: #FFF2F2; color: #9E1F1F; }
          .alert.warn { border: 1px solid #D69E2E; background: #FFFBEA; color: #7C4D00; }
          ul { margin: 4px 0 0; padding-right: 18px; }
          .muted { color: #64748B; margin: 0; }
          footer { margin-top: 12px; border-top: 1px dashed #CBD5E1; padding-top: 8px; font-size: 11px; color: #64748B; }
        </style>
      </head>
      <body>
        <header>
          <h1>کارت خلاصه تحویل به پزشک و داروخانه — مانوکید</h1>
          <div class="meta">تاریخ تنظیم: ${escapeHtml(generatedJalaliFa)}</div>
        </header>
        $g6pdHtml
        $redFlagHtml
        $overlapHtml
        <section class="box">
          <h2>مشخصات کودک</h2>
          <p><strong>کودک و سن:</strong> ${escapeHtml(summary.childAliasFa)} · ${escapeHtml(summary.ageLabelFa)}</p>
          <p><strong>وزن ثبت‌شده:</strong> ${escapeHtml(summary.weightLabelFa)}</p>
          <p><strong>حساسیت دارویی:</strong> ${escapeHtml(summary.allergiesFa)}</p>
        </section>
        <section class="box">
          <h2>تب و تب‌برهای ۲۴ ساعت اخیر</h2>
          <p><strong>آخرین تب:</strong> ${escapeHtml(summary.latestFeverLabelFa)}$peakSuffix</p>
          ${renderList(summary.recentDosesSummaryFa, "در ۲۴ ساعت اخیر تب‌بری ثبت نشده است.")}
          ${if (summary.nextSafeDoseLinesFa.isNotEmpty()) renderList(summary.nextSafeDoseLinesFa, "") else ""}
        </section>
        <section class="box">
          <h2>سوسپانسیون‌های آماده و تاریخ دورریزی</h2>
          ${renderList(suspensionLines, "سوسپانسیون فعالی ثبت نشده است.")}
        </section>
        <section class="box">
          <h2>کمد داروی خانگی و داروهای فعلی</h2>
          <p><strong>داروهای ثبت‌شده در پروفایل:</strong> ${escapeHtml(summary.currentMedsFa)}</p>
          ${renderList(cabinetLines, "دارویی در کمد خانگی ثبت نشده است.")}
        </section>
        $orsHtml
        <footer>این برگه صرفاً خلاصه داده‌های ثبت‌شده توسط خانواده برای تسهیل بررسی توسط پزشک یا داروساز است و جایگزین معاینه یا نسخه پزشکی نیست.</footer>
      </body>
      </html>
    """.trimIndent()

    return ClinicVisitSheetBundle(
      generatedJalaliFa = generatedJalaliFa,
      g6pdWarningFa = g6pdWarningFa,
      suspensionLinesFa = suspensionLines,
      cabinetSummaryLinesFa = cabinetLines,
      overlapWarningLinesFa = overlapLines,
      orsStatusLineFa = orsLine,
      fullPlainTextFa = fullText,
      printableHtmlFa = html,
    )
  }

  fun shareText(context: Context, text: String): Boolean {
    return runCatching {
      val sendIntent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, "کارت خلاصه کودک مانوکید")
        putExtra(Intent.EXTRA_TEXT, text)
      }
      context.startActivity(Intent.createChooser(sendIntent, "ارسال خلاصه کودک برای پزشک یا داروساز"))
      true
    }.getOrDefault(false)
  }

  fun printHtmlAsPdf(context: Context, html: String, jobTitle: String = "MANO_Kid_Visit_Summary"): Boolean {
    return runCatching {
      val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return false
      val webView = WebView(context).apply {
        settings.javaScriptEnabled = false
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        webViewClient = object : WebViewClient() {
          override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean = true
          override fun onPageFinished(view: WebView?, url: String?) {
            val adapter = view?.createPrintDocumentAdapter(jobTitle) ?: return
            printManager.print(jobTitle, adapter, PrintAttributes.Builder().build())
          }
        }
      }
      webView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
      true
    }.getOrDefault(false)
  }
}
