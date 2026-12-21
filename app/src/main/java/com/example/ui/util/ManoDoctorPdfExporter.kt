package com.example.ui.util

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color as AndroidColor
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.text.Layout
import android.text.StaticLayout
import android.text.TextDirectionHeuristics
import android.text.TextPaint
import androidx.core.content.res.ResourcesCompat
import com.example.R
import com.example.domain.model.AgeBand
import com.example.domain.model.CareCardDto
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.MilestoneItem
import com.example.domain.util.FeverDoseCalculatorEngine
import com.example.domain.util.ManoDomainLinks
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.VaccinationScheduleEngine
import java.io.FileOutputStream
import java.text.DateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.abs

/**
 * Standard A4 RTL Persian PDF exporter for doctor-ready Pediatric Care Cards and Growth Tables.
 * Uses Android's built-in PdfDocument, StaticLayout (TextDirectionHeuristics.RTL), PrintManager,
 * and the existing FileProvider configuration (zero extra permissions or dependencies).
 */
object ManoDoctorPdfExporter {
  private const val PAGE_WIDTH_PT = 595
  private const val PAGE_HEIGHT_PT = 842
  private const val MARGIN_PT = 36f
  private const val CONTENT_WIDTH_PT = PAGE_WIDTH_PT - 72f
  private const val FOOTER_RESERVE_PT = 40f

  private val COLOR_PRIMARY = AndroidColor.rgb(15, 92, 88) // DeepTeal #0F5C58
  private val COLOR_PRIMARY_LIGHT = AndroidColor.rgb(234, 244, 242)
  private val COLOR_PRIMARY_BORDER = AndroidColor.rgb(193, 222, 217)
  private val COLOR_INK = AndroidColor.rgb(18, 43, 42)
  private val COLOR_MUTED = AndroidColor.rgb(71, 98, 96)
  private val COLOR_BORDER = AndroidColor.rgb(213, 226, 223)
  private val COLOR_ZEBRA = AndroidColor.rgb(246, 250, 249)
  private val COLOR_DANGER = AndroidColor.rgb(176, 42, 42)
  private val COLOR_DANGER_BG = AndroidColor.rgb(254, 242, 242)
  private val COLOR_DANGER_BORDER = AndroidColor.rgb(241, 189, 189)
  private val COLOR_CAUTION_BG = AndroidColor.rgb(255, 248, 238)
  private val COLOR_CAUTION_BORDER = AndroidColor.rgb(230, 201, 168)
  private val COLOR_CAUTION_INK = AndroidColor.rgb(122, 68, 18)
  private val COLOR_HEIGHT_LINE = AndroidColor.rgb(91, 69, 139) // Mano plum #5B458B

  private const val CARE_CARD_DISCLAIMER_FA =
    "مانو کید (MANO Kid) ابزار سازمان‌دهی اطلاعات خانواده و کمک به بازبینی پزشک و داروساز است. تصمیم نهایی درمان، دوز و قطع دارو فقط بر عهده پزشک معالج یا داروساز است."

  private const val GROWTH_DISCLAIMER_FA =
    "این گزارش صرفاً خلاصه اندازه‌گیری‌های ثبت‌شده توسط خانواده است و هیچ‌گونه تشخیص پزشکی یا ارزیابی رسمی صدک/Z-Score بالینی محسوب نمی‌شود. تفسیر نهایی رشد بر عهده پزشک اطفال است."

  private data class RtlFonts(
    val regular: Typeface,
    val bold: Typeface,
  )

  private fun loadFonts(context: Context): RtlFonts {
    val regular =
      runCatching { ResourcesCompat.getFont(context, R.font.vazirmatn) }.getOrNull()
        ?: Typeface.DEFAULT
    val bold =
      runCatching { ResourcesCompat.getFont(context, R.font.vazirmatn_bold) }.getOrNull()
        ?: Typeface.create(regular, Typeface.BOLD)
    return RtlFonts(regular = regular, bold = bold)
  }

  private fun rtlLayout(
    text: String,
    paint: TextPaint,
    widthPx: Int,
    alignment: Layout.Alignment = Layout.Alignment.ALIGN_NORMAL,
    lineSpacingAdd: Float = 2.5f,
  ): StaticLayout =
    StaticLayout.Builder.obtain(text, 0, text.length, paint, widthPx.coerceAtLeast(24))
      .setAlignment(alignment)
      .setTextDirection(TextDirectionHeuristics.RTL)
      .setLineSpacing(lineSpacingAdd, 1.0f)
      .setIncludePad(false)
      .build()

  private fun drawLayout(canvas: Canvas, layout: StaticLayout, x: Float, y: Float) {
    canvas.save()
    canvas.translate(x, y)
    layout.draw(canvas)
    canvas.restore()
  }

  private fun currentDateTimeFa(epochMs: Long = System.currentTimeMillis()): String {
    val dateFa = VaccinationScheduleEngine.formatPersianDate(epochMs)
    val timeText =
      runCatching {
        DateFormat.getTimeInstance(DateFormat.SHORT, Locale.forLanguageTag("fa-IR")).format(Date(epochMs))
      }.getOrDefault("")
    return if (timeText.isNotBlank()) "$dateFa • ${PersianNormalizer.toPersianDigits(timeText)}" else dateFa
  }

  private fun formatDecimalFa(value: Double): String =
    FeverDoseCalculatorEngine.formatPersianDecimal(value.toFloat())

  private fun formatSignedDeltaFa(delta: Double, unitFa: String): String {
    val sign = if (delta > 0.0) "+" else if (delta < 0.0) "−" else ""
    val mag = formatDecimalFa(abs(delta))
    return if (delta == 0.0) "بدون تغییر" else "$sign$mag $unitFa"
  }

  private class PagedRtlPdfBuilder(
    private val context: Context,
    private val doc: VisitDraftPdfHelper.PdfRenderTarget,
    private val footerLeftLabelFa: String,
  ) {
    val fonts = loadFonts(context)
    var pageNumber = 0
      private set
    var canvas: Canvas = startNewPageInternal()
      private set
    var cursorY: Float = MARGIN_PT

    val titlePaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = AndroidColor.WHITE
        textSize = 14.5f
        typeface = fonts.bold
      }
    val subtitlePaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = AndroidColor.WHITE
        alpha = 235
        textSize = 9.0f
        typeface = fonts.regular
      }
    val sectionTitlePaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_PRIMARY
        textSize = 11.0f
        typeface = fonts.bold
      }
    val bodyPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_INK
        textSize = 9.5f
        typeface = fonts.regular
      }
    val bodyBoldPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_INK
        textSize = 9.5f
        typeface = fonts.bold
      }
    val mutedPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_MUTED
        textSize = 8.2f
        typeface = fonts.regular
      }
    val tableHeaderPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = AndroidColor.WHITE
        textSize = 8.8f
        typeface = fonts.bold
      }
    val tableCellPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_INK
        textSize = 8.6f
        typeface = fonts.regular
      }
    val tableCellBoldPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_INK
        textSize = 8.6f
        typeface = fonts.bold
      }
    val footerPaint =
      TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = COLOR_MUTED
        textSize = 7.8f
        typeface = fonts.regular
      }

    private val strokePaint =
      Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 0.8f
        color = COLOR_BORDER
      }
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }

    private fun startNewPageInternal(): Canvas {
      pageNumber += 1
      val c = doc.startPage(PAGE_WIDTH_PT, PAGE_HEIGHT_PT, pageNumber)
      // White A4 background ensures consistent printing across PDF viewers
      c.drawColor(AndroidColor.WHITE)
      return c
    }

    private fun drawFooterOnCurrentPage() {
      val lineY = PAGE_HEIGHT_PT - MARGIN_PT - 6f
      strokePaint.color = COLOR_BORDER
      strokePaint.strokeWidth = 0.7f
      canvas.drawLine(MARGIN_PT, lineY, PAGE_WIDTH_PT - MARGIN_PT, lineY, strokePaint)

      val pageLabel = "صفحه ${PersianNormalizer.toPersianDigits(pageNumber.toString())}"
      val rightLayout = rtlLayout(footerLeftLabelFa, footerPaint, (CONTENT_WIDTH_PT * 0.72f).toInt())
      val leftLayout = rtlLayout(pageLabel, footerPaint, (CONTENT_WIDTH_PT * 0.25f).toInt(), Layout.Alignment.ALIGN_OPPOSITE)
      drawLayout(canvas, rightLayout, PAGE_WIDTH_PT - MARGIN_PT - (CONTENT_WIDTH_PT * 0.72f), lineY + 6f)
      drawLayout(canvas, leftLayout, MARGIN_PT, lineY + 6f)
    }

    fun ensureSpace(neededHeight: Float, onNewPage: (() -> Unit)? = null) {
      if (cursorY + neededHeight > PAGE_HEIGHT_PT - MARGIN_PT - FOOTER_RESERVE_PT) {
        drawFooterOnCurrentPage()
        doc.finishPage()
        canvas = startNewPageInternal()
        cursorY = MARGIN_PT
        // Compact running header on continuation pages
        val runningLayout = rtlLayout("مانو کید — ادامه گزارش", mutedPaint, CONTENT_WIDTH_PT.toInt())
        drawLayout(canvas, runningLayout, MARGIN_PT, cursorY)
        cursorY += runningLayout.height + 6f
        strokePaint.color = COLOR_PRIMARY_BORDER
        strokePaint.strokeWidth = 0.8f
        canvas.drawLine(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY, strokePaint)
        cursorY += 10f
        onNewPage?.invoke()
      }
    }

    fun drawHeaderBanner(titleFa: String, subtitleFa: String, badgeFa: String) {
      val innerW = (CONTENT_WIDTH_PT - 28f).toInt()
      val titleLayout = rtlLayout(titleFa, titlePaint, innerW)
      val subLayout = rtlLayout(subtitleFa, subtitlePaint, innerW)
      val badgeText = badgeFa.trim()
      val badgeH = if (badgeText.isNotEmpty()) 18f else 0f
      val bannerH = titleLayout.height + subLayout.height + badgeH + (if (badgeText.isNotEmpty()) 30f else 22f)

      fillPaint.color = COLOR_PRIMARY
      val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + bannerH)
      canvas.drawRoundRect(rect, 10f, 10f, fillPaint)

      // Subtle right-edge accent stripe
      fillPaint.color = AndroidColor.rgb(92, 198, 189)
      canvas.drawRoundRect(
        RectF(PAGE_WIDTH_PT - MARGIN_PT - 5f, cursorY + 4f, PAGE_WIDTH_PT - MARGIN_PT - 1f, cursorY + bannerH - 4f),
        2f,
        2f,
        fillPaint,
      )

      var y = cursorY + 11f
      drawLayout(canvas, titleLayout, MARGIN_PT + 12f, y)
      y += titleLayout.height + 4f
      drawLayout(canvas, subLayout, MARGIN_PT + 12f, y)
      y += subLayout.height + 6f

      if (badgeText.isNotEmpty()) {
        val badgePaint =
          TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_PRIMARY
            textSize = 8.4f
            typeface = fonts.bold
          }
        val measured = (badgePaint.measureText(badgeText) + 18f).coerceAtMost(CONTENT_WIDTH_PT - 40f)
        val badgeRight = PAGE_WIDTH_PT - MARGIN_PT - 14f
        val badgeRect = RectF(badgeRight - measured, y, badgeRight, y + 17f)
        fillPaint.color = COLOR_PRIMARY_LIGHT
        canvas.drawRoundRect(badgeRect, 8.5f, 8.5f, fillPaint)
        val badgeLayout = rtlLayout(badgeText, badgePaint, (measured - 10f).toInt(), Layout.Alignment.ALIGN_CENTER)
        drawLayout(canvas, badgeLayout, badgeRect.left + 5f, badgeRect.top + 3.5f)
      }

      cursorY += bannerH + 12f
    }

    fun drawKeyValueGrid(pairs: List<Pair<String, String>>) {
      val clean = pairs.filter { it.first.isNotBlank() && it.second.isNotBlank() }
      if (clean.isEmpty()) return
      val colGap = 14f
      val cellPadX = 10f
      val colW = (CONTENT_WIDTH_PT - colGap - cellPadX * 2f) / 2f
      val rowChunked = clean.chunked(2)

      val rowHeights =
        rowChunked.map { chunk ->
          chunk.maxOf { (k, v) ->
            val kL = rtlLayout(k, mutedPaint, colW.toInt())
            val vL = rtlLayout(v, bodyBoldPaint, colW.toInt())
            kL.height + vL.height + 4f
          }
        }
      val totalH = rowHeights.sum() + (rowChunked.size - 1) * 8f + 18f
      ensureSpace(totalH + 6f)

      fillPaint.color = COLOR_PRIMARY_LIGHT
      strokePaint.color = COLOR_PRIMARY_BORDER
      strokePaint.strokeWidth = 0.9f
      val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + totalH)
      canvas.drawRoundRect(rect, 8f, 8f, fillPaint)
      canvas.drawRoundRect(rect, 8f, 8f, strokePaint)

      var y = cursorY + 9f
      rowChunked.forEachIndexed { idx, chunk ->
        chunk.forEachIndexed { colIdx, (label, value) ->
          // Column 0 sits on the RIGHT (RTL order), column 1 sits on the LEFT.
          val x =
            if (colIdx == 0) PAGE_WIDTH_PT - MARGIN_PT - cellPadX - colW
            else MARGIN_PT + cellPadX
          val kL = rtlLayout(label, mutedPaint, colW.toInt())
          val vL = rtlLayout(value, bodyBoldPaint, colW.toInt())
          drawLayout(canvas, kL, x, y)
          drawLayout(canvas, vL, x, y + kL.height + 2f)
        }
        y += rowHeights[idx] + 8f
      }
      cursorY += totalH + 10f
    }

    fun drawSectionCard(
      headingFa: String,
      linesFa: List<String>,
      bgColor: Int = AndroidColor.WHITE,
      borderColor: Int = COLOR_BORDER,
      accentColor: Int = COLOR_PRIMARY,
      headingColor: Int = COLOR_PRIMARY,
    ) {
      val cleanLines = linesFa.map { it.trim() }.filter { it.isNotEmpty() }
      if (cleanLines.isEmpty()) return
      val innerW = (CONTENT_WIDTH_PT - 28f).toInt()
      val hPaint =
        TextPaint(sectionTitlePaint).apply {
          color = headingColor
        }
      val hL = rtlLayout(headingFa, hPaint, innerW)
      val bodyL = rtlLayout(cleanLines.joinToString("\n"), bodyPaint, innerW, lineSpacingAdd = 3.5f)
      val boxH = hL.height + bodyL.height + 22f

      ensureSpace(boxH + 8f)

      val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + boxH)
      fillPaint.color = bgColor
      strokePaint.color = borderColor
      strokePaint.strokeWidth = 1.0f
      canvas.drawRoundRect(rect, 8f, 8f, fillPaint)
      canvas.drawRoundRect(rect, 8f, 8f, strokePaint)

      // RTL right-edge accent stripe
      fillPaint.color = accentColor
      canvas.drawRoundRect(
        RectF(PAGE_WIDTH_PT - MARGIN_PT - 4.5f, cursorY + 2f, PAGE_WIDTH_PT - MARGIN_PT, cursorY + boxH - 2f),
        2f,
        2f,
        fillPaint,
      )

      drawLayout(canvas, hL, MARGIN_PT + 10f, cursorY + 8f)
      drawLayout(canvas, bodyL, MARGIN_PT + 10f, cursorY + 12f + hL.height)
      cursorY += boxH + 10f
    }

    /**
     * Draws an RTL data table where column index 0 is on the far RIGHT and subsequent columns flow
     * leftward. Automatically repeats the header row when overflowing onto a new page.
     */
    fun drawRtlTable(
      headingFa: String?,
      columnsFa: List<String>,
      colWeights: List<Float>,
      rows: List<List<String>>,
      boldColumns: Set<Int> = emptySet(),
      centeredColumns: Set<Int> = emptySet(),
    ) {
      if (columnsFa.isEmpty() || rows.isEmpty()) return
      val totalWeight = colWeights.sum().coerceAtLeast(1f)
      val colWidths = colWeights.map { CONTENT_WIDTH_PT * (it / totalWeight) }
      // Compute left-edge X coordinate for each column in RTL order (col 0 = rightmost)
      val colLefts = FloatArray(colWidths.size)
      var rightEdge = PAGE_WIDTH_PT - MARGIN_PT
      colWidths.forEachIndexed { idx, w ->
        colLefts[idx] = rightEdge - w
        rightEdge -= w
      }

      if (!headingFa.isNullOrBlank()) {
        val hL = rtlLayout(headingFa, sectionTitlePaint, CONTENT_WIDTH_PT.toInt())
        ensureSpace(hL.height + 36f)
        drawLayout(canvas, hL, MARGIN_PT, cursorY)
        cursorY += hL.height + 6f
      }

      fun drawHeaderRow() {
        val cellPadX = 6f
        val headerLayouts =
          columnsFa.mapIndexed { idx, label ->
            val align = if (idx in centeredColumns) Layout.Alignment.ALIGN_CENTER else Layout.Alignment.ALIGN_NORMAL
            rtlLayout(label, tableHeaderPaint, (colWidths[idx] - cellPadX * 2f).toInt(), align)
          }
        val rowH = (headerLayouts.maxOf { it.height } + 12f).coerceAtLeast(24f)
        fillPaint.color = COLOR_PRIMARY
        val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + rowH)
        canvas.drawRoundRect(rect, 4f, 4f, fillPaint)
        headerLayouts.forEachIndexed { idx, layout ->
          val yOffset = cursorY + (rowH - layout.height) / 2f
          drawLayout(canvas, layout, colLefts[idx] + cellPadX, yOffset)
        }
        cursorY += rowH
      }

      drawHeaderRow()

      val cellPadX = 6f
      rows.forEachIndexed { rowIdx, row ->
        val cellLayouts =
          columnsFa.indices.map { colIdx ->
            val text = row.getOrNull(colIdx).orEmpty().ifBlank { "—" }
            val paint = if (colIdx in boldColumns) tableCellBoldPaint else tableCellPaint
            val align = if (colIdx in centeredColumns) Layout.Alignment.ALIGN_CENTER else Layout.Alignment.ALIGN_NORMAL
            rtlLayout(text, paint, (colWidths[colIdx] - cellPadX * 2f).toInt(), align, lineSpacingAdd = 1.5f)
          }
        val rowH = (cellLayouts.maxOf { it.height } + 10f).coerceAtLeast(21f)
        ensureSpace(rowH + 4f) {
          drawHeaderRow()
        }

        if (rowIdx % 2 == 1) {
          fillPaint.color = COLOR_ZEBRA
          canvas.drawRect(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + rowH, fillPaint)
        }

        strokePaint.color = COLOR_BORDER
        strokePaint.strokeWidth = 0.55f
        canvas.drawLine(MARGIN_PT, cursorY + rowH, PAGE_WIDTH_PT - MARGIN_PT, cursorY + rowH, strokePaint)
        // Outer & column dividers
        canvas.drawLine(MARGIN_PT, cursorY, MARGIN_PT, cursorY + rowH, strokePaint)
        canvas.drawLine(PAGE_WIDTH_PT - MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + rowH, strokePaint)
        for (i in 1 until colWidths.size) {
          val divX = colLefts[i - 1]
          canvas.drawLine(divX, cursorY, divX, cursorY + rowH, strokePaint)
        }

        cellLayouts.forEachIndexed { colIdx, layout ->
          val yOffset = cursorY + (rowH - layout.height) / 2f
          drawLayout(canvas, layout, colLefts[colIdx] + cellPadX, yOffset)
        }
        cursorY += rowH
      }
      cursorY += 12f
    }

    fun drawGrowthMiniChart(
      titleFa: String,
      unitFa: String,
      lineColor: Int,
      points: List<Pair<Long, Double>>,
    ) {
      if (points.size < 2) return
      val chartH = 112f
      val titleL = rtlLayout(titleFa, sectionTitlePaint, CONTENT_WIDTH_PT.toInt())
      val totalH = titleL.height + chartH + 22f
      ensureSpace(totalH + 8f)

      drawLayout(canvas, titleL, MARGIN_PT, cursorY)
      cursorY += titleL.height + 5f

      val boxRect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + chartH)
      fillPaint.color = COLOR_ZEBRA
      strokePaint.color = COLOR_BORDER
      strokePaint.strokeWidth = 0.8f
      canvas.drawRoundRect(boxRect, 8f, 8f, fillPaint)
      canvas.drawRoundRect(boxRect, 8f, 8f, strokePaint)

      val padLeft = 44f
      val padRight = 18f
      val padTop = 16f
      val padBottom = 24f
      val plotLeft = boxRect.left + padLeft
      val plotRight = boxRect.right - padRight
      val plotTop = boxRect.top + padTop
      val plotBottom = boxRect.bottom - padBottom
      val plotW = (plotRight - plotLeft).coerceAtLeast(10f)
      val plotH = (plotBottom - plotTop).coerceAtLeast(10f)

      val minT = points.minOf { it.first }
      val maxT = points.maxOf { it.first }.coerceAtLeast(minT + 1L)
      val minVRaw = points.minOf { it.second }
      val maxVRaw = points.maxOf { it.second }
      val span = (maxVRaw - minVRaw).takeIf { it > 0.0 } ?: 1.0
      val minV = (minVRaw - span * 0.15).coerceAtLeast(0.0)
      val maxV = maxVRaw + span * 0.15

      val gridPaint =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = COLOR_BORDER
          strokeWidth = 0.6f
        }
      val axisLabelPaint =
        TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = COLOR_MUTED
          textSize = 7.4f
          typeface = fonts.regular
        }

      // 3 horizontal reference grid lines (min, mid, max)
      for (step in 0..2) {
        val ratio = step / 2f
        val y = plotBottom - ratio * plotH
        canvas.drawLine(plotLeft, y, plotRight, y, gridPaint)
        val labelVal = minV + (maxV - minV) * ratio
        val lbl = rtlLayout("${formatDecimalFa(labelVal)} $unitFa", axisLabelPaint, 38, Layout.Alignment.ALIGN_OPPOSITE)
        drawLayout(canvas, lbl, boxRect.left + 3f, y - lbl.height / 2f)
      }

      val linePaint =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = lineColor
          strokeWidth = 2.0f
          style = Paint.Style.STROKE
        }
      val dotPaint =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = lineColor
          style = Paint.Style.FILL
        }
      val whiteRingPaint =
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = AndroidColor.WHITE
          style = Paint.Style.FILL
        }

      val path = Path()
      points.forEachIndexed { idx, (t, v) ->
        val xRatio = ((t - minT).toDouble() / (maxT - minT).toDouble()).toFloat().coerceIn(0f, 1f)
        val yRatio = ((v - minV) / (maxV - minV)).toFloat().coerceIn(0f, 1f)
        val px = plotLeft + xRatio * plotW
        val py = plotBottom - yRatio * plotH
        if (idx == 0) path.moveTo(px, py) else path.lineTo(px, py)
      }
      canvas.drawPath(path, linePaint)

      points.forEachIndexed { idx, (t, v) ->
        val xRatio = ((t - minT).toDouble() / (maxT - minT).toDouble()).toFloat().coerceIn(0f, 1f)
        val yRatio = ((v - minV) / (maxV - minV)).toFloat().coerceIn(0f, 1f)
        val px = plotLeft + xRatio * plotW
        val py = plotBottom - yRatio * plotH
        canvas.drawCircle(px, py, 4.0f, whiteRingPaint)
        canvas.drawCircle(px, py, 2.7f, dotPaint)

        // Show first and last date labels neatly below axis
        if (idx == 0 || idx == points.lastIndex) {
          val dateText = VaccinationScheduleEngine.formatPersianDate(t)
          val dL = rtlLayout(dateText, axisLabelPaint, 72, if (idx == 0) Layout.Alignment.ALIGN_OPPOSITE else Layout.Alignment.ALIGN_NORMAL)
          val dx = (px - 36f).coerceIn(plotLeft - 8f, plotRight - 64f)
          drawLayout(canvas, dL, dx, plotBottom + 5f)
        }
      }

      cursorY += chartH + 12f
    }

    fun drawDisclaimer(textFa: String) {
      val innerW = (CONTENT_WIDTH_PT - 24f).toInt()
      val dPaint =
        TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = COLOR_CAUTION_INK
          textSize = 8.4f
          typeface = fonts.regular
        }
      val dL = rtlLayout(textFa, dPaint, innerW, lineSpacingAdd = 2.5f)
      val boxH = dL.height + 16f
      ensureSpace(boxH + 6f)
      fillPaint.color = COLOR_CAUTION_BG
      strokePaint.color = COLOR_CAUTION_BORDER
      strokePaint.strokeWidth = 0.9f
      val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + boxH)
      canvas.drawRoundRect(rect, 7f, 7f, fillPaint)
      canvas.drawRoundRect(rect, 7f, 7f, strokePaint)
      drawLayout(canvas, dL, MARGIN_PT + 12f, cursorY + 8f)
      cursorY += boxH + 8f
    }

    fun drawQrRow(shareToken: String) {
      if (shareToken.isBlank()) return
      val qrBitmap =
        runCatching {
          PharmacyQrCard.createQrBitmap("${ManoDomainLinks.homeUrl()}/care-card/$shareToken", 180)
        }.getOrNull() ?: return
      val blockH = 74f
      ensureSpace(blockH + 8f)
      val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + blockH)
      fillPaint.color = COLOR_ZEBRA
      strokePaint.color = COLOR_BORDER
      strokePaint.strokeWidth = 0.8f
      canvas.drawRoundRect(rect, 8f, 8f, fillPaint)
      canvas.drawRoundRect(rect, 8f, 8f, strokePaint)

      val qrSize = 58f
      val qrRect = RectF(MARGIN_PT + 10f, cursorY + 8f, MARGIN_PT + 10f + qrSize, cursorY + 8f + qrSize)
      canvas.drawBitmap(qrBitmap, null, qrRect, null)

      val textW = (CONTENT_WIDTH_PT - qrSize - 34f).toInt()
      val titleL = rtlLayout("کد معرفی کارت مراقبت (ارائه حضوری به پزشک / داروساز)", bodyBoldPaint, textW)
      val subL = rtlLayout("شناسه کارت: $shareToken\nبرای بررسی تطبیق غلظت دارو و سوابق مراقبت در مراجعه حضوری.", mutedPaint, textW)
      drawLayout(canvas, titleL, qrRect.right + 10f, cursorY + 14f)
      drawLayout(canvas, subL, qrRect.right + 10f, cursorY + 18f + titleL.height)
      cursorY += blockH + 10f
    }

    fun finishAll() {
      drawFooterOnCurrentPage()
      doc.finishPage()
    }
  }

  private fun renderCareCard(
    context: Context,
    card: CareCardDto,
    doc: VisitDraftPdfHelper.PdfRenderTarget,
  ): Int {
    val builder =
      PagedRtlPdfBuilder(
        context = context,
        doc = doc,
        footerLeftLabelFa = "مانو کید — کارت مراقبت کودک (جهت ارائه به پزشک و داروساز)",
      )
    val badgeFa = if (card.isEducationalSample) "نمونه آموزشی ساختار کارت" else "کارت مراقبت نسخه ${PersianNormalizer.toPersianDigits(card.version.toString())}"
    val pharmacyPart = card.pharmacyNameFa.takeIf { it.isNotBlank() }?.let { " • $it" }.orEmpty()
    val datePart =
      card.reviewDateMs?.takeIf { it > 0L }?.let { "بازبینی: ${currentDateTimeFa(it)}" }
        ?: "تاریخ تهیه PDF: ${currentDateTimeFa()}"

    builder.drawHeaderBanner(
      titleFa = if (card.isEducationalSample) "نمونه آموزشی کارت مراقبت کودک — مانو کید" else "کارت مراقبت کودک — ${card.medicine}",
      subtitleFa = "$datePart$pharmacyPart",
      badgeFa = badgeFa,
    )

    builder.drawKeyValueGrid(
      listOf(
        "نام / لقب کودک" to card.child.ifBlank { "ثبت‌نشده" },
        "فرآورده دارویی" to card.medicine.ifBlank { "ثبت‌نشده" },
        "غلظت / قدرت دارو" to card.strength.ifBlank { "طبق برچسب بطری" },
        "داروخانه / منبع" to card.pharmacyNameFa.ifBlank { "ثبت محلی مانو کید" },
      ),
    )

    val specRows =
      buildList {
        if (card.dosageForm.isNotBlank()) add(listOf("شکل دارویی", card.dosageForm))
        if (card.route.isNotBlank()) add(listOf("روش مصرف", card.route))
        if (card.doseAmount.isNotBlank()) add(listOf("مقدار هر نوبت", card.doseAmount))
        if (card.frequency.isNotBlank()) add(listOf("فاصله تکرار", card.frequency))
        if (card.duration.isNotBlank()) add(listOf("مدت دوره مصرف", card.duration))
        if (card.followUp.isNotBlank()) add(listOf("موعد و نکته پیگیری", card.followUp))
      }
    if (specRows.isNotEmpty()) {
      builder.drawRtlTable(
        headingFa = "مشخصات و برنامه مصرف فرآورده",
        columnsFa = listOf("عنوان", "جزئیات ثبت‌شده"),
        colWeights = listOf(1.1f, 2.5f),
        rows = specRows,
        boldColumns = setOf(0),
      )
    }

    if (card.instructions.isNotBlank()) {
      builder.drawSectionCard(
        headingFa = "دستور مصرف و مراقبت روزانه در منزل",
        linesFa = card.instructions.lines(),
        bgColor = AndroidColor.WHITE,
        borderColor = COLOR_PRIMARY_BORDER,
        accentColor = COLOR_PRIMARY,
      )
    }

    if (card.precautions.isNotBlank()) {
      builder.drawSectionCard(
        headingFa = "هشدارهای ایمنی و علائم نیازمند بررسی فوری",
        linesFa = card.precautions.lines(),
        bgColor = COLOR_DANGER_BG,
        borderColor = COLOR_DANGER_BORDER,
        accentColor = COLOR_DANGER,
        headingColor = COLOR_DANGER,
      )
    }

    if (card.events.isNotEmpty()) {
      val actionLabels =
        mapOf(
          "send" to "ارسال کارت",
          "revise" to "بازنگری کارت",
          "open" to "مشاهده خانواده",
          "dose" to "گزارش مصرف والد",
          "question" to "پرسش خانواده",
          "reply" to "پاسخ داروساز",
          "checkin" to "پیگیری خانواده",
          "close" to "پایان پیگیری",
        )
      val eventRows =
        card.events.mapIndexed { idx, ev ->
          val timeText = if (ev.atMs > 0L) currentDateTimeFa(ev.atMs) else "الگوی نمونه"
          listOf(
            PersianNormalizer.toPersianDigits((idx + 1).toString()),
            actionLabels[ev.action] ?: ev.action,
            timeText,
            ev.text.ifBlank { "—" },
          )
        }
      builder.drawRtlTable(
        headingFa = "سیر مراقبت و رویدادهای کارت",
        columnsFa = listOf("ردیف", "رویداد", "زمان", "توضیح"),
        colWeights = listOf(0.45f, 1.0f, 1.15f, 2.0f),
        rows = eventRows,
        boldColumns = setOf(1),
        centeredColumns = setOf(0),
      )
    }

    if (!card.isEducationalSample && card.shareToken.isNotBlank()) {
      builder.drawQrRow(card.shareToken)
    }

    builder.drawDisclaimer(CARE_CARD_DISCLAIMER_FA)
    builder.finishAll()
    return builder.pageNumber
  }

  private fun renderGrowthReport(
    context: Context,
    childProfile: ChildProfileDemo?,
    selectedAgeBand: AgeBand?,
    history: List<GrowthMeasurement>,
    milestones: List<MilestoneItem>,
    checkedMilestoneIds: Set<String>,
    doc: VisitDraftPdfHelper.PdfRenderTarget,
  ): Int {
    val builder =
      PagedRtlPdfBuilder(
        context = context,
        doc = doc,
        footerLeftLabelFa = "مانو کید — جدول رشد و پایش کودک (جهت ارائه به پزشک)",
      )
    val childName = childProfile?.aliasFa?.takeIf { it.isNotBlank() } ?: "کودک (بدون نام ثبت‌شده)"
    val ageLabel =
      childProfile?.birthDateOrAgeFa?.takeIf { it.isNotBlank() }
        ?: selectedAgeBand?.labelFa
        ?: "ثبت‌نشده"

    builder.drawHeaderBanner(
      titleFa = "گزارش و جدول رشد کودک — مانو کید",
      subtitleFa = "تاریخ تهیه گزارش: ${currentDateTimeFa()}  •  آماده ارائه به پزشک اطفال",
      badgeFa = "ثبت‌های واقعی خانواده (${PersianNormalizer.toPersianDigits(history.size.toString())} مورد)",
    )

    val checkedMilestones = milestones.filter { it.id in checkedMilestoneIds }
    val latestWeight = history.filter { it.weightKg > 0.0 }.maxByOrNull { it.recordedAtMs }
    val latestHeight = history.filter { (it.heightCm ?: 0.0) > 0.0 }.maxByOrNull { it.recordedAtMs }
    val latestHeadCirc = history.filter { (it.headCircumferenceCm ?: 0.0) > 0.0 }.maxByOrNull { it.recordedAtMs }

    builder.drawKeyValueGrid(
      listOf(
        "نام / لقب کودک" to childName,
        "سن / رده سنی" to ageLabel,
        "آخرین وزن ثبت‌شده" to (latestWeight?.let { "${formatDecimalFa(it.weightKg)} کیلوگرم" } ?: "ثبت‌نشده"),
        "آخرین قد ثبت‌شده" to (latestHeight?.heightCm?.let { "${formatDecimalFa(it)} سانتی‌متر" } ?: "ثبت‌نشده"),
        "آخرین دور سر ثبت‌شده" to (latestHeadCirc?.headCircumferenceCm?.let { "${formatDecimalFa(it)} سانتی‌متر" } ?: "ثبت‌نشده"),
        "حساسیت / سابقه مهم" to (childProfile?.allergiesFa?.takeIf { it.isNotBlank() } ?: "ذکر نشده"),
        "مهارت‌های رشدی ثبت‌شده" to "${PersianNormalizer.toPersianDigits(checkedMilestones.size.toString())} از ${PersianNormalizer.toPersianDigits(milestones.size.toString())} مورد",
      ),
    )

    // Sort chronologically ascending for deltas & mini-charts, display newest-first for quick doctor scan
    val chronological = history.sortedBy { it.recordedAtMs }
    val deltasById = mutableMapOf<String, String>()
    var prevWeight: Double? = null
    var prevHeight: Double? = null
    var prevHeadCirc: Double? = null
    chronological.forEach { m ->
      val parts = mutableListOf<String>()
      if (m.weightKg > 0.0) {
        if (prevWeight != null) parts.add("وزن: ${formatSignedDeltaFa(m.weightKg - prevWeight!!, "kg")}")
        prevWeight = m.weightKg
      }
      val h = m.heightCm
      if (h != null && h > 0.0) {
        if (prevHeight != null) parts.add("قد: ${formatSignedDeltaFa(h - prevHeight!!, "cm")}")
        prevHeight = h
      }
      val hc = m.headCircumferenceCm
      if (hc != null && hc > 0.0) {
        if (prevHeadCirc != null) parts.add("دور سر: ${formatSignedDeltaFa(hc - prevHeadCirc!!, "cm")}")
        prevHeadCirc = hc
      }
      deltasById[m.id] = if (parts.isEmpty()) "ثبت اولیه" else parts.joinToString(" | ")
    }

    val weightPoints = chronological.filter { it.weightKg > 0.0 }.map { it.recordedAtMs to it.weightKg }
    val heightPoints = chronological.mapNotNull { m -> m.heightCm?.takeIf { it > 0.0 }?.let { m.recordedAtMs to it } }
    val headCircPoints = chronological.mapNotNull { m -> m.headCircumferenceCm?.takeIf { it > 0.0 }?.let { m.recordedAtMs to it } }

    if (weightPoints.size >= 2) {
      builder.drawGrowthMiniChart(
        titleFa = "روند وزن ثبت‌شده (کیلوگرم)",
        unitFa = "kg",
        lineColor = COLOR_PRIMARY,
        points = weightPoints,
      )
    }
    if (heightPoints.size >= 2) {
      builder.drawGrowthMiniChart(
        titleFa = "روند قد ثبت‌شده (سانتی‌متر)",
        unitFa = "cm",
        lineColor = COLOR_HEIGHT_LINE,
        points = heightPoints,
      )
    }
    if (headCircPoints.size >= 2) {
      builder.drawGrowthMiniChart(
        titleFa = "روند دور سر ثبت‌شده (سانتی‌متر، ۰ تا ۲۴ ماه)",
        unitFa = "cm",
        lineColor = AndroidColor.rgb(25, 118, 165),
        points = headCircPoints,
      )
    }

    if (chronological.isNotEmpty()) {
      val newestFirst = chronological.asReversed()
      val tableRows =
        newestFirst.mapIndexed { idx, m ->
          val weightText = if (m.weightKg > 0.0) "${formatDecimalFa(m.weightKg)} kg" else "—"
          val heightText = m.heightCm?.takeIf { it > 0.0 }?.let { "${formatDecimalFa(it)} cm" } ?: "—"
          val headCircText = m.headCircumferenceCm?.takeIf { it > 0.0 }?.let { "${formatDecimalFa(it)} cm" } ?: "—"
          listOf(
            PersianNormalizer.toPersianDigits((idx + 1).toString()),
            if (m.recordedAtMs > 0L) VaccinationScheduleEngine.formatPersianDate(m.recordedAtMs) else "نامشخص",
            weightText,
            heightText,
            headCircText,
            deltasById[m.id].orEmpty(),
          )
        }
      builder.drawRtlTable(
        headingFa = "جدول تاریخچه اندازه‌گیری‌های رشد (جدیدترین به قدیمی‌ترین)",
        columnsFa = listOf("ردیف", "تاریخ ثبت", "وزن (kg)", "قد (cm)", "دور سر (cm)", "تغییر نسبت به ثبت قبلی"),
        colWeights = listOf(0.4f, 1.0f, 0.78f, 0.78f, 0.84f, 1.4f),
        rows = tableRows,
        boldColumns = setOf(2, 3, 4),
        centeredColumns = setOf(0, 2, 3, 4),
      )
    } else {
      builder.drawSectionCard(
        headingFa = "جدول اندازه‌گیری‌های رشد",
        linesFa = listOf("هنوز وزن، قد یا دور سری در این دفتر ثبت نشده است."),
      )
    }

    if (checkedMilestones.isNotEmpty()) {
      val msRows =
        checkedMilestones.mapIndexed { idx, ms ->
          listOf(
            PersianNormalizer.toPersianDigits((idx + 1).toString()),
            ms.ageBand.labelFa,
            ms.domainFa,
            ms.descriptionFa,
          )
        }
      builder.drawRtlTable(
        headingFa = "مهارت‌های رشدی علامت‌گذاری‌شده توسط والد",
        columnsFa = listOf("ردیف", "بازه سنی", "حوزه", "شرح مهارت"),
        colWeights = listOf(0.45f, 0.95f, 0.85f, 2.55f),
        rows = msRows,
        boldColumns = setOf(2),
        centeredColumns = setOf(0),
      )
    }

    builder.drawDisclaimer(GROWTH_DISCLAIMER_FA)
    builder.finishAll()
    return builder.pageNumber
  }

  fun createCareCardPdf(
    context: Context,
    card: CareCardDto,
    targetFactory: () -> VisitDraftPdfHelper.PdfRenderTarget = { VisitDraftPdfHelper.AndroidPdfRenderTarget() },
  ): Result<CachedVisitPdf> =
    runCatching {
      require(card.medicine.isNotBlank() || card.instructions.isNotBlank()) { "کارت مراقبت فاقد اطلاعات قابل چاپ است." }
      val doc = targetFactory()
      try {
        val pageCount = renderCareCard(context, card, doc)
        val outFile = VisitDraftPdfHelper.resolvePdfOutputFile(context, "mano_care_card_${System.currentTimeMillis()}.pdf")
        FileOutputStream(outFile).use { doc.writeTo(it) }
        CachedVisitPdf(
          file = outFile,
          fileName = outFile.name,
          pageCount = pageCount.coerceAtLeast(1),
          sizeBytes = outFile.length(),
        )
      } finally {
        doc.close()
      }
    }

  fun exportAndShareCareCardPdf(
    context: Context,
    card: CareCardDto,
  ): Result<CachedVisitPdf> =
    createCareCardPdf(context, card).onSuccess { cached ->
      VisitDraftPdfHelper.shareCachedPdf(context, cached, "کارت مراقبت مانو کید — ${card.medicine}")
    }

  fun printCareCardPdf(
    context: Context,
    card: CareCardDto,
  ): Boolean {
    val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return false
    val attributes =
      PrintAttributes.Builder()
        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
        .setResolution(PrintAttributes.Resolution("mano_care_card_pdf", "MANO PDF", 300, 300))
        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
        .build()
    return runCatching {
      printManager.print(
        "MANO_Care_Card",
        object : PrintDocumentAdapter() {
          override fun onLayout(
            oldAttributes: PrintAttributes?,
            newAttributes: PrintAttributes,
            cancellationSignal: CancellationSignal?,
            callback: LayoutResultCallback,
            extras: Bundle?,
          ) {
            if (cancellationSignal?.isCanceled == true) {
              callback.onLayoutCancelled()
              return
            }
            callback.onLayoutFinished(
              PrintDocumentInfo.Builder("mano_care_card.pdf")
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
                .build(),
              true,
            )
          }

          override fun onWrite(
            pages: Array<out PageRange>,
            destination: ParcelFileDescriptor,
            cancellationSignal: CancellationSignal?,
            callback: WriteResultCallback,
          ) {
            if (cancellationSignal?.isCanceled == true) {
              callback.onWriteCancelled()
              return
            }
            val pdf = PdfDocument()
            try {
              val target = PdfDocumentTargetAdapter(pdf)
              renderCareCard(context, card, target)
              FileOutputStream(destination.fileDescriptor).use { pdf.writeTo(it) }
              callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
            } catch (t: Throwable) {
              callback.onWriteFailed(t.localizedMessage ?: "خطا در آماده‌سازی فایل چاپی")
            } finally {
              pdf.close()
            }
          }
        },
        attributes,
      )
      true
    }.getOrDefault(false)
  }

  fun createGrowthTablePdf(
    context: Context,
    childProfile: ChildProfileDemo?,
    selectedAgeBand: AgeBand?,
    history: List<GrowthMeasurement>,
    milestones: List<MilestoneItem>,
    checkedMilestoneIds: Set<String>,
    targetFactory: () -> VisitDraftPdfHelper.PdfRenderTarget = { VisitDraftPdfHelper.AndroidPdfRenderTarget() },
  ): Result<CachedVisitPdf> =
    runCatching {
      require(history.isNotEmpty() || milestones.any { it.id in checkedMilestoneIds }) {
        "ابتدا حداقل یک اندازه‌گیری رشد یا مهارت رشدی را ثبت کنید."
      }
      val doc = targetFactory()
      try {
        val pageCount = renderGrowthReport(context, childProfile, selectedAgeBand, history, milestones, checkedMilestoneIds, doc)
        val outFile = VisitDraftPdfHelper.resolvePdfOutputFile(context, "mano_growth_report_${System.currentTimeMillis()}.pdf")
        FileOutputStream(outFile).use { doc.writeTo(it) }
        CachedVisitPdf(
          file = outFile,
          fileName = outFile.name,
          pageCount = pageCount.coerceAtLeast(1),
          sizeBytes = outFile.length(),
        )
      } finally {
        doc.close()
      }
    }

  fun exportAndShareGrowthTablePdf(
    context: Context,
    childProfile: ChildProfileDemo?,
    selectedAgeBand: AgeBand?,
    history: List<GrowthMeasurement>,
    milestones: List<MilestoneItem>,
    checkedMilestoneIds: Set<String>,
  ): Result<CachedVisitPdf> =
    createGrowthTablePdf(context, childProfile, selectedAgeBand, history, milestones, checkedMilestoneIds).onSuccess { cached ->
      VisitDraftPdfHelper.shareCachedPdf(context, cached, "گزارش و جدول رشد کودک — مانو کید")
    }

  fun printGrowthTablePdf(
    context: Context,
    childProfile: ChildProfileDemo?,
    selectedAgeBand: AgeBand?,
    history: List<GrowthMeasurement>,
    milestones: List<MilestoneItem>,
    checkedMilestoneIds: Set<String>,
  ): Boolean {
    if (history.isEmpty() && milestones.none { it.id in checkedMilestoneIds }) return false
    val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return false
    val attributes =
      PrintAttributes.Builder()
        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
        .setResolution(PrintAttributes.Resolution("mano_growth_pdf", "MANO PDF", 300, 300))
        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
        .build()
    return runCatching {
      printManager.print(
        "MANO_Growth_Report",
        object : PrintDocumentAdapter() {
          override fun onLayout(
            oldAttributes: PrintAttributes?,
            newAttributes: PrintAttributes,
            cancellationSignal: CancellationSignal?,
            callback: LayoutResultCallback,
            extras: Bundle?,
          ) {
            if (cancellationSignal?.isCanceled == true) {
              callback.onLayoutCancelled()
              return
            }
            callback.onLayoutFinished(
              PrintDocumentInfo.Builder("mano_growth_report.pdf")
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
                .build(),
              true,
            )
          }

          override fun onWrite(
            pages: Array<out PageRange>,
            destination: ParcelFileDescriptor,
            cancellationSignal: CancellationSignal?,
            callback: WriteResultCallback,
          ) {
            if (cancellationSignal?.isCanceled == true) {
              callback.onWriteCancelled()
              return
            }
            val pdf = PdfDocument()
            try {
              val target = PdfDocumentTargetAdapter(pdf)
              renderGrowthReport(context, childProfile, selectedAgeBand, history, milestones, checkedMilestoneIds, target)
              FileOutputStream(destination.fileDescriptor).use { pdf.writeTo(it) }
              callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
            } catch (t: Throwable) {
              callback.onWriteFailed(t.localizedMessage ?: "خطا در آماده‌سازی فایل چاپی")
            } finally {
              pdf.close()
            }
          }
        },
        attributes,
      )
      true
    }.getOrDefault(false)
  }

  private class PdfDocumentTargetAdapter(
    private val doc: PdfDocument,
  ) : VisitDraftPdfHelper.PdfRenderTarget {
    private var currentPage: PdfDocument.Page? = null

    override fun startPage(width: Int, height: Int, pageNumber: Int): Canvas {
      val page = doc.startPage(PdfDocument.PageInfo.Builder(width, height, pageNumber).create())
      currentPage = page
      return page.canvas
    }

    override fun finishPage() {
      currentPage?.let { doc.finishPage(it) }
      currentPage = null
    }

    override fun writeTo(outputStream: java.io.OutputStream) {
      doc.writeTo(outputStream)
    }

    override fun close() {
      // Closed by caller
    }
  }
}
