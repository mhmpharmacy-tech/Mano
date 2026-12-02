package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import org.json.JSONObject

internal data class IntakeProduct(val id: String, val nameFa: String)
internal data class IntakeCategory(val id: String, val titleFa: String, val products: List<IntakeProduct>)
internal data class IntakeSearchResult(val category: IntakeCategory, val product: IntakeProduct)

internal enum class IntakeFormulaSubFilter(val id: String, val labelFa: String) {
  ALL("all", "همه شیرخشک‌ها"),
  STAGE_1_0_6M("stage_1", "پایه ۱ (۰ تا ۶ ماه)"),
  STAGE_2_6_12M("stage_2", "پایه ۲ (۶ تا ۱۲ ماه)"),
  STAGE_3_12M_PLUS("stage_3", "پایه ۳ (بالای ۱ سال)"),
  SPECIALTY_REFLUX_COMFORT("reflux_comfort", "ضدرییفلاکس و کامفورت"),
  SPECIALTY_ALLERGY_LF_SOY("allergy_lf_soy", "کم‌آلرژی، بدون لاکتوز و سویا"),
}

internal data class IntakeFormulaClassification(
  val tags: Set<IntakeFormulaSubFilter>,
  val badgeFa: String,
)

internal fun classifyIntakeFormula(product: IntakeProduct): IntakeFormulaClassification {
  val id = product.id.lowercase()
  val tags = mutableSetOf<IntakeFormulaSubFilter>()
  val badges = mutableListOf<String>()

  when {
    id.endsWith("-1") -> {
      tags += IntakeFormulaSubFilter.STAGE_1_0_6M
      badges += "۰ تا ۶ ماه"
    }
    id.endsWith("-2") -> {
      tags += IntakeFormulaSubFilter.STAGE_2_6_12M
      badges += "۶ تا ۱۲ ماه"
    }
    id.endsWith("-3") -> {
      tags += IntakeFormulaSubFilter.STAGE_3_12M_PLUS
      badges += "بالای ۱ سال"
    }
  }

  if (id.contains("-ar") || id.contains("comfort")) {
    tags += IntakeFormulaSubFilter.SPECIALTY_REFLUX_COMFORT
    badges += if (id.contains("-ar")) "آنتی‌رفلاکس (تخصصی)" else "کولیک و هضم ملایم"
  }

  if (
    id.contains("pepti") ||
    id.contains("-ha-") ||
    id.contains("al110") ||
    id.contains("-lf") ||
    id.contains("soy")
  ) {
    tags += IntakeFormulaSubFilter.SPECIALTY_ALLERGY_LF_SOY
    badges += when {
      id.contains("pepti") || id.contains("-ha-") -> "پروتئین هیدرولیزشده / حساسیت"
      id.contains("al110") || id.contains("-lf") -> "بدون لاکتوز (تخصصی)"
      else -> "پایه سویا (تخصصی)"
    }
  }

  return IntakeFormulaClassification(
    tags = tags,
    badgeFa = badges.joinToString(" · ").ifBlank { "نیازمند بررسی تخصصی" },
  )
}

internal fun parseIntakeCatalog(source: String): List<IntakeCategory> {
  val root = JSONObject(source)
  require(root.getInt("schemaVersion") == 1 && root.getString("status") == "unverified_intake")
  val categories = root.getJSONArray("categories")
  return (0 until categories.length()).map { i ->
    val c = categories.getJSONObject(i)
    val products = c.getJSONArray("products")
    IntakeCategory(c.getString("id"), c.getString("titleFa"), (0 until products.length()).map { j ->
      val p = products.getJSONObject(j)
      require(p.keys().asSequence().toSet() == setOf("id", "nameFa"))
      IntakeProduct(p.getString("id"), p.getString("nameFa"))
    })
  }.also { list ->
    require(list.map { it.id to it.products.size } == listOf(
      "multivitamin" to 10, "iron" to 8, "zinc" to 8, "vitamin_ad" to 8, "probiotics" to 12,
      "omega3" to 5, "calcium_growth" to 7, "sleep" to 5, "baby_care" to 12, "infant_formula" to 22,
    ))
    require(list.flatMap { it.products }.map { it.id }.distinct().size == 97)
  }
}

internal fun filterIntakeProducts(
  products: List<IntakeProduct>,
  query: String,
  formulaFilter: IntakeFormulaSubFilter = IntakeFormulaSubFilter.ALL,
): List<IntakeProduct> {
  val normalized = PersianNormalizer.normalize(query)
  return products.filter { p ->
    val queryOk = PersianNormalizer.normalize(p.nameFa + " " + p.id).contains(normalized)
    if (!queryOk) return@filter false
    if (formulaFilter == IntakeFormulaSubFilter.ALL) return@filter true
    formulaFilter in classifyIntakeFormula(p).tags
  }
}

internal fun searchIntakeCatalog(categories: List<IntakeCategory>, categoryId: String, query: String): List<IntakeSearchResult> =
  categories.filter { categoryId == "all" || it.id == categoryId }.flatMap { category ->
    filterIntakeProducts(category.products, query).map { IntakeSearchResult(category, it) }
  }

internal fun formulaSubFilterFromAgeMonths(ageMonths: Int?): IntakeFormulaSubFilter? = when {
  ageMonths == null || ageMonths < 0 -> null
  ageMonths < 6 -> IntakeFormulaSubFilter.STAGE_1_0_6M
  ageMonths < 12 -> IntakeFormulaSubFilter.STAGE_2_6_12M
  else -> IntakeFormulaSubFilter.STAGE_3_12M_PLUS
}

private fun intakeDigits(value: Int): String =
  value.toString().map { if (it in '0'..'9') ('۰'.code + it.digitToInt()).toChar() else it }.joinToString("")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CatalogIntakeReviewCard(
  childAgeMonths: Int? = null,
  childAliasFa: String? = null,
) {
  if (!BuildConfig.CARE_REVIEW_BUILD) return
  val context = LocalContext.current
  val categories = remember(context) {
    runCatching {
      context.assets.open("pediatric-products.json").bufferedReader(Charsets.UTF_8).use { parseIntakeCatalog(it.readText()) }
    }.getOrNull()
  }
  var opened by rememberSaveable { mutableStateOf(false) }
  var categoryId by rememberSaveable { mutableStateOf("all") }
  var formulaFilterId by rememberSaveable { mutableStateOf(IntakeFormulaSubFilter.ALL.id) }
  val recommendedFormulaFilter = formulaSubFilterFromAgeMonths(childAgeMonths)
  var query by rememberSaveable { mutableStateOf("") }
  var visibleCount by rememberSaveable { mutableStateOf(20) }
  Surface(
    color = manoCardSurface(), shape = RoundedCornerShape(20.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = Modifier.fillMaxWidth().testTag("catalog_intake_review"),
  ) {
    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
      OutlinedButton(onClick = { opened = !opened }, modifier = Modifier.fillMaxWidth()) {
        Text("کاتالوگ محصولات کودک — بازبینی", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
      }
      if (opened) {
        val totalProducts = categories?.sumOf { it.products.size } ?: 97
        val totalCategories = categories?.size ?: 10
        Text(
          "${intakeDigits(totalProducts)} محصول در ${intakeDigits(totalCategories)} دسته مستقل",
          style = MaterialTheme.typography.labelLarge,
          fontWeight = FontWeight.Bold,
        )
        Text("فقط برای بازبینی؛ نام و هویت فرآورده، دوز، تصویر و ادعاها هنوز تأیید نشده‌اند. برای انتخاب یا تجویز استفاده نشود.",
          style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text("تصاویر دارای برچسب در حال بازبینی، صرفاً برای تطبیق بسته‌بندی هستند و تأیید نهایی ندارند.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (categories == null) {
          Text("کاتالوگ بازبینی در دسترس نیست.", style = MaterialTheme.typography.bodySmall)
        } else {
          val category = categories.firstOrNull { it.id == categoryId }
          val appliedFilter = if (category?.id == "infant_formula") IntakeFormulaSubFilter.entries.firstOrNull { it.id == formulaFilterId } ?: IntakeFormulaSubFilter.ALL else IntakeFormulaSubFilter.ALL
          val items = remember(categories, categoryId, query, appliedFilter) {
            searchIntakeCatalog(categories, categoryId, query).filter { appliedFilter == IntakeFormulaSubFilter.ALL || appliedFilter in classifyIntakeFormula(it.product).tags }
          }
          val total = category?.products?.size ?: 97
          Text("دسته‌بندی محصولات", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
          val categoryIcons = rememberCatalogCategoryIcons()
          FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            FilterChip(selected = categoryId == "all", onClick = { categoryId = "all"; formulaFilterId = IntakeFormulaSubFilter.ALL.id; visibleCount = 20 },
              label = { Text("همه دسته‌ها (۹۷)", style = MaterialTheme.typography.labelMedium) },
              modifier = Modifier.testTag("intake_category_all"))
            categories.forEach { cat ->
              FilterChip(
                selected = categoryId == cat.id,
                onClick = { categoryId = cat.id; formulaFilterId = IntakeFormulaSubFilter.ALL.id; visibleCount = 20 },
                label = { Text(cat.titleFa + " (" + intakeDigits(cat.products.size) + ")", style = MaterialTheme.typography.labelMedium) },
                leadingIcon = if (categoryIcons.containsKey(cat.id)) {
                  { CatalogCategoryIcon(categoryIcons.getValue(cat.id), Modifier.size(20.dp)) }
                } else null,
                modifier = Modifier.testTag("intake_category_" + cat.id),
              )
            }
          }
          if (category != null && category.id == "infant_formula") {
            Text(
              "فیلتر تجاری بر اساس رده سنی و نوع؛ نه توصیه انتخاب شیرخشک",
              style = MaterialTheme.typography.labelLarge,
              fontWeight = FontWeight.Bold,
              color = MaterialTheme.colorScheme.primary,
            )
            if (recommendedFormulaFilter != null) {
              val displayChild = childAliasFa?.takeIf { it.isNotBlank() } ?: "کودک"
              FilterChip(
                selected = appliedFilter == recommendedFormulaFilter,
                onClick = {
                  formulaFilterId =
                    if (appliedFilter == recommendedFormulaFilter) IntakeFormulaSubFilter.ALL.id
                    else recommendedFormulaFilter.id
                  visibleCount = 20
                },
                label = {
                  Text(
                    "فیلتر رده سنی $displayChild (${SupplementAgeContext.formatAgeLabelFa(childAgeMonths)})",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                  )
                },
                modifier = Modifier.testTag("intake_formula_match_child_btn"),
              )
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              IntakeFormulaSubFilter.entries.forEach { subFilter ->
                val count =
                  if (subFilter == IntakeFormulaSubFilter.ALL) category.products.size
                  else filterIntakeProducts(category.products, "", subFilter).size
                FilterChip(
                  selected = appliedFilter == subFilter,
                  onClick = { formulaFilterId = subFilter.id; visibleCount = 20 },
                  label = { Text("${subFilter.labelFa} (${intakeDigits(count)})", style = MaterialTheme.typography.labelSmall) },
                  modifier = Modifier.testTag("intake_formula_filter_${subFilter.id}"),
                )
              }
            }
          }
          OutlinedTextField(
            value = query, onValueChange = { query = it; visibleCount = 20 }, label = { Text("جستجو در " + (category?.titleFa ?: "همه محصولات"), style = MaterialTheme.typography.labelMedium) },
            singleLine = true, textStyle = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.fillMaxWidth().testTag("intake_search"),
          )
          if (query.isNotEmpty() || category != null) {
            OutlinedButton(onClick = { query = ""; categoryId = "all"; formulaFilterId = IntakeFormulaSubFilter.ALL.id; visibleCount = 20 },
              modifier = Modifier.testTag("intake_reset")) { Text("پاک کردن جستجو و فیلتر") }
          }
          Text(category?.titleFa ?: "همه محصولات", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
          Text(intakeDigits(items.size) + " از " + intakeDigits(total), style = MaterialTheme.typography.labelMedium)
          if (items.isEmpty()) {
            Text("محصولی با این جستجو یافت نشد.", style = MaterialTheme.typography.bodySmall)
          } else {
            items.take(visibleCount).forEachIndexed { index, result ->
              val product = result.product
              if (index > 0) HorizontalDivider(color = manoBorderColor())
              Row(
                modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp).testTag("intake_product_" + product.id),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
              ) {
                ApprovedPackagePhoto(result.category.id, product.id, product.nameFa)
                Column(modifier = Modifier.weight(1f)) {
                  Text(product.nameFa, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                  Text(result.category.titleFa, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
              }
            }
            if (visibleCount < items.size) {
              OutlinedButton(onClick = { visibleCount += 20 }, modifier = Modifier.fillMaxWidth().testTag("intake_more")) {
                Text("نمایش محصولات بیشتر (" + intakeDigits(visibleCount.coerceAtMost(items.size)) + " از " + intakeDigits(items.size) + ")")
              }
            }
          }
        }
      }
    }
  }
}
