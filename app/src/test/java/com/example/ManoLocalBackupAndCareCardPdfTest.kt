package com.example

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performScrollToNode
import androidx.test.core.app.ApplicationProvider
import com.example.domain.model.AgeBand
import com.example.domain.model.CareCardDto
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.ConsultationCategory
import com.example.domain.model.ConsultationRequestDemo
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.SavedSyrupScan
import com.example.domain.model.TreatmentDosageForm
import com.example.domain.model.TreatmentMedicationItem
import com.example.domain.model.VaccineRecord
import com.example.domain.model.VaccineReminderSettings
import com.example.domain.util.ManoLocalBackupEngine
import com.example.domain.util.ManoLocalBackupSnapshot
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.TimelineTempPoint
import com.example.ui.screens.MyChildScreen
import com.example.ui.theme.ManoKidsTheme
import com.example.ui.util.VisitDraftPdfHelper
import java.io.FileOutputStream
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "fa-rIR-w411dp-h915dp-xhdpi")
class ManoLocalBackupAndCareCardPdfTest {

  @get:Rule
  val composeTestRule = createComposeRule()

  private fun context(): Context = ApplicationProvider.getApplicationContext()

  private class FakePdfTarget : VisitDraftPdfHelper.PdfRenderTarget {
    val pages = mutableListOf<Pair<Int, Int>>()
    private var bmp: Bitmap? = null

    override fun beginPage(width: Int, height: Int, pageNumber: Int): Canvas {
      pages += width to height
      val created = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      bmp = created
      return Canvas(created)
    }

    override fun endPage() {
      bmp?.recycle()
      bmp = null
    }

    override fun writeTo(output: FileOutputStream) {
      output.write("%PDF-1.4\n% CareCard Test\n%%EOF\n".toByteArray(Charsets.UTF_8))
    }

    override fun close() {
      bmp?.recycle()
      bmp = null
    }
  }

  private fun sampleSnapshot(): ManoLocalBackupSnapshot =
    ManoLocalBackupSnapshot(
      childProfile =
        ChildProfileDemo(
          aliasFa = "مهراد",
          birthDateOrAgeFa = "۱۸ ماهه",
          ageBand = AgeBand.TODDLER_1_3Y,
          weightKgText = "11.5",
          weightDateFa = "امروز",
          allergiesFa = "ندارد",
          currentMedsFa = "قطره ویتامین D",
          consentGranted = true,
        ),
      childHeightCm = 82.0,
      childBirthDateEpochMs = 1_710_000_000_000L,
      feverLogs =
        listOf(
          TimelineTempPoint(
            id = "t1",
            tempCelsius = 38.4f,
            siteFa = "زیر بغل",
            timeLabelFa = "۱۰:۱۵",
            caregiverFa = "مادر",
            isSyncedCloud = true,
          ),
        ),
      doseLogs =
        listOf(
          TimelineDosePoint(
            id = "d1",
            medicationSlug = "acetaminophen-pediatric",
            medicationNameFa = "قطره استامینوفن",
            dosageFormFa = "قطره",
            volumeMlText = "1.5 mL",
            givenAtLabelFa = "۱۰:۳۰",
            isSyncedCloud = true,
          ),
        ),
      visitDrafts =
        listOf(
          DoctorVisitDraft(
            id = "v1",
            titleFa = "پیش‌نویس تب",
            symptomContextFa = "تب خفیف",
            timelineSummaryFa = "۱ نوبت تب",
            draftTextFa = "خلاصه آماده ویزیت",
            isSyncedCloud = true,
          ),
        ),
      vaccineRecords =
        listOf(
          VaccineRecord(
            id = "vac_1",
            vaccineId = "mmr_12m",
            administeredDateEpochMs = 1_720_000_000_000L,
            isSyncedCloud = true,
          ),
        ),
      vaccineReminders = VaccineReminderSettings(enabled = true, leadDaysBefore = 3, notifyOverdue = true),
      syrupScans =
        listOf(
          SavedSyrupScan(
            id = "s1",
            drugNameFa = "شربت ایبوپروفن کودکان",
            activeIngredientKey = "IBUPROFEN",
            dosageForm = "SUSPENSION",
            mgAmount = 100.0,
            perMlAmount = 5.0,
            mgPerMl = 20.0,
            matchedFormulationId = "ibu_100_5",
            confidenceLevel = "HIGH",
            concentrationDisplayFa = "۱۰۰ mg / ۵ mL",
            safetyNoteFa = "با سرنگ مدرج",
            confirmedByParent = true,
            isSyncedCloud = true,
          ),
        ),
      treatmentPlan =
        PediatricTreatmentPlan(
          pharmacyNameFa = "داروخانه نمونه",
          pharmacistBadgeFa = "تأیید رسمی داروساز شماره ۴۲",
          smartRemindersEnabled = true,
          medications =
            listOf(
              TreatmentMedicationItem(
                id = "m1",
                nameWithStrengthFa = "قطره استامینوفن ۱۰۰mg/mL",
                form = TreatmentDosageForm.DROPS,
                doseAmountFa = "۱.۵ mL",
                scheduleLabelFa = "هر ۶ ساعت در تب",
              ),
            ),
        ),
      offlineQuestions =
        listOf(
          ConsultationRequestDemo(
            id = "q1",
            category = ConsultationCategory.SYMPTOMS,
            childAgeBand = AgeBand.TODDLER_1_3Y,
            questionSummaryFa = "تب ۳۸ درجه پس از واکسن",
            hasUrgentFlag = false,
            status = ConsultationStatus.REVIEWED,
            createdAtLabelFa = "دیروز",
            pharmacyId = "pharm_1",
            careCard =
              CareCardDto(
                child = "مهراد",
                medicine = "قطره استامینوفن",
                strength = "100 mg/mL",
                instructions = "مطابق وزن",
                followUp = "۲۴ ساعت",
              ),
          ),
        ),
      growthHistory = listOf(GrowthMeasurement(id = "g1", weightKg = 11.5, heightCm = 82.0)),
    )

  @Test
  fun encryptedBackup_roundTrip_enforcesGovernanceResetAndRejectsTampering() {
    val passphrase = "mano-kid-safe-pass-2026"
    val encrypted = ManoLocalBackupEngine.createEncryptedBackup(sampleSnapshot(), passphrase).getOrThrow()

    // Short passphrase rejected
    assertTrue(ManoLocalBackupEngine.createEncryptedBackup(sampleSnapshot(), "short").isFailure)

    // Wrong passphrase rejected
    assertTrue(ManoLocalBackupEngine.openEncryptedBackup(encrypted, "wrong-passphrase-2026").isFailure)

    // Envelope metadata tampering fails GCM AAD check
    val parsedJson = Json.parseToJsonElement(encrypted).jsonObject
    val tampered = encrypted.replace("\"iterations\":600000", "\"iterations\":1000")
    assertTrue(ManoLocalBackupEngine.openEncryptedBackup(tampered, passphrase).isFailure)
    assertEquals("mano-android-local-backup", parsedJson["format"]?.jsonPrimitive?.content)

    // Valid decrypt strips clinical authority & reminders while keeping historical parent data
    val restored = ManoLocalBackupEngine.openEncryptedBackup(encrypted, passphrase).getOrThrow()
    assertEquals("مهراد", restored.childProfile?.aliasFa)
    assertEquals(1, restored.feverLogs.size)
    assertEquals(1, restored.doseLogs.size)
    assertEquals(1, restored.syrupScans.size)
    assertEquals(1, restored.growthHistory.size)
    assertFalse(restored.feverLogs.first().isSyncedCloud)
    assertFalse(restored.doseLogs.first().isSyncedCloud)
    assertFalse(restored.visitDrafts.first().isSyncedCloud)
    assertFalse(restored.vaccineRecords.first().isSyncedCloud)
    assertFalse(restored.syrupScans.first().confirmedByParent)
    assertFalse(restored.syrupScans.first().isSyncedCloud)
    assertFalse(restored.vaccineReminders.enabled)
    assertFalse(restored.treatmentPlan.smartRemindersEnabled)
    assertTrue(restored.treatmentPlan.pharmacistBadgeFa.contains("نیازمند تطبیق"))
    assertEquals(ConsultationStatus.PENDING, restored.offlineQuestions.first().status)
    assertNull(restored.offlineQuestions.first().pharmacyId)
    assertNull(restored.offlineQuestions.first().careCard)
    assertEquals("تب ۳۸ درجه پس از واکسن", restored.offlineQuestions.first().questionSummaryFa)
  }

  @Test
  fun exportCareCardPdf_writesValidPdfInsideVisitPdfSubdir() {
    val ctx = context()
    val sampleCard =
      CareCardDto(
        child = "مهراد (۱۸ ماهه)",
        medicine = "قطره استامینوفن کودکان",
        strength = "۱۰۰ میلی‌گرم در ۱ میلی‌لیتر",
        instructions = "با سرنگ مدرج دهانی اندازه‌گیری شود.",
        followUp = "۲۴ ساعت آینده",
        dosageForm = "قطره خوراکی",
        route = "خوراکی",
        doseAmount = "۱.۵ میلی‌لیتر",
        frequency = "هر ۶ ساعت در صورت تب",
        duration = "۴۸ ساعت",
        precautions = "در صورت تشنج یا بی‌حالی شدید بلافاصله با ۱۱۵ تماس بگیرید.",
        pharmacyNameFa = "داروخانه آموزشی مانو",
        version = 2,
        isEducationalSample = true,
      )
    val result = VisitDraftPdfHelper.exportCareCardPdfInternal(ctx, sampleCard) { FakePdfTarget() }
    assertTrue(result.isSuccess)
    val cached = result.getOrThrow()
    assertTrue(cached.file.exists())
    assertTrue(cached.file.name.startsWith("care_card_"))
    assertEquals(VisitDraftPdfHelper.visitPdfDirectory(ctx).canonicalPath, cached.file.parentFile?.canonicalPath)
    val header = cached.file.inputStream().use { stream -> ByteArray(5).also { stream.read(it) }.decodeToString() }
    assertEquals("%PDF-", header)

    // Empty card rejected
    val emptyCard = CareCardDto(child = "", medicine = "", strength = "", instructions = "", followUp = "")
    assertTrue(VisitDraftPdfHelper.exportCareCardPdfInternal(ctx, emptyCard) { FakePdfTarget() }.isFailure)
  }

  @Test
  fun myChildScreen_displaysEncryptedLocalBackupControls() {
    composeTestRule.setContent {
      ManoKidsTheme {
        MyChildScreen(
          profile = null,
          exportedJson = null,
          onSaveProfile = { _, _, _, _, _, _, _, _ -> },
          onExportSummary = {},
          onDeleteProfile = {},
        )
      }
    }

    composeTestRule.onNodeWithTag("my_child_list").performScrollToNode(hasTestTag("android_local_backup_card"))
    composeTestRule.onNodeWithTag("android_local_backup_card").assertIsDisplayed()
    composeTestRule.onNodeWithTag("android_backup_export_btn").assertIsDisplayed()
    composeTestRule.onNodeWithTag("android_backup_import_btn").assertIsDisplayed()
  }
}
