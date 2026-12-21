package com.example.data.ai

import android.graphics.BitmapFactory
import android.util.Log
import com.example.domain.ai.AiGatewayTransport
import com.example.domain.ai.AiTaskSchema
import com.example.domain.ai.AiTransientTransportException
import com.example.domain.ai.AiTransportRequest
import com.example.domain.ai.ModelCatalog
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withTimeout

/**
 * Production transport backed exclusively by Firebase AI Logic + App Check attestation
 * (zero client-side or hardcoded Gemini API keys).
 *
 * Configures explicit per-model ThinkingLevel, maxOutputTokens, streaming JSON collection,
 * and split-timeout failover (25s primary -> 35s gemini-3.5-flash-lite fallback) on transient
 * overload/timeout/429 failures while propagating non-transient (400/401/403 App Check) and
 * cooperative cancellation errors transparently.
 */
class FirebaseAiLogicGatewayTransport : AiGatewayTransport {
  private val modelCache = ConcurrentHashMap<Triple<String, AiTaskSchema, Int>, GenerativeModel>()

  private fun thinkingLevelFor(modelId: String): ThinkingLevel =
    when (modelId.trim()) {
      ModelCatalog.DEFAULT_LITE_MODEL -> ThinkingLevel.MINIMAL
      else -> ThinkingLevel.LOW
    }

  private fun getOrCreateModel(
    modelId: String,
    taskSchema: AiTaskSchema,
    systemInstructionText: String,
  ): GenerativeModel {
    val key = Triple(modelId, taskSchema, systemInstructionText.hashCode())
    return modelCache.getOrPut(key) {
      val level = thinkingLevelFor(modelId)
      val config =
        generationConfig {
          responseMimeType = "application/json"
          responseSchema = schemaFor(taskSchema)
          temperature = 0.2f
          maxOutputTokens = DEFAULT_MAX_OUTPUT_TOKENS
          thinkingConfig = thinkingConfig {
            thinkingLevel = level
          }
        }
      Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(
        modelName = modelId,
        generationConfig = config,
        systemInstruction = content { text(systemInstructionText) },
      )
    }
  }

  private fun isTransientFailure(e: Exception): Boolean {
    if (e is IOException || e is RequestTimeoutException || e is QuotaExceededException) {
      return true
    }
    if (e is ServerException) {
      val message = e.message.orEmpty().lowercase()
      if ("app check" in message || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message)) {
        return false
      }
      return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message) ||
        TRANSIENT_SERVER_ERROR_PHRASES.any { phrase -> phrase in message }
    }
    return false
  }

  private suspend fun collectStreamedJson(
    model: GenerativeModel,
    request: AiTransportRequest,
  ): String {
    val inputContent =
      content {
        text(request.userPrompt)
        val bytes = request.jpegImageBytes
        if (bytes != null && bytes.isNotEmpty()) {
          val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
          if (bitmap != null) {
            image(bitmap)
          }
        }
      }
    val buffer = StringBuilder()
    model.generateContentStream(inputContent).collect { chunk ->
      currentCoroutineContext().ensureActive()
      val delta = chunk.text
      if (!delta.isNullOrEmpty()) {
        if (buffer.length + delta.length > MAX_STREAMED_RESPONSE_CHARS) {
          throw IllegalStateException("Streamed AI JSON output exceeded safety character cap")
        }
        buffer.append(delta)
      }
    }
    return buffer.toString().trim()
  }

  override suspend fun generateStructuredJson(request: AiTransportRequest): String {
    val primaryModelId = request.modelId.trim()
    val primaryModel = getOrCreateModel(primaryModelId, request.taskSchema, request.systemInstruction)
    val canFailover = primaryModelId != ModelCatalog.DEFAULT_LITE_MODEL

    try {
      return withTimeout(if (canFailover) PRIMARY_TIMEOUT_MS else FALLBACK_TIMEOUT_MS) {
        collectStreamedJson(primaryModel, request)
      }
    } catch (e: TimeoutCancellationException) {
      currentCoroutineContext().ensureActive()
      if (!canFailover) {
        Log.e(TAG, "Lite model timed out after ${FALLBACK_TIMEOUT_MS}ms", e)
        throw e
      }
      Log.w(TAG, "Primary model ($primaryModelId) timed out after ${PRIMARY_TIMEOUT_MS}ms; failing over to ${ModelCatalog.DEFAULT_LITE_MODEL}", e)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      if (!canFailover || !isTransientFailure(e)) {
        Log.e(TAG, "Non-transient Firebase AI Logic error on $primaryModelId", e)
        if (isTransientFailure(e)) {
          throw AiTransientTransportException(e.localizedMessage ?: "Transient Firebase AI Logic error", e)
        }
        throw e
      }
      Log.w(TAG, "Primary model ($primaryModelId) hit transient failure; failing over to ${ModelCatalog.DEFAULT_LITE_MODEL}", e)
    }

    val fallbackModel =
      getOrCreateModel(ModelCatalog.DEFAULT_LITE_MODEL, request.taskSchema, request.systemInstruction)
    return try {
      withTimeout(FALLBACK_TIMEOUT_MS) {
        collectStreamedJson(fallbackModel, request)
      }
    } catch (e: TimeoutCancellationException) {
      currentCoroutineContext().ensureActive()
      Log.e(TAG, "Fallback model (${ModelCatalog.DEFAULT_LITE_MODEL}) timed out after ${FALLBACK_TIMEOUT_MS}ms", e)
      throw e
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      Log.e(TAG, "Fallback model (${ModelCatalog.DEFAULT_LITE_MODEL}) failed", e)
      if (isTransientFailure(e)) {
        throw AiTransientTransportException(e.localizedMessage ?: "Fallback Firebase AI Logic failure", e)
      }
      throw e
    }
  }

  private fun schemaFor(taskSchema: AiTaskSchema): Schema =
    when (taskSchema) {
      AiTaskSchema.SAFETY_CHECKLIST ->
        Schema.obj(
          properties = mapOf(
            "checklistTitleFa" to Schema.string(),
            "urgencySummaryFa" to Schema.string(),
            "immediateEmergencySignsFa" to Schema.array(Schema.string()),
            "sameDayPediatricianVisitSignsFa" to Schema.array(Schema.string()),
            "homeMonitoringChecklistFa" to Schema.array(Schema.string()),
            "questionsForPediatricianFa" to Schema.array(Schema.string()),
            "citedSourceIds" to Schema.array(Schema.string()),
          ),
        )
      AiTaskSchema.DOCUMENTED_QA ->
        Schema.obj(
          properties = mapOf(
            "directAnswerFa" to Schema.string(),
            "actionableStepsFa" to Schema.array(Schema.string()),
            "whenToVisitPediatricianFa" to Schema.array(Schema.string()),
            "citedSourceIds" to Schema.array(Schema.string()),
            "safetyDisclaimerFa" to Schema.string(),
          ),
        )
      AiTaskSchema.VISIT_DRAFT ->
        Schema.obj(
          properties = mapOf(
            "titleFa" to Schema.string(),
            "summaryParagraphFa" to Schema.string(),
            "redFlagsObservedFa" to Schema.array(Schema.string()),
            "questionsForClinicianFa" to Schema.array(Schema.string()),
            "clinicianReviewNoticeFa" to Schema.string(),
          ),
          optionalProperties = listOf("redFlagsObservedFa", "questionsForClinicianFa", "clinicianReviewNoticeFa"),
        )
      AiTaskSchema.NUTRITION_EDUCATION ->
        Schema.obj(
          properties = mapOf(
            "planTitleFa" to Schema.string(),
            "overviewFa" to Schema.string(),
            "growthNutritionFocusFa" to Schema.string(),
            "meals" to Schema.array(
              Schema.obj(
                properties = mapOf(
                  "mealTypeFa" to Schema.string(),
                  "titleFa" to Schema.string(),
                  "whySuitableFa" to Schema.string(),
                  "textureAndPortionFa" to Schema.string(),
                  "ingredientsFa" to Schema.array(Schema.string()),
                  "prepStepsFa" to Schema.array(Schema.string()),
                ),
                optionalProperties = listOf("whySuitableFa", "textureAndPortionFa", "prepStepsFa"),
              ),
            ),
            "hydrationTipFa" to Schema.string(),
            "safetyAvoidListFa" to Schema.array(Schema.string()),
            "doctorFollowUpHintFa" to Schema.string(),
            "citedSourceIds" to Schema.array(Schema.string()),
          ),
        )
      AiTaskSchema.SYRUP_LABEL_OCR ->
        Schema.obj(
          properties = mapOf(
            "drugNameFa" to Schema.string(),
            "activeIngredientKey" to Schema.enumeration(listOf("ACETAMINOPHEN", "IBUPROFEN", "CETIRIZINE", "UNKNOWN")),
            "dosageForm" to Schema.enumeration(listOf("DROPS", "SYRUP", "SUSPENSION", "UNKNOWN")),
            "mgAmount" to Schema.double(nullable = true),
            "perMlAmount" to Schema.double(nullable = true),
            "mgPerMl" to Schema.double(nullable = true),
            "confidenceLevel" to Schema.enumeration(listOf("HIGH", "MEDIUM", "LOW", "REQUIRE_REVIEW", "UNKNOWN")),
            "concentrationDisplayFa" to Schema.string(),
            "safetyNoteFa" to Schema.string(),
            "missingFields" to Schema.array(Schema.string()),
            "requiresHumanReview" to Schema.boolean(),
          ),
          optionalProperties = listOf("mgAmount", "perMlAmount", "mgPerMl", "missingFields"),
        )
    }

  companion object {
    private const val TAG = "ManoAiLogicTransport"
    private const val DEFAULT_MAX_OUTPUT_TOKENS = 4096
    private const val MAX_STREAMED_RESPONSE_CHARS = 32_768
    private const val PRIMARY_TIMEOUT_MS = 25_000L
    private const val FALLBACK_TIMEOUT_MS = 35_000L

    private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
    private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
    private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
      "unavailable",
      "overloaded",
      "high demand",
      "resource exhausted",
      "resource_exhausted",
      "quota",
      "rate limit",
      "too many requests",
      "deadline exceeded",
    )
  }
}
