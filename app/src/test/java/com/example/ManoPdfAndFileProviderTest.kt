package com.example

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.text.Layout
import android.text.TextPaint
import androidx.core.content.FileProvider
import androidx.test.core.app.ApplicationProvider
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.ui.util.ManoSensitiveCacheCleaner
import com.example.ui.util.VisitDraftPdfHelper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.xmlpull.v1.XmlPullParser
import java.io.File
import java.io.FileOutputStream

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoPdfAndFileProviderTest {

  private fun context(): Context = ApplicationProvider.getApplicationContext()

  private class RobolectricBitmapPdfTarget : VisitDraftPdfHelper.PdfRenderTarget {
    val pages = mutableListOf<Pair<Int, Int>>()
    private var currentBitmap: Bitmap? = null

    override fun beginPage(width: Int, height: Int, pageNumber: Int): Canvas {
      pages += width to height
      val bmp = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      currentBitmap = bmp
      return Canvas(bmp)
    }

    override fun endPage() {
      currentBitmap?.recycle()
      currentBitmap = null
    }

    override fun writeTo(output: FileOutputStream) {
      val header = "%PDF-1.4\n% MANO Kid Robolectric Render Target (pages=${pages.size})\n%%EOF\n"
      output.write(header.toByteArray(Charsets.UTF_8))
    }

    override fun close() {
      currentBitmap?.recycle()
      currentBitmap = null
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
    val layout =
      VisitDraftPdfHelper.buildRtlTextLayout(
        text = "خلاصه خط زمانی تب و دارو برای بررسی پزشک یا داروساز",
        paint = paint,
        widthPx = 420,
      )
    assertTrue(layout.lineCount >= 1)
    assertEquals(Layout.DIR_RIGHT_TO_LEFT, layout.getParagraphDirection(0))
  }

  @Test
  fun generateCachedPdf_rejectsEmptyContent_writesValidMultiPagePdf_andWorksWithFileProvider() {
    val ctx = context()
    val emptySnapshot = FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList())
    val emptyResult =
      VisitDraftPdfHelper.generateCachedPdfInternal(
        context = ctx,
        titleFa = "   ",
        symptomContextFa = "",
        timelineSummaryFa = "",
        draftTextFa = "",
        parentNoteFa = "",
        childProfile = null,
        snapshot = emptySnapshot,
        targetFactory = { RobolectricBitmapPdfTarget() },
      )
    assertTrue(emptyResult.isFailure)

    val target = RobolectricBitmapPdfTarget()
    val longPersianDraft =
      (1..75).joinToString(separator = "\n") { idx ->
        "بند شماره $idx: ثبت پایش علائم کودک در خانه جهت بررسی پزشک بدون تشخیص خودکار."
      }
    val result =
      VisitDraftPdfHelper.generateCachedPdfInternal(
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
        targetFactory = { target },
      )

    assertTrue(result.isSuccess)
    val cached = result.getOrThrow()
    assertTrue(cached.pageCount >= 2)
    assertEquals(cached.pageCount, target.pages.size)
    assertTrue(target.pages.all { (w, h) -> w == 595 && h == 842 })
    assertTrue(cached.sizeBytes > 30L)
    assertTrue(cached.file.exists())
    assertEquals(VisitDraftPdfHelper.visitPdfDirectory(ctx).canonicalPath, cached.file.parentFile?.canonicalPath)
    val header = cached.file.inputStream().use { stream ->
      ByteArray(5).also { stream.read(it) }.decodeToString()
    }
    assertEquals("%PDF-", header)

    val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", cached.file)
    assertTrue(uri.toString().contains("visit_pdfs"))
  }

  @Test
  fun sensitiveCacheCleaner_removesVisitPdfSubdirLegacyFilesAndCareExports() {
    val ctx = context()
    val emptySnapshot = FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList())
    val pdf =
      VisitDraftPdfHelper.generateCachedPdfInternal(
        context = ctx,
        titleFa = "گزارش موقت",
        symptomContextFa = "سرفه خفیف",
        timelineSummaryFa = "",
        draftTextFa = "متن خلاصه",
        parentNoteFa = "",
        childProfile = null,
        snapshot = emptySnapshot,
        targetFactory = { RobolectricBitmapPdfTarget() },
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
