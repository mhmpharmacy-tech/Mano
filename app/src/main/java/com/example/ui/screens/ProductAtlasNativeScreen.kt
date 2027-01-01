package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.window.Dialog
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.components.AtlasCompareItem
import com.example.ui.components.AtlasFloatingCompareBar
import com.example.ui.components.AtlasMultiCompareDialog
import com.example.ui.components.AtlasProfileCardColorBlocks
import com.example.ui.components.AtlasProfileDetailSections
import com.example.ui.components.AtlasSelectablePhotoStage
import com.example.ui.components.CatalogReferenceProfile
import com.example.ui.components.MAX_ATLAS_COMPARE_ITEMS
import com.example.ui.components.PublishedNativePackagePhoto
import com.example.ui.components.parseCatalogReferenceProfiles
import com.example.ui.components.readPublishedNativeVisual
import com.example.ui.components.PublishedNativeVisual
import com.example.ui.components.toggleAtlasCompareSelection
import androidx.compose.ui.Alignment
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalUriHandler
import com.example.ui.components.publicNativePackageName
import java.text.Normalizer
import java.util.Locale

internal fun normalizeAtlasSearch(value: String): String =
    Normalizer.normalize(value, Normalizer.Form.NFKC)
        .replace('ي', 'ی').replace('ى', 'ی').replace('ك', 'ک')
        .replace(Regex("[\\u064B-\\u065F\\u0670\\u0640]"), "")
        .map { c -> when (c) {
            in '۰'..'۹' -> '0' + (c - '۰')
            in '٠'..'٩' -> '0' + (c - '٠')
            else -> c
        }}.joinToString("").replace(Regex("[\\s\\u200c\\u200d]+"), " ")
        .trim().lowercase(Locale.ROOT)

internal fun matchesAtlasSearch(name: String, query: String): Boolean {
    val needle = normalizeAtlasSearch(query)
    if (needle.isBlank()) return true
    val normalized = normalizeAtlasSearch(name)
    val numbers = Regex("[0-9]+").findAll(normalized).map { it.value }.toSet()
    val compact = normalized.replace(" ", "")
    return needle.split(" ").all { token ->
        if (token.all { it in '0'..'9' }) token in numbers else compact.contains(token)
    }
}

internal enum class AtlasTextDifference { SAME_TEXT, DIFFERENT_TEXT, UNKNOWN }
internal fun compareAtlasText(a: String, b: String): AtlasTextDifference {
    val left = normalizeAtlasSearch(a)
    val right = normalizeAtlasSearch(b)
    val unknown = setOf("", "unknown", "نامشخص", "نامعلوم", "تأیید نشده", "تایید نشده", "-", "–", "—")
    return when {
        left in unknown || right in unknown -> AtlasTextDifference.UNKNOWN
        left == right -> AtlasTextDifference.SAME_TEXT
        else -> AtlasTextDifference.DIFFERENT_TEXT
    }
}
private fun differenceLabel(status: AtlasTextDifference) = when(status) {
    AtlasTextDifference.SAME_TEXT -> "متن یکسان؛ تأیید نشده"
    AtlasTextDifference.DIFFERENT_TEXT -> "متفاوت؛ نیازمند بررسی"
    AtlasTextDifference.UNKNOWN -> "اطلاعات کافی نیست"
}
internal val categoryLabels = linkedMapOf(
    "" to "همه محصولات", "medicine" to "داروها", "supplement" to "مکمل‌ها",
    "formula" to "شیر خشک معمولی", "special_formula" to "شیر خشک تخصصی",
    "food" to "غذای کمکی", "cough" to "سرفه", "skin_care" to "پوست",
    "appetite_growth" to "رشد و اشتها", "baby_cleanser" to "شوینده کودک",
    "teething" to "دندان درآوردن", "diaper_care" to "مراقبت پوشک",
    "sun_care" to "ضدآفتاب", "oral_care" to "دهان و دندان",
    "colic_support" to "کولیک", "special_nutrition" to "تغذیه تخصصی",
    "feeding_device" to "لوازم تغذیه", "care_device" to "لوازم مراقبتی",
    "oral_rehydration" to "محلول‌های جبران آب (ORS)"
)
private const val RETIRED_NAN_AL110 = "base:nan-al110"
private const val ACTIVE_NAN_LF = "family:nan-expertpro-lf"
private val atlasNameSeparators = Regex("[\\s\\-‐‑–]")
private val retiredNanAl110Names = Regex("(?:(?:شیرخشک)?(?:نان|nan))?(?:al|ال)110(?:نستله|nestle)?")
private val exactNanLfNames = Regex("(?:nan(?:expertpro)?lf|نان(?:اکسپرتپرو)?(?:lf|الاف))")
private val nanLfComparisonSuffix = Regex("\\s*—\\s*مستقل از AL\\s*110\\s*$", RegexOption.IGNORE_CASE)

private enum class AtlasLookup { GENERAL, RETIRED_NAN, EXACT_NAN_LF }
private fun atlasLookup(query: String, retiredNan: Boolean): AtlasLookup {
    val compact = normalizeAtlasSearch(query).replace(atlasNameSeparators, "")
    return when {
        retiredNan && retiredNanAl110Names.matches(compact) -> AtlasLookup.RETIRED_NAN
        exactNanLfNames.matches(compact) -> AtlasLookup.EXACT_NAN_LF
        else -> AtlasLookup.GENERAL
    }
}

// The web picker excludes appearance-only additions outside the shared review catalog.
internal fun nativeAtlasCompareGroup(key: String, group: String, source: JSONObject?): String? {
    if (source == null || source.optString("key") != key ||
        source.optBoolean("packageIdentificationOnly", false) ||
        key == "family:oseltamivir-mahhakim-60" || key == "pack:shelf-pelargin-adult-120" ||
        group.isBlank() || group !in categoryLabels || source.optString("group") != group
    ) return null
    return group
}

private data class AtlasRow(
    val key: String,
    val name: String,
    val category: String,
    val active: String,
    val form: String,
    val strength: String,
    val pack: String,
    val manufacturer: String,
    val comparisonGroup: String?,
    val extraSearchTerms: String = "",
) {
    // Keep the caution visible on cards without indexing the retired name as an alias.
    val searchText: String by lazy {
        val searchableName = if (key == ACTIVE_NAN_LF) name.replace(nanLfComparisonSuffix, "") + " نان ال اف NAN LF" else name
        listOf(
            searchableName,
            key.replace(Regex("[:_0-9-]"), " "),
            active,
            form,
            strength,
            pack,
            manufacturer,
            extraSearchTerms,
        ).joinToString(" ")
    }

    val normalizedSearch: String by lazy { normalizeAtlasSearch(searchText) }
    val compactSearch: String by lazy { normalizedSearch.replace(" ", "") }
    val numberTokens: Set<String> by lazy {
        Regex("[0-9]+").findAll(normalizedSearch).map { it.value }.toSet()
    }

    fun matchesPrecomputedQuery(tokens: List<String>): Boolean =
        tokens.all { token ->
            if (token.all { it in '0'..'9' }) token in numberTokens else compactSearch.contains(token)
        }
}
internal data class IranianCompositionEvidence(
    val productKey: String,
    val ingredients: List<String>,
    val reportedStrength: String?,
    val pack: String?,
    val sources: List<String>,
    val note: String,
    val retrievedOn: String?,
)

internal fun parseCompositionEvidence(raw: String): Map<String, IranianCompositionEvidence> {
    val root = JSONObject(raw)
    if (root.optInt("schemaVersion") != 1 || root.optBoolean("clinicalApprovalGranted", true)) return emptyMap()
    val entries = root.optJSONArray("entries") ?: return emptyMap()
    val result = linkedMapOf<String, IranianCompositionEvidence>()
    for (i in 0 until entries.length()) {
        val obj = entries.optJSONObject(i) ?: continue
        if (obj.optBoolean("labelVerified", true)) continue
        val key = obj.optString("productKey").takeIf { it.isNotBlank() } ?: continue
        val ingArr = obj.optJSONArray("ingredients") ?: continue
        val ingredients = (0 until ingArr.length()).mapNotNull { ingArr.optString(it).takeIf(String::isNotBlank) }.map { row ->
            if (key == "family:eurhovital-calcikid-200" && row.startsWith("ویتامین D")) "کلسی‌کید: نوع و مقدار ویتامین D به‌دلیل تعارض منابع برای این بسته تأیید نشده است."
            else if (key == "base:eurhovital-baby-juice" && row.contains("گروه B")) "فهرست کامل ویتامین‌ها و وجود ویتامین K باید روی همین جعبه بررسی شود." else row
        }
        val srcArr = obj.optJSONArray("sources")
        val sources = if (srcArr == null) emptyList() else (0 until srcArr.length())
            .mapNotNull { srcArr.optString(it).takeIf { u -> u.startsWith("https://") } }
        result[key] = IranianCompositionEvidence(
            productKey = key,
            ingredients = ingredients,
            reportedStrength = if (obj.isNull("reportedStrength")) null else obj.optString("reportedStrength").takeIf(String::isNotBlank),
            pack = if (obj.isNull("pack")) null else obj.optString("pack").takeIf(String::isNotBlank),
            sources = sources,
            note = obj.optString("note"),
            retrievedOn = if (obj.isNull("retrievedOn")) null else obj.optString("retrievedOn").takeIf(String::isNotBlank),
        )
    }
    return result
}

private data class AtlasData(
    val registry: JSONObject,
    val rows: List<AtlasRow>,
    val retiredNan: Boolean,
    val compositionByKey: Map<String, IranianCompositionEvidence> = emptyMap(),
    val profilesByKey: Map<String, CatalogReferenceProfile> = emptyMap(),
) {
    fun search(query: String, category: String, lookup: AtlasLookup = atlasLookup(query, retiredNan)): List<AtlasRow> {
        if (lookup == AtlasLookup.RETIRED_NAN) return emptyList()
        val needle = normalizeAtlasSearch(query)
        val tokens = if (needle.isBlank()) emptyList() else needle.split(" ").filter { it.isNotBlank() }
        return rows.filter {
            (category.isEmpty() || it.category == category) &&
                (if (lookup == AtlasLookup.EXACT_NAN_LF) it.key == ACTIVE_NAN_LF
                else if (tokens.isEmpty()) true
                else it.matchesPrecomputedQuery(tokens))
        }
    }
}

internal fun searchNativeAtlasKeys(query: String, category: String = "", read: (String) -> String): List<String> =
    loadAtlasData(read).search(query, category).map { it.key }

private fun loadAtlasData(read: (String) -> String): AtlasData {
    val registry = JSONObject(read("published-package-visuals/registry.json"))
    require(registry.optInt("schemaVersion") == 1 && registry.optString("publicationScope") == "package_visual_only")
    val products = JSONObject(read("unified-product-review.json")).getJSONArray("items")
    val byKey = (0 until products.length()).mapNotNull { products.optJSONObject(it) }.associateBy { it.optString("key") }
    val exclusions = JSONObject(read("owner-catalog-scope-v71.json")).getJSONArray("excludedKeys")
    val excluded = (0 until exclusions.length()).map { exclusions.getString(it) }.toSet()
    val compositionByKey = runCatching { parseCompositionEvidence(read("iranian-composition-evidence.json")) }
        .getOrDefault(emptyMap())
    val profilesByKey = runCatching { parseCatalogReferenceProfiles(read("catalog-reference-profiles.json"), runCatching { read("supplement-counseling-display.json") }.getOrDefault("{}"),
        runCatching { read("catalog-owner-confirmed-packs.json") }.getOrDefault("{}")) }
        .getOrDefault(emptyMap())

    fun extraTermsFor(profile: CatalogReferenceProfile?): String {
        if (profile == null) return ""
        return buildList {
            profile.nameEn?.let(::add)
            profile.genericOrActiveDisplayFa?.let(::add)
            profile.reportedStrengthDisplayFa?.let(::add)
            profile.reportedPackDisplayFa?.let(::add)
            profile.nutrientFacts.forEach { add(it.ingredientFa) }
        }.joinToString(" ")
    }

    val baseRows = byKey.values.mapNotNull { product ->
        val key = product.optString("key")
        val name = publicNativePackageName(key, product.optString("name"))
        if (key in excluded || name.isBlank() || !(key.startsWith("base:") || key.startsWith("family:"))) return@mapNotNull null
        val identity = product.optJSONObject("reportedIdentity")
        val profile = profilesByKey[key]
        fun field(name: String): String = if (identity == null || identity.isNull(name)) "" else identity.optString(name)
        // Keep the source figure in the review registry, not in public package identification.
        val strength = if (key == "family:bsk-kid3-fort-15" || key == "base:sanostol-plus-iron" || key == "family:eurhovital-calcikid-200") ""
        else field("strength").ifBlank { profile?.reportedStrengthDisplayFa ?: profile?.reportedStrengthFa.orEmpty() }
        val active = when (key) {
            "family:arta-baby-synbiotic-30" -> "سین‌بیوتیک؛ سویه‌های بسته نیازمند تطبیق"
            "family:eurhovital-calcikid-200" -> "کلسیم، ویتامین D (نوع نامشخص) و ویتامین K2"
            "base:eurhovital-baby-juice" -> "مولتی‌ویتامین حاوی ویتامین‌های A و D؛ فهرست کامل طبق جعبه"
            else -> field("active").ifBlank { profile?.genericOrActiveDisplayFa ?: profile?.genericOrActiveFa.orEmpty() }
        }
        val form = field("form").ifBlank { profile?.dosageFormFa.orEmpty() }
        val pack = field("pack").ifBlank { profile?.reportedPackDisplayFa ?: profile?.reportedPackFa.orEmpty() }
        val maker = field("manufacturer").ifBlank { profile?.manufacturerFa ?: profile?.authorizationHolderFa.orEmpty() }
        AtlasRow(
            key = key,
            name = name,
            category = product.optString("group"),
            comparisonGroup = nativeAtlasCompareGroup(key, product.optString("group"), product),
            active = active,
            form = form,
            strength = strength,
            pack = pack,
            manufacturer = maker,
            extraSearchTerms = extraTermsFor(profile),
        )
    }
    val existingKeys = baseRows.map { it.key }.toSet()
    val packRows = profilesByKey.values.mapNotNull { profile ->
        if (profile.catalogScope != "active" || profile.key in excluded || profile.key in existingKeys || !profile.key.startsWith("pack:")) {
            return@mapNotNull null
        }
        val name = publicNativePackageName(profile.key, profile.name)
        if (name.isBlank()) return@mapNotNull null
        AtlasRow(
            key = profile.key,
            name = name,
            category = profile.group,
            comparisonGroup = nativeAtlasCompareGroup(profile.key, profile.group, byKey[profile.key]),
            active = profile.genericOrActiveDisplayFa ?: profile.genericOrActiveFa.orEmpty(),
            form = profile.dosageFormFa.orEmpty(),
            strength = profile.reportedStrengthDisplayFa ?: profile.reportedStrengthFa.orEmpty(),
            pack = profile.reportedPackDisplayFa ?: profile.reportedPackFa.orEmpty(),
            manufacturer = profile.manufacturerFa ?: profile.authorizationHolderFa.orEmpty(),
            extraSearchTerms = extraTermsFor(profile),
        )
    }
    val rows = (baseRows + packRows).sortedBy { it.name }
    return AtlasData(registry, rows, RETIRED_NAN_AL110 in excluded, compositionByKey, profilesByKey)
}

/**
 * Bounded LRU cache for decoded/SHA-verified product visuals so scrolling
 * among recently viewed Atlas entries never repeats disk I/O or SHA-256 hashing.
 */
private class AtlasVisualCache(private val maxEntries: Int = 64) {
    private val map = object : LinkedHashMap<String, PublishedNativeVisual?>(maxEntries, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, PublishedNativeVisual?>?): Boolean =
            size > maxEntries
    }

    @Synchronized
    fun getOrLoad(key: String, loader: () -> PublishedNativeVisual?): PublishedNativeVisual? {
        if (map.containsKey(key)) return map[key]
        val loaded = loader()
        map[key] = loaded
        return loaded
    }

    @Synchronized
    fun peek(key: String): Pair<Boolean, PublishedNativeVisual?> =
        if (map.containsKey(key)) true to map[key] else false to null
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProductAtlasNativeScreen(
    onBack: () -> Unit,
    onAskPharmacist: () -> Unit,
    onCareCards: () -> Unit,
    onAskAboutProduct: (String) -> Unit,
    childAgeMonths: Int? = null,
    onOpenChildProfile: () -> Unit = {},
) {
    val assets = LocalContext.current.assets
    val data by produceState<AtlasData?>(null, assets) {
        value = withContext(Dispatchers.IO) {
            runCatching { loadAtlasData { path -> assets.open(path).bufferedReader().use { it.readText() } } }.getOrNull()
        }
    }
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("") }
    var matchChildAge by remember { mutableStateOf(false) }
    var preferPersianLabel by remember { mutableStateOf(true) }
    var atlasShelf by remember { mutableIntStateOf(0) }
    var selected by remember { mutableStateOf<List<String>>(emptyList()) }
    var compareOpen by remember { mutableStateOf(false) }
    var detailKey by remember { mutableStateOf<String?>(null) }
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val visualCache = remember(data?.registry) { AtlasVisualCache(maxEntries = 64) }
    val rowsByKey = remember(data) { data?.rows.orEmpty().associateBy { it.key } }
    val picked = selected.mapNotNull { rowsByKey[it] }
    val detail = detailKey?.let { rowsByKey[it] }
    val compareLimit = com.example.domain.util.PersianNormalizer.toPersianDigits(MAX_ATLAS_COMPARE_ITEMS.toString())
    val lookup = remember(data, query) { atlasLookup(query, data?.retiredNan == true) }
    val results = remember(data, query, category, lookup, matchChildAge, childAgeMonths, preferPersianLabel) {
        val filtered = data?.search(query, category, lookup).orEmpty().filter { row ->
            !matchChildAge || childAgeMonths == null ||
                com.example.domain.util.HomePriorityEngine.matchesConservativeAtlasAgeCue(row.searchText, childAgeMonths)
        }
        if (preferPersianLabel) {
            val profilesByKey = data?.profilesByKey.orEmpty()
            filtered.sortedWith(
                compareBy<AtlasRow> { profilesByKey[it.key]?.persianLabelSortRank ?: 1 }
                    .thenBy { it.name },
            )
        } else {
            filtered
        }
    }
    val pickedVisuals by produceState<Map<String, PublishedNativeVisual?>>(emptyMap(), selected, data?.registry) {
        val reg = data?.registry ?: return@produceState
        value = withContext(Dispatchers.IO) {
            selected.associateWith { key ->
                visualCache.getOrLoad(key) {
                    readAtlasVisual(reg, key) { path -> assets.open(path).use { input -> input.readBytes() } }
                }
            }
        }
    }
    val pickedCompareItems = remember(picked, pickedVisuals, data?.profilesByKey) {
        picked.map { row ->
            AtlasCompareItem(
                key = row.key,
                name = row.name,
                categoryLabel = categoryLabels[row.category] ?: row.category,
                visual = pickedVisuals[row.key],
                profile = data?.profilesByKey?.get(row.key),
                fallbackActive = row.active,
                fallbackForm = row.form,
                fallbackStrength = row.strength,
                fallbackPack = row.pack,
                fallbackMaker = row.manufacturer,
            )
        }
    }
    val haptics = LocalHapticFeedback.current
    val onToggleCompare: (String) -> Unit = { key ->
        val (updated, accepted) = toggleAtlasCompareSelection(selected, key) { rowsByKey[it]?.comparisonGroup }
        if (accepted) {
            selected = updated
        } else {
            haptics.performHapticFeedback(HapticFeedbackType.LongPress)
            val feedback = if (selected.size >= MAX_ATLAS_COMPARE_ITEMS) {
                "حداکثر $compareLimit محصول را می‌توان مقایسه کرد؛ ابتدا یکی را حذف کنید."
            } else {
                "برای مقایسه، از همان دسته انتخاب کنید یا انتخاب‌های قبلی را پاک کنید."
            }
            scope.launch { snackbarHostState.showSnackbar(feedback) }
        }
    }
    if (compareOpen && pickedCompareItems.size >= 2) {
        AtlasMultiCompareDialog(
            items = pickedCompareItems,
            normalizeText = ::normalizeAtlasSearch,
            onClose = { compareOpen = false },
            onRemove = { key ->
                selected = selected - key
                if (selected.size < 2) compareOpen = false
            },
        )
    }
    if (detail != null) {
        AtlasDetailDialog(
            row = detail,
            registry = data?.registry,
            composition = data?.compositionByKey?.get(detail.key),
            profile = data?.profilesByKey?.get(detail.key),
            onClose = { detailKey = null },
            onAskPharmacist = { detailKey = null; onAskAboutProduct(detail.key) },
            onCareCards = { detailKey = null; onCareCards() },
        )
    }
    Box(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().testTag("native_product_atlas"),
            contentPadding = PaddingValues(
                start = 16.dp,
                end = 16.dp,
                top = 16.dp,
                bottom = if (pickedCompareItems.isNotEmpty()) 196.dp else 24.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                OutlinedButton(onClick = onBack) { Text("بازگشت") }
                Text("MANO ATLAS", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                Text("اطلس شناسایی محصولات", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text("برای مقایسه، عکس ۲ تا $compareLimit محصول از یک دسته را لمس کنید.", style = MaterialTheme.typography.bodySmall)
                Text("تصویر برای شناخت بسته است؛ اطلاعات کاتالوگ و موجودی تأیید نشده‌اند.", style = MaterialTheme.typography.bodySmall)
                OutlinedTextField(
                    value = query, onValueChange = { query = it.take(100) },
                    label = { Text("نام، برند یا غلظت") }, singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("native_atlas_search")
                )
                val shelves = nativeAtlasShelves
                Column(Modifier.fillMaxWidth().testTag("native_atlas_categories"), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("دسته‌بندی فشرده", style = MaterialTheme.typography.titleMedium)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(selected = category.isEmpty(), onClick = { category = "" }, label = { Text("همه محصولات") })
                        shelves.forEachIndexed { index, shelf ->
                            FilterChip(selected = atlasShelf == index, onClick = { atlasShelf = index }, label = { Text(shelf.first) })
                        }
                    }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        shelves[atlasShelf].second.forEach { id ->
                            FilterChip(
                                selected = category == id,
                                onClick = { category = if (category == id) "" else id },
                                leadingIcon = { Text(nativeAtlasCategoryIcons[id].orEmpty()) },
                                label = { Text(categoryLabels[id] ?: id) },
                                modifier = Modifier.testTag("native_atlas_category_$id"),
                            )
                        }
                    }
                    Text("دسته انتخاب‌شده · ${categoryLabels[category] ?: "همه محصولات"}", style = MaterialTheme.typography.bodySmall)
                }
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(
                        selected = preferPersianLabel,
                        onClick = { preferPersianLabel = !preferPersianLabel },
                        label = { Text("اولویت برچسب فارسی") },
                        modifier = Modifier.minimumInteractiveComponentSize().testTag("native_atlas_prefer_persian_chip"),
                    )
                    FilterChip(
                        selected = matchChildAge,
                        onClick = { matchChildAge = !matchChildAge },
                        label = {
                            val suffix = childAgeMonths?.let { " (${com.example.domain.util.PersianNormalizer.toPersianDigits(it.toString())} ماه)" }.orEmpty()
                            Text("متناسب با سن کودک من$suffix")
                        },
                        modifier = Modifier.minimumInteractiveComponentSize().testTag("native_atlas_match_child_age_chip"),
                    )
                }
                if (matchChildAge) {
                    if (childAgeMonths == null) {
                        TextButton(onClick = onOpenChildProfile) {
                            Text("برای فیلتر دقیق، ابتدا سن کودک را در پرونده ثبت کنید.")
                        }
                    } else {
                        Text(
                            "فیلتر مروری فقط بر پایه برچسب‌های سنی صریح روی نام/مرحله محصول است؛ تأیید ایمنی بالینی نیست.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
                TextButton(onClick = { query = ""; category = ""; matchChildAge = false; preferPersianLabel = true }) { Text("پاک کردن فیلتر") }
                if (lookup == AtlasLookup.RETIRED_NAN) {
                    Text(
                        "این محصول در فهرست فعال اطلس نیست. اطلس محصول دیگری را به‌عنوان جایگزین نشان نمی‌دهد.",
                        modifier = Modifier.testTag("native_atlas_retired_search").semantics { liveRegion = LiveRegionMode.Polite },
                    )
                } else {
                    Text(
                        if (data == null) "فهرست عمومی هنوز در دسترس نیست."
                        else "${com.example.domain.util.PersianNormalizer.toPersianDigits(results.size.toString())} محصول در کاتالوگ مرور"
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onCareCards, modifier = Modifier.weight(1f)) { Text("کارت مراقبت") }
                    OutlinedButton(onClick = onAskPharmacist, modifier = Modifier.weight(1f)) { Text("پرسش از داروساز") }
                }
            }
            items(results, key = { it.key }) { row ->
                val registry = data?.registry
                val cachedPair = remember(row.key, visualCache) { visualCache.peek(row.key) }
                val visual by produceState<PublishedNativeVisual?>(cachedPair.second, row.key, registry) {
                    if (cachedPair.first || registry == null) return@produceState
                    value = withContext(Dispatchers.IO) {
                        visualCache.getOrLoad(row.key) {
                            readAtlasVisual(registry, row.key) { path -> assets.open(path).use { input -> input.readBytes() } }
                        }
                    }
                }
                val isSelected = row.key in selected
                val selectionOrder = selected.indexOf(row.key).takeIf { it >= 0 }?.plus(1)
                val profile = data?.profilesByKey?.get(row.key)
                OutlinedCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(row.name, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                        Text(categoryLabels[row.category] ?: row.category, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (row.comparisonGroup == null) {
                            val photo = visual
                            if (photo == null) {
                                Text("تصویر در دسترس نیست")
                            } else {
                                if (!PublishedNativePackagePhoto(photo)) Text("تصویر در دسترس نیست")
                                if (photo.productKey != row.key) {
                                    Text("مرجع تصویری مرتبط: ${photo.name}؛ عکس دقیق محصول انتخابی نیست.", style = MaterialTheme.typography.labelSmall)
                                }
                            }
                            Text("فقط برای شناسایی بسته؛ امکان مقایسه ندارد.", style = MaterialTheme.typography.labelSmall)
                        } else {
                            AtlasSelectablePhotoStage(
                                productName = row.name,
                                productKey = row.key,
                                visual = visual,
                                isSelected = isSelected,
                                selectionOrder = selectionOrder,
                                onToggleSelect = { onToggleCompare(row.key) },
                            )
                        }
                        if (profile != null) {
                            AtlasProfileCardColorBlocks(profile = profile)
                        } else {
                            if (row.strength.isNotBlank()) {
                                Text("غلظت ثبت‌شده (تأیید برچسب نیست)", style = MaterialTheme.typography.labelSmall)
                                Text(row.strength, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            }
                            listOf("ترکیب" to row.active, "شکل" to row.form, "حجم" to row.pack, "شرکت" to row.manufacturer).forEach { (label, value) ->
                                if (value.isNotBlank()) Text("$label: $value", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                        if (data?.compositionByKey?.containsKey(row.key) == true) {
                            Text(
                                "ترکیبات گزارش‌شده بسته ایرانی در دسترس است (تأیید برچسب نیست)",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                        Text("نام و غلظت روی بسته واقعی را مستقل بررسی کنید.", style = MaterialTheme.typography.bodySmall)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(
                                onClick = { detailKey = row.key },
                                modifier = Modifier.weight(1f).heightIn(min = 48.dp),
                            ) {
                                Text("مشخصات کامل")
                            }
                            if (row.comparisonGroup != null) {
                                OutlinedButton(
                                    onClick = { onToggleCompare(row.key) },
                                    modifier = Modifier.weight(1f).heightIn(min = 48.dp),
                                ) {
                                    Text(if (isSelected) "حذف از مقایسه" else "انتخاب مقایسه")
                                }
                            }
                        }
                    }
                }
            }
        }
        SnackbarHost(
            hostState = snackbarHostState,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = if (pickedCompareItems.isNotEmpty()) 176.dp else 16.dp),
        )
        AtlasFloatingCompareBar(
            pickedItems = pickedCompareItems,
            onRemove = { key -> selected = selected - key },
            onClearAll = { selected = emptyList() },
            onCompare = { compareOpen = true },
            modifier = Modifier.align(Alignment.BottomCenter),
        )
    }
}

private fun AtlasRow.fields() = listOf("ترکیب ثبت‌شده" to active, "شکل" to form, "غلظت" to strength, "حجم" to pack, "شرکت" to manufacturer)

@Composable
private fun AtlasDetailDialog(
    row: AtlasRow,
    registry: JSONObject?,
    composition: IranianCompositionEvidence?,
    profile: CatalogReferenceProfile?,
    onClose: () -> Unit,
    onAskPharmacist: () -> Unit,
    onCareCards: () -> Unit,
) {
    val assets = LocalContext.current.assets
    val uriHandler = LocalUriHandler.current
    var compositionExpanded by remember(row.key) { mutableStateOf(false) }
    val visual by produceState<PublishedNativeVisual?>(null, row.key, registry) {
        value = withContext(Dispatchers.IO) {
            registry?.let { readAtlasVisual(it, row.key) { path -> assets.open(path).use { input -> input.readBytes() } } }
        }
    }
    Dialog(onDismissRequest = onClose) {
        Surface(shape = MaterialTheme.shapes.large, color = MaterialTheme.colorScheme.surface) {
            Column(Modifier.fillMaxWidth().heightIn(max = 620.dp).verticalScroll(rememberScrollState()).padding(16.dp).testTag("native_atlas_product_detail"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(row.name, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                val photo = visual
                if (photo == null) Text("مرجع تصویری در این نسخه در دسترس نیست")
                else {
                    if (!PublishedNativePackagePhoto(photo)) Text("تصویر در دسترس نیست")
                    if (photo.productKey != row.key) Text("مرجع تصویری مرتبط: " + photo.name + "؛ عکس دقیق محصول انتخابی نیست.", style = MaterialTheme.typography.bodySmall)
                }
                if (profile?.isNonPersianReferenceLabel == true) {
                    Text(
                        "نمای مرجع غیرفارسی؛ روی نسخه فارسی بازار ایران تطبیق دهید.",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.tertiary,
                        fontWeight = FontWeight.SemiBold,
                    )
                } else if (profile?.isPersianPrimaryLabel == true) {
                    Text(
                        "برچسب فارسی ثبت‌شده (اولویت نمایش در اطلس)",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
                Text("اطلاعات ثبت‌شده؛ متن برچسب تأیید نشده است.", style = MaterialTheme.typography.bodySmall)
                if (profile != null) {
                    AtlasProfileDetailSections(profile = profile)
                } else {
                    row.fields().forEach { (label, value) ->
                        Text(label, style = MaterialTheme.typography.labelMedium)
                        Text(value.ifBlank { "نامشخص" }, fontWeight = FontWeight.Bold)
                    }
                }
                if (composition != null) {
                    HorizontalDivider()
                    OutlinedButton(
                        onClick = { compositionExpanded = !compositionExpanded },
                        modifier = Modifier.fillMaxWidth().testTag("native_atlas_composition_toggle"),
                    ) {
                        Text(if (compositionExpanded) "پنهان‌کردن ترکیبات گزارش‌شده بسته ایرانی" else "مشاهده ترکیبات گزارش‌شده بسته ایرانی")
                    }
                    if (compositionExpanded) {
                        Column(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            composition.reportedStrength?.let {
                                Text("غلظت گزارش‌شده: $it", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Bold)
                            }
                            composition.pack?.let {
                                Text("حجم / بسته گزارش‌شده: $it", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Bold)
                            }
                            if (composition.note.isNotBlank()) {
                                Text(composition.note, style = MaterialTheme.typography.bodySmall)
                            }
                            composition.ingredients.forEach { ingredient ->
                                Text("• $ingredient", style = MaterialTheme.typography.bodySmall)
                            }
                            Text(
                                "اطلاعات منبع برای شناسایی است. تأیید بالینی و تأیید کامل برچسب انجام نشده است." +
                                    (composition.retrievedOn?.let { " (تاریخ بررسی: $it)" } ?: ""),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            composition.sources.forEachIndexed { index, url ->
                                TextButton(
                                    onClick = { runCatching { uriHandler.openUri(url) } },
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text("مشاهده منبع ${index + 1}")
                                }
                            }
                        }
                    }
                }
                Text("تصویر و اطلاعات کاتالوگ مجوز مصرف یا جایگزینی نیستند.", style = MaterialTheme.typography.bodySmall)
                OutlinedButton(onClick = onAskPharmacist, modifier = Modifier.fillMaxWidth()) { Text("پرسش از داروساز") }
                OutlinedButton(onClick = onCareCards, modifier = Modifier.fillMaxWidth()) { Text("کارت مراقبت") }
                TextButton(onClick = onClose, modifier = Modifier.fillMaxWidth()) { Text("بستن") }
            }
        }
    }
}

@Composable
private fun AtlasComparePreview(row: AtlasRow, registry: JSONObject?) {
    val assets = LocalContext.current.assets
    val visual by produceState<PublishedNativeVisual?>(null, row.key, registry) {
        value = withContext(Dispatchers.IO) {
            registry?.let { readAtlasVisual(it, row.key) { path -> assets.open(path).use { input -> input.readBytes() } } }
        }
    }
    val photo = visual
    if (photo == null) Text("مرجع تصویری در این نسخه در دسترس نیست", style = MaterialTheme.typography.bodySmall)
    else {
                        if (!PublishedNativePackagePhoto(photo)) Text("تصویر در دسترس نیست", style = MaterialTheme.typography.bodySmall)
                        if (photo.productKey != row.key) Text("مرجع تصویری مرتبط: " + photo.name + "؛ عکس دقیق محصول انتخابی نیست.", style = MaterialTheme.typography.bodySmall)
                    }
}

internal fun resolveNativeAtlasName(key: String?, read: (String) -> String): String? {
    if (key == null || key.length > 160) return null
    return runCatching { loadAtlasData(read).rows.singleOrNull { it.key == key }?.name?.takeIf { it.isNotBlank() } }.getOrNull()
}
internal fun nativeAtlasQuestion(name: String): String = ("پرسش درباره محصول اطلس: " + name.take(120) + "\nغلظت و شکل روی بسته واقعی: \nپرسش من: ")

/** Only explicitly pinned family references already present in the filtered APK.
 * The existing resolver verifies the source bytes; no private registry is loaded.
 */
internal fun readAtlasVisual(registry: JSONObject, key: String, read: (String) -> ByteArray): PublishedNativeVisual? {
    val direct = readPublishedNativeVisual(registry, key.substringBefore(':'), key.substringAfter(':'), read)
    if (direct != null) return direct
    if (key !in setOf("family:amoxicillin-kowsar", "family:amorax-dana-125")) return null
    val entries = registry.optJSONArray("entries") ?: return null
    // A direct record, even if unreadable, must not silently fall back.
    if ((0 until entries.length()).any { entries.optJSONObject(it)?.optString("productKey") == key }) return null
    val source = readPublishedNativeVisual(registry, "family", "faramox-bd-200", read) ?: return null
    return source.takeIf {
        it.productKey == "family:faramox-bd-200" && it.sha256 == "4a464c61453db34c1131a6cd1b8b31a546d348ae26013b6962c3e8947f5d77d9" && it.kind == "package_reference"
    }
}

internal val nativeAtlasShelves = listOf(
    "دارو و مکمل" to listOf("medicine", "supplement"),
    "تغذیه و رشد" to listOf("formula", "special_formula", "food", "special_nutrition", "appetite_growth", "feeding_device"),
    "پوست و بهداشت" to listOf("skin_care", "baby_cleanser", "diaper_care", "sun_care", "oral_care", "teething"),
    "تجهیزات مراقبتی" to listOf("care_device"),
    "سرفه و گوارش" to listOf("cough", "colic_support", "oral_rehydration"),
)
internal val nativeAtlasCategoryIcons = mapOf(
    "medicine" to "💊", "supplement" to "🧴", "formula" to "🍼", "special_formula" to "🍼",
    "food" to "🥣", "special_nutrition" to "🥣", "appetite_growth" to "📏", "feeding_device" to "🍼",
    "skin_care" to "🧴", "baby_cleanser" to "🫧", "diaper_care" to "🧴", "sun_care" to "☀️",
    "oral_care" to "🦷", "teething" to "🦷", "care_device" to "🩺", "cough" to "🥄",
    "colic_support" to "🥄", "oral_rehydration" to "💧",
)
