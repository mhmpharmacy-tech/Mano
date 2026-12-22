package com.example.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.GalacticSelection
import com.example.data.ManoContentRepository
import com.example.data.ManoHapticIntensity
import com.example.data.ManoPreferencesRepository
import com.example.data.ManoThemeMode
import com.example.data.ManoWebGlQuality
import com.example.domain.model.AgeBand
import com.example.domain.model.Article
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.ConsultationCategory
import com.example.domain.model.ConsultationRequestDemo
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.DeviceGuide
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.FaqItem
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.MedicationMonograph
import com.example.domain.model.MedicationSafetyCategory
import com.example.domain.model.MilestoneItem
import com.example.domain.model.NutritionPlanResult
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.SavedCareFollowUpRecord
import com.example.domain.model.SavedLabReviewRecord
import com.example.domain.model.SavedSyrupScan
import com.example.domain.model.ScheduledCareReminder
import com.example.domain.model.SourceReference
import com.example.domain.model.SymptomFlow
import com.example.domain.model.SymptomReferral
import com.example.domain.util.ClinicalSignOffRecord
import com.example.notifications.CareReminderPreset
import com.example.notifications.CareReminderScheduler
import com.example.domain.model.TopicCategory
import com.example.domain.model.TreatmentDosageForm
import com.example.domain.model.TreatmentMedicationItem
import com.example.domain.model.TriageEvaluationResult
import com.example.domain.model.VaccineRecord
import com.example.domain.model.VaccineReminderSettings
import com.example.domain.util.ChildG6pdStatus
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.LiquidDoseVisualizerEngine
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.TimelineDosePoint
import com.example.domain.util.RecordedLiquidLabel
import com.example.domain.util.parseActualDoseTimeMs
import com.example.domain.util.isRecordedDoseAmountValid
import com.example.domain.util.TimelineTempPoint
import com.example.domain.util.TriageEngine
import com.example.domain.util.VaccinationScheduleEngine
import java.util.UUID
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json

data class SymptomWizardState(
  val step: Int = 0,
  val selectedSymptomId: String = "fever",
  val selectedAgeBand: AgeBand? = null,
  val ageMonthsText: String = "",
  val temperatureText: String = "",
  val durationHoursText: String = "",
  val selectedRedFlagIds: Set<String> = emptySet(),
  val evaluation: TriageEvaluationResult? = null,
  val validationErrorFa: String? = null,
)

data class AskPharmacistState(
  val category: ConsultationCategory = ConsultationCategory.SYMPTOMS,
  val ageBand: AgeBand = AgeBand.TODDLER_1_3Y,
  val questionText: String = "",
  val hasUrgentFlags: Boolean = false,
  val consentAccepted: Boolean = false,
  val referral: SymptomReferral? = null,
  val requests: List<ConsultationRequestDemo> = emptyList(),
  val validationErrorFa: String? = null,
)

data class ManoUiState(
  val hasPlayedHeroIntro: Boolean = false,
  val toastMessageFa: String? = null,
  val topicSearchQuery: String = "",
  val topicCategory: TopicCategory? = null,
  val medicineSearchQuery: String = "",
  val medicineCategory: MedicationSafetyCategory? = null,
  val faqSearchQuery: String = "",
  val faqCategory: TopicCategory? = null,
  val expandedFaqIds: Set<String> = emptySet(),
  val globalSearchQuery: String = "",
  val symptomWizard: SymptomWizardState = SymptomWizardState(),
  val askPharmacist: AskPharmacistState = AskPharmacistState(),
  val exportedProfileJson: String? = null,
)

class ManoViewModel(application: Application) : AndroidViewModel(application) {
  private val prefs = ManoPreferencesRepository(application.applicationContext)
  private val content = ManoContentRepository()
  private val json = Json { prettyPrint = true; encodeDefaults = true }

  val allSources: List<SourceReference> = content.sources
  val allArticles: List<Article> = content.articles
  val allMedications: List<MedicationMonograph> = content.medications
  val allSymptomFlows: List<SymptomFlow> = content.symptomFlows
  val allFaqs: List<FaqItem> = content.faqs
  val allMilestones: List<MilestoneItem> = content.milestones
  val allDeviceGuides: List<DeviceGuide> = content.deviceGuides

  val themeMode: StateFlow<ManoThemeMode> =
    prefs.themeMode.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ManoThemeMode.SYSTEM)
  val hapticIntensity: StateFlow<ManoHapticIntensity> =
    prefs.hapticIntensity.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ManoHapticIntensity.MEDIUM)
  val webGlQuality: StateFlow<ManoWebGlQuality> =
    prefs.webGlQuality.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ManoWebGlQuality.AUTO)
  val onboardingCompleted: StateFlow<Boolean> =
    prefs.onboardingCompleted.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), false)
  val selectedAgeBand: StateFlow<AgeBand?> =
    prefs.selectedAgeBand.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
  val localChildProfile: StateFlow<ChildProfileDemo?> =
    prefs.childProfile.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
  val childG6pdStatus: StateFlow<ChildG6pdStatus> =
    prefs.childG6pdStatusId
.map { ChildG6pdStatus.fromId(it) }
.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ChildG6pdStatus.UNKNOWN)
  val localFeverLogs: StateFlow<List<TimelineTempPoint>> =
    prefs.localFeverLogs.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val localDoseLogs: StateFlow<List<TimelineDosePoint>> =
    prefs.localDoseLogs.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val checkedMilestoneIds: StateFlow<Set<String>> =
    prefs.checkedMilestoneIds.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptySet())
  val bookmarkedSlugs: StateFlow<Set<String>> =
    prefs.bookmarkedSlugs.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptySet())
  val localVisitDrafts: StateFlow<List<DoctorVisitDraft>> =
    prefs.localVisitDrafts.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val savedNutritionPlans: StateFlow<List<NutritionPlanResult>> =
    prefs.savedNutritionPlans.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val childHeightCm: StateFlow<String> =
    prefs.childHeightCm
.map { h ->
        when {
          h == null || h <= 0.0 -> ""
          h % 1.0 == 0.0 -> h.toInt().toString()
          else -> h.toString()
        }
      }
.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), "")
  val checkedMedSafetyIds: StateFlow<Set<String>> =
    prefs.checkedMedSafetyIds.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptySet())
  val childBirthDateEpochMs: StateFlow<Long?> =
    prefs.childBirthDateEpochMs.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
  val localVaccineRecords: StateFlow<List<VaccineRecord>> =
    prefs.localVaccineRecords.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val vaccineReminderSettings: StateFlow<VaccineReminderSettings> =
    prefs.vaccineReminderSettings.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), VaccineReminderSettings())
  val notifiedVaccineReminderKeys: StateFlow<Set<String>> =
    prefs.notifiedVaccineReminderKeys.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptySet())
  val savedGalacticSelection: StateFlow<GalacticSelection?> =
    prefs.galacticSelection.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
  val savedSyrupScans: StateFlow<List<SavedSyrupScan>> =
    prefs.savedSyrupScans.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val treatmentPlan: StateFlow<PediatricTreatmentPlan> =
    prefs.treatmentPlan.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), PediatricTreatmentPlan())
  val savedLabReviews: StateFlow<List<SavedLabReviewRecord>> =
    prefs.savedLabReviews.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val savedCareFollowUps: StateFlow<List<SavedCareFollowUpRecord>> =
    prefs.savedCareFollowUps.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val clinicalSignOffs: StateFlow<List<ClinicalSignOffRecord>> =
    prefs.clinicalSignOffs.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
  val scheduledCareReminders: StateFlow<List<ScheduledCareReminder>> =
    prefs.scheduledCareReminders.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

  val offlineQuestions: Flow<List<ConsultationRequestDemo>> = prefs.offlineQuestions

  private val _uiState = MutableStateFlow(ManoUiState())
  val uiState: StateFlow<ManoUiState> = _uiState.asStateFlow()

  fun growthHistory(uid: String?): Flow<List<GrowthMeasurement>> = prefs.growthHistory(uid)

  fun saveGrowthMeasurement(
    uid: String?,
    weightKg: Double?,
    heightCm: Double?,
    headCircumferenceCm: Double? = null,
    ageMonthsAtMeasurement: Double? = null,
    sexId: String? = null,
  ) {
    viewModelScope.launch {
      prefs.addGrowthMeasurement(
        uid = uid,
        item = GrowthMeasurement(
          id = "gm_${UUID.randomUUID().toString().take(8)}",
          weightKg = weightKg ?: 0.0,
          heightCm = heightCm,
          headCircumferenceCm = headCircumferenceCm,
          ageMonthsAtMeasurement = ageMonthsAtMeasurement,
          sexId = sexId,
        ),
      )
      if (heightCm != null && heightCm > 0.0) {
        prefs.setChildHeightCm(heightCm)
      }
      showToast("اندازه‌گیری جدید با تاریخ ثبت شد.")
    }
  }

  fun deleteGrowthMeasurement(uid: String?, id: String) {
    viewModelScope.launch {
      prefs.deleteGrowthMeasurement(uid = uid, id = id)
      showToast("اندازه‌گیری از سابقه حذف شد.")
    }
  }

  fun setChildAliasFa(aliasFa: String?) {
    if (aliasFa.isNullOrBlank()) return
    // Intentionally lightweight sync hook; child profile edits remain source of truth.
  }

  fun showToast(messageFa: String) {
    if (messageFa.isBlank()) return
    _uiState.update { it.copy(toastMessageFa = messageFa) }
  }

  fun clearToast() {
    _uiState.update { it.copy(toastMessageFa = null) }
  }

  fun markHeroIntroPlayed() {
    _uiState.update { it.copy(hasPlayedHeroIntro = true) }
  }

  fun setThemeMode(mode: ManoThemeMode) {
    viewModelScope.launch { prefs.setThemeMode(mode) }
  }

  fun toggleDayNightTheme(currentlyDark: Boolean) {
    setThemeMode(if (currentlyDark) ManoThemeMode.LIGHT else ManoThemeMode.DARK)
  }

  fun setHapticIntensity(intensity: ManoHapticIntensity) {
    viewModelScope.launch { prefs.setHapticIntensity(intensity) }
  }

  fun setWebGlQuality(quality: ManoWebGlQuality) {
    viewModelScope.launch { prefs.setWebGlQuality(quality) }
  }

  fun completeOnboarding(
    aliasFa: String,
    birthDateEpochMs: Long?,
    ageBand: AgeBand,
    weightKgText: String,
    heightCmText: String,
    onProfileReady: (ChildProfileDemo) -> Unit = {},
  ) {
    viewModelScope.launch {
      val cleanAlias = aliasFa.trim().ifBlank { "کودک من" }
      val computedMonths =
        birthDateEpochMs?.let {
          ((System.currentTimeMillis() - it).coerceAtLeast(0L) / (30L * 24L * 3600L * 1000L)).toInt()
        }
      val existing = localChildProfile.value
      val profile =
        ChildProfileDemo(
          aliasFa = cleanAlias,
          birthDateOrAgeFa = birthDateEpochMs?.let { VaccinationScheduleEngine.formatPersianDate(it) } ?: ageBand.labelFa,
          ageBand = ageBand,
          weightKgText = weightKgText.trim(),
          weightDateFa = if (weightKgText.isNotBlank()) "امروز" else existing?.weightDateFa ?: "",
          allergiesFa = existing?.allergiesFa ?: "ثبت نشده",
          currentMedsFa = existing?.currentMedsFa ?: "ثبت نشده",
          consentGranted = true,
          ageMonthsExact = computedMonths,
        )
      prefs.saveChildProfile(profile)
      prefs.setSelectedAgeBand(ageBand)
      if (birthDateEpochMs != null) {
        prefs.setChildBirthDateEpochMs(birthDateEpochMs)
      }
      val parsedHeight = ClinicalNumberInput.decimal(heightCmText)?.takeIf { it > 0.0 }
      if (parsedHeight != null) {
        prefs.setChildHeightCm(parsedHeight)
      }
      prefs.setOnboardingCompleted(true)
      onProfileReady(profile)
      showToast("خوش آمدید • پروفایل اولیه کودک ذخیره شد.")
    }
  }

  fun skipOnboarding() {
    viewModelScope.launch { prefs.setOnboardingCompleted(true) }
  }

  fun selectAgeBand(band: AgeBand?) {
    viewModelScope.launch { prefs.setSelectedAgeBand(band) }
  }

  fun toggleBookmark(slug: String) {
    viewModelScope.launch { prefs.toggleBookmark(slug) }
  }

  fun toggleMilestoneChecked(id: String) {
    viewModelScope.launch { prefs.toggleMilestone(id) }
  }

  fun toggleMedSafetyCheckItem(id: String) {
    viewModelScope.launch { prefs.toggleMedSafetyCheck(id) }
  }

  fun resetMedSafetyChecklist() {
    viewModelScope.launch { prefs.resetMedSafetyChecklist() }
  }

  fun setChildHeightCm(heightText: String) {
    val parsed = ClinicalNumberInput.decimal(heightText)?.takeIf { it > 0.0 }
    viewModelScope.launch { prefs.setChildHeightCm(parsed) }
  }

  fun setChildBirthDateEpochMs(epochMs: Long?) {
    viewModelScope.launch { prefs.setChildBirthDateEpochMs(epochMs) }
  }

  fun updateVaccineReminderSettings(enabled: Boolean, leadDaysBefore: Int) {
    viewModelScope.launch {
      prefs.updateVaccineReminderSettings(
        vaccineReminderSettings.value.copy(
          enabled = enabled,
          leadDaysBefore = leadDaysBefore.coerceIn(1, 14),
        ),
      )
    }
  }

  fun markVaccineReminderKeysNotified(keys: Set<String>) {
    viewModelScope.launch { prefs.markVaccineReminderKeysNotified(keys) }
  }

  fun saveLocalVaccineRecord(record: VaccineRecord) {
    viewModelScope.launch {
      prefs.upsertLocalVaccineRecord(record)
      showToast("سابقه واکسن ذخیره شد.")
    }
  }

  fun deleteLocalVaccineRecord(vaccineId: String) {
    viewModelScope.launch {
      prefs.deleteLocalVaccineRecord(vaccineId)
      showToast("ثبت واکسن حذف شد.")
    }
  }

  fun saveGalacticSelection(ringName: String, topicId: String) {
    viewModelScope.launch { prefs.saveGalacticSelection(GalacticSelection(ringName, topicId)) }
  }

  fun saveGalacticOrbitSelection(ringName: String, topicId: String) {
    saveGalacticSelection(ringName, topicId)
  }

  fun saveLabReviewRecord(record: SavedLabReviewRecord) {
    viewModelScope.launch {
      prefs.addSavedLabReview(record)
      showToast("گزارش ساختاریافته آزمایش در پرونده کودک ذخیره شد.")
    }
  }

  fun deleteLabReviewRecord(id: String) {
    viewModelScope.launch {
      prefs.deleteSavedLabReview(id)
      showToast("سابقه آزمایش حذف شد.")
    }
  }

  fun saveCareFollowUpRecord(record: SavedCareFollowUpRecord) {
    viewModelScope.launch {
      prefs.addSavedCareFollowUp(record)
      showToast(
        if (record.sentToPharmacistQueue) {
          "پیگیری ذخیره و به صف بازبینی داروساز ارسال شد."
        } else {
          "گزارش پیگیری در پرونده کودک ذخیره شد."
        },
      )
    }
  }

  fun deleteCareFollowUpRecord(id: String) {
    viewModelScope.launch {
      prefs.deleteSavedCareFollowUp(id)
      showToast("سابقه پیگیری حذف شد.")
    }
  }

  fun saveClinicalSignOff(record: ClinicalSignOffRecord) {
    viewModelScope.launch {
      prefs.upsertClinicalSignOff(record)
      showToast("امضای بازبینی بالینی در دفترچه ممیزی ثبت شد.")
    }
  }

  fun scheduleCareReminder(preset: CareReminderPreset, careCardTitleFa: String) {
    viewModelScope.launch {
      CareReminderScheduler.schedule(getApplication(), preset, careCardTitleFa)
.onSuccess { record ->
          prefs.upsertScheduledCareReminder(record)
          showToast("${preset.labelFa} تنظیم شد.")
        }
.onFailure {
          showToast("زمان‌بندی یادآور در این دستگاه انجام نشد.")
        }
    }
  }

  fun cancelCareReminder(workName: String) {
    viewModelScope.launch {
      CareReminderScheduler.cancel(getApplication(), workName)
      prefs.removeScheduledCareReminder(workName)
      showToast("یادآور زمان‌بندی‌شده لغو شد.")
    }
  }

  fun submitFollowUpToOfflinePharmacistQueue(request: ConsultationRequestDemo) {
    viewModelScope.launch {
      prefs.saveOfflineQuestion(request)
    }
  }

  // ==================== Search & Filters ====================

  fun setTopicSearchQuery(q: String) {
    _uiState.update { it.copy(topicSearchQuery = q) }
  }

  fun setTopicCategory(cat: TopicCategory?) {
    _uiState.update { it.copy(topicCategory = cat) }
  }

  fun filteredArticles(ageBand: AgeBand?): List<Article> {
    val st = _uiState.value
    val qNorm = PersianNormalizer.normalize(st.topicSearchQuery)
    return allArticles.filter { article ->
      val catOk = st.topicCategory == null || article.category == st.topicCategory
      val ageOk = ageBand == null || ageBand in article.ageBands
      val qOk =
        qNorm.isEmpty() ||
          PersianNormalizer.normalize(article.titleFa).contains(qNorm) ||
          PersianNormalizer.normalize(article.shortAnswerFa).contains(qNorm)
      catOk && ageOk && qOk
    }
  }

  fun articleBySlug(slug: String): Article? = allArticles.firstOrNull { it.slug == slug }

  fun setMedicineSearchQuery(q: String) {
    _uiState.update { it.copy(medicineSearchQuery = q) }
  }

  fun setMedicineCategory(cat: MedicationSafetyCategory?) {
    _uiState.update { it.copy(medicineCategory = cat) }
  }

  fun filteredMedications(): List<MedicationMonograph> {
    val st = _uiState.value
    val qNorm = PersianNormalizer.normalize(st.medicineSearchQuery)
    return allMedications.filter { med ->
      val catOk = st.medicineCategory == null || med.category == st.medicineCategory
      val qOk =
        qNorm.isEmpty() ||
          PersianNormalizer.normalize(med.nameFa).contains(qNorm) ||
          PersianNormalizer.normalize(med.genericNameEn).contains(qNorm) ||
          med.aliasesSearchTermsFa.any { PersianNormalizer.normalize(it).contains(qNorm) }
      catOk && qOk
    }
  }

  fun medicationBySlug(slug: String): MedicationMonograph? = allMedications.firstOrNull { it.slug == slug }

  fun setFaqSearchQuery(q: String) {
    _uiState.update { it.copy(faqSearchQuery = q) }
  }

  fun setFaqCategory(cat: TopicCategory?) {
    _uiState.update { it.copy(faqCategory = cat) }
  }

  fun toggleFaqExpanded(id: String) {
    _uiState.update { st ->
      val updated = if (id in st.expandedFaqIds) st.expandedFaqIds - id else st.expandedFaqIds + id
      st.copy(expandedFaqIds = updated)
    }
  }

  fun filteredFaqs(ageBand: AgeBand?): List<FaqItem> {
    val st = _uiState.value
    val qNorm = PersianNormalizer.normalize(st.faqSearchQuery)
    return allFaqs.filter { faq ->
      val catOk = st.faqCategory == null || faq.category == st.faqCategory
      val ageOk = ageBand == null || ageBand in faq.ageBands
      val qOk =
        qNorm.isEmpty() ||
          PersianNormalizer.normalize(faq.questionFa).contains(qNorm) ||
          PersianNormalizer.normalize(faq.summaryFa).contains(qNorm) ||
          faq.tags.any { PersianNormalizer.normalize(it).contains(qNorm) }
      catOk && ageOk && qOk
    }
  }

  fun milestonesForAge(ageBand: AgeBand?): List<MilestoneItem> =
    if (ageBand == null) allMilestones else allMilestones.filter { it.ageBand == ageBand }

  fun checkedMilestonesList(): List<MilestoneItem> {
    val checked = checkedMilestoneIds.value
    return allMilestones.filter { it.id in checked }
  }

  fun setGlobalSearchQuery(q: String) {
    _uiState.update { it.copy(globalSearchQuery = q) }
  }

  fun globalSearchResults(ageBand: AgeBand?): Triple<List<Article>, List<FaqItem>, List<MedicationMonograph>> {
    val qNorm = PersianNormalizer.normalize(_uiState.value.globalSearchQuery)
    if (qNorm.isEmpty()) return Triple(emptyList(), emptyList(), emptyList())
    val arts = allArticles.filter {
      (ageBand == null || ageBand in it.ageBands) &&
        (PersianNormalizer.normalize(it.titleFa).contains(qNorm) || PersianNormalizer.normalize(it.shortAnswerFa).contains(qNorm))
    }
    val faqList = allFaqs.filter {
      (ageBand == null || ageBand in it.ageBands) &&
        (PersianNormalizer.normalize(it.questionFa).contains(qNorm) || it.tags.any { t -> PersianNormalizer.normalize(t).contains(qNorm) })
    }
    val meds = allMedications.filter {
      PersianNormalizer.normalize(it.nameFa).contains(qNorm) ||
        it.aliasesSearchTermsFa.any { a -> PersianNormalizer.normalize(a).contains(qNorm) }
    }
    return Triple(arts, faqList, meds)
  }

  // ==================== Symptom Triage Wizard ====================

  fun startSymptomFlow(symptomId: String) {
    val validId = allSymptomFlows.firstOrNull { it.id == symptomId }?.id ?: allSymptomFlows.first().id
    _uiState.update {
      it.copy(
        symptomWizard = SymptomWizardState(
          step = 0,
          selectedSymptomId = validId,
          selectedAgeBand = selectedAgeBand.value,
        ),
      )
    }
  }

  fun selectWizardSymptom(id: String) {
    _uiState.update {
      it.copy(
        symptomWizard = it.symptomWizard.copy(
          selectedSymptomId = id,
          selectedRedFlagIds = emptySet(),
          evaluation = null,
          validationErrorFa = null,
        ),
      )
    }
  }

  fun selectWizardAgeBand(band: AgeBand) {
    _uiState.update {
      it.copy(symptomWizard = it.symptomWizard.copy(selectedAgeBand = band, validationErrorFa = null))
    }
  }

  fun updateWizardTemperature(text: String) {
    _uiState.update {
      it.copy(symptomWizard = it.symptomWizard.copy(temperatureText = text, validationErrorFa = null))
    }
  }

  fun updateWizardAgeMonths(text: String) {
    _uiState.update {
      it.copy(symptomWizard = it.symptomWizard.copy(ageMonthsText = text, validationErrorFa = null))
    }
  }

  fun updateWizardDurationHours(text: String) {
    _uiState.update {
      it.copy(symptomWizard = it.symptomWizard.copy(durationHoursText = text, validationErrorFa = null))
    }
  }

  fun toggleWizardRedFlag(flagId: String) {
    _uiState.update { st ->
      val current = st.symptomWizard.selectedRedFlagIds
      val updated = if (flagId in current) current - flagId else current + flagId
      st.copy(symptomWizard = st.symptomWizard.copy(selectedRedFlagIds = updated))
    }
  }

  fun wizardNextStep() {
    val wizard = _uiState.value.symptomWizard
    when (wizard.step) {
      0 -> {
        _uiState.update { it.copy(symptomWizard = wizard.copy(step = 1, validationErrorFa = null)) }
      }
      1 -> {
        val band = wizard.selectedAgeBand
        if (band == null) {
          _uiState.update {
            it.copy(symptomWizard = wizard.copy(validationErrorFa = "لطفاً رده سنی کودک را مشخص کنید."))
          }
          return
        }
        val temp = ClinicalNumberInput.decimal(wizard.temperatureText)?.toFloat()
        if (wizard.temperatureText.isNotBlank() && (temp == null || temp < 34f || temp > 43f)) {
          _uiState.update {
            it.copy(symptomWizard = wizard.copy(validationErrorFa = "دمای واردشده باید بین ۳۴ تا ۴۳ درجه سانتی‌گراد باشد."))
          }
          return
        }
        _uiState.update { it.copy(symptomWizard = wizard.copy(step = 2, validationErrorFa = null)) }
      }
      2 -> {
        val flow = allSymptomFlows.firstOrNull { it.id == wizard.selectedSymptomId } ?: allSymptomFlows.first()
        val band = wizard.selectedAgeBand ?: AgeBand.TODDLER_1_3Y
        val temp = ClinicalNumberInput.decimal(wizard.temperatureText)?.toFloat()
        val dur = ClinicalNumberInput.durationHours(wizard.durationHoursText)
        val months = LiquidDoseVisualizerEngine.parseAgeMonthsFromText(wizard.ageMonthsText)
        val result =
          TriageEngine.evaluate(
            flow = flow,
            ageBand = band,
            selectedRedFlagIds = wizard.selectedRedFlagIds,
            temperatureCelsius = temp,
            durationHours = dur,
            ageMonthsExact = months,
          )
        _uiState.update {
          it.copy(symptomWizard = wizard.copy(step = 3, evaluation = result, validationErrorFa = null))
        }
      }
    }
  }

  fun wizardPreviousStep() {
    val wizard = _uiState.value.symptomWizard
    if (wizard.step > 0) {
      _uiState.update { it.copy(symptomWizard = wizard.copy(step = wizard.step - 1, validationErrorFa = null)) }
    }
  }

  fun resetWizard() {
    _uiState.update { it.copy(symptomWizard = SymptomWizardState(selectedAgeBand = selectedAgeBand.value)) }
  }

  fun beginSymptomReferral(): String? {
    val wizard = _uiState.value.symptomWizard
    val band = wizard.selectedAgeBand ?: return null
    val flow = allSymptomFlows.firstOrNull { it.id == wizard.selectedSymptomId } ?: return null
    val temp = ClinicalNumberInput.decimal(wizard.temperatureText)?.toFloat()
    val dur = ClinicalNumberInput.durationHours(wizard.durationHoursText)
    val months = LiquidDoseVisualizerEngine.parseAgeMonthsFromText(wizard.ageMonthsText)
    val summary =
      buildString {
        append("موضوع: ${flow.titleFa} • سن: ${band.labelFa}")
        if (temp != null) append(" • دما: ${FeverDoseTimelineEngine.formatTempC(temp)}")
        if (dur != null) append(" • مدت: $dur ساعت")
      }
    val referral =
      SymptomReferral(
        id = "ref_${UUID.randomUUID().toString().take(8)}",
        symptomFlowId = flow.id,
        ageBand = band,
        summaryFa = summary,
        temperatureCelsius = temp,
        durationHours = dur,
        ageMonthsExact = months,
        selectedRedFlagIds = wizard.selectedRedFlagIds,
      )
    _uiState.update {
      it.copy(
        askPharmacist = it.askPharmacist.copy(
          category = ConsultationCategory.SYMPTOMS,
          ageBand = band,
          referral = referral,
          validationErrorFa = null,
        ),
      )
    }
    return referral.id
  }

  fun clearSymptomReferral() {
    _uiState.update { it.copy(askPharmacist = it.askPharmacist.copy(referral = null)) }
  }

  // ==================== Ask Pharmacist ====================

  fun setAskCategory(cat: ConsultationCategory) {
    _uiState.update { it.copy(askPharmacist = it.askPharmacist.copy(category = cat, validationErrorFa = null)) }
  }

  fun setAskAgeBand(band: AgeBand) {
    _uiState.update { it.copy(askPharmacist = it.askPharmacist.copy(ageBand = band, validationErrorFa = null)) }
  }

  fun setAskQuestion(text: String) {
    _uiState.update { it.copy(askPharmacist = it.askPharmacist.copy(questionText = text, validationErrorFa = null)) }
  }

  fun setAskUrgentFlags(urgent: Boolean) {
    _uiState.update { it.copy(askPharmacist = it.askPharmacist.copy(hasUrgentFlags = urgent, validationErrorFa = null)) }
  }

  fun setAskConsent(accepted: Boolean) {
    _uiState.update { it.copy(askPharmacist = it.askPharmacist.copy(consentAccepted = accepted, validationErrorFa = null)) }
  }

  fun validateAskPharmacistForm(): Triple<ConsultationCategory, AgeBand, String>? {
    val form = _uiState.value.askPharmacist
    if (form.hasUrgentFlags || PersianNormalizer.isHighRiskQuery(form.questionText)) {
      _uiState.update {
        it.copy(
          askPharmacist = form.copy(
            validationErrorFa = "در صورت وجود علائم فوری (تب نوزاد زیر ۳ ماه، تنگی نفس، تشنج یا بی‌حالی شدید)، بلافاصله به نزدیک‌ترین مرکز اورژانس مراجعه کنید؛ ثبت پرسش غیرفوری متوقف شد.",
          ),
        )
      }
      return null
    }
    if (!form.consentAccepted) {
      _uiState.update {
        it.copy(askPharmacist = form.copy(validationErrorFa = "لطفاً پیش از ثبت، تأیید شرایط و غیرفوری بودن پرسش را علامت بزنید."))
      }
      return null
    }
    val summary =
      listOfNotNull(form.referral?.summaryFa, form.questionText.trim().takeIf { it.isNotEmpty() })
.joinToString(" | ")
    if (summary.length < 8) {
      _uiState.update {
        it.copy(askPharmacist = form.copy(validationErrorFa = "لطفاً شرح پرسش را حداقل در یک جمله کامل (حداقل ۸ کاراکتر) بنویسید."))
      }
      return null
    }
    return Triple(form.category, form.ageBand, summary)
  }

  suspend fun saveOfflineQuestion(): Boolean {
    val validated = validateAskPharmacistForm() ?: return false
    val req =
      ConsultationRequestDemo(
        id = "local_q_${UUID.randomUUID().toString().take(8)}",
        category = validated.first,
        childAgeBand = validated.second,
        questionSummaryFa = validated.third,
        hasUrgentFlag = false,
        status = ConsultationStatus.PENDING,
        createdAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(System.currentTimeMillis()),
      )
    prefs.saveOfflineQuestion(req)
    clearAskPharmacistQuestion()
    showToast("پرسش روی این دستگاه ذخیره شد (به داروخانه ارسال نشده است).")
    return true
  }

  fun clearAskPharmacistQuestion() {
    _uiState.update {
      it.copy(
        askPharmacist = it.askPharmacist.copy(
          questionText = "",
          hasUrgentFlags = false,
          validationErrorFa = null,
        ),
      )
    }
  }

  // ==================== Local Timeline, Drafts, Nutrition, Scans & Child Profile ====================

  fun addLocalDoseLog(
    slug: String,
    nameFa: String,
    formFa: String,
    volumeMl: String,
    timeLabel: String,
    noteFa: String,
    reportedLiquidLabel: RecordedLiquidLabel = RecordedLiquidLabel(),
  ) {
    val actualMs = parseActualDoseTimeMs(timeLabel)
    if (actualMs == null || formFa.isBlank() || !isRecordedDoseAmountValid(volumeMl)) {
      showToast("مقدار، شکل دارو و تاریخ و ساعت واقعی را وارد کنید.")
      return
    }
    viewModelScope.launch {
      prefs.saveLocalDoseLog(
        TimelineDosePoint(
          id = "dose_${UUID.randomUUID().toString().take(8)}",
          medicationSlug = slug,
          medicationNameFa = nameFa,
          dosageFormFa = formFa,
          volumeMlText = volumeMl,
          timestampMs = actualMs,
          reportedLiquidLabel = reportedLiquidLabel,
          givenAtLabelFa = timeLabel,
          noteFa = noteFa,
        ),
      )
      showToast("نوبت مصرف دارو ثبت شد.")
    }
  }

  fun deleteLocalDoseLog(id: String) {
    viewModelScope.launch { prefs.deleteLocalDoseLog(id) }
  }

  fun addLocalFeverLog(
    tempCelsius: Float,
    siteFa: String,
    timeLabelFa: String,
    caregiverFa: String,
    noteFa: String,
  ) {
    viewModelScope.launch {
      val nowMs = System.currentTimeMillis()
      prefs.saveLocalFeverLog(
        TimelineTempPoint(
          id = "temp_${UUID.randomUUID().toString().take(8)}",
          tempCelsius = tempCelsius,
          siteFa = siteFa,
          timeLabelFa = timeLabelFa.ifBlank { FeverDoseTimelineEngine.formatHourMinute(nowMs) },
          caregiverFa = caregiverFa,
          noteFa = noteFa,
          timestampMs = FeverDoseTimelineEngine.resolveDoseTimeMs(timeLabelFa, nowMs) ?: nowMs,
        ),
      )
      showToast("اندازه دمای کودک ثبت شد.")
    }
  }

  fun deleteLocalFeverLog(id: String) {
    viewModelScope.launch { prefs.deleteLocalFeverLog(id) }
  }

  fun saveLocalVisitDraft(draft: DoctorVisitDraft) {
    viewModelScope.launch { prefs.saveLocalVisitDraft(draft) }
  }

  fun saveLocalVisitDraft(
    titleFa: String,
    symptomContextFa: String,
    timelineSummaryFa: String,
    draftTextFa: String,
    parentNoteFa: String,
    modelName: String,
    existingId: String? = null,
    onSavedId: (String) -> Unit = {},
  ) {
    val nowMs = System.currentTimeMillis()
    val id = existingId ?: "draft_${UUID.randomUUID().toString().take(8)}"
    val draft =
      DoctorVisitDraft(
        id = id,
        titleFa = titleFa,
        symptomContextFa = symptomContextFa,
        timelineSummaryFa = timelineSummaryFa,
        draftTextFa = draftTextFa,
        parentNoteFa = parentNoteFa,
        modelName = modelName,
        createdAtMs = nowMs,
        createdAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(nowMs),
        isSyncedCloud = false,
      )
    viewModelScope.launch {
      prefs.saveLocalVisitDraft(draft)
      onSavedId(id)
      showToast("پیش‌نویس ویزیت روی دستگاه ذخیره شد.")
    }
  }

  fun deleteLocalVisitDraft(id: String) {
    viewModelScope.launch { prefs.deleteLocalVisitDraft(id) }
  }

  fun saveNutritionPlan(plan: NutritionPlanResult) {
    viewModelScope.launch {
      prefs.saveNutritionPlan(plan)
      showToast("برنامه تغذیه آموزشی ذخیره شد.")
    }
  }

  fun deleteNutritionPlan(id: String) {
    viewModelScope.launch { prefs.deleteNutritionPlan(id) }
  }

  fun saveLocalSyrupScan(scan: SavedSyrupScan, toastFa: String = "برچسب بررسی‌شده ذخیره شد.") {
    viewModelScope.launch {
      prefs.upsertSavedSyrupScan(scan)
      if (toastFa.isNotBlank()) showToast(toastFa)
    }
  }

  fun deleteLocalSyrupScan(id: String) {
    viewModelScope.launch { prefs.deleteSavedSyrupScan(id) }
  }

  fun resolveValidatedChildProfile(
    aliasFa: String,
    birthDateOrAgeFa: String,
    ageBand: AgeBand,
    weightKgText: String,
    weightDateFa: String,
    allergiesFa: String,
    currentMedsFa: String,
    consentGranted: Boolean,
    pastMedicalHistoryFa: String = "",
  ): Pair<ChildProfileDemo, Long?>? {
    if (!consentGranted) {
      showToast("برای ذخیره پرونده کودک، تایید رضایت‌نامه والدین الزامی است.")
      return null
    }
    if (aliasFa.trim().isEmpty() || birthDateOrAgeFa.trim().isEmpty()) {
      showToast("نام مستعار کودک و سن یا تاریخ تولد را وارد کنید.")
      return null
    }
    val parsedBirthMs = VaccinationScheduleEngine.parseFlexibleDateToEpochMs(birthDateOrAgeFa)
    val parsedAgeMonths =
      LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(
        profile = null,
        birthDateEpochMs = parsedBirthMs,
      ) ?: LiquidDoseVisualizerEngine.parseAgeMonthsFromText(birthDateOrAgeFa)
    val profile =
      ChildProfileDemo(
        aliasFa = aliasFa.trim(),
        birthDateOrAgeFa = birthDateOrAgeFa.trim(),
        ageBand = ageBand,
        weightKgText = weightKgText.trim(),
        weightDateFa = weightDateFa.trim(),
        allergiesFa = allergiesFa.trim(),
        currentMedsFa = currentMedsFa.trim(),
        consentGranted = true,
        ageMonthsExact = parsedAgeMonths,
        pastMedicalHistoryFa = pastMedicalHistoryFa.trim(),
      )
    return profile to parsedBirthMs
  }

  fun syncChildMetadataFromProfile(band: AgeBand, parsedBirthEpochMs: Long?) {
    viewModelScope.launch {
      prefs.setSelectedAgeBand(band)
      if (parsedBirthEpochMs != null) {
        prefs.setChildBirthDateEpochMs(parsedBirthEpochMs)
      }
    }
  }

  fun saveChildProfileDemo(
    aliasFa: String,
    birthDateOrAgeFa: String,
    ageBand: AgeBand,
    weightKgText: String,
    weightDateFa: String,
    allergiesFa: String,
    currentMedsFa: String,
    consentGranted: Boolean,
    pastMedicalHistoryFa: String = "",
  ) {
    val resolved =
      resolveValidatedChildProfile(
        aliasFa,
        birthDateOrAgeFa,
        ageBand,
        weightKgText,
        weightDateFa,
        allergiesFa,
        currentMedsFa,
        consentGranted,
        pastMedicalHistoryFa,
      ) ?: return
    val (profile, parsedBirthMs) = resolved
    viewModelScope.launch {
      prefs.saveChildProfile(profile)
      prefs.setSelectedAgeBand(ageBand)
      if (parsedBirthMs != null) prefs.setChildBirthDateEpochMs(parsedBirthMs)
      showToast("پروفایل کودک روی دستگاه ذخیره شد.")
    }
  }

  fun setChildG6pdStatus(status: ChildG6pdStatus) {
    viewModelScope.launch {
      prefs.setChildG6pdStatusId(status.id)
      showToast("وضعیت فاویسم (G6PD) در برگه ویزیت به‌روزرسانی شد.")
    }
  }

  fun deleteChildProfileDemo() {
    viewModelScope.launch {
      prefs.saveChildProfile(null)
      showToast("پروفایل کودک حذف شد.")
    }
  }

  fun exportChildProfileSummary(profile: ChildProfileDemo?) {
    if (profile == null) {
      showToast("پروفایلی برای خروجی گرفتن وجود ندارد.")
      return
    }
    _uiState.update {
      it.copy(exportedProfileJson = json.encodeToString(ChildProfileDemo.serializer(), profile))
    }
    showToast("خلاصه JSON پرونده آماده شد.")
  }

  fun eraseLocalChildHealthData() {
    viewModelScope.launch {
      prefs.eraseAllLocalHealthData()
      _uiState.update {
        it.copy(
          exportedProfileJson = null,
          symptomWizard = SymptomWizardState(selectedAgeBand = null),
          askPharmacist = AskPharmacistState(),
        )
      }
      showToast("سوابق آفلاین مانو در DataStore پاک شدند؛ داده‌های ابری و کش Firebase حذف نشده‌اند.")
    }
  }

  fun clearTransientHealthSession() {
    _uiState.update {
      it.copy(
        exportedProfileJson = null,
        symptomWizard = SymptomWizardState(selectedAgeBand = selectedAgeBand.value),
        askPharmacist = AskPharmacistState(),
      )
    }
  }

  // ==================== Treatment Plan ====================

  fun toggleTreatmentDoseSlot(medId: String, slotIdx: Int) {
    viewModelScope.launch {
      val current = treatmentPlan.value
      val nowTimeFa = FeverDoseTimelineEngine.formatHourMinute(System.currentTimeMillis())
      val updatedMeds =
        current.medications.map { med ->
          if (med.id != medId) med
          else {
            val map = med.completedSlotTimesFa.toMutableMap()
            if (slotIdx in map) map.remove(slotIdx) else map[slotIdx] = nowTimeFa
            med.copy(completedSlotTimesFa = map)
          }
        }
      prefs.saveTreatmentPlan(current.copy(medications = updatedMeds))
    }
  }

  fun upsertTreatmentMedication(item: TreatmentMedicationItem) {
    viewModelScope.launch {
      val current = treatmentPlan.value
      val exists = current.medications.any { it.id == item.id }
      val updatedMeds =
        if (exists) current.medications.map { if (it.id == item.id) item else it }
        else current.medications + item
      prefs.saveTreatmentPlan(current.copy(medications = updatedMeds))
      showToast("داروی برنامه درمانی ذخیره شد.")
    }
  }

  fun deleteTreatmentMedication(medId: String) {
    viewModelScope.launch {
      val current = treatmentPlan.value
      prefs.saveTreatmentPlan(current.copy(medications = current.medications.filterNot { it.id == medId }))
      showToast("دارو از برنامه درمانی حذف شد.")
    }
  }

  fun updateTreatmentPlanHeader(
    pharmacyNameFa: String,
    pharmacistBadgeFa: String,
    prescriptionDateFa: String,
    storageInstructionFa: String,
  ) {
    viewModelScope.launch {
      val current = treatmentPlan.value
      prefs.saveTreatmentPlan(
        current.copy(
          pharmacyNameFa = pharmacyNameFa.trim().ifBlank { current.pharmacyNameFa },
          pharmacistBadgeFa = pharmacistBadgeFa.trim().ifBlank { current.pharmacistBadgeFa },
          prescriptionDateFa = prescriptionDateFa.trim().ifBlank { current.prescriptionDateFa },
          storageInstructionFa = storageInstructionFa.trim().ifBlank { current.storageInstructionFa },
        ),
      )
      showToast("مشخصات برنامه درمانی به‌روزرسانی شد.")
    }
  }

  fun resetTreatmentPlanToDefault() {
    viewModelScope.launch {
      prefs.saveTreatmentPlan(
        PediatricTreatmentPlan(
          medications = listOf(
            TreatmentMedicationItem(
              id = "sample_med_1",
              nameWithStrengthFa = "قطره یا شربت تب‌بر طبق برچسب داروخانه",
              form = TreatmentDosageForm.SYRUP_SUSPENSION,
              doseAmountFa = "طبق دوز تاییدشده داروساز",
              scheduleLabelFa = "در صورت تب (هر ۶ ساعت)",
              counselingNoteFa = "نمونه آموزشی است؛ پیش از مصرف مقادیر را با برچسب واقعی داروخانه جایگزین کنید.",
              isWarningHighlight = true,
              dailyDoseSlots = 4,
            ),
          ),
        ),
      )
      showToast("برنامه به حالت پایه بازنشانی شد.")
    }
  }

  fun setTreatmentSmartRemindersEnabled(enabled: Boolean) {
    viewModelScope.launch {
      prefs.saveTreatmentPlan(treatmentPlan.value.copy(smartRemindersEnabled = enabled))
    }
  }
}
