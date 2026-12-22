package com.example

import android.graphics.Bitmap
import com.example.domain.ai.AiGatewayConfig
import com.example.domain.ai.AiGatewayTransport
import com.example.domain.ai.AiTransportRequest
import com.example.domain.ai.ManoRestrictedAiGateway
import com.example.domain.ai.ModelCatalog
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.SavedSyrupScan
import com.example.domain.util.LiquidFormulationId
import com.example.ui.viewmodel.ManoSyrupScannerViewModel
import com.example.ui.viewmodel.SyrupScannerLabelsFa
import com.example.ui.viewmodel.SyrupScannerUiState
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ManoSyrupScannerViewModelTest {
  private val sampleChild =
    ChildProfileDemo(
      aliasFa = "آرتین",
      ageBand = AgeBand.TODDLER_1_3Y,
      birthDateOrAgeFa = "۱۸ ماهه",
      weightKgText = "12",
      weightDateFa = "امروز",
      allergiesFa = "",
      currentMedsFa = "",
      consentGranted = true,
    )

  private fun tinyBitmap(): Bitmap = Bitmap.createBitmap(16, 16, Bitmap.Config.ARGB_8888)

  @Test
  fun persianLabels_translateAllIngredientsFormsAndConfidenceLevels() {
    assertEquals("استامینوفن", SyrupScannerLabelsFa.ingredientLabel("ACETAMINOPHEN"))
    assertEquals("ایبوپروفن", SyrupScannerLabelsFa.ingredientLabel("IBUPROFEN"))
    assertEquals("ستیریزین", SyrupScannerLabelsFa.ingredientLabel("CETIRIZINE"))
    assertEquals("نامشخص", SyrupScannerLabelsFa.ingredientLabel("UNKNOWN"))

    assertEquals("قطره", SyrupScannerLabelsFa.dosageFormLabel("DROPS"))
    assertEquals("شربت", SyrupScannerLabelsFa.dosageFormLabel("SYRUP"))
    assertEquals("سوسپانسیون", SyrupScannerLabelsFa.dosageFormLabel("SUSPENSION"))
    assertEquals("نامشخص", SyrupScannerLabelsFa.dosageFormLabel("UNKNOWN"))

    assertEquals("خوانش واضح", SyrupScannerLabelsFa.confidenceLabel("HIGH"))
    assertEquals("نیازمند بررسی دقیق", SyrupScannerLabelsFa.confidenceLabel("REQUIRE_REVIEW"))
  }

  @Test
  fun updateStrength_clearingMgClearsConcentrationResetsParentVerificationAndBlocksSave() {
    val vm = ManoSyrupScannerViewModel(gateway = ManoRestrictedAiGateway(transport = object : AiGatewayTransport {
      override suspend fun generateStructuredJson(request: AiTransportRequest): String = "{}"
    }))

    vm.selectCalibratedPreset(LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5, sampleChild, null)
    vm.setParentVerified(true)
    assertNotNull(vm.buildConfirmedSavedScan())

    vm.updateStrength(mgAmount = null, perMlAmount = 5.0, childProfile = sampleChild, birthDateEpochMs = null)
    val review = vm.uiState.value as SyrupScannerUiState.Review
    assertNull(review.analysis.mgAmount)
    assertNull(review.analysis.mgPerMl)
    assertFalse(review.analysis.parentVerified)
    assertEquals("نامشخص", review.analysis.concentrationDisplayFa)
    assertNull(vm.buildConfirmedSavedScan())
  }

  @Test
  fun labelDisplayDoesNotRoundOrInventConcentration() {
    val vm = ManoSyrupScannerViewModel(gateway = ManoRestrictedAiGateway(transport = object : AiGatewayTransport {
      override suspend fun generateStructuredJson(request: AiTransportRequest): String = "{}"
    }))
    vm.selectCalibratedPreset(LiquidFormulationId.ACETAMINOPHEN_DROPS_100, sampleChild, null)
    vm.updateStrength(mgAmount = 0.125, perMlAmount = 0.05, childProfile = sampleChild, birthDateEpochMs = null)
    val first = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertEquals("0.125 mg / 0.05 mL", first.concentrationDisplayFa)
    assertFalse(first.mixUpWarningFa.orEmpty().contains("۱۰۰"))
    vm.selectCalibratedPreset(LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5, sampleChild, null)
    vm.updateStrength(mgAmount = 150.0, perMlAmount = 5.0, childProfile = sampleChild, birthDateEpochMs = null)
    val second = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertEquals("150 mg / 5 mL", second.concentrationDisplayFa)
    assertFalse(second.mixUpWarningFa.orEmpty().contains("۱۶۰"))
    vm.updateStrength(mgAmount = 320.0, perMlAmount = 10.0, childProfile = sampleChild, birthDateEpochMs = null)
    val equivalentRatio = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertEquals("320 mg / 10 mL", equivalentRatio.concentrationDisplayFa)
    assertFalse(equivalentRatio.mixUpWarningFa.orEmpty().contains("۱۶۰"))
    assertTrue(equivalentRatio.mixUpWarningFa.orEmpty().contains("عدد و واحد"))
  }

  @Test
  fun highRiskMixUpWarnings_triggerForAcetaminophenDropsAndIbuprofen() {
    val vm = ManoSyrupScannerViewModel(gateway = ManoRestrictedAiGateway(transport = object : AiGatewayTransport {
      override suspend fun generateStructuredJson(request: AiTransportRequest): String = "{}"
    }))

    vm.selectCalibratedPreset(LiquidFormulationId.ACETAMINOPHEN_DROPS_100, sampleChild, null)
    val dropsReview = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertTrue(dropsReview.isHighRiskMixUp)
    assertNotNull(dropsReview.mixUpWarningFa)
    assertTrue(dropsReview.mixUpWarningFa!!.contains("قطره"))

    vm.selectCalibratedPreset(LiquidFormulationId.IBUPROFEN_SYRUP_100_5, sampleChild, null)
    val ibuReview = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertTrue(ibuReview.isHighRiskMixUp)
    assertNotNull(ibuReview.mixUpWarningFa)
    assertTrue(ibuReview.mixUpWarningFa!!.contains("۶ ماه"))
  }

  @Test
  fun analyzeBitmap_populatesReviewWithPreview_andKeepPreviewPreservesBottlePhoto() = runBlocking {
    val validJson = """
      {
        "drugNameFa": "قطره استامینوفن کودکان",
        "activeIngredientKey": "ACETAMINOPHEN",
        "dosageForm": "DROPS",
        "mgAmount": 100.0,
        "perMlAmount": 1.0,
        "mgPerMl": 100.0,
        "confidenceLevel": "HIGH",
        "concentrationDisplayFa": "۱۰۰ mg / ۱ mL",
        "safetyNoteFa": "غلظت قطره را قبل از مصرف تطبیق دهید.",
        "missingFields": [],
        "requiresHumanReview": true
      }
    """.trimIndent()
    val gateway = ManoRestrictedAiGateway(
      transport = object : AiGatewayTransport {
        override suspend fun generateStructuredJson(request: AiTransportRequest): String = validJson
      },
      config = AiGatewayConfig(maxRetries = 0),
    )
    val vm = ManoSyrupScannerViewModel(gateway = gateway)
    val bmp = tinyBitmap()

    vm.analyzeBitmap(bmp, sampleChild, null)
    // Flush Robolectric main looper while background compression + gateway coroutine completes
    var attempts = 0
    while (vm.uiState.value !is SyrupScannerUiState.Review && attempts < 60) {
      org.robolectric.shadows.ShadowLooper.idleMainLooper()
      Thread.sleep(25)
      org.robolectric.shadows.ShadowLooper.idleMainLooper()
      attempts++
    }

    assertNotNull(vm.capturedPreview.value)
    val review = vm.uiState.value as SyrupScannerUiState.Review
    assertEquals("ACETAMINOPHEN", review.analysis.activeIngredientKey)
    assertEquals("DROPS", review.analysis.dosageForm)
    assertEquals(LiquidFormulationId.ACETAMINOPHEN_DROPS_100.id, review.analysis.matchedFormulationId)
    assertFalse(review.analysis.parentVerified)

    // Keep preview when transitioning to manual entry from photo
    vm.startManualFallback(sampleChild, null, keepPreview = true)
    assertNotNull(vm.capturedPreview.value)

    // Reset clears both preview and state
    vm.reset()
    assertNull(vm.capturedPreview.value)
    assertTrue(vm.uiState.value is SyrupScannerUiState.Idle)
  }

  @Test
  fun loadSavedScan_alwaysRequiresFreshParentVerification() {
    val vm = ManoSyrupScannerViewModel(gateway = ManoRestrictedAiGateway(transport = object : AiGatewayTransport {
      override suspend fun generateStructuredJson(request: AiTransportRequest): String = "{}"
    }))
    val saved = SavedSyrupScan(
      id = "scan_test_1",
      drugNameFa = "شربت استامینوفن",
      activeIngredientKey = "ACETAMINOPHEN",
      dosageForm = "SYRUP",
      mgAmount = 120.0,
      perMlAmount = 5.0,
      mgPerMl = 24.0,
      matchedFormulationId = LiquidFormulationId.ACETAMINOPHEN_SYRUP_120_5.id,
      confidenceLevel = "HIGH",
      concentrationDisplayFa = "۱۲۰ mg / ۵ mL",
      safetyNoteFa = "تأییدشده",
      confirmedByParent = true,
    )

    vm.loadSavedScan(saved, sampleChild, null)
    val review = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertFalse(review.parentVerified)
    assertNull(vm.buildConfirmedSavedScan())
  }

  @Test
  fun mismatchedStrengthAndFormNeverSelectCalibratedDose() {
    val vm = ManoSyrupScannerViewModel(gateway = ManoRestrictedAiGateway(transport = object : AiGatewayTransport {
      override suspend fun generateStructuredJson(request: AiTransportRequest): String = "{}"
    }))
    vm.selectCalibratedPreset(LiquidFormulationId.CETIRIZINE_SYRUP_5_5, sampleChild, null)
    vm.updateStrength(10.0, 5.0, sampleChild, null)
    var review = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertEquals("CUSTOM_UNVERIFIED", review.matchedFormulationId)
    assertNull(review.dosePreview)
    vm.updateStrength(5.0, 5.0, sampleChild, null)
    vm.editExtraction(dosageForm = "UNKNOWN", childProfile = sampleChild)
    review = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertEquals("CUSTOM_UNVERIFIED", review.matchedFormulationId)
    vm.updateStrength(Double.POSITIVE_INFINITY, 5.0, sampleChild, null)
    vm.setParentVerified(true)
    assertNull(vm.buildConfirmedSavedScan())
  }

  @Test
  fun savedScanRatioMustAgreeAndChildContextInvalidatesConfirmation() {
    val vm = ManoSyrupScannerViewModel(gateway = ManoRestrictedAiGateway(transport = object : AiGatewayTransport {
      override suspend fun generateStructuredJson(request: AiTransportRequest): String = "{}"
    }))
    vm.selectCalibratedPreset(LiquidFormulationId.CETIRIZINE_SYRUP_5_5, sampleChild, null)
    vm.setParentVerified(true)
    val saved = requireNotNull(vm.buildConfirmedSavedScan())
    vm.refreshChildContext(sampleChild.copy(weightKgText = "13"), null)
    assertFalse((vm.uiState.value as SyrupScannerUiState.Review).analysis.parentVerified)
    assertNull(vm.buildConfirmedSavedScan())
    vm.loadSavedScan(saved.copy(mgPerMl = 2.0), sampleChild, null)
    val review = (vm.uiState.value as SyrupScannerUiState.Review).analysis
    assertEquals("CUSTOM_UNVERIFIED", review.matchedFormulationId)
    assertNull(review.mgPerMl)
    assertNull(review.dosePreview)
    vm.setParentVerified(true)
    assertNull(vm.buildConfirmedSavedScan())
  }

  @Test
  fun modelCatalog_defaultsToGemini4HydrogenAndSupportsLiteFallback() {
    val catalog = ModelCatalog()
    assertEquals("gemini-4-hydrogen", ModelCatalog.DEFAULT_VISION_MODEL)
    assertTrue(catalog.isSupportedVisionModel("gemini-4-hydrogen"))
    assertTrue(catalog.isSupportedVisionModel("gemini-3.5-flash-lite"))
    assertTrue(catalog.isSupportedVisionModel("gemini-3.8-flash"))
  }
}
