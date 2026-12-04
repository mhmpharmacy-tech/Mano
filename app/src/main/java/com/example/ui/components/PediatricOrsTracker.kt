package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BookmarkAdded
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import kotlin.math.roundToInt
import org.json.JSONObject

enum class DehydrationSeverityTier(val wireValue: String) {
  NO_DEHYDRATION("NO_DEHYDRATION"),
  MILD_MODERATE("MILD_MODERATE"),
  SEVERE_RED_FLAG("SEVERE_RED_FLAG"),
}

data class DehydrationSignOption(
  val id: String,
  val labelFa: String,
  val isImmediateRedFlag: Boolean,
)

data class PediatricOrsInput(
  val weightKg: Double?,
  val ageUnder2Years: Boolean,
  val wetDiapersLast8Hours: Int,
  val vomitingEpisodes24h: Int,
  val diarrheaEpisodes24h: Int,
  val selectedSignIds: Set<String>,
)

data class PediatricOrsAssessment(
  val tier: DehydrationSeverityTier,
  val planCode: String,
  val headlineFa: String,
  val badgeFa: String,
  val summaryFa: String,
  val fourHourMinMl: Int?,
  val fourHourMaxMl: Int?,
  val syringeSipMlEvery5Min: Int?,
  val perEpisodeReplacementFa: String,
  val orsPreparationWarningFa: String,
  val actionBulletsFa: List<String>,
  val redFlagReasonsFa: List<String>,
  val citationFa: String,
  val recordedAtEpochMs: Long,
)

object PediatricOrsEngine {
  private const val PREFS_NAME = "mano_ors_tracker_prefs"
  private const val PREFS_KEY = "mano_ors_assessment_v1"
  private const val MAX_STALE_MS = 24L * 60L * 60L * 1000L

  const val ORS_PREP_WARNING_FA =
    "پودر ORS را دقیقاً با حجم آب جوشیده سردشده درج‌شده روی ساشه ایرانی حل کنید؛ هرگز در شیر، آبمیوه یا نوشابه حل نکنید و محلول باقی‌مانده را پس از ۲۴ ساعت دور بریزید."

  val SIGN_OPTIONS = listOf(
    DehydrationSignOption("lethargy_unresponsive", "بی‌حالی شدید، خواب‌آلودگی غیرعادی یا پاسخ ندادن", true),
    DehydrationSignOption("unable_to_drink", "ناتوانی در نوشیدن یا بالا آوردن هر جرعه مایع", true),
    DehydrationSignOption("bilious_or_blood_vomit", "استفراغ سبز/صفراوی یا وجود خون در استفراغ", true),
    DehydrationSignOption("blood_in_stool", "وجود خون در مدفوع", true),
    DehydrationSignOption("infant_under_3m", "نوزاد زیر ۳ ماه با اسهال یا استفراغ مکرر", true),
    DehydrationSignOption("no_tears_dry_mouth", "گریه بدون اشک و خشکی واضح زبان و دهان", false),
    DehydrationSignOption("sunken_eyes_or_fontanelle", "گودرفتگی واضح چشم‌ها یا ملاج سر", false),
  )

  fun evaluate(
    input: PediatricOrsInput,
    nowMs: Long = System.currentTimeMillis(),
  ): PediatricOrsAssessment {
    val validWeight = input.weightKg?.takeIf { !it.isNaN() && !it.isInfinite() && it in 2.0..70.0 }
    val wetDiapers = input.wetDiapersLast8Hours.coerceIn(0, 12)
    val vomiting = input.vomitingEpisodes24h.coerceIn(0, 30)
    val diarrhea = input.diarrheaEpisodes24h.coerceIn(0, 30)

    val redFlags = mutableListOf<String>()
    SIGN_OPTIONS.forEach { opt ->
      if (opt.isImmediateRedFlag && opt.id in input.selectedSignIds) {
        redFlags.add(opt.labelFa)
      }
    }

    val hasDryOrSunken =
      "no_tears_dry_mouth" in input.selectedSignIds || "sunken_eyes_or_fontanelle" in input.selectedSignIds
    if (wetDiapers == 0 && hasDryOrSunken) {
      redFlags.add("عدم خیس شدن پوشک در ۸ ساعت اخیر همراه با خشکی یا گودرفتگی چشم")
    }
    if (wetDiapers == 0 && vomiting >= 6) {
      redFlags.add("استفراغ مکرر (۶ نوبت یا بیشتر) همراه با نبود ادرار در ۸ ساعت اخیر")
    }

    val perEpisodeReplacementFa = if (input.ageUnder2Years) {
      "۵۰ تا ۱۰۰ میلی‌لیتر محلول ORS پس از هر نوبت اسهال یا استفراغ (جرعه‌جرعه با سرنگ)"
    } else {
      "۱۰۰ تا ۲۰۰ میلی‌لیتر محلول ORS پس از هر نوبت اسهال یا استفراغ (جرعه‌جرعه)"
    }

    if (redFlags.isNotEmpty()) {
      return PediatricOrsAssessment(
        tier = DehydrationSeverityTier.SEVERE_RED_FLAG,
        planCode = "ER_URGENT",
        headlineFa = "علائم خطر کم‌آبی شدید — ارجاع فوری به اورژانس",
        badgeFa = "اورژانس فوری (۱۱۵)",
        summaryFa =
          "بر اساس علائم ثبت‌شده، کودک ممکن است در معرض کم‌آبی شدید یا نیازمند مایع‌درمانی وریدی باشد. درمان خانگی را ادامه ندهید و بدون معطلی به اورژانس مراجعه کنید.",
        fourHourMinMl = null,
        fourHourMaxMl = null,
        syringeSipMlEvery5Min = null,
        perEpisodeReplacementFa = "مایع‌درمانی خانگی کافی نیست؛ ارزیابی فوری پزشک اورژانس لازم است.",
        orsPreparationWarningFa = ORS_PREP_WARNING_FA,
        actionBulletsFa = listOf(
          "همین الان به نزدیک‌ترین اورژانس اطفال مراجعه کنید یا با ۱۱۵ تماس بگیرید.",
          "در صورت بی‌حالی شدید یا ناتوانی در بلع، از خوراندن اجباری مایعات خودداری کنید (خطر آسپیراسیون).",
          "ساعت آخرین ادرار، تعداد نوبت استفراغ/اسهال و داروهای مصرفی ۲۴ ساعت اخیر را به پزشک گزارش دهید.",
        ),
        redFlagReasonsFa = redFlags,
        citationFa = "WHO IMCI Pocket Book · AAP Pediatric Rehydration Guideline",
        recordedAtEpochMs = nowMs,
      )
    }

    val isMildModerate = hasDryOrSunken || wetDiapers <= 1 || vomiting >= 3 || diarrhea >= 4
    if (isMildModerate) {
      val minMl = validWeight?.let { (it * 50.0).roundToInt() }
      val maxMl = validWeight?.let { (it * 75.0).roundToInt() }
      val sipMl = minMl?.let { (it / 48.0).roundToInt().coerceIn(5, 15) } ?: 5
      val toFa = SuspensionDiscardTrackerEngine::toPersianDigits

      val volumeText = if (minMl != null && maxMl != null && validWeight != null) {
        "حجم هدف ۴ ساعته (برنامه B سازمان بهداشت جهانی برای وزن ${toFa(validWeight.toString())} کیلوگرم): حدود ${toFa(minMl.toString())} تا ${toFa(maxMl.toString())} میلی‌لیتر."
      } else {
        "برای محاسبه دقیق حجم ۴ ساعته (۵۰ تا ۷۵ میلی‌لیتر به ازای هر کیلوگرم)، وزن کودک را وارد کنید."
      }

      return PediatricOrsAssessment(
        tier = DehydrationSeverityTier.MILD_MODERATE,
        planCode = "WHO_PLAN_B",
        headlineFa = "احتمال کم‌آبی خفیف تا متوسط — جبران مایع با برنامه B (ORS)",
        badgeFa = "نیازمند ORS منظم و پایش",
        summaryFa =
          "$volumeText با روش جرعه‌جرعه (حدود ${toFa(sipMl.toString())} میلی‌لیتر هر ۵ دقیقه با سرنگ دهانی) احتمال استفراغ کاهش می‌یابد.",
        fourHourMinMl = minMl,
        fourHourMaxMl = maxMl,
        syringeSipMlEvery5Min = sipMl,
        perEpisodeReplacementFa = perEpisodeReplacementFa,
        orsPreparationWarningFa = ORS_PREP_WARNING_FA,
        actionBulletsFa = listOf(
          "هر ۵ دقیقه حدود ${toFa(sipMl.toString())} میلی‌لیتر محلول ORS خنک را آرام با سرنگ دهانی یا قاشق به گوشه دهان بدهید.",
          "در صورت بروز استفراغ، ۱۰ دقیقه صبر کنید و دوباره با سرعت آهسته‌تر (مثلاً ۵ میلی‌لیتر هر ۵ تا ۱۰ دقیقه) ادامه دهید.",
          "شیر مادر را قطع نکنید؛ در صورت بدتر شدن بی‌حالی، تداوم استفراغ یا نبود ادرار تا ۸ ساعت، همان روز به پزشک یا اورژانس مراجعه کنید.",
        ),
        redFlagReasonsFa = emptyList(),
        citationFa = "WHO Plan B (50–75 mL/kg over 4h) · AAP Clinical Practice Guideline",
        recordedAtEpochMs = nowMs,
      )
    }

    return PediatricOrsAssessment(
      tier = DehydrationSeverityTier.NO_DEHYDRATION,
      planCode = "WHO_PLAN_A",
      headlineFa = "بدون علامت کم‌آبی واضح — پیشگیری خانگی با برنامه A",
      badgeFa = "پیشگیری و پایش در منزل",
      summaryFa =
        "در حال حاضر علامت خطر کم‌آبی ثبت نشده است. هدف اصلی، جبران مایع ازدست‌رفته پس از هر نوبت اسهال یا استفراغ و زیر نظر گرفتن وضعیت ادرار و هوشیاری کودک است.",
      fourHourMinMl = null,
      fourHourMaxMl = null,
      syringeSipMlEvery5Min = 5,
      perEpisodeReplacementFa = perEpisodeReplacementFa,
      orsPreparationWarningFa = ORS_PREP_WARNING_FA,
      actionBulletsFa = listOf(
        perEpisodeReplacementFa,
        "تغذیه عادی متناسب با سن و شیر مادر را ادامه دهید؛ از نوشابه، آبمیوه صنعتی و شربت‌های بسیار شیرین پرهیز کنید.",
        "تعداد پوشک خیس (حداقل ۱ نوبت هر ۶ تا ۸ ساعت) و هوشیاری کودک را پایش کنید و در صورت بروز علائم خطر به پزشک مراجعه کنید.",
      ),
      redFlagReasonsFa = emptyList(),
      citationFa = "WHO Plan A Home Rehydration · AAP Pediatric Care",
      recordedAtEpochMs = nowMs,
    )
  }

  fun serialize(assessment: PediatricOrsAssessment): String {
    return JSONObject().apply {
      put("tier", assessment.tier.wireValue)
      put("planCode", assessment.planCode)
      put("headlineFa", assessment.headlineFa)
      put("badgeFa", assessment.badgeFa)
      put("summaryFa", assessment.summaryFa)
      put("recordedAtEpochMs", assessment.recordedAtEpochMs)
    }.toString()
  }

  fun deserializeSummary(raw: String?, nowMs: Long = System.currentTimeMillis()): StoredOrsDigest? {
    if (raw.isNullOrBlank()) return null
    return runCatching {
      val obj = JSONObject(raw)
      val recordedAt = obj.optLong("recordedAtEpochMs", 0L)
      if (recordedAt <= 0L || nowMs - recordedAt > MAX_STALE_MS) return null
      val tierStr = obj.optString("tier")
      val tier = DehydrationSeverityTier.entries.firstOrNull { it.wireValue == tierStr } ?: return null
      StoredOrsDigest(
        tier = tier,
        headlineFa = obj.optString("headlineFa"),
        badgeFa = obj.optString("badgeFa"),
        summaryFa = obj.optString("summaryFa"),
        recordedAtEpochMs = recordedAt,
      )
    }.getOrNull()
  }

  fun saveToPreferences(context: Context, assessment: PediatricOrsAssessment) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(PREFS_KEY, serialize(assessment))
      .apply()
  }

  fun loadLatestFromPreferences(
    context: Context,
    nowMs: Long = System.currentTimeMillis(),
  ): StoredOrsDigest? {
    val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(PREFS_KEY, null)
    return deserializeSummary(raw, nowMs)
  }
}

data class StoredOrsDigest(
  val tier: DehydrationSeverityTier,
  val headlineFa: String,
  val badgeFa: String,
  val summaryFa: String,
  val recordedAtEpochMs: Long,
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PediatricOrsTrackerCard(
  initialWeightKg: Double? = null,
  modifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  var weightInput by rememberSaveable { mutableStateOf(initialWeightKg?.toString().orEmpty()) }
  var ageUnder2 by rememberSaveable { mutableStateOf(true) }
  var wetDiapers by rememberSaveable { mutableIntStateOf(2) }
  var vomiting by rememberSaveable { mutableIntStateOf(0) }
  var diarrhea by rememberSaveable { mutableIntStateOf(1) }
  val selectedSigns = remember { mutableStateListOf<String>() }
  var savedToday by rememberSaveable { mutableStateOf(false) }

  val parsedWeight = remember(weightInput) {
    val clean = weightInput
      .map { ch -> if (ch in '۰'..'۹') ('0' + (ch - '۰')) else ch }
      .joinToString("")
      .replace('٫', '.')
      .replace(',', '.')
      .trim()
    clean.toDoubleOrNull()
  }

  val assessment = remember(parsedWeight, ageUnder2, wetDiapers, vomiting, diarrhea, selectedSigns.toList()) {
    PediatricOrsEngine.evaluate(
      PediatricOrsInput(
        weightKg = parsedWeight,
        ageUnder2Years = ageUnder2,
        wetDiapersLast8Hours = wetDiapers,
        vomitingEpisodes24h = vomiting,
        diarrheaEpisodes24h = diarrhea,
        selectedSignIds = selectedSigns.toSet(),
      ),
    )
  }

  val (boxColor, borderColor, accentColor, inkColor) = when (assessment.tier) {
    DehydrationSeverityTier.SEVERE_RED_FLAG ->
      Quadruple(colors.coral.container, colors.coral.border, colors.coral.accent, colors.coral.accentInk)
    DehydrationSeverityTier.MILD_MODERATE ->
      Quadruple(colors.gold.container, colors.gold.border, colors.gold.accent, colors.gold.accentInk)
    DehydrationSeverityTier.NO_DEHYDRATION ->
      Quadruple(colors.sage.container, colors.sage.border, colors.sage.accent, colors.sage.accentInk)
  }

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, colors.cyan.border),
    modifier = modifier.fillMaxWidth().testTag("pediatric_ors_tracker_card"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Surface(
          color = colors.cyan.container,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.size(40.dp),
        ) {
          Icon(
            imageVector = Icons.Rounded.WaterDrop,
            contentDescription = null,
            tint = colors.cyan.accent,
            modifier = Modifier.padding(8.dp),
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "ارزیاب کم‌آبی و راهنمای ORS اطفال (WHO / AAP)",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.ExtraBold,
            color = colors.ink,
          )
          Text(
            text = "پایش قطعی و آفلاین اسهال/استفراغ و حجم ایمن سرنگ دهانی؛ جایگزین معاینه پزشک نیست.",
            style = MaterialTheme.typography.labelSmall,
            color = colors.muted,
          )
        }
      }

      ManoInput(
        value = weightInput,
        onValueChange = {
          weightInput = it
          savedToday = false
        },
        label = "وزن کودک (کیلوگرم — برای برنامه B)",
        placeholder = "مثلاً ۱۲.۵",
        testTag = "ors_weight_input",
      )

      Text(
        text = "بازه سنی و وضعیت پوشک خیس در ۸ ساعت اخیر",
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
      )
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        OrsChip("زیر ۲ سال", ageUnder2, { ageUnder2 = true }, "ors_age_under2")
        OrsChip("۲ سال و بیشتر", !ageUnder2, { ageUnder2 = false }, "ors_age_2plus")
        listOf(0 to "۰ پوشک", 1 to "۱ پوشک", 2 to "۲ پوشک", 3 to "۳+ پوشک").forEach { (v, label) ->
          OrsChip(label, wetDiapers == v, { wetDiapers = v; savedToday = false }, "ors_diapers_$v")
        }
      }

      Text(
        text = "نوبت استفراغ و اسهال در ۲۴ ساعت اخیر",
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
      )
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        listOf(0 to "استفراغ ۰", 2 to "استفراغ ۱-۲", 4 to "استفراغ ۳-۵", 6 to "استفراغ ۶+").forEach { (v, label) ->
          OrsChip(label, vomiting == v, { vomiting = v; savedToday = false }, "ors_vomit_$v")
        }
      }
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        listOf(0 to "اسهال ۰", 2 to "اسهال ۱-۳", 4 to "اسهال ۴-۶", 7 to "اسهال ۷+").forEach { (v, label) ->
          OrsChip(label, diarrhea == v, { diarrhea = v; savedToday = false }, "ors_diarrhea_$v")
        }
      }

      Text(
        text = "علائم قابل مشاهده یا هشدار",
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        color = colors.ink,
      )
      Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        PediatricOrsEngine.SIGN_OPTIONS.forEach { opt ->
          val checked = opt.id in selectedSigns
          val signBorder = when {
            checked && opt.isImmediateRedFlag -> colors.coral.border
            checked -> colors.gold.border
            else -> manoBorderColor()
          }
          val signBg = when {
            checked && opt.isImmediateRedFlag -> colors.coral.container
            checked -> colors.gold.container
            else -> colors.background
          }
          Surface(
            color = signBg,
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, signBorder),
            modifier = Modifier
              .fillMaxWidth()
              .heightIn(min = 48.dp)
              .clip(RoundedCornerShape(12.dp))
              .clickable {
                savedToday = false
                if (checked) selectedSigns.remove(opt.id) else selectedSigns.add(opt.id)
              }
              .testTag("ors_sign_${opt.id}"),
          ) {
            Row(
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Icon(
                imageVector = if (checked) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                contentDescription = if (checked) "انتخاب‌شده" else "انتخاب‌نشده",
                tint = if (checked) (if (opt.isImmediateRedFlag) colors.coral.accent else colors.gold.accent) else colors.muted,
                modifier = Modifier.size(19.dp),
              )
              Text(
                text = opt.labelFa,
                style = MaterialTheme.typography.bodySmall,
                fontWeight = if (checked) FontWeight.Bold else FontWeight.Normal,
                color = colors.ink,
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }

      Surface(
        color = boxColor,
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, borderColor),
        modifier = Modifier.fillMaxWidth().testTag("ors_result_${assessment.tier.wireValue}"),
      ) {
        Column(
          modifier = Modifier.padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Icon(
              imageVector = if (assessment.tier == DehydrationSeverityTier.SEVERE_RED_FLAG) {
                Icons.Rounded.WarningAmber
              } else {
                Icons.Rounded.VerifiedUser
              },
              contentDescription = null,
              tint = accentColor,
              modifier = Modifier.size(20.dp),
            )
            Text(
              text = assessment.headlineFa,
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.ExtraBold,
              color = inkColor,
              modifier = Modifier.weight(1f),
            )
          }

          Text(
            text = assessment.summaryFa,
            style = MaterialTheme.typography.bodySmall,
            color = colors.ink,
          )

          if (assessment.fourHourMinMl != null && assessment.fourHourMaxMl != null) {
            val toFa = SuspensionDiscardTrackerEngine::toPersianDigits
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              Surface(color = manoCardSurface(), shape = RoundedCornerShape(8.dp)) {
                Text(
                  text = "هدف ۴ ساعته: ${toFa(assessment.fourHourMinMl.toString())} تا ${toFa(assessment.fourHourMaxMl.toString())} میلی‌لیتر",
                  style = MaterialTheme.typography.labelSmall,
                  fontWeight = FontWeight.ExtraBold,
                  color = colors.ink,
                  modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                )
              }
              assessment.syringeSipMlEvery5Min?.let { sip ->
                Surface(color = manoCardSurface(), shape = RoundedCornerShape(8.dp)) {
                  Text(
                    text = "سرنگ دهانی: ${toFa(sip.toString())} میلی‌لیتر هر ۵ دقیقه",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = colors.cyan.accentInk,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                  )
                }
              }
            }
          }

          assessment.actionBulletsFa.forEach { bullet ->
            Text(
              text = "• $bullet",
              style = MaterialTheme.typography.bodySmall,
              color = colors.ink,
            )
          }

          Surface(
            color = manoCardSurface(),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier.fillMaxWidth(),
          ) {
            Text(
              text = "نکته ساشه ORS ایران: ${assessment.orsPreparationWarningFa}",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
              modifier = Modifier.padding(8.dp),
            )
          }

          if (assessment.tier == DehydrationSeverityTier.SEVERE_RED_FLAG) {
            Button(
              onClick = {
                val dialIntent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:115"))
                runCatching { context.startActivity(dialIntent) }
              },
              colors = ButtonDefaults.buttonColors(
                containerColor = colors.coral.accent,
                contentColor = MaterialTheme.colorScheme.onError,
              ),
              shape = RoundedCornerShape(12.dp),
              modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("ors_call_115_btn"),
            ) {
              Icon(Icons.Rounded.Call, contentDescription = null, modifier = Modifier.size(18.dp))
              Text(
                text = "تماس فوری با اورژانس ۱۱۵",
                fontWeight = FontWeight.ExtraBold,
                modifier = Modifier.padding(start = 6.dp),
              )
            }
          }

          Button(
            onClick = {
              PediatricOrsEngine.saveToPreferences(context, assessment)
              savedToday = true
            },
            colors = ButtonDefaults.buttonColors(
              containerColor = colors.cyan.accent,
              contentColor = MaterialTheme.colorScheme.onPrimary,
            ),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("ors_save_assessment_btn"),
          ) {
            Icon(Icons.Rounded.BookmarkAdded, contentDescription = null, modifier = Modifier.size(18.dp))
            Text(
              text = if (savedToday) "در گزارش امروز ثبت شد" else "ثبت وضعیت کم‌آبی در گزارش امروز",
              fontWeight = FontWeight.Bold,
              modifier = Modifier.padding(start = 6.dp),
            )
          }
        }
      }
    }
  }
}

private data class Quadruple<A, B, C, D>(val first: A, val second: B, val third: C, val fourth: D)

@Composable
private fun OrsChip(
  label: String,
  selected: Boolean,
  onClick: () -> Unit,
  testTag: String,
) {
  val colors = ManoTheme.colors
  Surface(
    color = if (selected) colors.cyan.container else colors.background,
    shape = RoundedCornerShape(10.dp),
    border = BorderStroke(1.dp, if (selected) colors.cyan.accent else manoBorderColor()),
    modifier = Modifier
      .heightIn(min = 48.dp)
      .clip(RoundedCornerShape(10.dp))
      .clickable(onClick = onClick)
      .testTag(testTag),
  ) {
    Box(
      contentAlignment = Alignment.Center,
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
    ) {
      Text(
        text = label,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
        color = if (selected) colors.cyan.accentInk else colors.ink,
      )
    }
  }
}
