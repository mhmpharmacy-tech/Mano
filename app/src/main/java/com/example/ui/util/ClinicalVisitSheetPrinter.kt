package com.example.ui.util

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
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
import androidx.compose.ui.graphics.toArgb
import com.example.domain.util.ClinicalVisitSheetData
import com.example.domain.util.ClinicalWarningBadge
import com.example.domain.util.WarningBadgeTone
import com.example.ui.theme.AquaSurface
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.DangerCrimson
import com.example.ui.theme.DangerSurface
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.HairlineBorder
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SageCare
import com.example.ui.theme.ShadowSlate
import com.example.ui.theme.SuccessSurface
import java.io.FileOutputStream

object ClinicalVisitSheetPrinter {
  private const val PAGE_WIDTH_PT = 595
  private const val PAGE_HEIGHT_PT = 842
  private const val MARGIN_PT = 36f
  private const val CONTENT_WIDTH_PT = PAGE_WIDTH_PT - 72

  fun printClinicalVisitSheet(
    context: Context,
    sheet: ClinicalVisitSheetData,
  ): Boolean {
    val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return false
    val jobName = "MANO_Kid_Visit_Sheet_${sheet.childAliasFa.take(24)}"
    val attributes =
      PrintAttributes.Builder()
        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
        .setResolution(PrintAttributes.Resolution("mano_pdf", "MANO PDF", 300, 300))
        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
        .build()

    return runCatching {
      printManager.print(jobName, VisitSheetPrintAdapter(sheet), attributes)
      true
    }.getOrDefault(false)
  }

  /** Renders the visit sheet into an A4 multi-page PdfDocument (usable for print or tests). */
  fun buildPdfDocument(sheet: ClinicalVisitSheetData): PdfDocument {
    val pdf = PdfDocument()
    var pageNumber = 1
    var currentPage = pdf.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH_PT, PAGE_HEIGHT_PT, pageNumber).create())
    var canvas = currentPage.canvas
    var cursorY = MARGIN_PT

    val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = PureWhite.toArgb()
      textSize = 15f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val subtitlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = PureWhite.toArgb()
      textSize = 9.5f
    }
    val sectionTitlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = DeepTeal.toArgb()
      textSize = 11.5f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val bodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = ShadowSlate.toArgb()
      textSize = 10f
    }
    val boldBodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = ShadowSlate.toArgb()
      textSize = 10f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val mutedPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = ShadowSlate.toArgb()
      alpha = 185
      textSize = 8.5f
    }

    fun ensureSpace(neededHeight: Float) {
      if (cursorY + neededHeight > PAGE_HEIGHT_PT - MARGIN_PT) {
        pdf.finishPage(currentPage)
        pageNumber++
        currentPage = pdf.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH_PT, PAGE_HEIGHT_PT, pageNumber).create())
        canvas = currentPage.canvas
        cursorY = MARGIN_PT
      }
    }

    fun makeRtlLayout(text: String, paint: TextPaint, width: Int): StaticLayout =
      StaticLayout.Builder.obtain(text, 0, text.length, paint, width.coerceAtLeast(40))
        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
        .setTextDirection(TextDirectionHeuristics.RTL)
        .setLineSpacing(3f, 1.0f)
        .setIncludePad(false)
        .build()

    fun drawLayoutAt(targetCanvas: Canvas, layout: StaticLayout, x: Float, y: Float) {
      targetCanvas.save()
      targetCanvas.translate(x, y)
      layout.draw(targetCanvas)
      targetCanvas.restore()
    }

    // 1. Header Banner
    val headerBgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = DeepTeal.toArgb() }
    val headerRect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + 58f)
    canvas.drawRoundRect(headerRect, 10f, 10f, headerBgPaint)

    val headerTitleLayout = makeRtlLayout("برگه خلاصه بالینی ویزیت کودک — مانو کید", titlePaint, CONTENT_WIDTH_PT - 24)
    val headerSubLayout = makeRtlLayout("تاریخ تنظیم: ${sheet.generatedAtLabelFa}  •  خلاصه آماده تحویل به پزشک و داروساز", subtitlePaint, CONTENT_WIDTH_PT - 24)
    drawLayoutAt(canvas, headerTitleLayout, MARGIN_PT + 12f, cursorY + 10f)
    drawLayoutAt(canvas, headerSubLayout, MARGIN_PT + 12f, cursorY + 34f)
    cursorY += 70f

    // 2. Prominent G6PD & Allergy Warning Badges
    fun drawWarningBadgeBox(badge: ClinicalWarningBadge) {
      val (bgColor, strokeColor, textColor) =
        when (badge.tone) {
          WarningBadgeTone.CRITICAL_DANGER -> Triple(DangerSurface.toArgb(), DangerCrimson.toArgb(), DangerCrimson.toArgb())
          WarningBadgeTone.CAUTION_VERIFY -> Triple(CautionSurface.toArgb(), CautionAmber.toArgb(), ShadowSlate.toArgb())
          WarningBadgeTone.NEUTRAL_SELF_REPORTED -> Triple(SuccessSurface.toArgb(), SageCare.toArgb(), DeepTeal.toArgb())
        }

      val badgeHeadingPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = textColor
        textSize = 11f
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      }
      val badgeBodyPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = ShadowSlate.toArgb()
        textSize = 9.5f
      }
      val headingText = "[${badge.codeEn}]  ${badge.titleFa}"
      val itemsSuffix =
        if (badge.itemsFa.isNotEmpty()) "\nموارد ثبت‌شده: ${badge.itemsFa.joinToString("  •  ")}"
        else ""
      val bodyText = badge.detailFa + itemsSuffix

      val innerWidth = CONTENT_WIDTH_PT - 28
      val headingLayout = makeRtlLayout(headingText, badgeHeadingPaint, innerWidth)
      val bodyLayout = makeRtlLayout(bodyText, badgeBodyPaint, innerWidth)
      val boxHeight = headingLayout.height + bodyLayout.height + 24f

      ensureSpace(boxHeight + 8f)

      val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = bgColor }
      val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = strokeColor
        style = Paint.Style.STROKE
        strokeWidth = 1.6f
      }
      val accentBarPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = strokeColor }

      val rect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + boxHeight)
      canvas.drawRoundRect(rect, 8f, 8f, bgPaint)
      canvas.drawRoundRect(rect, 8f, 8f, borderPaint)
      // Right-edge RTL safety strip
      canvas.drawRoundRect(
        RectF(PAGE_WIDTH_PT - MARGIN_PT - 5f, cursorY + 2f, PAGE_WIDTH_PT - MARGIN_PT, cursorY + boxHeight - 2f),
        3f,
        3f,
        accentBarPaint,
      )

      drawLayoutAt(canvas, headingLayout, MARGIN_PT + 10f, cursorY + 8f)
      drawLayoutAt(canvas, bodyLayout, MARGIN_PT + 10f, cursorY + 12f + headingLayout.height)
      cursorY += boxHeight + 8f
    }

    drawWarningBadgeBox(sheet.g6pdBadge)
    drawWarningBadgeBox(sheet.allergyBadge)

    // 3. Active Clinical Red Flag (if any)
    if (sheet.activeRedFlagTitleFa != null) {
      drawWarningBadgeBox(
        ClinicalWarningBadge(
          codeEn = "RED FLAG",
          titleFa = sheet.activeRedFlagTitleFa,
          detailFa = sheet.activeRedFlagBodyFa.orEmpty(),
          tone = WarningBadgeTone.CRITICAL_DANGER,
        ),
      )
    }

    // 4. Child Identity Grid
    val identityText =
      sheet.identityFields.joinToString("\n") { "${it.labelFa}: ${it.valueFa}" }
    val idLayout = makeRtlLayout(identityText, boldBodyPaint, CONTENT_WIDTH_PT - 24)
    val idBoxHeight = idLayout.height + 20f
    ensureSpace(idBoxHeight + 10f)
    val idBg = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = AquaSurface.toArgb() }
    val idBorder = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = HairlineBorder.toArgb()
      style = Paint.Style.STROKE
      strokeWidth = 1f
    }
    val idRect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + idBoxHeight)
    canvas.drawRoundRect(idRect, 8f, 8f, idBg)
    canvas.drawRoundRect(idRect, 8f, 8f, idBorder)
    drawLayoutAt(canvas, idLayout, MARGIN_PT + 12f, cursorY + 10f)
    cursorY += idBoxHeight + 10f

    // Helper for structured clinical boxes
    fun drawSectionBox(titleFa: String, lines: List<String>) {
      val cleanLines = lines.filter { it.isNotBlank() }
      if (cleanLines.isEmpty()) return
      val innerW = CONTENT_WIDTH_PT - 24
      val titleLayout = makeRtlLayout(titleFa, sectionTitlePaint, innerW)
      val contentLayout = makeRtlLayout(cleanLines.joinToString("\n"), bodyPaint, innerW)
      val boxHeight = titleLayout.height + contentLayout.height + 22f
      ensureSpace(boxHeight + 8f)

      val boxBorder = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = HairlineBorder.toArgb()
        style = Paint.Style.STROKE
        strokeWidth = 1f
      }
      val boxRect = RectF(MARGIN_PT, cursorY, PAGE_WIDTH_PT - MARGIN_PT, cursorY + boxHeight)
      canvas.drawRoundRect(boxRect, 8f, 8f, boxBorder)
      drawLayoutAt(canvas, titleLayout, MARGIN_PT + 12f, cursorY + 8f)
      drawLayoutAt(canvas, contentLayout, MARGIN_PT + 12f, cursorY + 12f + titleLayout.height)
      cursorY += boxHeight + 8f
    }

    val feverSectionLines =
      buildList {
        val peakPart = sheet.peakFever24hFa?.let { " (بیشینه ۲۴ ساعت: $it)" } ?: ""
        add("آخرین دمای ثبت‌شده: ${sheet.latestFeverFa}$peakPart")
        sheet.antipyreticCountSummaryFa?.let { add("جمع نوبت‌های تب‌بر ۲۴س: $it") }
        if (sheet.recentDoseLinesFa.isNotEmpty()) {
          sheet.recentDoseLinesFa.forEach { add("• $it") }
        } else {
          add("در ۲۴ ساعت اخیر نوبت تب‌بری ثبت نشده است.")
        }
      }
    drawSectionBox("تب و نوبت‌های دارویی ۲۴ ساعت اخیر", feverSectionLines)

    val medSectionLines =
      buildList {
        add("داروهای ثبت‌شده در پروفایل: ${sheet.currentMedsFa}")
        sheet.treatmentPlanLinesFa.forEach { add("• برنامه درمانی: $it") }
        sheet.syrupScanLinesFa.forEach { add("• اسکن بطری: $it") }
      }
    drawSectionBox("داروهای فعلی، برنامه درمانی و بطری‌های اسکن‌شده", medSectionLines)

    if (sheet.growthSummaryLinesFa.isNotEmpty()) {
      drawSectionBox("روند رشد و دور سر اخیر", sheet.growthSummaryLinesFa.map { "• $it" })
    }

    if (sheet.labSummaryLinesFa.isNotEmpty()) {
      drawSectionBox("خلاصه آزمایش‌های ثبت‌شده", sheet.labSummaryLinesFa.map { "• $it" })
    }

    if (sheet.consultationNoteLinesFa.isNotEmpty()) {
      drawSectionBox("یادداشت‌ها و پیش‌نویس‌های ویزیت", sheet.consultationNoteLinesFa.map { "• $it" })
    }

    // 5. Clinical Disclaimer Footer
    val disclaimerLayout = makeRtlLayout(sheet.disclaimerFa, mutedPaint, CONTENT_WIDTH_PT)
    ensureSpace(disclaimerLayout.height + 16f)
    val dividerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = HairlineBorder.toArgb()
      strokeWidth = 0.8f
    }
    canvas.drawLine(MARGIN_PT, cursorY + 4f, PAGE_WIDTH_PT - MARGIN_PT, cursorY + 4f, dividerPaint)
    drawLayoutAt(canvas, disclaimerLayout, MARGIN_PT, cursorY + 10f)

    pdf.finishPage(currentPage)
    return pdf
  }

  private class VisitSheetPrintAdapter(
    private val sheet: ClinicalVisitSheetData,
  ) : PrintDocumentAdapter() {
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
      val info =
        PrintDocumentInfo.Builder("mano_kid_clinical_visit_sheet.pdf")
          .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
          .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
          .build()
      callback.onLayoutFinished(info, true)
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
      val pdf = buildPdfDocument(sheet)
      try {
        FileOutputStream(destination.fileDescriptor).use { out ->
          pdf.writeTo(out)
        }
        callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
      } catch (t: Throwable) {
        callback.onWriteFailed(t.localizedMessage ?: "خطا در آماده‌سازی فایل چاپی")
      } finally {
        pdf.close()
      }
    }
  }
}
