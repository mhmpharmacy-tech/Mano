package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoColorFamily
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
 * Structured product reference profile modeled after Iranian pharmacy directories
 * (Darooyab / Darukade). Strictly read-only, non-prescriptive, and unapproved.
 */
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
    val classNameFa: String,
    val dosageFormFa: String?,
    val reportedStrengthFa: String?,
    val reportedPackFa: String?,
    val manufacturerFa: String?,
    val authorizationHolderFa: String?,
    val brandOriginNoteFa: String?,
    val compositionItems: List<String>,
    val indicationSummaryFa: String,
    val ageGroupFa: String,
    val administrationFa: String,
    val doseReferenceFa: String,
    val interactionsFa: String,
    val warningsFa: String,
    val storageFa: String,
    val storageExact: Boolean,
    val recallNoticeFa: String?,
    val g6pdRiskFa: String?,
    val identityConflictFa: String?,
    val missingFields: List<String>,
    val completenessScore: Int,
    val completenessTier: String,
    val sources: List<String>,
) {
    val activeSummaryText: String
        get() = genericOrActiveFa?.takeIf { it.isNotBlank() }
            ?: compositionItems.firstOrNull()?.takeIf { it.isNotBlank() }
            ?: "نامشخص — برچسب بررسی شود"

    val strengthPackSummaryText: String
        get() = listOfNotNull(
            reportedStrengthFa?.takeIf { it.isNotBlank() },
            dosageFormFa?.takeIf { it.isNotBlank() },
            reportedPackFa?.takeIf { it.isNotBlank() },
        ).joinToString(" • ").ifBlank { "نامشخص — برچسب بررسی شود" }

    val makerSummaryText: String
        get() = listOfNotNull(
            manufacturerFa?.takeIf { it.isNotBlank() }?.let { "سازنده: $it" },
            authorizationHolderFa?.takeIf { it.isNotBlank() && it != manufacturerFa }?.let { "برند/پروانه: $it" },
        ).joinToString(" | ").ifBlank { "نامشخص — برچسب بررسی شود" }
}

fun parseCatalogReferenceProfiles(raw: String): Map<String, CatalogReferenceProfile> {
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
        val safeSources = optStringList(obj, "sources").filter { url ->
            url.startsWith("https://") &&
                !url.contains("vertexaisearch") &&
                !url.contains("grounding-api-redirect")
        }
        result[key] = CatalogReferenceProfile(
            key = key,
            name = obj.optString("name"),
            nameEn = optNullableString(obj, "nameEn"),
            registryOrigin = obj.optString("registryOrigin", "upr"),
            group = obj.optString("group"),
            sourceCategory = obj.optString("sourceCategory"),
            catalogScope = obj.optString("catalogScope", "active"),
            sourceStatus = optNullableString(obj, "sourceStatus"),
            reviewBadge20261223Fa = optNullableString(obj, "reviewBadge20261223Fa"),
            hasBatch20261223 = obj.optBoolean("hasBatch20261223", false),
            hasLabelFacts = obj.optBoolean("hasLabelFacts", false),
            genericOrActiveFa = optNullableString(obj, "genericOrActiveFa"),
            classNameFa = obj.optString("classNameFa"),
            dosageFormFa = optNullableString(obj, "dosageFormFa"),
            reportedStrengthFa = optNullableString(obj, "reportedStrengthFa"),
            reportedPackFa = optNullableString(obj, "reportedPackFa"),
            manufacturerFa = optNullableString(obj, "manufacturerFa"),
            authorizationHolderFa = optNullableString(obj, "authorizationHolderFa"),
            brandOriginNoteFa = optNullableString(obj, "brandOriginNoteFa"),
            compositionItems = optStringList(obj, "compositionItems"),
            indicationSummaryFa = obj.optString("indicationSummaryFa"),
            ageGroupFa = obj.optString("ageGroupFa"),
            administrationFa = obj.optString("administrationFa"),
            doseReferenceFa = obj.optString("doseReferenceFa"),
            interactionsFa = obj.optString("interactionsFa"),
            warningsFa = obj.optString("warningsFa"),
            storageFa = obj.optString("storageFa"),
            storageExact = obj.optBoolean("storageExact", false),
            recallNoticeFa = optNullableString(obj, "recallNoticeFa"),
            g6pdRiskFa = optNullableString(obj, "g6pdRiskFa"),
            identityConflictFa = optNullableString(obj, "identityConflictFa"),
            missingFields = optStringList(obj, "missingFields"),
            completenessScore = obj.optInt("completenessScore", 0).coerceIn(0, 100),
            completenessTier = obj.optString("completenessTier", "basic_reference"),
            sources = safeSources,
        )
    }
    return result
}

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
            if (profile.registryOrigin != "upr") {
                AtlasFamilyPill(label = "بسته ورودی جدید", family = strengthFam)
            }
            if (profile.recallNoticeFa != null) {
                AtlasFamilyPill(label = "فراخوان فعال", family = warnFam)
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
            value = profile.recallNoticeFa ?: profile.identityConflictFa ?: profile.warningsFa,
            icon = if (profile.recallNoticeFa != null || profile.identityConflictFa != null) {
                Icons.Rounded.ReportProblem
            } else {
                Icons.Rounded.WarningAmber
            },
            family = warnFam,
        )
        AtlasCompactColorStrip(
            title = if (profile.storageExact) "نگهداری (ثبت‌شده)" else "نگهداری (عمومی)",
            value = profile.storageFa,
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
                body = notice,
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

        // 1. Active Ingredients & Composition (Emerald-Teal / sage)
        AtlasColoredSectionCard(
            title = "مواد مؤثره و ترکیبات",
            icon = Icons.Rounded.Science,
            family = activeFam,
        ) {
            AtlasFieldLine("نام ژنریک / ماده مؤثره", profile.genericOrActiveFa)
            profile.nameEn?.let { AtlasFieldLine("نام لاتین بسته", it) }
            if (profile.compositionItems.isNotEmpty()) {
                HorizontalDivider(color = activeFam.border)
                profile.compositionItems.forEach { item ->
                    Text(
                        text = "• $item",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                }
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
            AtlasFieldLine("غلظت / دوز گزارش‌شده", profile.reportedStrengthFa)
            AtlasFieldLine("اندازه / حجم بسته", profile.reportedPackFa)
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
            AtlasFieldLine("مورد مصرف / کاربرد کلی", profile.indicationSummaryFa)
            AtlasFieldLine("رده سنی / مخاطب", profile.ageGroupFa)
            AtlasFieldLine("نحوه و زمان مصرف", profile.administrationFa)
            AtlasFieldLine("وضعیت دوز در کاتالوگ", profile.doseReferenceFa)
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
        }

        // 6. Storage & Post-Opening Conditions (Muted Iris-Plum / lavender)
        AtlasColoredSectionCard(
            title = if (profile.storageExact) "شرایط نگهداری و پس از بازشدن (مستند)" else "شرایط نگهداری (راهنمای عمومی دسته)",
            icon = Icons.Rounded.Thermostat,
            family = storageFam,
        ) {
            Text(
                text = profile.storageFa,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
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
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            text = value?.takeIf { it.isNotBlank() } ?: "نامشخص — برچسب بسته بررسی شود",
            style = MaterialTheme.typography.bodySmall,
            fontWeight = if (value.isNullOrBlank()) FontWeight.Normal else FontWeight.SemiBold,
            color = if (value.isNullOrBlank()) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface,
        )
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
