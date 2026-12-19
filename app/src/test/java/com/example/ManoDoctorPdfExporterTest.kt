package com.example

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.core.content.FileProvider
import androidx.test.core.app.ApplicationProvider
import com.example.domain.model.AgeBand
import com.example.domain.model.CareCardDto
import com.example.domain.model.CareCardEventDto
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.MilestoneItem
import com.example.domain.model.SourceReference
import com.example.ui.util.ManoDoctorPdfExporter
import com.example.ui.util.VisitDraftPdfHelper
import java.io.OutputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
// Match the Android 14 runtime pinned by the offline CI prefetch.
@Config(sdk = [34])
class ManoDoctorPdfExporterTest {

  private class FakePdfRenderTarget : VisitDraftPdfHelper.PdfRenderTarget {
    var pagesStarted = 0
    var pagesFinished = 0

    override fun startPage(width: Int, height: Int, pageNumber: Int): Canvas {
      pagesStarted += 1
      return Canvas(Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888))
    }

    override fun finishPage() {
      pagesFinished += 1
    }

    override fun writeTo(outputStream: OutputStream) {
      outputStream.write("%PDF-1.4\n%MANO-RTL-TEST\n%%EOF\n".toByteArray(Charsets.UTF_8))
    }

    override fun close() = Unit
  }

  private fun context(): Context = ApplicationProvider.getApplicationContext()

  @Test
  fun careCardPdf_rendersStructuredRtlDocumentInsideVisitPdfs() {
    val ctx = context()
    val target = FakePdfRenderTarget()
    val card =
      CareCardDto(
        child = "آوینا (۱۸ ماهه)",
        medicine = "شربت ایبوپروفن کودکان",
        strength = "۱۰۰ میلی‌گرم در ۵ میلی‌لیتر",
        instructions = "همراه غذا یا شیر داده شود.\nفقط با سرنگ مدرج دهانی اندازه‌گیری شود.",
        followUp = "ارزیابی تب پس از ۴۸ ساعت",
        dosageForm = "سوسپانسیون خوراکی",
        route = "خوراکی",
        doseAmount = "۴ میلی‌لیتر",
        frequency = "هر ۸ ساعت در صورت تب",
        duration = "حداکثر ۳ روز",
        precautions = "در صورت استفراغ مکرر یا بی‌حالی شدید با پزشک تماس بگیرید.",
        pharmacyNameFa = "داروخانه مرکزی مانو",
        version = 2,
        shareToken = "MANO-TEST-2026",
        events =
          listOf(
            CareCardEventDto(id = "e1", action = "send", text = "صدور کارت توسط داروساز", atMs = 1_700_000_000_000L),
            CareCardEventDto(id = "e2", action = "dose", text = "ثبت نوبت اول توسط والد", atMs = 1_700_003_600_000L),
          ),
      )

    val result = ManoDoctorPdfExporter.createCareCardPdf(ctx, card) { target }
    assertTrue(result.isSuccess)
    val cached = result.getOrThrow()
    assertTrue(cached.file.exists())
    assertTrue(cached.file.name.startsWith("mano_care_card_"))
    assertEquals(target.pagesStarted, target.pagesFinished)
    assertTrue(cached.pageCount >= 1)

    val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", cached.file)
    assertTrue(uri.toString().contains("visit_pdfs"))
  }

  @Test
  fun growthTablePdf_handlesPaginationDeltasAndEmptyGuard() {
    val ctx = context()
    val child =
      ChildProfileDemo(
        aliasFa = "رادین",
        birthDateOrAgeFa = "۲۴ ماهه",
        ageBand = AgeBand.TODDLER_1_3Y,
        weightKgText = "12.4",
        weightDateFa = "امروز",
        allergiesFa = "ندارد",
        currentMedsFa = "قطره ویتامین D3",
        consentGranted = true,
      )
    val milestone =
      MilestoneItem(
        id = "m1",
        ageBand = AgeBand.TODDLER_1_3Y,
        domainFa = "حرکتی",
        descriptionFa = "راه رفتن مستقل و دویدن ساده",
        watchOutFa = "عدم راه رفتن مستقل تا ۱۸ ماهگی",
        source = SourceReference("cdc", "CDC Milestones", "CDC", "https://www.cdc.gov", "2026"),
      )

    // Empty history & milestones must fail cleanly
    val emptyRes =
      ManoDoctorPdfExporter.createGrowthTablePdf(
        context = ctx,
        childProfile = child,
        selectedAgeBand = AgeBand.TODDLER_1_3Y,
        history = emptyList(),
        milestones = listOf(milestone),
        checkedMilestoneIds = emptySet(),
      ) { FakePdfRenderTarget() }
    assertTrue(emptyRes.isFailure)

    // 32 rows should paginate onto multiple A4 pages cleanly
    val history =
      (1..32).map { idx ->
        GrowthMeasurement(
          id = "g_$idx",
          weightKg = 6.0 + idx * 0.2,
          heightCm = 62.0 + idx * 0.8,
          recordedAtMs = 1_700_000_000_000L + idx * 86_400_000L * 15L,
        )
      }
    val target = FakePdfRenderTarget()
    val multiRes =
      ManoDoctorPdfExporter.createGrowthTablePdf(
        context = ctx,
        childProfile = child,
        selectedAgeBand = AgeBand.TODDLER_1_3Y,
        history = history,
        milestones = listOf(milestone),
        checkedMilestoneIds = setOf("m1"),
      ) { target }
    assertTrue(multiRes.isSuccess)
    val cached = multiRes.getOrThrow()
    assertTrue(cached.file.exists())
    assertTrue(cached.file.name.startsWith("mano_growth_report_"))
    assertEquals(target.pagesStarted, target.pagesFinished)
    assertTrue("Expected multi-page growth report for 32 rows", cached.pageCount >= 2)
  }
}
