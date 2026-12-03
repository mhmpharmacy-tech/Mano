package com.example

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.core.content.FileProvider
import androidx.test.core.app.ApplicationProvider
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.ui.util.ClinicalReportPdfHelper
import com.example.ui.util.ManoSensitiveCacheCleaner
import com.example.ui.util.VisitDraftPdfHelper
import java.io.File
import java.io.OutputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.xmlpull.v1.XmlPullParser

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoPdfAndFileProviderTest {

  private fun context(): Context = ApplicationProvider.getApplicationContext()

  private class FakePdfRenderTarget : VisitDraftPdfHelper.PdfRenderTarget {
    private var bitmap: Bitmap? = null
    var pagesStarted = 0

    override fun startPage(width: Int, height: Int, pageNumber: Int): Canvas {
      pagesStarted += 1
      val bmp = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      bitmap = bmp
      return Canvas(bmp)
    }

    override fun finishPage() {
      bitmap?.recycle()
      bitmap = null
    }

    override fun writeTo(outputStream: OutputStream) {
      outputStream.write("%PDF-1.4\n% Fake PDF pages=$pagesStarted\n%%EOF\n".toByteArray())
    }

    override fun close() {
      bitmap?.recycle()
      bitmap = null
    }
  }

  @Test
  fun fileProviderPaths_restrictsToSubdirectoriesWithoutRootExposure() {
    val ctx = context()
    val parser = ctx.resources.getXml(R.xml.file_paths)
    val declaredPaths = mutableListOf<Pair<String, String>>()
    var eventType = parser.eventType
    while (eventType != XmlPullParser.END_DOCUMENT) {
      if (eventType == XmlPullParser.START_TAG && parser.name != "paths") {
        val pathAttr = parser.getAttributeValue(null, "path") ?: ""
        declaredPaths += parser.name to pathAttr
      }
      eventType = parser.next()
    }
    parser.close()

    assertTrue(declaredPaths.isNotEmpty())
    assertTrue(declaredPaths.none { (_, path) -> path == "." || path.isBlank() || path == "/" })
    assertTrue(declaredPaths.any { (tag, path) -> tag == "cache-path" && path == "visit_pdfs/" })
    assertTrue(declaredPaths.any { (tag, path) -> tag == "files-path" && path == "care_exports/" })
  }

  @Test
  fun resolvePdfOutputFile_confinesPathInsideVisitPdfSubdirectory() {
    val ctx = context()
    val pdfDirCanonical = VisitDraftPdfHelper.visitPdfDirectory(ctx).canonicalPath
    val resolved = VisitDraftPdfHelper.resolvePdfOutputFile(ctx, "../../evil/../../secret_note.pdf")

    assertTrue(resolved.canonicalPath.startsWith("$pdfDirCanonical${File.separator}"))
    assertEquals("secret_note.pdf", resolved.name)
  }

  @Test
  fun rtlTextLayout_usesRightToLeftParagraphDirectionForPersian() {
    val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 14f }
    val text = "خلاصه خط زمانی تب و دارو برای بررسی پزشک یا داروساز"
    val layout =
      StaticLayout.Builder.obtain(text, 0, text.length, paint, 420)
        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
        .build()
    assertTrue(layout.lineCount >= 1)
    assertEquals(Layout.DIR_RIGHT_TO_LEFT, layout.getParagraphDirection(0))
  }

  @Test
  fun generateCachedPdf_rejectsEmptyContent_writesMultiPagePdf_andWorksWithFileProvider() {
    val ctx = context()
    val emptySnapshot = FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList())
    val emptyResult =
      VisitDraftPdfHelper.generateCachedPdf(
        context = ctx,
        titleFa = "   ",
        symptomContextFa = "",
        timelineSummaryFa = "",
        draftTextFa = "",
        parentNoteFa = "",
        childProfile = null,
        snapshot = emptySnapshot,
      )
    assertTrue(emptyResult.isFailure)

    val longPersianDraft =
      (1..75).joinToString(separator = "\n") { idx ->
        "بند شماره $idx: ثبت پایش علائم کودک در خانه جهت بررسی پزشک بدون تشخیص خودکار."
      }
    val result =
      VisitDraftPdfHelper.generateCachedPdf(
        context = ctx,
        titleFa = "پیش‌نویس ویزیت تب کودک",
        symptomContextFa = "تب خفیف بدون علائم هشدار فوری",
        timelineSummaryFa = "آخرین دمای ثبت‌شده ۳۸٫۲ درجه زیر بغل",
        draftTextFa = longPersianDraft,
        parentNoteFa = "نوشیدن مایعات کافی بوده است.",
        childProfile =
          ChildProfileDemo(
            aliasFa = "مهراد",
            birthDateOrAgeFa = "۲۴ ماه",
            ageBand = AgeBand.TODDLER_1_3Y,
            weightKgText = "12.5",
            weightDateFa = "امروز",
            allergiesFa = "ندارد",
            currentMedsFa = "قطره ویتامین D",
            consentGranted = true,
          ),
        snapshot = emptySnapshot,
        targetFactory = { FakePdfRenderTarget() },
      )

    assertTrue(result.isSuccess)
    val cached = result.getOrThrow()
    assertTrue(cached.pageCount >= 2)
    assertTrue(cached.file.exists())
    assertEquals(VisitDraftPdfHelper.visitPdfDirectory(ctx).canonicalPath, cached.file.parentFile?.canonicalPath)

    val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", cached.file)
    assertTrue(uri.toString().contains("visit_pdfs"))
  }

  @Test
  fun clinicalReportPdf_writesInsideVisitPdfSubdir_andSensitiveCleanerRemovesAllSensitiveCaches() {
    val ctx = context()
    val pdf =
      ClinicalReportPdfHelper.createClinicalReportPdf(
        context = ctx,
        filePrefix = "report_test",
        titleFa = "گزارش موقت",
        subtitleFa = "سرفه خفیف",
        badgeFa = "پایش خانگی",
        bodyTextFa = "متن خلاصه",
        targetFactory = { FakePdfRenderTarget() },
      ).getOrThrow()

    val exportDir = File(ctx.filesDir, "care_exports").apply { mkdirs() }
    val exportFile = File(exportDir, "summary.json").apply { writeText("{}") }
    val legacyPdf = File(ctx.cacheDir, "mano_legacy.pdf").apply { writeText("legacy") }

    assertTrue(pdf.file.exists())
    assertTrue(exportFile.exists())
    assertTrue(legacyPdf.exists())

    val cleared = ManoSensitiveCacheCleaner.clear(ctx)
    assertTrue(cleared)
    assertFalse(pdf.file.exists())
    assertFalse(File(ctx.cacheDir, "visit_pdfs").exists())
    assertFalse(exportDir.exists())
    assertFalse(legacyPdf.exists())
  }
}
