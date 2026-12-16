package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.components.PublishedNativePackagePhoto
import com.example.ui.components.readPublishedNativeVisual
import com.example.ui.components.PublishedNativeVisual
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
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

private val categoryLabels = linkedMapOf(
    "" to "همه محصولات", "medicine" to "داروها", "supplement" to "مکمل‌ها",
    "formula" to "شیر خشک معمولی", "special_formula" to "شیر خشک تخصصی",
    "food" to "غذای کمکی", "cough" to "سرفه", "skin_care" to "پوست",
    "appetite_growth" to "رشد و اشتها", "baby_cleanser" to "شوینده کودک",
    "teething" to "دندان درآوردن", "diaper_care" to "مراقبت پوشک",
    "sun_care" to "ضدآفتاب", "oral_care" to "دهان و دندان",
    "colic_support" to "کولیک", "special_nutrition" to "تغذیه تخصصی"
)
private data class AtlasRow(val key: String, val name: String, val category: String, val active: String, val form: String, val strength: String, val pack: String, val manufacturer: String) {
    val searchText: String get() = listOf(name, key.replace(Regex("[:_0-9-]"), " "), active, form, strength, pack, manufacturer).joinToString(" ")
}
private data class AtlasData(val registry: JSONObject, val rows: List<AtlasRow>)

private fun loadAtlasData(read: (String) -> String): AtlasData {
    val registry = JSONObject(read("published-package-visuals/registry.json"))
    require(registry.optInt("schemaVersion") == 1 && registry.optString("publicationScope") == "package_visual_only")
    val products = JSONObject(read("unified-product-review.json")).getJSONArray("items")
    val byKey = (0 until products.length()).mapNotNull { products.optJSONObject(it) }.associateBy { it.optString("key") }
    val exclusions = JSONObject(read("owner-catalog-scope-v71.json")).getJSONArray("excludedKeys")
    val excluded = (0 until exclusions.length()).map { exclusions.getString(it) }.toSet()
    val entries = registry.getJSONArray("entries")
    val rows = (0 until entries.length()).mapNotNull { entries.optJSONObject(it) }.mapNotNull { entry ->
        val key = entry.optString("productKey")
        if (key in excluded || !(key.startsWith("base:") || key.startsWith("family:"))) return@mapNotNull null
        if (entry.opt("clinicalApprovalGranted") != false) return@mapNotNull null
        val identity = byKey[key]?.optJSONObject("reportedIdentity")
        fun field(name: String): String = if (identity == null || identity.isNull(name)) "" else identity.optString(name)
        AtlasRow(key, entry.optString("name"), entry.optString("category"), field("active"), field("form"), field("strength"), field("pack"), field("manufacturer"))
    }.distinctBy { it.key }
    return AtlasData(registry, rows)
}

@Composable
fun ProductAtlasNativeScreen(onBack: () -> Unit, onAskPharmacist: () -> Unit, onCareCards: () -> Unit) {
    val assets = LocalContext.current.assets
    val data by produceState<AtlasData?>(null, assets) {
        value = withContext(Dispatchers.IO) {
            runCatching { loadAtlasData { path -> assets.open(path).bufferedReader().use { it.readText() } } }.getOrNull()
        }
    }
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("") }
    var expanded by remember { mutableStateOf(false) }
    val results = remember(data, query, category) {
        data?.rows.orEmpty().filter { (category.isEmpty() || it.category == category) && matchesAtlasSearch(it.searchText, query) }
    }
    LazyColumn(
        modifier = Modifier.fillMaxSize().testTag("native_product_atlas"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            OutlinedButton(onClick = onBack) { Text("بازگشت") }
            Text("MANO ATLAS", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
            Text("اطلس شناسایی محصولات", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Text("تصویر برای شناخت بسته است؛ مبنای انتخاب، جایگزینی یا تعیین دوز نیست.", style = MaterialTheme.typography.bodySmall)
            Text("فقط تصاویر عمومی مجاز در بسته Android نمایش داده می‌شوند؛ نبود عکس به معنی نبود محصول نیست.", style = MaterialTheme.typography.bodySmall)
            OutlinedTextField(
                value = query, onValueChange = { query = it.take(100) },
                label = { Text("نام، برند یا غلظت") }, singleLine = true,
                modifier = Modifier.fillMaxWidth().testTag("native_atlas_search")
            )
            Box {
                OutlinedButton(onClick = { expanded = true }) { Text(categoryLabels[category] ?: category) }
                DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                    categoryLabels.forEach { (key, label) ->
                        DropdownMenuItem(text = { Text(label) }, onClick = { category = key; expanded = false })
                    }
                }
            }
            TextButton(onClick = { query = ""; category = "" }) { Text("پاک کردن فیلتر") }
            Text(if (data == null) "فهرست عمومی هنوز در دسترس نیست." else "${results.size} مرجع تصویری")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onCareCards, modifier = Modifier.weight(1f)) { Text("کارت مراقبت") }
                OutlinedButton(onClick = onAskPharmacist, modifier = Modifier.weight(1f)) { Text("پرسش از داروساز") }
            }
        }
        items(results, key = { it.key }) { row ->
            val registry = data?.registry
            val visual by produceState<PublishedNativeVisual?>(null, row.key, registry) {
                value = withContext(Dispatchers.IO) {
                    registry?.let { readPublishedNativeVisual(it, row.key.substringBefore(':'), row.key.substringAfter(':')) { path -> assets.open(path).use { input -> input.readBytes() } } }
                }
            }
            OutlinedCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(row.name, fontWeight = FontWeight.Bold)
                    Text(categoryLabels[row.category] ?: row.category, style = MaterialTheme.typography.labelSmall)
                    val photo = visual
                    if (photo == null) Text("تصویر در دسترس نیست", style = MaterialTheme.typography.bodySmall)
                    else if (!PublishedNativePackagePhoto(photo)) Text("تصویر در دسترس نیست", style = MaterialTheme.typography.bodySmall)
                    if (row.strength.isNotBlank()) {
                        Text("غلظت ثبت‌شده (تأیید برچسب نیست)", style = MaterialTheme.typography.labelSmall)
                        Text(row.strength, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    }
                    listOf("ترکیب" to row.active, "شکل" to row.form, "حجم" to row.pack, "شرکت" to row.manufacturer).forEach { (label, value) ->
                        if (value.isNotBlank()) Text("$label: $value", style = MaterialTheme.typography.bodySmall)
                    }
                    Text("نام و غلظت روی بسته واقعی را مستقل بررسی کنید.", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}
