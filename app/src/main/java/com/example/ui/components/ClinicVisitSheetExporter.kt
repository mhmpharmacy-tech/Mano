package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.print.PrintAttributes
import android.print.PrintManager
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import com.example.domain.util.DevelopmentalWindowSummary
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.ui.util.CachedVisitPdf
import com.example.ui.util.VisitDraftPdfHelper
import java.io.FileOutputStream
import java.util.Calendar
import java.util.Locale

data class ClinicVisitSheetOptions(
  val windowHours: Int = 24,
  val includeFeverAndDoses: Boolean = true,
  val includeSuspensionsAndCabinet: Boolean = true,
  val includeOrs: Boolean = true,
  val includeDevelopmentalChecklist: Boolean = true,
)

data class ClinicVisitSheetBundle(
  val generatedJalaliFa: String,
  val g6pdWarningFa: String?,
  val suspensionLinesFa: List<String>,
  val cabinetSummaryLinesFa: List<String>,
  val overlapWarningLinesFa: List<String>,
  val orsStatusLineFa: String?,
  val fullPlainTextFa: String,
  val printableHtmlFa: String,
  val windowHours: Int = 24,
  val developmentalSummaryLinesFa: List<String> = emptyList(),
  val feverCurveSvg: String = "",
  val filteredTempPoints: List<TimelineTempPoint> = emptyList(),
  val filteredDosePoints: List<TimelineDosePoint> = emptyList(),
  val regressionConcern: Boolean = false,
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

  fun buildFeverTrendSvg(
    points: List<TimelineTempPoint>,
    windowHours: Int = 24,
  ): String {
    if (points.isEmpty()) return ""
    val sorted = points.sortedBy { it.timestampMs }.takeLast(14)
    val width = 640f
    val height = 186f
    val padLeft = 46f
    val padRight = 24f
    val padTop = 22f
    val padBottom = 32f
    val plotW = width - padLeft - padRight
    val plotH = height - padTop - padBottom
    val minT = 35.5f
    val maxT = 41.5f

    fun yForTemp(temp: Float): Float {
      val clamped = temp.coerceIn(minT, maxT)
      val ratio = (clamped - minT) / (maxT - minT)
      return padTop + plotH - ratio * plotH
    }

    val minMs = sorted.first().timestampMs
    val maxMs = sorted.last().timestampMs
    val spanMs = (maxMs - minMs).coerceAtLeast(1L)

    data class PlotPt(val x: Float, val y: Float, val pt: TimelineTempPoint, val showLabel: Boolean)
    val coords = sorted.mapIndexed { idx, p ->
      val x =
        if (sorted.size == 1) padLeft + plotW / 2f
        else padLeft + ((p.timestampMs - minMs).toFloat() / spanMs.toFloat()) * plotW
      val show = sorted.size <= 7 || idx == 0 || idx == sorted.lastIndex || idx % 2 == 0
      PlotPt(x, yForTemp(p.tempCelsius), p, show)
    }

    val polylinePts = coords.joinToString(" ") {
      String.format(Locale.US, "%.1f,%.1f", it.x, it.y)
    }
    val y37 = yForTemp(37.0f)
    val y38 = yForTemp(38.0f)
    val y39 = yForTemp(39.0f)

    val dotsSvg = coords.joinToString("") { c ->
      val fill = when {
        c.pt.tempCelsius >= 39.0f -> "#C62828"
        c.pt.tempCelsius >= 38.0f -> "#D97706"
        else -> "#17675B"
      }
      val tempText = escapeHtml(FeverDoseTimelineEngine.formatTempC(c.pt.tempCelsius).replace(" °C", "°"))
      val timeText = escapeHtml(PersianNormalizer.toPersianDigits(c.pt.timeLabelFa))
      val xs = String.format(Locale.US, "%.1f", c.x)
      val ys = String.format(Locale.US, "%.1f", c.y)
      val labelY = String.format(Locale.US, "%.1f", (c.y - 8f).coerceAtLeast(13f))
      buildString {
        append("""<circle cx="$xs" cy="$ys" r="4.5" fill="$fill" stroke="#FFFFFF" stroke-width="1.5" />""")
        if (c.showLabel) {
          append("""<text x="$xs" y="$labelY" text-anchor="middle" font-size="10" font-weight="bold" fill="$fill">$tempText</text>""")
          append("""<text x="$xs" y="${(height - 10f).toInt()}" text-anchor="middle" font-size="9.5" fill="#546A68">$timeText</text>""")
        }
      }
    }

    val windowFa = PersianNormalizer.toPersianDigits(windowHours.toString())
    return """
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width.toInt()} ${height.toInt()}" width="100%" height="170" role="img" aria-label="نمودار روند تب $windowFa ساعت اخیر">
        <rect x="0" y="0" width="${width.toInt()}" height="${height.toInt()}" rx="10" fill="#F8FBFA" stroke="#D3E2DF" />
        <line x1="$padLeft" y1="${String.format(Locale.US, "%.1f", y37)}" x2="${width - padRight}" y2="${String.format(Locale.US, "%.1f", y37)}" stroke="#CBD5E1" stroke-dasharray="3 3" />
        <text x="6" y="${String.format(Locale.US, "%.1f", y37 + 3f)}" font-size="9.5" fill="#64748B">۳۷°</text>
        <line x1="$padLeft" y1="${String.format(Locale.US, "%.1f", y38)}" x2="${width - padRight}" y2="${String.format(Locale.US, "%.1f", y38)}" stroke="#D97706" stroke-dasharray="4 3" />
        <text x="6" y="${String.format(Locale.US, "%.1f", y38 + 3f)}" font-size="9.5" font-weight="bold" fill="#B45309">۳۸°</text>
        <line x1="$padLeft" y1="${String.format(Locale.US, "%.1f", y39)}" x2="${width - padRight}" y2="${String.format(Locale.US, "%.1f", y39)}" stroke="#D94E4E" stroke-dasharray="4 3" />
        <text x="6" y="${String.format(Locale.US, "%.1f", y39 + 3f)}" font-size="9.5" font-weight="bold" fill="#B91C1C">۳۹°</text>
        ${if (coords.size > 1) """<polyline fill="none" stroke="#17675B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="$polylinePts" />""" else ""}
        $dotsSvg
      </svg>
    """.trimIndent()
  }

  fun build(
    summary: PharmacyClinicSummaryData,
    suspensions: List<TrackedSuspensionBottle>,
    cabinetItems: List<HomeCabinetItem>,
    latestOrs: StoredOrsDigest?,
    g6pdShieldEnabled: Boolean = false,
    nowMs: Long = System.currentTimeMillis(),
    tempPoints: List<TimelineTempPoint> = emptyList(),
    dosePoints: List<TimelineDosePoint> = emptyList(),
    developmentalSummary: DevelopmentalWindowSummary? = null,
    options: ClinicVisitSheetOptions = ClinicVisitSheetOptions(),
  ): ClinicVisitSheetBundle {
    val windowHours = if (options.windowHours == 72) 72 else 24
    val windowFa = PersianNormalizer.toPersianDigits(windowHours.toString())

    val cal = Calendar.getInstance().apply { timeInMillis = nowMs }
    val generatedJalaliFa = SuspensionDiscardTrackerEngine.formatJalaliLongFa(
      SuspensionDiscardTrackerEngine.gregorianToJalali(
        cal.get(Calendar.YEAR),
        cal.get(Calendar.MONTH) + 1,
        cal.get(Calendar.DAY_OF_MONTH),
      ),
    )

    val cutoffMs = nowMs - windowHours * 3_600_000L
    val filteredTemps = tempPoints
      .filter { it.timestampMs in cutoffMs..(nowMs + 60_000L) }
      .sortedBy { it.timestampMs }
    val filteredDoses = dosePoints
      .filter { it.timestampMs in cutoffMs..(nowMs + 60_000L) }
      .sortedBy { it.timestampMs }

    val latestWindowTemp = filteredTemps.lastOrNull()
    val peakWindowTemp = filteredTemps.maxOfOrNull { it.tempCelsius }

    val feverHeadlineFa =
      if (tempPoints.isNotEmpty()) {
        if (latestWindowTemp != null) {
          "${FeverDoseTimelineEngine.formatTempC(latestWindowTemp.tempCelsius)} • ساعت ${PersianNormalizer.toPersianDigits(latestWindowTemp.timeLabelFa)} (${latestWindowTemp.siteFa})"
        } else {
          "تب در $windowFa ساعت اخیر ثبت نشده"
        }
      } else {
        summary.latestFeverLabelFa
      }

    val peakHeadlineFa =
      if (tempPoints.isNotEmpty()) peakWindowTemp?.let { FeverDoseTimelineEngine.formatTempC(it) }
      else summary.peakFeverLabelFa

    val doseRowsFa =
      if (dosePoints.isNotEmpty()) {
        filteredDoses.reversed().take(if (windowHours == 72) 10 else 4).map { d ->
          val caregiver = d.caregiverFa.trim().takeIf { it.isNotEmpty() }?.let { " • مراقب: $it" }.orEmpty()
          "${d.medicationNameFa} (${PersianNormalizer.toPersianDigits(d.volumeMlText)}) • ساعت ${PersianNormalizer.toPersianDigits(d.givenAtLabelFa)}$caregiver"
        }
      } else {
        summary.recentDosesSummaryFa
      }

    val feverCurveSvg =
      if (options.includeFeverAndDoses && filteredTemps.isNotEmpty()) {
        buildFeverTrendSvg(filteredTemps, windowHours)
      } else {
        ""
      }

    val suspensionLines =
      if (options.includeSuspensionsAndCabinet) {
        suspensions.map { bottle ->
          val ev = SuspensionDiscardTrackerEngine.evaluate(bottle, nowMs)
          "${ev.bottle.drugNameFa} — ${ev.statusBadgeFa} (آماده‌سازی: ${ev.mixedJalaliFa} · دورریزی: ${ev.discardJalaliFa})"
        }
      } else {
        emptyList()
      }

    val cabinetAudit =
      if (options.includeSuspensionsAndCabinet) HomeMedicineCabinetEngine.audit(cabinetItems, nowMs)
      else null
    val cabinetLines = cabinetAudit?.evaluations?.map { ev ->
      "${ev.item.productNameFa} — ${ev.statusBadgeFa} (انقضا: ${ev.expiryLabelFa})"
    }.orEmpty()
    val overlapLines = cabinetAudit?.overlaps?.map { ov ->
      "${ov.titleFa}: ${ov.bodyFa}"
    }.orEmpty()

    val orsLine =
      if (options.includeOrs) latestOrs?.let { "${it.headlineFa} (${it.badgeFa})" }
      else null

    val devLines =
      if (options.includeDevelopmentalChecklist && developmentalSummary != null) {
        developmentalSummary.summaryLinesFa
      } else {
        emptyList()
      }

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
    if (options.includeFeverAndDoses && windowHours == 72 && tempPoints.isNotEmpty()) {
      extra.add("")
      extra.add("گزارش ۷۲ ساعته تب و تب‌برها:")
      extra.add("• آخرین دما: $feverHeadlineFa${peakHeadlineFa?.let { " (بیشینه: $it)" }.orEmpty()}")
      doseRowsFa.forEach { extra.add("• $it") }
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
    if (devLines.isNotEmpty()) {
      extra.add("")
      extra.add("چک‌لیست تکامل سنی پیش از ویزیت (غیرتشخیصی):")
      devLines.forEach { extra.add("• $it") }
    }

    val baseSummaryText =
      if (options.includeFeverAndDoses) summary.plainTextFa
      else listOf(
        "کارت خلاصه تحویل به داروخانه و مطب — مانو کید",
        "کودک: ${summary.childAliasFa} • سن: ${summary.ageLabelFa} • وزن: ${summary.weightLabelFa}",
        "حساسیت دارویی: ${summary.allergiesFa}",
        "سابقه بیماری‌های قبلی: ${summary.pastMedicalHistoryFa}",
        "داروهای مصرفی فعلی: ${summary.currentMedsFa}",
      ).joinToString("\n")

    val fullText = buildList {
      add("تاریخ تنظیم برگ خلاصه: $generatedJalaliFa (بازه گزارش: $windowFa ساعته)")
      add(baseSummaryText)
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

    val regressionFlag = options.includeDevelopmentalChecklist && developmentalSummary?.regressionConcern == true
    val regressionHtml =
      if (regressionFlag) {
        "<div class=\"alert warn\"><strong>نگرانی از افت مهارت تکاملی (پیشنهاد مرور در ویزیت):</strong> والد افت یا از دست رفتن مهارتی که کودک قبلاً داشته را علامت‌گذاری کرده است.</div>"
      } else {
        ""
      }

    val overlapHtml = if (overlapLines.isNotEmpty()) {
      "<div class=\"alert warn\"><strong>هشدار هم‌پوشانی کمد خانگی:</strong>${renderList(overlapLines, "")}</div>"
    } else {
      ""
    }

    val peakSuffix = peakHeadlineFa?.let { " (بیشینه: ${escapeHtml(it)})" }.orEmpty()
    val feverHtml =
      if (options.includeFeverAndDoses) {
        """
        <section class="box">
          <h2>تب و تب‌برهای $windowFa ساعت اخیر</h2>
          <p><strong>آخرین تب:</strong> ${escapeHtml(feverHeadlineFa)}$peakSuffix</p>
          ${if (feverCurveSvg.isNotEmpty()) "<div style=\"margin:8px 0;\">$feverCurveSvg</div>" else ""}
          ${renderList(doseRowsFa, "در $windowFa ساعت اخیر تب‌بری ثبت نشده است.")}
          ${if (summary.nextSafeDoseLinesFa.isNotEmpty()) renderList(summary.nextSafeDoseLinesFa, "") else ""}
        </section>
        """.trimIndent()
      } else {
        ""
      }

    val suspCabinetHtml =
      if (options.includeSuspensionsAndCabinet) {
        """
        <section class="box">
          <h2>سوسپانسیون‌های آماده و تاریخ دورریزی</h2>
          ${renderList(suspensionLines, "سوسپانسیون فعالی ثبت نشده است.")}
        </section>
        <section class="box">
          <h2>کمد داروی خانگی و داروهای فعلی</h2>
          <p><strong>داروهای ثبت‌شده در پروفایل:</strong> ${escapeHtml(summary.currentMedsFa)}</p>
          ${renderList(cabinetLines, "دارویی در کمد خانگی ثبت نشده است.")}
        </section>
        """.trimIndent()
      } else {
        ""
      }

    val orsHtml = orsLine?.let {
      "<section class=\"box\"><h2>وضعیت کم‌آبی و ORS امروز</h2><p>${escapeHtml(it)}</p></section>"
    }.orEmpty()

    val devHtml =
      if (devLines.isNotEmpty()) {
        "<section class=\"box\"><h2>چک‌لیست تکامل سنی پیش از ویزیت (مشاهده والدین)</h2>${renderList(devLines, "")}</section>"
      } else {
        ""
      }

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
          <div class="meta">تاریخ تنظیم: ${escapeHtml(generatedJalaliFa)} · بازه $windowFa ساعته</div>
        </header>
        $g6pdHtml
        $redFlagHtml
        $regressionHtml
        $overlapHtml
        <section class="box">
          <h2>مشخصات کودک</h2>
          <p><strong>کودک و سن:</strong> ${escapeHtml(summary.childAliasFa)} · ${escapeHtml(summary.ageLabelFa)}</p>
          <p><strong>وزن ثبت‌شده:</strong> ${escapeHtml(summary.weightLabelFa)}</p>
          <p><strong>حساسیت دارویی:</strong> ${escapeHtml(summary.allergiesFa)}</p>
          <p><strong>سابقه بیماری‌های قبلی:</strong> ${escapeHtml(summary.pastMedicalHistoryFa)}</p>
        </section>
        $feverHtml
        $suspCabinetHtml
        $orsHtml
        $devHtml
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
      windowHours = windowHours,
      developmentalSummaryLinesFa = devLines,
      feverCurveSvg = feverCurveSvg,
      filteredTempPoints = filteredTemps,
      filteredDosePoints = filteredDoses,
      regressionConcern = regressionFlag,
    )
  }

  private fun drawFeverChartOnCanvas(
    canvas: Canvas,
    points: List<TimelineTempPoint>,
    left: Float,
    top: Float,
    width: Float,
    height: Float,
  ): Float {
    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = android.graphics.Color.rgb(246, 250, 249)
      style = Paint.Style.FILL
    }
    val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = android.graphics.Color.rgb(211, 226, 223)
      style = Paint.Style.STROKE
      strokeWidth = 1.2f
    }
    val rect = RectF(left, top, left + width, top + height)
    canvas.drawRoundRect(rect, 10f, 10f, bgPaint)
    canvas.drawRoundRect(rect, 10f, 10f, borderPaint)

    val padL = left + 36f
    val padR = left + width - 16f
    val padT = top + 20f
    val padB = top + height - 24f
    val plotW = (padR - padL).coerceAtLeast(40f)
    val plotH = (padB - padT).coerceAtLeast(40f)

    fun yForTemp(temp: Float): Float {
      val c = temp.coerceIn(35.5f, 41.5f)
      val ratio = (c - 35.5f) / 6.0f
      return padB - ratio * plotH
    }

    val dashPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = 1f
      pathEffect = DashPathEffect(floatArrayOf(5f, 4f), 0f)
    }
    val axisText = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = 9.5f
    }

    listOf(
      Triple(37.0f, android.graphics.Color.rgb(148, 163, 184), "۳۷°"),
      Triple(38.0f, android.graphics.Color.rgb(217, 119, 6), "۳۸°"),
      Triple(39.0f, android.graphics.Color.rgb(217, 78, 78), "۳۹°"),
    ).forEach { (temp, colorInt, label) ->
      val y = yForTemp(temp)
      dashPaint.color = colorInt
      axisText.color = colorInt
      canvas.drawLine(padL, y, padR, y, dashPaint)
      canvas.drawText(label, left + 8f, y + 3f, axisText)
    }

    val sorted = points.sortedBy { it.timestampMs }.takeLast(14)
    val minMs = sorted.first().timestampMs
    val maxMs = sorted.last().timestampMs
    val spanMs = (maxMs - minMs).coerceAtLeast(1L)

    val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = android.graphics.Color.rgb(23, 103, 91)
      style = Paint.Style.STROKE
      strokeWidth = 2.4f
      strokeJoin = Paint.Join.ROUND
      strokeCap = Paint.Cap.ROUND
    }
    val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val valPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = 9f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      textAlign = Paint.Align.CENTER
    }
    val timePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = 8.5f
      color = android.graphics.Color.rgb(84, 106, 104)
      textAlign = Paint.Align.CENTER
    }

    val path = Path()
    val coords = sorted.mapIndexed { idx, p ->
      val x =
        if (sorted.size == 1) padL + plotW / 2f
        else padL + ((p.timestampMs - minMs).toFloat() / spanMs.toFloat()) * plotW
      val y = yForTemp(p.tempCelsius)
      if (idx == 0) path.moveTo(x, y) else path.lineTo(x, y)
      Triple(x, y, p)
    }
    if (coords.size > 1) canvas.drawPath(path, linePaint)

    coords.forEachIndexed { idx, (x, y, pt) ->
      val ptColor = when {
        pt.tempCelsius >= 39.0f -> android.graphics.Color.rgb(198, 40, 40)
        pt.tempCelsius >= 38.0f -> android.graphics.Color.rgb(217, 119, 6)
        else -> android.graphics.Color.rgb(23, 103, 91)
      }
      dotPaint.color = ptColor
      canvas.drawCircle(x, y, 4f, dotPaint)
      val show = coords.size <= 7 || idx == 0 || idx == coords.lastIndex || idx % 2 == 0
      if (show) {
        valPaint.color = ptColor
        val label = FeverDoseTimelineEngine.formatTempC(pt.tempCelsius).replace(" °C", "°")
        canvas.drawText(label, x, (y - 7f).coerceAtLeast(top + 12f), valPaint)
        canvas.drawText(PersianNormalizer.toPersianDigits(pt.timeLabelFa), x, top + height - 7f, timePaint)
      }
    }

    return top + height + 14f
  }

  fun exportNativePdfFile(
    context: Context,
    bundle: ClinicVisitSheetBundle,
    summary: PharmacyClinicSummaryData,
    targetFactory: () -> VisitDraftPdfHelper.PdfRenderTarget = { VisitDraftPdfHelper.AndroidPdfRenderTarget() },
  ): Result<CachedVisitPdf> = runCatching {
    require(bundle.fullPlainTextFa.isNotBlank()) { "Empty clinic report cannot be exported as PDF" }
    val doc = targetFactory()
    val pageWidth = 595
    val pageHeight = 842
    val margin = 40
    val usableWidth = pageWidth - margin * 2

    val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = android.graphics.Color.rgb(16, 76, 58)
      textSize = 16.5f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val metaPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = android.graphics.Color.rgb(84, 106, 104)
      textSize = 11f
    }
    val bodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = android.graphics.Color.rgb(22, 43, 42)
      textSize = 12f
    }

    val contentText = buildString {
      appendLine("کودک: ${summary.childAliasFa} · سن: ${summary.ageLabelFa} · وزن: ${summary.weightLabelFa}")
      appendLine("حساسیت دارویی: ${summary.allergiesFa}")
      appendLine("سابقه بیماری‌های قبلی: ${summary.pastMedicalHistoryFa}")
      appendLine("داروهای فعلی: ${summary.currentMedsFa}")
      appendLine()
      appendLine(bundle.fullPlainTextFa)
    }

    val layout =
      StaticLayout.Builder.obtain(contentText, 0, contentText.length, bodyPaint, usableWidth)
        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
        .setLineSpacing(3.5f, 1.22f)
        .build()

    var lineIdx = 0
    var pageNumber = 0
    try {
      while (lineIdx < layout.lineCount) {
        pageNumber += 1
        val canvas = doc.startPage(pageWidth, pageHeight, pageNumber)
        var y = margin.toFloat()
        if (pageNumber == 1) {
          canvas.drawText("گزارش رسمی ویزیت پزشک و داروخانه — مانو کید", margin.toFloat(), y + 15f, titlePaint)
          y += 24f
          val windowLabel = PersianNormalizer.toPersianDigits(bundle.windowHours.toString())
          canvas.drawText("تاریخ: ${bundle.generatedJalaliFa} • بازه گزارش: $windowLabel ساعته", margin.toFloat(), y + 10f, metaPaint)
          y += 22f
          if (bundle.filteredTempPoints.isNotEmpty()) {
            y = drawFeverChartOnCanvas(
              canvas = canvas,
              points = bundle.filteredTempPoints,
              left = margin.toFloat(),
              top = y,
              width = usableWidth.toFloat(),
              height = 148f,
            )
          }
        }
        val maxY = pageHeight - margin
        while (lineIdx < layout.lineCount) {
          val lineTop = layout.getLineTop(lineIdx)
          val lineBottom = layout.getLineBottom(lineIdx)
          val lineHeight = (lineBottom - lineTop).toFloat()
          if (y + lineHeight > maxY) break
          val start = layout.getLineStart(lineIdx)
          val end = layout.getLineEnd(lineIdx)
          val textLine = contentText.substring(start, end).trimEnd('\n', '\r')
          canvas.drawText(textLine, margin.toFloat(), y + bodyPaint.textSize, bodyPaint)
          y += lineHeight
          lineIdx += 1
        }
        doc.finishPage()
      }

      val outFile = VisitDraftPdfHelper.resolvePdfOutputFile(
        context = context,
        requestedName = "mano_clinic_visit_report_${System.currentTimeMillis()}.pdf",
      )
      FileOutputStream(outFile).use { doc.writeTo(it) }
      CachedVisitPdf(
        file = outFile,
        fileName = outFile.name,
        pageCount = pageNumber.coerceAtLeast(1),
        sizeBytes = outFile.length(),
      )
    } finally {
      doc.close()
    }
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
