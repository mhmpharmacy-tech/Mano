package com.example.ui.components

import android.content.Context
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
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.WarningAmber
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
import java.util.Calendar
import kotlin.math.abs
import kotlin.math.max
import org.json.JSONArray
import org.json.JSONObject

enum class CabinetIngredientGroup(
  val wireValue: String,
  val labelFa: String,
  val defaultProductFa: String,
  val isIranianStandardDosing: Boolean,
) {
  ACETAMINOPHEN("acetaminophen", "استامینوفن", "قطره یا شربت استامینوفن ایرانی", true),
  IBUPROFEN("ibuprofen", "ایبوپروفن", "شربت ایبوپروفن ۱۰۰/۵", true),
  VITAMIN_D3("vitamin_d3", "قطره ویتامین D3", "قطره ویتامین D3 (۴۰۰ واحد)", true),
  IRON("iron", "قطره/شربت آهن", "قطره آهن کودکان (۱۵ میلی‌گرم/سی‌سی)", true),
  CETIRIZINE("cetirizine", "شربت ستیریزین", "شربت ستیریزین ۵/۵", true),
  ZINC_SUPPLEMENT("zinc_supplement", "شربت روی (زینک)", "شربت زینک کودکان", false),
  MULTIVITAMIN("multivitamin", "مولتی‌ویتامین", "قطره یا شربت مولتی‌ویتامین کودک", false),
  COLD_COMBINATION("cold_combination", "سرماخوردگی ترکیبی", "شربت ترکیبی سرماخوردگی", false),
  TOPICAL_OR_SALINE("topical_or_saline", "پماد / قطره بینی", "پماد زینک اکساید / قطره بینی", false),
  OTHER("other", "سایر داروها", "سایر داروهای کودک", false),
}

enum class CabinetItemStatus {
  SAFE,
  EXPIRING_SOON,
  EXPIRED,
}

enum class CabinetOverlapSeverity {
  CRITICAL,
  WARNING,
}

data class HomeCabinetItem(
  val id: String,
  val productNameFa: String,
  val ingredientGroup: CabinetIngredientGroup,
  val expiryJalaliYear: Int,
  val expiryJalaliMonth: Int,
  val isOpened: Boolean,
  val openedAtEpochMs: Long?,
  val paoDaysAfterOpening: Int?,
  val labelConfirmed: Boolean,
)

data class CabinetItemEvaluation(
  val item: HomeCabinetItem,
  val status: CabinetItemStatus,
  val statusBadgeFa: String,
  val reasonFa: String,
  val expiryLabelFa: String,
  val dosingBadgeFa: String,
)

data class CabinetOverlapAlert(
  val id: String,
  val severity: CabinetOverlapSeverity,
  val titleFa: String,
  val bodyFa: String,
  val involvedItemIds: List<String>,
)

data class CabinetAuditSummary(
  val evaluations: List<CabinetItemEvaluation>,
  val overlaps: List<CabinetOverlapAlert>,
  val expiredCount: Int,
  val expiringSoonCount: Int,
  val criticalOverlapCount: Int,
)

object HomeMedicineCabinetEngine {
  private const val PREFS_NAME = "mano_home_cabinet_prefs"
  private const val PREFS_KEY = "mano_home_medicine_cabinet_v1"
  private const val DAY_MS = 86_400_000L

  val PAO_OPTIONS_DAYS = listOf(30, 60, 90, 180)
  val JALALI_YEARS = listOf(1405, 1406, 1407, 1408, 1409)

  private val JALALI_MONTHS_FA = listOf(
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
  )

  fun createItem(
    productNameFa: String,
    ingredientGroup: CabinetIngredientGroup,
    expiryJalaliYear: Int,
    expiryJalaliMonth: Int,
    isOpened: Boolean,
    openedAtEpochMs: Long?,
    paoDaysAfterOpening: Int?,
    labelConfirmed: Boolean,
    id: String? = null,
  ): HomeCabinetItem? {
    val cleanName = productNameFa.trim().take(80)
    if (cleanName.isEmpty() || !labelConfirmed) return null
    if (expiryJalaliYear !in 1400..1425 || expiryJalaliMonth !in 1..12) return null

    var resolvedOpenedAt: Long? = null
    var resolvedPao: Int? = null
    if (isOpened) {
      if (openedAtEpochMs == null || openedAtEpochMs <= 0L) return null
      if (paoDaysAfterOpening != null && paoDaysAfterOpening !in 1..730) return null
      resolvedOpenedAt = openedAtEpochMs
      resolvedPao = paoDaysAfterOpening
    }

    val resolvedId = id?.trim().takeUnless { it.isNullOrEmpty() }
      ?: "cab_${System.currentTimeMillis()}_${(1000..9999).random()}"

    return HomeCabinetItem(
      id = resolvedId,
      productNameFa = cleanName,
      ingredientGroup = ingredientGroup,
      expiryJalaliYear = expiryJalaliYear,
      expiryJalaliMonth = expiryJalaliMonth,
      isOpened = isOpened,
      openedAtEpochMs = resolvedOpenedAt,
      paoDaysAfterOpening = resolvedPao,
      labelConfirmed = true,
    )
  }

  fun evaluateItem(item: HomeCabinetItem, nowMs: Long = System.currentTimeMillis()): CabinetItemEvaluation {
    val cal = Calendar.getInstance().apply { timeInMillis = nowMs }
    val todayJalali = SuspensionDiscardTrackerEngine.gregorianToJalali(
      cal.get(Calendar.YEAR),
      cal.get(Calendar.MONTH) + 1,
      cal.get(Calendar.DAY_OF_MONTH),
    )
    val toFa = SuspensionDiscardTrackerEngine::toPersianDigits
    val monthDiff =
      (item.expiryJalaliYear - todayJalali.year) * 12 + (item.expiryJalaliMonth - todayJalali.month)
    val monthName = JALALI_MONTHS_FA.getOrElse(item.expiryJalaliMonth - 1) { item.expiryJalaliMonth.toString() }
    val expiryLabelFa = "$monthName ${toFa(item.expiryJalaliYear.toString())}"

    var status = CabinetItemStatus.SAFE
    var badge = "قابل نگهداری"
    var reason = "انقضای جعبه تا $expiryLabelFa معتبر است."

    if (monthDiff < 0) {
      status = CabinetItemStatus.EXPIRED
      badge = "منقضی شده — دور بریزید"
      reason = "تاریخ انقضای چاپ‌شده روی جعبه ($expiryLabelFa) گذشته است. مصرف نکنید و دور بریزید."
    } else if (item.isOpened && item.openedAtEpochMs != null && item.paoDaysAfterOpening != null) {
      val elapsedDays = max(0L, (nowMs - item.openedAtEpochMs) / DAY_MS).toInt()
      val remainingPao = item.paoDaysAfterOpening - elapsedDays
      when {
        remainingPao < 0 -> {
          status = CabinetItemStatus.EXPIRED
          badge = "پایان مهلت پس از بازشدن"
          reason = "${toFa(abs(remainingPao).toString())} روز از مهلت پس از بازشدن (${toFa(item.paoDaysAfterOpening.toString())} روز طبق بروشور) گذشته است — دور بریزید."
        }
        remainingPao <= 7 -> {
          status = CabinetItemStatus.EXPIRING_SOON
          badge = "نزدیک پایان مهلت بازشدن"
          reason = "تنها ${toFa(remainingPao.toString())} روز از مهلت مصرف پس از بازشدن باقی مانده است."
        }
        monthDiff <= 2 -> {
          status = CabinetItemStatus.EXPIRING_SOON
          badge = "نزدیک انقضای جعبه"
          reason = "کمتر از ۲ ماه تا تاریخ انقضای جعبه ($expiryLabelFa) باقی است."
        }
        else -> {
          reason = "${toFa(remainingPao.toString())} روز از مهلت پس از بازشدن باقی مانده · انقضا: $expiryLabelFa"
        }
      }
    } else if (monthDiff == 0) {
      status = CabinetItemStatus.EXPIRING_SOON
      badge = "انقضا در همین ماه"
      reason = "تاریخ انقضای این بسته در همین ماه ($expiryLabelFa) به پایان می‌رسد."
    } else if (monthDiff <= 2) {
      status = CabinetItemStatus.EXPIRING_SOON
      badge = "نزدیک انقضا"
      reason = "کمتر از ۲ ماه تا پایان تاریخ انقضا ($expiryLabelFa) باقی است."
    }

    val dosingBadge = if (item.ingredientGroup.isIranianStandardDosing) {
      "دوز استاندارد محصول ایرانی — بدون نیاز به تأیید داروساز"
    } else {
      "نیازمند بررسی برچسب یا نظر داروساز"
    }

    return CabinetItemEvaluation(
      item = item,
      status = status,
      statusBadgeFa = badge,
      reasonFa = reason,
      expiryLabelFa = expiryLabelFa,
      dosingBadgeFa = dosingBadge,
    )
  }

  fun audit(items: List<HomeCabinetItem>, nowMs: Long = System.currentTimeMillis()): CabinetAuditSummary {
    val evals = items.map { evaluateItem(it, nowMs) }
    val active = evals.filter { it.status != CabinetItemStatus.EXPIRED }.map { it.item }
    val overlaps = mutableListOf<CabinetOverlapAlert>()
    val toFa = SuspensionDiscardTrackerEngine::toPersianDigits

    val acetRisk = active.filter {
      it.ingredientGroup == CabinetIngredientGroup.ACETAMINOPHEN ||
        it.ingredientGroup == CabinetIngredientGroup.COLD_COMBINATION
    }
    if (acetRisk.size >= 2) {
      overlaps.add(
        CabinetOverlapAlert(
          id = "overlap_acetaminophen",
          severity = CabinetOverlapSeverity.CRITICAL,
          titleFa = "هشدار جدی هم‌پوشانی استامینوفن / داروی سرماخوردگی",
          bodyFa = "در کمد خانگی ${toFa(acetRisk.size.toString())} فرآورده با ریسک استامینوفن وجود دارد (${acetRisk.joinToString(" و ") { it.productNameFa }}). مصرف هم‌زمان خطر سمیت کبدی دارد.",
          involvedItemIds = acetRisk.map { it.id },
        ),
      )
    }

    val ibuRisk = active.filter { it.ingredientGroup == CabinetIngredientGroup.IBUPROFEN }
    if (ibuRisk.size >= 2) {
      overlaps.add(
        CabinetOverlapAlert(
          id = "overlap_ibuprofen",
          severity = CabinetOverlapSeverity.CRITICAL,
          titleFa = "دو شربت ایبوپروفن هم‌زمان در کمد خانگی",
          bodyFa = "برای جلوگیری از دوز تکراری، فقط یک بطری مشخص را در دسترس نگه دارید.",
          involvedItemIds = ibuRisk.map { it.id },
        ),
      )
    }

    val vitDRisk = active.filter {
      it.ingredientGroup == CabinetIngredientGroup.VITAMIN_D3 ||
        it.ingredientGroup == CabinetIngredientGroup.MULTIVITAMIN
    }
    if (vitDRisk.size >= 2) {
      overlaps.add(
        CabinetOverlapAlert(
          id = "overlap_vitamin_d3",
          severity = CabinetOverlapSeverity.WARNING,
          titleFa = "هم‌پوشانی پنهان ویتامین D3 (قطره D3 + مولتی‌ویتامین)",
          bodyFa = "هر دو فرآورده (${vitDRisk.joinToString(" و ") { it.productNameFa }}) می‌توانند حاوی D3 باشند؛ مجموع IU روزانه را بررسی کنید.",
          involvedItemIds = vitDRisk.map { it.id },
        ),
      )
    }

    val ironRisk = active.filter {
      it.ingredientGroup == CabinetIngredientGroup.IRON ||
        it.ingredientGroup == CabinetIngredientGroup.MULTIVITAMIN
    }
    if (ironRisk.size >= 2) {
      overlaps.add(
        CabinetOverlapAlert(
          id = "overlap_iron",
          severity = CabinetOverlapSeverity.WARNING,
          titleFa = "هم‌پوشانی پنهان آهن (قطره آهن + مولتی‌ویتامین)",
          bodyFa = "برچسب مولتی‌ویتامین را از نظر وجود آهن المنتال بررسی کنید تا از مصرف بیش‌ازحد جلوگیری شود.",
          involvedItemIds = ironRisk.map { it.id },
        ),
      )
    }

    val antihistamineRisk = active.filter {
      it.ingredientGroup == CabinetIngredientGroup.CETIRIZINE ||
        it.ingredientGroup == CabinetIngredientGroup.COLD_COMBINATION
    }
    if (antihistamineRisk.size >= 2) {
      overlaps.add(
        CabinetOverlapAlert(
          id = "overlap_antihistamine",
          severity = CabinetOverlapSeverity.WARNING,
          titleFa = "هم‌پوشانی آنتی‌هیستامین (ستیریزین + شربت سرماخوردگی)",
          bodyFa = "شربت‌های ترکیبی سرماخوردگی اغلب آنتی‌هیستامین دارند؛ هم‌زمان با ستیریزین مصرف نشود.",
          involvedItemIds = antihistamineRisk.map { it.id },
        ),
      )
    }

    val zincRisk = active.filter {
      it.ingredientGroup == CabinetIngredientGroup.ZINC_SUPPLEMENT ||
        it.ingredientGroup == CabinetIngredientGroup.MULTIVITAMIN
    }
    if (zincRisk.size >= 2) {
      overlaps.add(
        CabinetOverlapAlert(
          id = "overlap_zinc",
          severity = CabinetOverlapSeverity.WARNING,
          titleFa = "هم‌پوشانی پنهان زینک (شربت روی + مولتی‌ویتامین)",
          bodyFa = "مجموع زینک روزانه از هر دو مکمل را با نیاز سنی کودک تطبیق دهید.",
          involvedItemIds = zincRisk.map { it.id },
        ),
      )
    }

    return CabinetAuditSummary(
      evaluations = evals,
      overlaps = overlaps,
      expiredCount = evals.count { it.status == CabinetItemStatus.EXPIRED },
      expiringSoonCount = evals.count { it.status == CabinetItemStatus.EXPIRING_SOON },
      criticalOverlapCount = overlaps.count { it.severity == CabinetOverlapSeverity.CRITICAL },
    )
  }

  fun serialize(items: List<HomeCabinetItem>): String {
    val arr = JSONArray()
    items.forEach { item ->
      arr.put(
        JSONObject().apply {
          put("id", item.id)
          put("productNameFa", item.productNameFa)
          put("ingredientGroup", item.ingredientGroup.wireValue)
          put("expiryJalaliYear", item.expiryJalaliYear)
          put("expiryJalaliMonth", item.expiryJalaliMonth)
          put("isOpened", item.isOpened)
          if (item.openedAtEpochMs != null) put("openedAtEpochMs", item.openedAtEpochMs)
          if (item.paoDaysAfterOpening != null) put("paoDaysAfterOpening", item.paoDaysAfterOpening)
          put("labelConfirmed", item.labelConfirmed)
        },
      )
    }
    return arr.toString()
  }

  fun deserialize(raw: String?): List<HomeCabinetItem> {
    if (raw.isNullOrBlank()) return emptyList()
    return runCatching {
      val arr = JSONArray(raw)
      buildList {
        for (i in 0 until arr.length()) {
          val obj = arr.optJSONObject(i) ?: continue
          val groupWire = obj.optString("ingredientGroup")
          val group = CabinetIngredientGroup.entries.firstOrNull { it.wireValue == groupWire }
            ?: CabinetIngredientGroup.OTHER
          val item = createItem(
            id = obj.optString("id"),
            productNameFa = obj.optString("productNameFa"),
            ingredientGroup = group,
            expiryJalaliYear = obj.optInt("expiryJalaliYear", 0),
            expiryJalaliMonth = obj.optInt("expiryJalaliMonth", 0),
            isOpened = obj.optBoolean("isOpened", false),
            openedAtEpochMs = if (obj.has("openedAtEpochMs")) obj.optLong("openedAtEpochMs") else null,
            paoDaysAfterOpening = if (obj.has("paoDaysAfterOpening")) obj.optInt("paoDaysAfterOpening") else null,
            labelConfirmed = obj.optBoolean("labelConfirmed", false),
          )
          if (item != null) add(item)
        }
      }
    }.getOrDefault(emptyList())
  }

  fun loadFromPreferences(context: Context): List<HomeCabinetItem> {
    val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(PREFS_KEY, null)
    return deserialize(raw)
  }

  fun saveToPreferences(context: Context, items: List<HomeCabinetItem>) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(PREFS_KEY, serialize(items))
      .apply()
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeMedicineCabinetCard(modifier: Modifier = Modifier) {
  val colors = ManoTheme.colors
  val context = LocalContext.current
  val items = remember {
    mutableStateListOf<HomeCabinetItem>().apply {
      addAll(HomeMedicineCabinetEngine.loadFromPreferences(context))
    }
  }
  var showForm by rememberSaveable { mutableStateOf(items.isEmpty()) }
  var selectedGroupName by rememberSaveable { mutableStateOf(CabinetIngredientGroup.ACETAMINOPHEN.name) }
  var customName by rememberSaveable { mutableStateOf("") }
  var expiryYear by rememberSaveable { mutableIntStateOf(1406) }
  var expiryMonth by rememberSaveable { mutableIntStateOf(6) }
  var isOpened by rememberSaveable { mutableStateOf(true) }
  var paoDays by rememberSaveable { mutableIntStateOf(60) }
  var labelConfirmed by rememberSaveable { mutableStateOf(false) }

  val selectedGroup = remember(selectedGroupName) {
    CabinetIngredientGroup.entries.firstOrNull { it.name == selectedGroupName }
      ?: CabinetIngredientGroup.ACETAMINOPHEN
  }
  val effectiveName = customName.trim().ifEmpty { selectedGroup.defaultProductFa }
  val audit = remember(items.toList()) { HomeMedicineCabinetEngine.audit(items.toList()) }
  val g6pdEnabled = G6pdActiveShieldEngine.isEnabled(context)
  val g6pdFlags = remember(items.toList(), g6pdEnabled) {
    G6pdActiveShieldEngine.auditCabinet(items.toList(), g6pdEnabled)
  }
  val toFa = SuspensionDiscardTrackerEngine::toPersianDigits

  Surface(
    color = manoCardSurface(),
    shape = ManoComponentDefaults.CardShape,
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = modifier.fillMaxWidth().testTag("home_medicine_cabinet_card"),
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .heightIn(min = 48.dp)
          .clip(RoundedCornerShape(12.dp))
          .clickable { showForm = !showForm }
          .testTag("home_cabinet_toggle"),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Row(
          modifier = Modifier.weight(1f),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
          Surface(
            color = colors.sage.container,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.size(40.dp),
          ) {
            Icon(
              imageVector = Icons.Rounded.MedicalServices,
              contentDescription = null,
              tint = colors.sage.accent,
              modifier = Modifier.padding(8.dp),
            )
          }
          Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
              text = "کمد داروی خانگی کودک و ممیز هم‌پوشانی",
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.ExtraBold,
              color = colors.ink,
            )
            Text(
              text = "ثبت انقضای جعبه، مهلت پس از بازشدن و کشف خودکار هم‌پوشانی مواد مؤثره",
              style = MaterialTheme.typography.labelSmall,
              color = colors.muted,
            )
          }
        }
        Icon(
          imageVector = if (showForm) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
          contentDescription = if (showForm) "بستن فرم افزودن دارو" else "باز کردن فرم افزودن دارو",
          tint = colors.sage.accentInk,
        )
      }

      if (g6pdFlags.isNotEmpty()) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          g6pdFlags.forEach { flag ->
            Surface(
              color = if (flag.isCritical) colors.coral.container else colors.lavender.container,
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, if (flag.isCritical) colors.coral.border else colors.lavender.border),
              modifier = Modifier.fillMaxWidth().testTag("cabinet_g6pd_flag_${flag.itemId}"),
            ) {
              Row(
                modifier = Modifier.padding(10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.Top,
              ) {
                Icon(
                  imageVector = Icons.Rounded.WarningAmber,
                  contentDescription = null,
                  tint = if (flag.isCritical) colors.coral.accent else colors.lavender.accent,
                  modifier = Modifier.size(18.dp),
                )
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                  Text(
                    text = flag.titleFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = if (flag.isCritical) colors.coral.accentInk else colors.lavender.accentInk,
                  )
                  Text(
                    text = flag.bodyFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.ink,
                  )
                }
              }
            }
          }
        }
      }

      if (audit.overlaps.isNotEmpty()) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          audit.overlaps.forEach { overlap ->
            val isCrit = overlap.severity == CabinetOverlapSeverity.CRITICAL
            Surface(
              color = if (isCrit) colors.coral.container else colors.gold.container,
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, if (isCrit) colors.coral.border else colors.gold.border),
              modifier = Modifier.fillMaxWidth().testTag("cabinet_overlap_${overlap.id}"),
            ) {
              Row(
                modifier = Modifier.padding(10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.Top,
              ) {
                Icon(
                  imageVector = Icons.Rounded.WarningAmber,
                  contentDescription = null,
                  tint = if (isCrit) colors.coral.accent else colors.gold.accent,
                  modifier = Modifier.size(18.dp),
                )
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                  Text(
                    text = overlap.titleFa,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = if (isCrit) colors.coral.accentInk else colors.gold.accentInk,
                  )
                  Text(
                    text = overlap.bodyFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.ink,
                  )
                }
              }
            }
          }
        }
      }

      if (audit.evaluations.isNotEmpty()) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          audit.evaluations.forEach { eval ->
            val (bg, border, ink) = when (eval.status) {
              CabinetItemStatus.EXPIRED -> Triple(colors.coral.container, colors.coral.border, colors.coral.accentInk)
              CabinetItemStatus.EXPIRING_SOON -> Triple(colors.gold.container, colors.gold.border, colors.gold.accentInk)
              CabinetItemStatus.SAFE -> Triple(colors.sage.container, colors.sage.border, colors.sage.accentInk)
            }
            Surface(
              color = colors.background,
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, border),
              modifier = Modifier.fillMaxWidth().testTag("cabinet_item_${eval.item.id}"),
            ) {
              Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(
                      text = eval.item.productNameFa,
                      style = MaterialTheme.typography.titleSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = colors.ink,
                    )
                    Text(
                      text = eval.dosingBadgeFa,
                      style = MaterialTheme.typography.labelSmall,
                      color = if (eval.item.ingredientGroup.isIranianStandardDosing) colors.sage.accentInk else colors.muted,
                    )
                  }
                  Surface(color = bg, shape = RoundedCornerShape(8.dp)) {
                    Text(
                      text = eval.statusBadgeFa,
                      style = MaterialTheme.typography.labelSmall,
                      fontWeight = FontWeight.ExtraBold,
                      color = ink,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                  }
                }
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Text(
                    text = eval.reasonFa,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (eval.status == CabinetItemStatus.EXPIRED) colors.coral.accentInk else colors.muted,
                    modifier = Modifier.weight(1f),
                  )
                  ManoIconButton(
                    icon = Icons.Rounded.DeleteOutline,
                    contentDescription = "حذف دارو از کمد خانگی",
                    onClick = {
                      items.removeAll { it.id == eval.item.id }
                      HomeMedicineCabinetEngine.saveToPreferences(context, items.toList())
                    },
                    testTag = "delete_cabinet_item_${eval.item.id}",
                  )
                }
              }
            }
          }
        }
      }

      if (showForm) {
        Surface(
          color = colors.background,
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, manoBorderColor()),
          modifier = Modifier.fillMaxWidth(),
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Text(
              text = "۱) دسته ماده مؤثره دارو",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              CabinetIngredientGroup.entries.forEach { grp ->
                CabinetChip(
                  label = grp.labelFa,
                  selected = selectedGroup == grp,
                  onClick = { selectedGroupName = grp.name },
                  testTag = "cabinet_group_${grp.wireValue}",
                )
              }
            }

            ManoInput(
              value = customName,
              onValueChange = { customName = it },
              label = "نام دقیق برند/محصول (اختیاری)",
              placeholder = selectedGroup.defaultProductFa,
              testTag = "cabinet_product_name_input",
            )

            Text(
              text = "۲) سال و ماه شمسی انقضای چاپ‌شده روی جعبه",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              HomeMedicineCabinetEngine.JALALI_YEARS.forEach { yr ->
                CabinetChip(
                  label = toFa(yr.toString()),
                  selected = expiryYear == yr,
                  onClick = { expiryYear = yr },
                  testTag = "cabinet_year_$yr",
                )
              }
            }
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              listOf(1 to "فروردین", 3 to "خرداد", 6 to "شهریور", 9 to "آذر", 12 to "اسفند").forEach { (m, label) ->
                CabinetChip(
                  label = label,
                  selected = expiryMonth == m,
                  onClick = { expiryMonth = m },
                  testTag = "cabinet_month_$m",
                )
              }
            }

            Text(
              text = "۳) وضعیت بازشدن درِ بطری و مهلت بروشور (PAO)",
              style = MaterialTheme.typography.labelMedium,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              CabinetChip("درِ بطری باز شده", isOpened, { isOpened = true }, "cabinet_opened_yes")
              CabinetChip("پلمپ (باز نشده)", !isOpened, { isOpened = false }, "cabinet_opened_no")
              if (isOpened) {
                HomeMedicineCabinetEngine.PAO_OPTIONS_DAYS.forEach { days ->
                  CabinetChip(
                    label = "${toFa(days.toString())} روز",
                    selected = paoDays == days,
                    onClick = { paoDays = days },
                    testTag = "cabinet_pao_$days",
                  )
                }
              }
            }

            Surface(
              color = colors.gold.container,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, colors.gold.border),
              modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .clip(RoundedCornerShape(12.dp))
                .clickable { labelConfirmed = !labelConfirmed }
                .testTag("cabinet_label_confirm_checkbox"),
            ) {
              Row(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Icon(
                  imageVector = if (labelConfirmed) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                  contentDescription = if (labelConfirmed) "تأییدشده" else "تأییدنشده",
                  tint = if (labelConfirmed) colors.sage.accent else colors.gold.accentInk,
                  modifier = Modifier.size(20.dp),
                )
                Text(
                  text = "تأیید می‌کنم تاریخ انقضا و مدت پس از بازشدن را از روی جعبه/بروشور بسته ایرانی خوانده‌ام.",
                  style = MaterialTheme.typography.bodySmall,
                  color = colors.ink,
                )
              }
            }

            Button(
              onClick = {
                val created = HomeMedicineCabinetEngine.createItem(
                  productNameFa = effectiveName,
                  ingredientGroup = selectedGroup,
                  expiryJalaliYear = expiryYear,
                  expiryJalaliMonth = expiryMonth,
                  isOpened = isOpened,
                  openedAtEpochMs = if (isOpened) System.currentTimeMillis() else null,
                  paoDaysAfterOpening = if (isOpened) paoDays else null,
                  labelConfirmed = labelConfirmed,
                )
                if (created != null) {
                  items.add(0, created)
                  HomeMedicineCabinetEngine.saveToPreferences(context, items.toList())
                  customName = ""
                  labelConfirmed = false
                  showForm = false
                }
              },
              enabled = effectiveName.isNotEmpty() && labelConfirmed,
              shape = RoundedCornerShape(14.dp),
              colors = ButtonDefaults.buttonColors(
                containerColor = colors.sage.accent,
                contentColor = MaterialTheme.colorScheme.onPrimary,
              ),
              modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .testTag("save_cabinet_item_button"),
            ) {
              Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
              Text(
                text = "افزودن به کمد داروی خانگی",
                fontWeight = FontWeight.ExtraBold,
                modifier = Modifier.padding(start = 6.dp),
              )
            }
          }
        }
      }
    }
  }
}

@Composable
private fun CabinetChip(
  label: String,
  selected: Boolean,
  onClick: () -> Unit,
  testTag: String,
) {
  val colors = ManoTheme.colors
  Surface(
    color = if (selected) colors.sage.container else manoCardSurface(),
    shape = RoundedCornerShape(10.dp),
    border = BorderStroke(1.dp, if (selected) colors.sage.accent else manoBorderColor()),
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
        color = if (selected) colors.sage.accentInk else colors.ink,
      )
    }
  }
}
