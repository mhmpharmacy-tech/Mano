package com.example.ui.components

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Factory
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Inventory2
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Thermostat
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoColorFamily
import com.example.ui.theme.ManoMotion
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import org.json.JSONObject

/**
 * Fixed 6-family MANO color mapping for every product info section across ALL categories.
 * Guarantees instant visual scanning in both Day and Night Care themes.
 */
enum class AtlasInfoDomain {
    ACTIVE,     // Emerald-Teal (sage)
    STRENGTH,   // Lagoon-Cyan (cyan)
    USAGE,      // Botanical Olive-Sage (olive)
    SAFETY,     // Warm Honey-Amber (gold)
    WARNINGS,   // Terracotta-Coral (coral)
    STORAGE,    // Muted Iris-Plum (lavender)
}

@Composable
fun atlasDomainColor(domain: AtlasInfoDomain): ManoColorFamily = when (domain) {
    AtlasInfoDomain.ACTIVE -> ManoTheme.colors.sage
    AtlasInfoDomain.STRENGTH -> ManoTheme.colors.cyan
    AtlasInfoDomain.USAGE -> ManoTheme.colors.olive
    AtlasInfoDomain.SAFETY -> ManoTheme.colors.gold
    AtlasInfoDomain.WARNINGS -> ManoTheme.colors.coral
    AtlasInfoDomain.STORAGE -> ManoTheme.colors.lavender
}

/**
 * Single structured nutrient or active-ingredient row rendered inside Block 1
 * (ACTIVE / sage) for supplements and active pediatric products.
 */
data class AtlasNutrientFact(
    val ingredientFa: String,
    val amountText: String,
    val servingUnit: String?,
    val status: String,
    val amountDisplayFa: String? = null,
    val servingUnitDisplayFa: String? = null,
) {
    val isVerifiedReference: Boolean
        get() = status == "verified_reference"

    val displayAmount: String
        get() = amountDisplayFa?.takeIf { it.isNotBlank() } ?: amountText

    val displayServing: String
        get() = servingUnitDisplayFa?.takeIf { it.isNotBlank() } ?: servingUnit ?: "طبق برچسب فارسی"
}

/**
 * Structured product reference profile modeled after Iranian pharmacy directories
 * (Darooyab / Darukade). Strictly read-only, non-prescriptive, and unapproved.
 */
data class SupplementCounselingDisplay(
    val topic: String,
    val indicationFa: String,
    val timingFa: String,
    val toothFa: String,
    val doseNoteFa: String,
)

data class CatalogReferenceProfile(
    val key: String,
    val name: String,
    val nameEn: String?,
    val registryOrigin: String,
    val group: String,
    val sourceCategory: String,
    val catalogScope: String,
    val sourceStatus: String?,
    val reviewBadge20261223Fa: String?,
    val hasBatch20261223: Boolean,
    val hasLabelFacts: Boolean,
    val genericOrActiveFa: String?,
    val genericOrActiveDisplayFa: String? = null,
    val classNameFa: String,
    val dosageFormFa: String?,
    val reportedStrengthFa: String?,
    val reportedStrengthDisplayFa: String? = null,
    val reportedPackFa: String?,
    val reportedPackDisplayFa: String? = null,
    val labelScriptPriority: String = "needs_script_check",
    val labelScriptNoteFa: String? = null,
    val manufacturerFa: String?,
    val authorizationHolderFa: String?,
    val brandOriginNoteFa: String?,
    val compositionItems: List<String>,
    val nutrientFacts: List<AtlasNutrientFact> = emptyList(),
    val excipientNoteFa: String? = null,
    val indicationSummaryFa: String,
    val ageGroupFa: String,
    val administrationFa: String,
    val timingNoteFa: String? = null,
    val doseReferenceFa: String,
    val interactionsFa: String,
    val warningsFa: String,
    val redFlagsFa: String? = null,
    val storageFa: String,
    val afterOpeningNoteFa: String? = null,
    val packageStorageFa: String? = null,
    val foreignLabelOnly: Boolean = false,
    val storageExact: Boolean,
    val recallNoticeFa: String?,
    val g6pdRiskFa: String?,
    val identityConflictFa: String?,
    val missingFields: List<String>,
    val completenessScore: Int,
    val completenessTier: String,
    val sources: List<String>,
    val supplementCounseling: SupplementCounselingDisplay? = null,
) {
    val activeSummaryText: String
        get() = genericOrActiveDisplayFa?.takeIf { it.isNotBlank() }
            ?: genericOrActiveFa?.takeIf { it.isNotBlank() }
            ?: compositionItems.firstOrNull()?.takeIf { it.isNotBlank() }
            ?: "نامشخص — برچسب بررسی شود"

    val strengthPackSummaryText: String
        get() = listOfNotNull(
            (reportedStrengthDisplayFa ?: reportedStrengthFa)?.takeIf { it.isNotBlank() },
            dosageFormFa?.takeIf { it.isNotBlank() },
            (reportedPackDisplayFa ?: reportedPackFa)?.takeIf { it.isNotBlank() },
        ).joinToString(" • ").ifBlank { "نامشخص — برچسب بررسی شود" }

    val makerSummaryText: String
        get() = listOfNotNull(
            manufacturerFa?.takeIf { it.isNotBlank() }?.let { "سازنده: $it" },
            authorizationHolderFa?.takeIf { it.isNotBlank() && it != manufacturerFa }?.let { "برند/پروانه: $it" },
        ).joinToString(" | ").ifBlank { "نامشخص — برچسب بررسی شود" }

    val isPersianPrimaryLabel: Boolean
        get() = labelScriptPriority == "persian_primary"

    val isNonPersianReferenceLabel: Boolean
        get() = labelScriptPriority == "non_persian_reference"

    /** Sort rank favoring confirmed Persian-script packs first, then unaudited, then non-Persian references. */
    val persianLabelSortRank: Int
        get() = when (labelScriptPriority) {
            "persian_primary" -> 0
            "needs_script_check" -> 1
            else -> 2
        }
}

fun parseCatalogReferenceProfiles(raw: String, counselingRaw: String = "{}", packsRaw: String = "{}"): Map<String, CatalogReferenceProfile> {
    val packs = runCatching {
        val header = JSONObject(packsRaw)
        require(header.optInt("schemaVersion") == 1 && header.optString("scope") == "package_size_only")
        require(header.optString("authority") == "owner_pharmacist_confirmation")
        require(header.opt("clinicalApprovalGranted") == false && header.opt("labelVerificationGranted") == false)
        val rows = header.getJSONArray("entries")
        val confirmed = mutableMapOf<String, Pair<String, String>>()
        for (i in 0 until rows.length()) {
            val row = rows.getJSONObject(i)
            val status = row.optString("status")
            if (status != "resolved_owner_confirmed" && status != "resolved_prior_review") continue
            val id = row.getString("key")
            val size = row.getString("pack")
            require(id.isNotBlank() && size.isNotBlank() && id !in confirmed)
            confirmed[id] = status to size
        }
        confirmed.toMap()
    }.getOrDefault(emptyMap())
    val guidance = runCatching { JSONObject(counselingRaw) }.getOrNull()?.takeIf {
        it.optInt("schemaVersion") == 1 && it.optString("scope") == "educational_only"
    }?.optJSONObject("entries")
    val root = JSONObject(raw)
    if (
        root.optInt("schemaVersion") != 1 ||
        root.optString("profileModel") != "darooyab_darukade_reference_v1" ||
        root.optBoolean("clinicalApprovalGranted", true) ||
        root.optBoolean("labelVerificationGranted", true)
    ) {
        return emptyMap()
    }
    val arr = root.optJSONArray("profiles") ?: return emptyMap()
    val result = linkedMapOf<String, CatalogReferenceProfile>()

    fun optNullableString(obj: JSONObject, field: String): String? =
        if (obj.isNull(field)) null else obj.optString(field).trim().takeIf { it.isNotEmpty() }

    fun optStringList(obj: JSONObject, field: String): List<String> {
        val list = obj.optJSONArray(field) ?: return emptyList()
        return (0 until list.length()).mapNotNull { list.optString(it).trim().takeIf(String::isNotEmpty) }
    }

    fun optNutrientFacts(obj: JSONObject): List<AtlasNutrientFact> {
        val list = obj.optJSONArray("nutrientFacts") ?: return emptyList()
        val items = mutableListOf<AtlasNutrientFact>()
        for (idx in 0 until list.length()) {
            val row = list.optJSONObject(idx) ?: continue
            val ingredient = optNullableString(row, "ingredientFa") ?: continue
            val amount = optNullableString(row, "amountText") ?: "نامشخص — برچسب بررسی شود"
            val serving = optNullableString(row, "servingUnit")
            val status = optNullableString(row, "status") ?: "needs_label_check"
            items.add(
                AtlasNutrientFact(
                    ingredientFa = ingredient,
                    amountText = amount,
                    servingUnit = serving,
                    status = status,
                    amountDisplayFa = optNullableString(row, "amountDisplayFa"),
                    servingUnitDisplayFa = optNullableString(row, "servingUnitDisplayFa"),
                ),
            )
        }
        return items
    }

    for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i) ?: continue
        if (
            obj.optBoolean("clinicalApproved", true) ||
            obj.optBoolean("labelVerified", true) ||
            obj.optBoolean("photoApproved", true) ||
            obj.optBoolean("doseCalculationEligible", true) ||
            !obj.isNull("irc")
        ) {
            continue
        }
        val key = optNullableString(obj, "key") ?: continue
        val calciKid = key == "family:eurhovital-calcikid-200"
        val babyJuice = key == "base:eurhovital-baby-juice"
        val calciKidNote = "کلسی‌کید: نوع و مقدار ویتامین D به‌دلیل تعارض منابع برای این بسته تأیید نشده است."
        val babyJuiceNote = "فهرست کامل ویتامین‌ها و وجود ویتامین K باید روی همین جعبه بررسی شود."
        val heldComposition = if (calciKid) "کلسیم، ویتامین D (نوع نامشخص) و ویتامین K2" else if (babyJuice) "مولتی‌ویتامین حاوی ویتامین‌های A و D؛ فهرست کامل طبق جعبه" else null
        val strengthHeld = key == "base:sanostol-plus-iron"
        val exactIranSanostolIron = strengthHeld && optNullableString(obj, "reportedPackFa") == "155 mL"
        // Match Web: a contradictory exact/missing archive field cannot be presented as verified.
        val reviewedFerroPack = key == "base:eurhovital-ferrokids" && obj.optString("reportedPackFa") == "30 mL" &&
            obj.optBoolean("storageExact", false) && obj.optString("storageFa").contains("آهن ۱۵ میلی‌گرم در میلی‌لیتر") &&
            obj.optString("afterOpeningNoteFa").contains("۳۰ روز")
        val storageHeld = !reviewedFerroPack && key in setOf("base:vitabiotics-osteocare", "family:vitabiotics-feroglobin-plus-liquid-200", "family:arta-baby-synbiotic-30", "base:eurhovital-ferrokids") ||
            (obj.optBoolean("storageExact", false) && "storageExact" in optStringList(obj, "missingFields"))
        val storageLabelPending = "شرایط نگهداری این عرضه، از جمله بعد از بازکردن، از بروشور همین بسته تأیید نشده است."
        val ownerConfirmedFort = key == "family:bsk-kid3-fort-15"
        val heldStrengthNote = "مقدار و مبنای اندازه‌گیری این بسته هنوز تأیید نشده است."
        val safeSources = optStringList(obj, "sources").filter { url ->
            url.startsWith("https://") &&
                !url.contains("vertexaisearch") &&
                !url.contains("grounding-api-redirect")
        }
        val packReview = packs[key]
        val ownerSize = packReview?.takeIf { it.first == "resolved_owner_confirmed" }?.second
        val priorMatches = packReview != null && packReview.first == "resolved_prior_review" &&
            packReview.second == optNullableString(obj, "reportedPackFa")
        result[key] = CatalogReferenceProfile(
            key = key,
            supplementCounseling = if (obj.optString("group") == "supplement") guidance?.optJSONObject(key)?.let { g ->
                SupplementCounselingDisplay(g.optString("topic"), g.optString("indicationFa"), g.optString("timingFa"), g.optString("toothFa"), g.optString("doseNoteFa"))
            } else null,
            name = if (ownerConfirmedFort) "قطره کید۳ فورت BSK — ۱۵ میلی‌لیتر" else obj.optString("name"),
            nameEn = optNullableString(obj, "nameEn"),
            registryOrigin = obj.optString("registryOrigin", "upr"),
            group = obj.optString("group"),
            sourceCategory = obj.optString("sourceCategory"),
            catalogScope = obj.optString("catalogScope", "active"),
            sourceStatus = optNullableString(obj, "sourceStatus"),
            reviewBadge20261223Fa = optNullableString(obj, "reviewBadge20261223Fa"),
            hasBatch20261223 = obj.optBoolean("hasBatch20261223", false),
            hasLabelFacts = obj.optBoolean("hasLabelFacts", false),
            genericOrActiveFa = heldComposition ?: optNullableString(obj, "genericOrActiveFa"),
            genericOrActiveDisplayFa = heldComposition ?: optNullableString(obj, "genericOrActiveDisplayFa"),
            classNameFa = obj.optString("classNameFa"),
            dosageFormFa = optNullableString(obj, "dosageFormFa"),
            reportedStrengthFa = if (ownerConfirmedFort) "12,000 IU/mL" else if (strengthHeld || calciKid) null else optNullableString(obj, "reportedStrengthFa"),
            reportedStrengthDisplayFa = if (ownerConfirmedFort) "۱۲٬۰۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر (طبق جعبهٔ تأییدشده)" else if (calciKid) calciKidNote else if (exactIranSanostolIron) "آهن: ۱۰ میلی‌گرم در هر ۵ میلی‌لیتر، طبق جدول جعبهٔ ایرانی ۱۵۵ میلی‌لیتری. این مقدار ترکیب شربت است، نه دوز مصرف." else if (strengthHeld) heldStrengthNote else optNullableString(obj, "reportedStrengthDisplayFa"),
            reportedPackFa = ownerSize ?: optNullableString(obj, "reportedPackFa"),
            reportedPackDisplayFa = ownerSize ?: optNullableString(obj, "reportedPackDisplayFa"),
            labelScriptPriority = optNullableString(obj, "labelScriptPriority") ?: "needs_script_check",
            labelScriptNoteFa = optNullableString(obj, "labelScriptNoteFa"),
            manufacturerFa = optNullableString(obj, "manufacturerFa"),
            authorizationHolderFa = optNullableString(obj, "authorizationHolderFa"),
            brandOriginNoteFa = optNullableString(obj, "brandOriginNoteFa"),
            compositionItems = if (ownerConfirmedFort) listOf("ویتامین D3؛ ۱۲٬۰۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر (طبق جعبهٔ تأییدشده)") else optStringList(obj, "compositionItems").map { row ->
                if (calciKid && row.startsWith("ویتامین D")) calciKidNote
                else if (babyJuice && row.contains("گروه B")) babyJuiceNote else row
            },
            nutrientFacts = if (ownerConfirmedFort) listOf(AtlasNutrientFact("ویتامین D3", "12000 IU", "1 mL", "verified_reference", "۱۲٬۰۰۰ واحد بین‌المللی", "هر ۱ میلی‌لیتر")) else if (exactIranSanostolIron) listOf(AtlasNutrientFact("آهن", "10 mg", "5 mL", "verified_reference", "۱۰ میلی‌گرم (mg)", "هر ۵ میلی‌لیتر (5 mL)")) else optNutrientFacts(obj).map { row ->
                if (strengthHeld || (calciKid && row.ingredientFa.startsWith("ویتامین D")) || (babyJuice && row.ingredientFa.contains("گروه B"))) row.copy(
                    ingredientFa = if (calciKid) "ویتامین D (نوع نامشخص)" else if (babyJuice) "فهرست کامل ویتامین‌ها" else row.ingredientFa,
                    amountText = if (calciKid) calciKidNote else if (babyJuice) babyJuiceNote else heldStrengthNote, servingUnit = null, amountDisplayFa = null,
                    servingUnitDisplayFa = null, status = "needs_label_check",
                ) else row
            },
            excipientNoteFa = optNullableString(obj, "excipientNoteFa"),
            indicationSummaryFa = if (ownerConfirmedFort) "مکمل ویتامین D3 با غلظت درج‌شده روی بسته؛ دستور مصرف فردی از این مقدار به‌دست نمی‌آید." else if (exactIranSanostolIron) "این مدل مکمل مولتی‌ویتامین همراه آهن است و جایگزین درمان کم‌خونی فقر آهن نیست." else obj.optString("indicationSummaryFa"),
            ageGroupFa = obj.optString("ageGroupFa"),
            administrationFa = obj.optString("administrationFa"),
            timingNoteFa = optNullableString(obj, "timingNoteFa"),
            doseReferenceFa = obj.optString("doseReferenceFa"),
            interactionsFa = obj.optString("interactionsFa"),
            warningsFa = if (ownerConfirmedFort) "این عدد غلظت درج‌شده روی همین بسته است، نه دوز مصرف. به تعداد قطره تبدیل نکنید. احتمال دریافت هم‌زمان ویتامین D از سایر مکمل‌ها بررسی شود؛ مصرف بیش از حد ممکن است هیپرکلسمی و آسیب کلیوی ایجاد کند." else if (exactIranSanostolIron) "از وزن نمک آهن برای محاسبهٔ دوز استفاده نکنید. پیش از مصرف هم‌زمان با مکمل‌های دیگر، مجموع آهن و ویتامین‌های A و D را با داروساز بررسی کنید. در صورت شک به مصرف اتفاقی بیش از مقدار تجویزشده، فوراً ارزیابی سم‌شناسی لازم است." else obj.optString("warningsFa"),
            redFlagsFa = optNullableString(obj, "redFlagsFa"),
            storageFa = if (storageHeld) storageLabelPending else if (ownerConfirmedFort) "طبق صفحهٔ سازنده، زیر ۲۵ درجه و دور از نور، رطوبت و یخ‌زدگی؛ مهلت اختصاصی پس از بازکردن در همان صفحه اعلام نشده است." else obj.optString("storageFa"),
            afterOpeningNoteFa = if (storageHeld) storageLabelPending else if (ownerConfirmedFort) "مهلت اختصاصی پس از بازکردن تأیید نشده است." else optNullableString(obj, "afterOpeningNoteFa"),
            packageStorageFa = obj.optJSONObject("packageStorageReview20270101")?.takeIf {
                it.optString("scope") == "matching_edition_only" && it.optString("key") == key &&
                    it.opt("pack") == obj.opt("reportedPackFa") && it.opt("strength") == obj.opt("reportedStrengthFa")
            }?.let { optNullableString(it, "text") },
            foreignLabelOnly = obj.optJSONObject("storageReview147")?.optString("scope") == "foreign_label_only",
            storageExact = !storageHeld && obj.optBoolean("storageExact", false),
            recallNoticeFa = optNullableString(obj, "recallNoticeFa"),
            g6pdRiskFa = optNullableString(obj, "g6pdRiskFa"),
            identityConflictFa = if (ownerConfirmedFort) null else if (exactIranSanostolIron) "این مقدار فقط برای بستهٔ ایرانی ۱۵۵ میلی‌لیتری با همین جدول تأیید شده و به طرح‌ها یا حجم‌های دیگر تعمیم ندارد." else optNullableString(obj, "identityConflictFa"),
            missingFields = optStringList(obj, "missingFields").filterNot { it == "pack" && (ownerSize != null || priorMatches) },
            completenessScore = obj.optInt("completenessScore", 0).coerceIn(0, 100),
            completenessTier = obj.optString("completenessTier", "basic_reference"),
            sources = if (exactIranSanostolIron) (listOf("https://mosbatesabz.com/wp-content/uploads/2019/01/Multi-Sanostol-With-Iron-Syrup-150-Ml.jpg") + safeSources).distinct() else safeSources,
        )
    }
    return result
}

private val batchFUnverifiedAfterOpeningTemplates = setOf(
    "پس از بازشدن در دمای مجاز و دور از دسترس کودک نگه دارید، از تماس سر قطره‌چکان با دهان پرهیز کنید و مهلت مصرف پس از بازشدن روی بروشور بررسی شود.",
    "در بسته‌بندی اصلی، دور از رطوبت، نور مستقیم و دسترس کودک نگهداری شود و پیش از مصرف تاریخ انقضا و ظاهر فرآورده کنترل گردد.",
    "دمای یخچال/اتاق بسته به سویه و فرم روی بسته متفاوت است؛ در جای خشک، با درِ کاملاً بسته و دور از رطوبت نگه دارید و تاریخ پس از بازشدن را روی جعبه ثبت کنید.",
    "به نماد PAO (ماه مجاز مصرف پس از بازشدن، مانند 6M یا 12M) روی بسته توجه کنید و در صورت تغییر بو، رنگ یا دوفازشدن استفاده نکنید.",
    "درِ قوطی را محکم ببندید و در جای خشک و خنک (نه یخچال) نگه دارید؛ مهلت مصرف پس از بازشدن (معمولاً ۳ تا ۴ هفته) روی قوطی کنترل شود.",
    "مهلت مصرف و نیاز به یخچال پس از آماده‌سازی سوسپانسیون کوتاه است (معمولاً ۷ تا ۱۴ روز طبق بروشور)؛ تاریخ بازشدن را حتماً روی بطری بنویسید.",
)

internal const val ATLAS_AFTER_OPENING_UNVERIFIED_FA =
    "مدت و شرایط نگهداری پس از بازشدن یا آماده‌سازی برای همین بسته تأیید نشده است. برچسب یا بروشور همین بسته را بررسی کنید."

// Match only the known Batch F defaults, not separately sourced product instructions.
internal fun atlasAfterOpeningDisplayNoteFa(note: String?): String? {
    if (note == null) return null
    val batchFBody = when {
        note.startsWith("مستند بروشوری: ") -> note.removePrefix("مستند بروشوری: ")
        note.startsWith("راهنمای عمومی دسته: ") -> note.removePrefix("راهنمای عمومی دسته: ")
        else -> return note
    }
    return if (batchFBody in batchFUnverifiedAfterOpeningTemplates) ATLAS_AFTER_OPENING_UNVERIFIED_FA else note
}

private const val BATCH_F_FORMULA_TIMING_TEMPLATE = "پیمانه را کاملاً هم‌سطح بردارید و ابتدا آب جوشیده ولرم و سپس پودر را اضافه کنید. هر وعده تازه آماده شود و باقی‌مانده شیر پس از یک ساعت دور ریخته شود."

internal const val ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA = "روش آماده‌سازی این بسته هنوز تأیید نشده است. نسبت آب به پودر، دمای آب و مهلت مصرف را از راهنمای همین بسته بررسی کنید."

internal fun atlasTimingDisplayNoteFa(note: String?): String? =
    if (note == BATCH_F_FORMULA_TIMING_TEMPLATE) ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA else note

private fun missingFieldLabelFa(field: String): String = when (field) {
    "active" -> "ماده مؤثره/ترکیبات"
    "form" -> "شکل دارویی"
    "strength" -> "غلظت"
    "pack" -> "اندازه بسته"
    "manufacturer" -> "کارخانه سازنده"
    "authorizationHolder" -> "صاحب پروانه"
    "storageExact" -> "شرایط نگهداری دقیق بروشور"
    "irc" -> "کد IRC فیزیکی"
    else -> field
}

private fun completenessTierLabelFa(tier: String): String = when (tier) {
    "high" -> "شناسنامه کامل"
    "medium" -> "شناسنامه متوسط"
    else -> "مرجع پایه"
}

/**
 * Compact Darukade / Darooyab-inspired fixed-color micro-blocks rendered directly
 * underneath every product photo in the Atlas category grid/list.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AtlasProfileCardColorBlocks(
    profile: CatalogReferenceProfile,
    modifier: Modifier = Modifier,
) {
    val activeFam = atlasDomainColor(AtlasInfoDomain.ACTIVE)
    val strengthFam = atlasDomainColor(AtlasInfoDomain.STRENGTH)
    val usageFam = atlasDomainColor(AtlasInfoDomain.USAGE)
    val safetyFam = atlasDomainColor(AtlasInfoDomain.SAFETY)
    val warnFam = atlasDomainColor(AtlasInfoDomain.WARNINGS)
    val storageFam = atlasDomainColor(AtlasInfoDomain.STORAGE)

    val tierFam = when (profile.completenessTier) {
        "high" -> activeFam
        "medium" -> strengthFam
        else -> safetyFam
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .testTag("atlas_card_color_blocks"),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        // Completeness & critical status pills
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            AtlasFamilyPill(
                label = "${completenessTierLabelFa(profile.completenessTier)} • ${PersianNormalizer.toPersianDigits(profile.completenessScore.toString())}٪",
                family = tierFam,
            )
            if (profile.isPersianPrimaryLabel) {
                AtlasFamilyPill(label = "برچسب فارسی", family = activeFam)
            } else if (profile.isNonPersianReferenceLabel) {
                AtlasFamilyPill(label = "نمای مرجع غیرفارسی", family = safetyFam)
            }
            if (profile.registryOrigin != "upr") {
                AtlasFamilyPill(label = "بسته ورودی جدید", family = strengthFam)
            }
            if (profile.recallNoticeFa != null) {
                AtlasFamilyPill(label = "فراخوان ثبت‌شده", family = warnFam)
            }
            if (profile.identityConflictFa != null) {
                AtlasFamilyPill(label = "تعارض هویت", family = warnFam)
            }
            if (profile.g6pdRiskFa != null) {
                AtlasFamilyPill(label = "فاویسم (G6PD)", family = safetyFam)
            }
            profile.reviewBadge20261223Fa?.let {
                AtlasFamilyPill(label = "بازبینی ۲۰۲۶۱۲۲۳", family = storageFam)
            }
        }

        // Fixed 6-family compact color strips under the product image
        AtlasCompactColorStrip(
            title = "مواد مؤثره",
            value = profile.activeSummaryText,
            icon = Icons.Rounded.Science,
            family = activeFam,
        )
        AtlasCompactColorStrip(
            title = "غلظت و بسته",
            value = profile.strengthPackSummaryText,
            icon = Icons.Rounded.LocalPharmacy,
            family = strengthFam,
        )
        AtlasCompactColorStrip(
            title = "نحوه مصرف و سن",
            value = profile.administrationFa,
            icon = Icons.Rounded.Schedule,
            family = usageFam,
        )
        AtlasCompactColorStrip(
            title = "ایمنی و تداخلات",
            value = profile.g6pdRiskFa?.let { "توجه G6PD: $it — ${profile.interactionsFa}" } ?: profile.interactionsFa,
            icon = Icons.Rounded.Shield,
            family = safetyFam,
        )
        AtlasCompactColorStrip(
            title = "هشدارها",
            value = profile.recallNoticeFa?.let(::isolateRecallLots) ?: profile.identityConflictFa ?: profile.warningsFa,
            icon = if (profile.recallNoticeFa != null || profile.identityConflictFa != null) {
                Icons.Rounded.ReportProblem
            } else {
                Icons.Rounded.WarningAmber
            },
            family = warnFam,
        )
        AtlasCompactColorStrip(
            title = if (profile.storageExact) "نگهداری (ثبت‌شده)" else "نگهداری (عمومی)",
            value = if (hideReferenceStorageFromFamily(profile)) "برای شرایط اختصاصی نگهداری با داروساز مشورت کنید." else (profile.packageStorageFa ?: profile.storageFa),
            icon = Icons.Rounded.Thermostat,
            family = storageFam,
        )
    }
}

@Composable
private fun AtlasCompactColorStrip(
    title: String,
    value: String,
    icon: ImageVector,
    family: ManoColorFamily,
) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = family.container,
        border = BorderStroke(0.9.dp, family.border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = family.accent,
                modifier = Modifier
                    .padding(top = 1.dp)
                    .size(15.dp),
            )
            Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = family.accentInk,
                )
                Text(
                    text = value,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AtlasProfileDetailSections(
    profile: CatalogReferenceProfile,
    modifier: Modifier = Modifier,
) {
    val uriHandler = LocalUriHandler.current
    val activeFam = atlasDomainColor(AtlasInfoDomain.ACTIVE)
    val strengthFam = atlasDomainColor(AtlasInfoDomain.STRENGTH)
    val usageFam = atlasDomainColor(AtlasInfoDomain.USAGE)
    val safetyFam = atlasDomainColor(AtlasInfoDomain.SAFETY)
    val warnFam = atlasDomainColor(AtlasInfoDomain.WARNINGS)
    val storageFam = atlasDomainColor(AtlasInfoDomain.STORAGE)

    val tierFam = when (profile.completenessTier) {
        "high" -> activeFam
        "medium" -> strengthFam
        else -> safetyFam
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .testTag("native_atlas_reference_profile"),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // High-priority clinical alerts
        profile.recallNoticeFa?.let { notice ->
            AtlasAlertBanner(
                title = "هشدار فراخوان ثبت‌شده",
                body = isolateRecallLots(notice),
                family = warnFam,
                icon = Icons.Rounded.ReportProblem,
            )
        }
        profile.identityConflictFa?.let { conflict ->
            AtlasAlertBanner(
                title = "تعارض یا ابهام هویتی بسته",
                body = conflict,
                family = warnFam,
                icon = Icons.Rounded.WarningAmber,
            )
        }
        profile.g6pdRiskFa?.let { g6pd ->
            AtlasAlertBanner(
                title = "یادآوری فاویسم (کمبود G6PD)",
                body = "ماده نیازمند بررسی در فهرست فاویسم: $g6pd",
                family = safetyFam,
                icon = Icons.Rounded.Shield,
            )
        }
        profile.reviewBadge20261223Fa?.let { badge ->
            AtlasAlertBanner(
                title = "وضعیت بررسی ۲۰۲۶۱۲۲۳",
                body = badge,
                family = storageFam,
                icon = Icons.Rounded.Info,
            )
        }

        // Completeness header
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = manoCardSurface(),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier.fillMaxWidth(),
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
                    Text(
                        text = "شناسنامه ساختاریافته (الگوی دارویاب / داروکده)",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = tierFam.accentInk,
                    )
                    Text(
                        text = "${PersianNormalizer.toPersianDigits(profile.completenessScore.toString())}٪",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = tierFam.accentInk,
                    )
                }
                LinearProgressIndicator(
                    progress = { profile.completenessScore / 100f },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(RoundedCornerShape(4.dp)),
                    color = tierFam.accent,
                    trackColor = tierFam.container,
                )
                Text(
                    text = "این شناسنامه مرجع شناسایی و اطلاع‌رسانی است؛ جایگزین بروشور رسمی یا تأیید برچسب فیزیکی نیست.",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        // Honest pack-label script priority banner
        if (profile.isNonPersianReferenceLabel) {
            AtlasAlertBanner(
                title = "نمای مرجع غیرفارسی",
                body = profile.labelScriptNoteFa
                    ?: "این تصویر مربوط به نسخه غیرفارسی یا منطقه‌ای است؛ ظاهر و چیدمان متن روی بسته فارسی بازار ایران ممکن است متفاوت باشد.",
                family = safetyFam,
                icon = Icons.Rounded.Info,
            )
        } else if (profile.isPersianPrimaryLabel) {
            AtlasAlertBanner(
                title = "اولویت برچسب فارسی",
                body = profile.labelScriptNoteFa
                    ?: "این محصول دارای شواهد برچسب فارسی ثبت‌شده است؛ تطبیق نهایی روی بسته فیزیکی همچنان الزامی است.",
                family = activeFam,
                icon = Icons.Rounded.Shield,
            )
        }

        // 1. Active Ingredients & Composition (Emerald-Teal / sage)
        AtlasColoredSectionCard(
            title = "مواد مؤثره و ترکیبات",
            icon = Icons.Rounded.Science,
            family = activeFam,
        ) {
            AtlasFieldLine(
                "نام ژنریک / ماده مؤثره",
                profile.genericOrActiveDisplayFa ?: profile.genericOrActiveFa,
            )
            profile.nameEn?.let { AtlasFieldLine("نام لاتین بسته", it) }
            if (profile.nutrientFacts.isNotEmpty()) {
                HorizontalDivider(color = activeFam.border)
                AtlasNutrientFactsTable(
                    facts = profile.nutrientFacts,
                    family = activeFam,
                    warningFamily = safetyFam,
                )
            } else if (profile.compositionItems.isNotEmpty()) {
                HorizontalDivider(color = activeFam.border)
                profile.compositionItems.forEach { item ->
                    Text(
                        text = "• $item",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                }
            }
            profile.excipientNoteFa?.let { excipient ->
                HorizontalDivider(color = activeFam.border)
                AtlasFieldLine("ترکیبات جانبی / قند و آلرژن (مرجع)", excipient)
            }
        }

        // 2. Strength, Form, Pack & Maker (Lagoon-Cyan / cyan)
        AtlasColoredSectionCard(
            title = "غلظت، شکل، بسته‌بندی و سازنده",
            icon = Icons.Rounded.Factory,
            family = strengthFam,
        ) {
            AtlasFieldLine("گروه دارویی / دسته محصول", profile.classNameFa)
            AtlasFieldLine("شکل دارویی / نوع فرآورده", profile.dosageFormFa)
            AtlasFieldLine(
                "غلظت / دوز گزارش‌شده",
                profile.reportedStrengthDisplayFa ?: profile.reportedStrengthFa,
            )
            AtlasFieldLine(
                "اندازه / حجم بسته",
                profile.reportedPackDisplayFa ?: profile.reportedPackFa,
            )
            if (profile.labelScriptPriority == "needs_script_check") {
                AtlasFieldLine("وضعیت زبان جلد تصویر", "نیازمند بررسی بصری زبان جلد (فارسی / غیرفارسی)")
            } else if (profile.isPersianPrimaryLabel) {
                AtlasFieldLine("وضعیت زبان جلد تصویر", "برچسب فارسی ثبت‌شده")
            } else if (profile.isNonPersianReferenceLabel) {
                AtlasFieldLine("وضعیت زبان جلد تصویر", "نمای مرجع غیرفارسی")
            }
            AtlasFieldLine("شرکت سازنده", profile.manufacturerFa)
            AtlasFieldLine("صاحب پروانه / برند", profile.authorizationHolderFa)
            profile.brandOriginNoteFa?.let {
                Text(
                    text = it,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        // 3. Usage, Indication & Age Group (Botanical Olive-Sage / olive)
        AtlasColoredSectionCard(
            title = "کاربرد، نحوه مصرف و رده سنی",
            icon = Icons.Rounded.Medication,
            family = usageFam,
        ) {
            if (profile.group == "supplement") {
                AtlasFieldLine("کاربرد علمی", profile.indicationSummaryFa)
                AtlasFieldLine("رده سنی", profile.ageGroupFa)
                AtlasFieldLine("نحوه مصرف", profile.administrationFa)
                AtlasFieldLine("وضعیت دوز", profile.doseReferenceFa)
                val guidance = profile.supplementCounseling
                AtlasFieldLine("نسبت به غذا", guidance?.timingFa ?: atlasTimingDisplayNoteFa(profile.timingNoteFa) ?: "طبق برچسب همین فرآورده بررسی شود.")
                AtlasFieldLine("تغییر رنگ دندان", guidance?.toothFa ?: "برای این فرآورده شواهد اختصاصی تغییر رنگ دندان ثبت نشده است.")
                guidance?.let {
                    AtlasFieldLine("راهنمای عمومی دسته", it.indicationFa)
                    AtlasFieldLine("ملاحظات دوز", it.doseNoteFa)
                }
            } else {
            AtlasFieldLine("مورد مصرف / کاربرد کلی", profile.indicationSummaryFa)
            AtlasFieldLine("رده سنی / مخاطب", profile.ageGroupFa)
            AtlasFieldLine("نحوه و زمان مصرف", profile.administrationFa)
            atlasTimingDisplayNoteFa(profile.timingNoteFa)?.let { timing ->
                AtlasFieldLine("نسبت به غذا، فاصله و ابزار اندازه‌گیری", timing)
            }
            AtlasFieldLine("وضعیت دوز در کاتالوگ", profile.doseReferenceFa)
            }
        }

        // 4. Safety & Interactions (Warm Honey-Amber / gold)
        AtlasColoredSectionCard(
            title = "نکات ایمنی، تداخلات و فاویسم",
            icon = Icons.Rounded.Shield,
            family = safetyFam,
        ) {
            AtlasFieldLine("تداخلات مهم", profile.interactionsFa)
            profile.g6pdRiskFa?.let { AtlasFieldLine("بررسی فاویسم (G6PD)", it) }
        }

        // 5. Warnings & Precautions (Terracotta-Coral / coral)
        AtlasColoredSectionCard(
            title = "هشدارها و موارد احتیاط",
            icon = Icons.Rounded.WarningAmber,
            family = warnFam,
        ) {
            Text(
                text = profile.warningsFa,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
            profile.redFlagsFa?.let { redFlags ->
                HorizontalDivider(color = warnFam.border)
                AtlasFieldLine("علائم هشدار نیازمند ارزیابی فوری پزشک", redFlags)
            }
        }

        // 6. Storage & Post-Opening Conditions (Muted Iris-Plum / lavender)
        AtlasColoredSectionCard(
            title = if (profile.storageExact) "شرایط نگهداری و ماندگاری (مستند)" else "شرایط نگهداری (راهنمای عمومی دسته)",
            icon = Icons.Rounded.Thermostat,
            family = storageFam,
        ) {
            Text(
                text = if (hideReferenceStorageFromFamily(profile)) "برای شرایط اختصاصی نگهداری با داروساز مشورت کنید." else (profile.packageStorageFa ?: profile.storageFa),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
            val storageAssets = androidx.compose.ui.platform.LocalContext.current.assets
            val storageData = remember(storageAssets) {
                runCatching {
                    val data = storageAssets.open("storage-guidance-shared.json").bufferedReader().use { JSONObject(it.readText()) }
                    data.takeIf { it.optString("audience") == "shared" }
                }.getOrNull()
            }
            val sharedNotes = storageData?.optJSONObject("entries")
            storageData?.optJSONObject("tuttiFruttiLabel")?.takeIf {
                it.optString("key") == profile.key && it.optString("strength") == profile.reportedStrengthFa &&
                    it.optString("pack") == profile.reportedPackFa && it.optString("manufacturerFa") == profile.manufacturerFa
            }?.let { label ->
                var matched by remember(profile.key) { mutableStateOf(false) }
                Text(label.getString("title"), style = MaterialTheme.typography.bodyMedium)
                TextButton(onClick = { matched = !matched }) {
                    Text(if (matched) "بستن راهنمای این بسته" else label.getString("match"))
                }
                if (matched) {
                    Text(label.getString("text"))
                    Text(label.getString("note"))
                }
            }
            if (!isPharmacistOnlyStorage(profile.key) && !profile.storageExact) {
                sharedNotes?.optJSONObject(profile.key)?.takeIf {
                    it.optString("scope") in setOf("general", "secondary")
                }?.takeIf { it.optString("text").isNotBlank() }?.let { note ->
                    val label = if (note.optString("scope") == "secondary") "نگهداری به نقل از منبع ثانویه" else "نکتهٔ عمومی نگهداری"
                    AtlasFieldLine(label, note.optString("text"))
                }
            }
            (if (hideReferenceStorageFromFamily(profile) || profile.packageStorageFa != null) null else atlasAfterOpeningDisplayNoteFa(profile.afterOpeningNoteFa))?.let { afterOpen ->
                HorizontalDivider(color = storageFam.border)
                AtlasFieldLine("ماندگاری و نکات پس از بازشدن یا آماده‌سازی", afterOpen)
            }
        }

        // Missing fields checklist
        if (profile.missingFields.isNotEmpty()) {
            AtlasColoredSectionCard(
                title = "اقلام نیازمند بررسی روی بسته واقعی",
                icon = Icons.Rounded.Inventory2,
                family = safetyFam,
            ) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    profile.missingFields.forEach { field ->
                        AtlasFamilyPill(label = missingFieldLabelFa(field), family = safetyFam)
                    }
                }
            }
        }

        // Direct verified HTTPS sources
        if (profile.sources.isNotEmpty()) {
            AtlasColoredSectionCard(
                title = "منابع مرجع (${PersianNormalizer.toPersianDigits(profile.sources.size.toString())})",
                icon = Icons.Rounded.Info,
                family = strengthFam,
            ) {
                profile.sources.forEachIndexed { index, url ->
                    val host = runCatching { java.net.URI(url).host?.removePrefix("www.") }.getOrNull().orEmpty()
                    TextButton(
                        onClick = { runCatching { uriHandler.openUri(url) } },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("native_atlas_source_link_$index"),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "منبع ${PersianNormalizer.toPersianDigits((index + 1).toString())}" +
                                    if (host.isNotBlank()) " — $host" else "",
                                style = MaterialTheme.typography.labelMedium,
                            )
                            Icon(
                                imageVector = Icons.AutoMirrored.Rounded.OpenInNew,
                                contentDescription = "باز کردن منبع",
                                modifier = Modifier.size(16.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun AtlasColoredSectionCard(
    title: String,
    icon: ImageVector,
    family: ManoColorFamily,
    content: @Composable () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = family.container,
        border = BorderStroke(1.dp, family.border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = family.accent,
                    modifier = Modifier.size(18.dp),
                )
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = family.accentInk,
                )
            }
            HorizontalDivider(color = family.border)
            content()
        }
    }
}

@Composable
private fun AtlasAlertBanner(
    title: String,
    body: String,
    family: ManoColorFamily,
    icon: ImageVector,
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = family.container,
        border = BorderStroke(1.2.dp, family.accent.copy(alpha = 0.55f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = family.accent,
                    modifier = Modifier.size(18.dp),
                )
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = family.accentInk,
                )
            }
            Text(
                text = body,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
        }
    }
}

@Composable
private fun AtlasFieldLine(label: String, value: String?) {
    val unitColor = MaterialTheme.colorScheme.onSurfaceVariant
    val cleanValue = value?.takeIf { it.isNotBlank() }
    val annotated = remember(cleanValue, unitColor) {
        cleanValue?.let { formatDualUnitAnnotatedString(it, unitColor) }
    }
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (annotated != null) {
            Text(
                text = annotated,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontFeatureSettings = "tnum",
                ),
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onSurface,
            )
        } else {
            Text(
                text = "نامشخص — برچسب بسته بررسی شود",
                style = MaterialTheme.typography.bodySmall,
                fontWeight = FontWeight.Normal,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
fun AtlasFamilyPill(label: String, family: ManoColorFamily) {
    Surface(
        shape = RoundedCornerShape(999.dp),
        color = family.container,
        border = BorderStroke(0.9.dp, family.border),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.SemiBold,
            color = family.accentInk,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
        )
    }
}

/**
 * Clean Supplement / Drug Facts table rendered inside Block 1 (ACTIVE / sage).
 * Uses tabular numerals for amount alignment, explicit LTR isolation for mixed
 * Latin units, and a damped spring expand/collapse when rows exceed 6 entries.
 */
@Composable
private fun AtlasNutrientFactsTable(
    facts: List<AtlasNutrientFact>,
    family: ManoColorFamily,
    warningFamily: ManoColorFamily,
) {
    val collapseThreshold = 6
    var expanded by remember(facts) { mutableStateOf(false) }
    val visibleFacts = if (expanded || facts.size <= collapseThreshold) facts else facts.take(collapseThreshold)
    val verifiedCount = remember(facts) { facts.count { it.isVerifiedReference } }
    val needsCheckCount = facts.size - verifiedCount

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .animateContentSize(animationSpec = ManoMotion.DrawerSizeSpring)
            .testTag("atlas_nutrient_facts_table"),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "جدول ترکیبات و مقدار در هر وعده",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
                color = family.accentInk,
            )
            Text(
                text = "${PersianNormalizer.toPersianDigits(verifiedCount.toString())} مرجع" +
                    if (needsCheckCount > 0) " • ${PersianNormalizer.toPersianDigits(needsCheckCount.toString())} بررسی برچسب" else "",
                style = MaterialTheme.typography.labelSmall,
                color = if (needsCheckCount > 0) warningFamily.accentInk else family.accentInk,
            )
        }

        Surface(
            shape = RoundedCornerShape(10.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(0.9.dp, family.border),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header row
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(family.container.copy(alpha = 0.65f))
                        .padding(horizontal = 10.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "ترکیب",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = family.accentInk,
                        modifier = Modifier.weight(1.45f),
                    )
                    Text(
                        text = "مقدار و واحد",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = family.accentInk,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.weight(1.05f),
                    )
                    Text(
                        text = "وعده مرجع",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = family.accentInk,
                        textAlign = TextAlign.End,
                        modifier = Modifier.weight(0.85f),
                    )
                }

                visibleFacts.forEachIndexed { index, fact ->
                    HorizontalDivider(color = family.border.copy(alpha = 0.6f))
                    val rowBg = if (!fact.isVerifiedReference) {
                        warningFamily.container.copy(alpha = 0.42f)
                    } else if (index % 2 == 1) {
                        family.container.copy(alpha = 0.25f)
                    } else {
                        MaterialTheme.colorScheme.surface
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(rowBg)
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1.45f)) {
                            Text(
                                text = fact.ingredientFa,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            if (!fact.isVerifiedReference) {
                                Text(
                                    text = "نیازمند بررسی برچسب",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = warningFamily.accentInk,
                                )
                            }
                        }

                        val unitMutedColor = MaterialTheme.colorScheme.onSurfaceVariant
                        val servingMutedColor = unitMutedColor.copy(alpha = 0.85f)
                        Box(
                            modifier = Modifier.weight(1.15f),
                            contentAlignment = Alignment.Center,
                        ) {
                            val amountText = fact.displayAmount
                            val annotated = remember(amountText, unitMutedColor) {
                                formatDualUnitAnnotatedString(
                                    text = amountText,
                                    unitColor = unitMutedColor,
                                )
                            }
                            Text(
                                text = annotated,
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFeatureSettings = "tnum",
                                ),
                                fontWeight = if (fact.isVerifiedReference) FontWeight.Bold else FontWeight.Normal,
                                color = if (fact.isVerifiedReference) family.accentInk else warningFamily.accentInk,
                                textAlign = TextAlign.Center,
                            )
                        }

                        val servingAnnotated = remember(fact.displayServing, servingMutedColor) {
                            formatDualUnitAnnotatedString(
                                text = fact.displayServing,
                                unitColor = servingMutedColor,
                            )
                        }
                        Text(
                            text = servingAnnotated,
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontFeatureSettings = "tnum",
                            ),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.End,
                            modifier = Modifier.weight(0.95f),
                        )
                    }
                }
            }
        }

        if (facts.size > collapseThreshold) {
            TextButton(
                onClick = { expanded = !expanded },
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .testTag("atlas_nutrient_facts_toggle"),
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (expanded) {
                            "نمایش خلاصه ترکیبات"
                        } else {
                            "مشاهده همه ${PersianNormalizer.toPersianDigits(facts.size.toString())} ترکیب"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = family.accentInk,
                    )
                    Icon(
                        imageVector = if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                        contentDescription = if (expanded) "بستن جدول ترکیبات" else "باز کردن کل جدول ترکیبات",
                        tint = family.accentInk,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }
        }

        Text(
            text = "مقادیر بالا به شکل فارسی‌اول همراه واحد بین‌المللی در پرانتز نمایش داده شده‌اند و پیش از مصرف باید با جدول روی جعبه فیزیکی تطبیق داده شوند.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

private val INTERNATIONAL_UNIT_PAREN_REGEX = Regex("""\((?:[0-9.,]+\s*)?(?:mg|mcg|IU|CFU|mL|g|L|kg|kcal)(?:\s*/\s*(?:[0-9.,]+\s*)?(?:mg|mcg|IU|CFU|mL|g|L|kg|kcal))?\)""")

/**
 * Renders Persian-first text normally while styling any parenthetical international
 * unit code (e.g. `(mg)`, `(IU)`, `(5 mL)`) smaller, muted, and LTR-isolated so
 * mixed Persian/Latin dosages stay crisp inside RTL layouts.
 */
private fun formatDualUnitAnnotatedString(
    text: String,
    unitColor: androidx.compose.ui.graphics.Color,
) = buildAnnotatedString {
    var cursor = 0
    INTERNATIONAL_UNIT_PAREN_REGEX.findAll(text).forEach { match ->
        if (match.range.first > cursor) {
            append(text.substring(cursor, match.range.first))
        }
        val start = length
        // Wrap parenthetical unit with Unicode Left-to-Right Isolate so RTL never flips it
        append("\u2066")
        append(match.value)
        append("\u2069")
        addStyle(
            style = SpanStyle(
                color = unitColor,
                fontSize = 0.84.em,
                fontWeight = FontWeight.Normal,
            ),
            start = start,
            end = length,
        )
        cursor = match.range.last + 1
    }
    if (cursor < text.length) {
        append(text.substring(cursor))
    }
}


internal fun isolateRecallLots(text: String): String =
    Regex("[0-9]{8}[YA][0-9]").replace(text) { "\u2066" + it.value + "\u2069" }

internal fun isPharmacistOnlyStorage(key: String): Boolean = key in setOf(
    "family:cetirizine-daroupakhsh",
    "family:stadin-g-raha-200",
    "family:stadin-dc-raha-200",
    "family:stadin-d-raha-200",
)

internal fun hideReferenceStorageFromFamily(profile: CatalogReferenceProfile): Boolean =
    isPharmacistOnlyStorage(profile.key) ||
        profile.foreignLabelOnly
