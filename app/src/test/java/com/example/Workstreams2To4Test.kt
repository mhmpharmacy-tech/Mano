package com.example

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.test.core.app.ApplicationProvider
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.util.CheckpointObservationStatus
import com.example.domain.util.DevelopmentalCheckpoints
import com.example.domain.util.DevelopmentalPreVisitState
import com.example.domain.util.MedicationVerificationAudit
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.domain.util.VerificationAuditFilter
import com.example.ui.components.ClinicVisitSheetExporter
import com.example.ui.components.ClinicVisitSheetOptions
import com.example.ui.components.PharmacyClinicSummaryData
import com.example.ui.util.VisitDraftPdfHelper
import java.io.OutputStream
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class Workstreams2To4Test {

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
      outputStream.write("%PDF-1.4\n% Workstreams2To4 Fake PDF pages=$pagesStarted\n%%EOF\n".toByteArray())
    }

    override fun close() {
      bitmap?.recycle()
      bitmap = null
    }
  }

  private fun sampleSummary(
    alias: String = "کیان",
    pastMedicalHistoryFa: String = "تشنج تب‌دار قبلی",
  ): PharmacyClinicSummaryData =
    PharmacyClinicSummaryData(
      childAliasFa = alias,
      ageLabelFa = "۲ سال",
      weightLabelFa = "۱۲٫۵ کیلوگرم",
      allergiesFa = "ندارد",
      currentMedsFa = "ثبت‌نشده",
      latestFeverLabelFa = "۳۸٫۲ درجه • ۱۰:۰۰ (زیر بغل)",
      peakFeverLabelFa = "۳۸٫۹ درجه",
      recentDosesSummaryFa = listOf("استامینوفن (۵ میلی‌لیتر)"),
      nextSafeDoseLinesFa = emptyList(),
      redFlagNoticeFa = null,
      plainTextFa = "خلاصه پایه برای مرور پزشک و داروساز",
      pastMedicalHistoryFa = pastMedicalHistoryFa,
    )

  @Test
  fun developmentalCheckpoints_covers12Windows_andSummarizesNonDiagnostically() {
    assertEquals(12, DevelopmentalCheckpoints.WINDOWS.size)
    assertEquals(2, DevelopmentalCheckpoints.recommendWindow(2.0).months)
    assertEquals(18, DevelopmentalCheckpoints.recommendWindow(18.0).months)
    assertEquals(60, DevelopmentalCheckpoints.recommendWindow(60.0).months)
    assertEquals(12, DevelopmentalCheckpoints.recommendWindow(null).months) // internal placeholder only
    assertEquals(2, DevelopmentalCheckpoints.recommendWindow(3.0).months)
    assertEquals(9, DevelopmentalCheckpoints.recommendWindow(10.0).months)
    assertEquals(18, DevelopmentalCheckpoints.recommendWindow(20.0).months)
    assertEquals(36, DevelopmentalCheckpoints.recommendWindow(47.0).months)
    for (halfMonth in 4..143) {
      val age = halfMonth / 2.0
      assertTrue(DevelopmentalCheckpoints.recommendWindow(age).months <= age)
    }

    val win18 = DevelopmentalCheckpoints.recommendWindow(18.0)
    val summary = DevelopmentalCheckpoints.summarize(
      window = win18,
      state = DevelopmentalPreVisitState(
        statuses = mapOf(
          win18.items[0].id to CheckpointObservationStatus.OBSERVED,
          win18.items[1].id to CheckpointObservationStatus.DISCUSS_WITH_DOCTOR,
          win18.items[2].id to CheckpointObservationStatus.NOT_YET,
        ),
        regressionConcern = true,
        parentNotesFa = "نیاز به مرور کلمات ساده در ویزیت",
      ),
    )

    assertEquals(1, summary.observedCount)
    assertEquals(1, summary.discussCount)
    assertEquals(1, summary.notYetCount)
    assertTrue(summary.regressionConcern)
    assertTrue(summary.summaryLinesFa.any { it.contains("منتظر ویزیت دوره‌ای بعدی نمانید") })
    assertTrue(summary.nonDiagnosticDisclaimerFa.contains("تشخیص یا نمره‌دهی پزشکی محسوب نمی‌شود"))
    assertTrue(summary.summaryLinesFa.any { it.contains("افت یا از دست رفتن مهارت قبلی") })
    assertTrue(summary.summaryLinesFa.any { it.contains("نیاز به مرور کلمات ساده") })
  }

  @Test
  fun clinicVisitSheetExporter_filters24hVs72h_rendersVectorSvg_escapesHtml_andExportsNativePdf() {
    val nowMs = 1_796_731_200_000L
    val temps = listOf(
      TimelineTempPoint(
        id = "t_old",
        tempCelsius = 39.5f,
        siteFa = "زیر بغل <script>evil()</script>",
        timeLabelFa = "۴۸س پیش",
        caregiverFa = "پدر",
        noteFa = "",
        timestampMs = nowMs - 48L * 3_600_000L,
      ),
      TimelineTempPoint(
        id = "t_recent",
        tempCelsius = 38.2f,
        siteFa = "زیر بغل",
        timeLabelFa = "۰۹:۳۰",
        caregiverFa = "مادر",
        noteFa = "",
        timestampMs = nowMs - 4L * 3_600_000L,
      ),
    )
    val doses = listOf(
      TimelineDosePoint(
        id = "d_old",
        medicationSlug = "ibuprofen",
        medicationNameFa = "ایبوپروفن ۴۸س",
        dosageFormFa = "شربت",
        volumeMlText = "۴ میلی‌لیتر",
        timestampMs = nowMs - 49L * 3_600_000L,
        givenAtLabelFa = "۰۸:۰۰",
        caregiverFa = "پدر",
      ),
      TimelineDosePoint(
        id = "d_recent",
        medicationSlug = "acetaminophen",
        medicationNameFa = "استامینوفن اخیر",
        dosageFormFa = "شربت",
        volumeMlText = "۵ میلی‌لیتر",
        timestampMs = nowMs - 3L * 3_600_000L,
        givenAtLabelFa = "۱۰:۳۰",
        caregiverFa = "مادر",
      ),
    )

    val win24 = DevelopmentalCheckpoints.recommendWindow(24.0)
    val devSummary = DevelopmentalCheckpoints.summarize(
      win24,
      DevelopmentalPreVisitState(
        statuses = mapOf(win24.items[0].id to CheckpointObservationStatus.OBSERVED),
        regressionConcern = true,
        parentNotesFa = "یادداشت <script>xss()</script>",
      ),
    )

    val bundle24 = ClinicVisitSheetExporter.build(
      summary = sampleSummary("باربد <script>alert(1)</script>"),
      suspensions = emptyList(),
      cabinetItems = emptyList(),
      latestOrs = null,
      nowMs = nowMs,
      tempPoints = temps,
      dosePoints = doses,
      developmentalSummary = devSummary,
      options = ClinicVisitSheetOptions(windowHours = 24),
    )

    assertEquals(24, bundle24.windowHours)
    assertEquals(1, bundle24.filteredTempPoints.size)
    assertTrue(bundle24.feverCurveSvg.startsWith("<svg"))
    assertTrue(bundle24.regressionConcern)
    assertTrue(bundle24.printableHtmlFa.contains("نگرانی از افت مهارت تکاملی"))
    assertFalse(bundle24.printableHtmlFa.contains("<script>alert(1)</script>"))
    assertFalse(bundle24.printableHtmlFa.contains("<script>xss()</script>"))

    val bundle72 = ClinicVisitSheetExporter.build(
      summary = sampleSummary(),
      suspensions = emptyList(),
      cabinetItems = emptyList(),
      latestOrs = null,
      nowMs = nowMs,
      tempPoints = temps,
      dosePoints = doses,
      developmentalSummary = devSummary,
      options = ClinicVisitSheetOptions(
        windowHours = 72,
        includeDevelopmentalChecklist = false,
      ),
    )

    assertEquals(72, bundle72.windowHours)
    assertEquals(2, bundle72.filteredTempPoints.size)
    assertEquals(2, bundle72.filteredDosePoints.size)
    assertTrue(bundle72.fullPlainTextFa.contains("گزارش ۷۲ ساعته تب و تب‌برها"))
    assertFalse(bundle72.regressionConcern)
    assertTrue(bundle72.developmentalSummaryLinesFa.isEmpty())

    val ctx = context()
    val target = FakePdfRenderTarget()
    val pdfRes = ClinicVisitSheetExporter.exportNativePdfFile(
      context = ctx,
      bundle = bundle72,
      summary = sampleSummary(),
      targetFactory = { target },
    )
    assertTrue(pdfRes.isSuccess)
    val cached = pdfRes.getOrThrow()
    assertTrue(cached.file.exists())
    assertTrue(cached.sizeBytes > 0L)
    assertTrue(target.pagesStarted >= 1)
    assertEquals(
      VisitDraftPdfHelper.visitPdfDirectory(ctx).canonicalPath,
      cached.file.parentFile?.canonicalPath,
    )
  }

  @Test
  fun medicationVerificationAudit_keepsConflictAndQuarantineItemsNonPublishable() {
    val metrics = MedicationVerificationAudit.METRICS
    assertEquals(10, metrics.familyMonographsCount)
    assertEquals(30, metrics.pharmacistKbCount)
    assertEquals(33, metrics.iranianDossiersCount)
    assertEquals(30, metrics.provisionalStorageCount)
    assertEquals(26, metrics.reconstitutionLeafletsPending)
    assertEquals(37, metrics.reconstitutionTotalSkus)
    assertEquals(2, metrics.quarantinedWatermarkPhotos)
    assertEquals(3, metrics.blockedFormulaAssets)

    val conflictHolds = MedicationVerificationAudit.filter(VerificationAuditFilter.CONFLICT_HOLD)
    assertTrue(conflictHolds.any { it.id == "audit_fefol_kids_iron_conflict" })
    assertTrue(conflictHolds.any { it.id == "audit_asmavit_identity" })
    assertTrue(conflictHolds.any { it.id == "audit_al110_vs_nan_lf" })
    assertTrue(conflictHolds.any { it.id == "audit_cef_coamox_storage" })
    assertTrue(conflictHolds.all { !it.publishToFamilyAllowed })

    val quarantine = MedicationVerificationAudit.filter(VerificationAuditFilter.PHOTO_QUARANTINE)
    assertEquals(2, quarantine.size)
    assertTrue(quarantine.all { !it.publishToFamilyAllowed })

    val digest = MedicationVerificationAudit.buildDigestFa()
    assertTrue(digest.contains("محدود به داروساز"))
    assertTrue(digest.contains("Fefol Kids"))
    assertTrue(digest.contains("26/37"))
  }

  @Test
  fun childProfilePastMedicalHistory_serializesAndEscapesInVisitSheet() {
    val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    val profile = ChildProfileDemo(
      aliasFa = "مهراد",
      birthDateOrAgeFa = "۱۸ ماه",
      ageBand = AgeBand.TODDLER_1_3Y,
      weightKgText = "11.5",
      weightDateFa = "امروز",
      allergiesFa = "پنی‌سیلین",
      currentMedsFa = "قطره آهن",
      consentGranted = true,
      ageMonthsExact = 18,
      pastMedicalHistoryFa = "آسم خفیف و تشنج تب‌دار",
    )
    val encoded = json.encodeToString(ChildProfileDemo.serializer(), profile)
    val decoded = json.decodeFromString(ChildProfileDemo.serializer(), encoded)
    assertEquals("آسم خفیف و تشنج تب‌دار", decoded.pastMedicalHistoryFa)
    assertEquals(18, decoded.ageMonthsExact)

    val summary = sampleSummary(
      alias = "مهراد",
      pastMedicalHistoryFa = "تشنج تب‌دار قبلی <script>hist()</script>",
    )
    val bundle = ClinicVisitSheetExporter.build(
      summary = summary,
      suspensions = emptyList(),
      cabinetItems = emptyList(),
      latestOrs = null,
      options = ClinicVisitSheetOptions(includeFeverAndDoses = false, includeDevelopmentalChecklist = false),
    )
    assertTrue(bundle.fullPlainTextFa.contains("سابقه بیماری‌های قبلی: تشنج تب‌دار قبلی"))
    assertTrue(bundle.printableHtmlFa.contains("سابقه بیماری‌های قبلی"))
    assertFalse(bundle.printableHtmlFa.contains("<script>hist()</script>"))
  }
}
