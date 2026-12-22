package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ai.FirebaseAiLogicGatewayTransport
import com.example.domain.ai.ManoRestrictedAiGateway
import com.example.domain.ai.ModelCatalog
import com.example.domain.ai.NutritionEducationRequest
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.MealSuggestionItem
import com.example.domain.model.MilestoneItem
import com.example.domain.model.NutritionAppetiteStatus
import com.example.domain.model.NutritionPlanResult
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.FeverDoseTimelineSnapshot
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface NutritionUiState {
  data object Idle : NutritionUiState
  data class Loading(val childContextSummaryFa: String) : NutritionUiState
  data class Ready(val plan: NutritionPlanResult) : NutritionUiState
  data class Error(val messageFa: String) : NutritionUiState
}

class ManoNutritionViewModel(
  private val gateway: ManoRestrictedAiGateway =
    ManoRestrictedAiGateway(transport = FirebaseAiLogicGatewayTransport()),
) : ViewModel() {
  private val _uiState = MutableStateFlow<NutritionUiState>(NutritionUiState.Idle)
  val uiState: StateFlow<NutritionUiState> = _uiState.asStateFlow()

  fun generateNutritionPlan(
    childProfile: ChildProfileDemo?,
    ageBand: AgeBand,
    ageDetailFa: String,
    weightKgText: String,
    heightCmText: String,
    allergiesFa: String,
    checkedMilestones: List<MilestoneItem>,
    timelineSnapshot: FeverDoseTimelineSnapshot,
    appetiteStatus: NutritionAppetiteStatus,
    availableIngredientsFa: String,
    onSavePlan: (NutritionPlanResult) -> Unit,
  ) {
    viewModelScope.launch {
      val contextSummary =
        "رده سنی: ${ageBand.labelFa}${childProfile?.aliasFa?.takeIf { it.isNotBlank() }?.let { " • $it" } ?: ""} • اشتها: ${appetiteStatus.labelFa}"
      _uiState.value = NutritionUiState.Loading(contextSummary)
      try {
        val request =
          NutritionEducationRequest(
            ageBand = ageBand,
            ageDetailFa = ageDetailFa,
            weightKg = ClinicalNumberInput.decimal(weightKgText),
            heightCm = ClinicalNumberInput.decimal(heightCmText),
            allergiesFa = allergiesFa,
            appetiteStatus = appetiteStatus,
            availableIngredientsFa = availableIngredientsFa,
            checkedMilestones = checkedMilestones,
            timelineSnapshot = timelineSnapshot,
            modelId = ModelCatalog.DEFAULT_TEXT_MODEL,
          )
        val res = gateway.explainNutritionEducation(request)
        val ai = res.data
        val now = System.currentTimeMillis()
        val domainPlan =
          NutritionPlanResult(
            id = "nut_${UUID.randomUUID().toString().take(8)}",
            planTitleFa = ai.planTitleFa,
            childContextSummaryFa = contextSummary,
            overviewFa = buildString {
              append(ai.overviewFa)
              if (res.userNoticeFa != null) append("\n(${res.userNoticeFa})")
            },
            growthNutritionFocusFa = ai.growthNutritionFocusFa,
            meals = ai.meals.map { m ->
              MealSuggestionItem(
                mealTypeFa = m.mealTypeFa,
                titleFa = m.titleFa,
                whySuitableFa = m.whySuitableFa,
                textureAndPortionFa = m.textureAndPortionFa,
                ingredientsFa = m.ingredientsFa,
                prepStepsFa = m.prepStepsFa,
              )
            },
            hydrationTipFa = ai.hydrationTipFa,
            safetyAvoidListFa = ai.safetyAvoidListFa,
            doctorFollowUpHintFa = ai.doctorFollowUpHintFa,
            createdAtMs = now,
            createdAtLabelFa = FeverDoseTimelineEngine.formatHourMinute(now),
          )
        _uiState.value = NutritionUiState.Ready(domainPlan)
        onSavePlan(domainPlan)
      } catch (e: CancellationException) {
        throw e
      } catch (e: Exception) {
        _uiState.value = NutritionUiState.Error(e.localizedMessage ?: "خطا در آماده‌سازی راهنمای تغذیه.")
      }
    }
  }

  fun loadSavedPlan(plan: NutritionPlanResult) {
    _uiState.value = NutritionUiState.Ready(plan)
  }

  fun resetToIdle() {
    _uiState.value = NutritionUiState.Idle
  }
}
