package com.example.ui.screens

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal data class HiddenOverlapFinding(
  val id: String,
  val isDanger: Boolean,
  val titleFa: String,
  val detailFa: String,
  val actionFa: String,
)

private data class IngredientSignals(
  val acetaminophen: Boolean,
  val ibuprofen: Boolean,
  val antihistamine: Boolean,
  val vitaminD: Boolean,
  val vitaminA: Boolean,
  val iron: Boolean,
  val zinc: Boolean,
  val calcium: Boolean,
  val melatonin: Boolean,
)

private fun normSignalText(s: String): String = s
  .replace('ي', 'ی')
  .replace('ى', 'ی')
  .replace('ك', 'ک')
  .replace('\u200c', ' ')
  .replace(Regex("\\s+"), " ")
  .trim()
  .lowercase(java.util.Locale.ROOT)

private val RE_MULTI = Regex("""مولتی\s*ویتامین|multivitamin|sanostol|سانستول|wellkid|ول\s*کید|ویتوکید|میم\s|آسماویت|asmavit|کیندر\s*مولتی|baby\s*juice""")
private val RE_ACET = Regex("""استامینوفن|پاراستامول|تایلوفن|مینوفن|ولوتیل|نوافن|ساسفن|ستادین|تیدی\s*فلو|دکستا\s*کلد|فور\s*کلد|acetaminophen|paracetamol""")
private val RE_IBU = Regex("""ایبوپروفن|ادوی\s*کید|ایبوکیم|بروفن|ibuprofen""")
private val RE_ANTI = Regex("""ستیریزین|سیتیریزین|دسلوراتادین|لوراتادین|کتوتیفن|کلرفنیرآمین|دیفن\s*هیدرامین|هیدروکسی\s*زین|پرومتازین|کوفکس|ستادین\s*دی|دکستا\s*کلد|فور\s*کلد|cetirizine|loratadine|diphenhydramine|chlorpheniramine""")
private val RE_VITD = Regex("""ویتامین\s*d|ویتامین\s*د|a\s*\+\s*d|آ\s*\+\s*د|آ\s*و\s*د|کلسی|calcikid|calcisure|calcicare|calcipower|albone|vitamin_ad|d3|د۳|wellgut-d3""")
private val RE_VITA = Regex("""ویتامین\s*a|ویتامین\s*آ|a\s*\+\s*d|آ\s*\+\s*د|آ\s*و\s*د|vitamin_ad""")
private val RE_IRON = Regex("""آهن|فروس|ففول|سیدرال|فروکیدز|فروسیس|لیپی\s*فر|لیپوفروس|فلیپ|ویتاگلوبین|سان\s*اکتین|iron|ferro|fefol|sideral""")
private val RE_ZINC = Regex("""زینک|روی\b|zinc|سانستول\s*پلاس\s*زینک|کلسی\s*کید|calcikid|calcisure|calcicare|calcipower|albone|مولتی\s*ویتامین.*روی""")
private val RE_CALC = Regex("""کلسیم|کلسی|calcium|calcikid|calcisure|calcicare|calcipower|albone|استئوکیر|osteocare""")
private val RE_MELA = Regex("""ملاتونین|ملادوکس|ملاتونایت|خواب|sleep|melatonin""")

private fun extractSignals(p: JSONObject): IngredientSignals {
  val parts = buildList {
    add(p.optString("name"))
    add(p.optString("sourceCategory"))
    (p.optJSONObject("reportedIdentity")?.opt("active") as? String)?.let { add(it) }
    p.optJSONArray("ingredients")?.let { arr ->
      for (i in 0 until arr.length()) add(arr.optString(i))
    }
  }
  val bag = normSignalText(parts.joinToString(" | "))
  val isMulti = RE_MULTI.containsMatchIn(bag)
  return IngredientSignals(
    acetaminophen = RE_ACET.containsMatchIn(bag),
    ibuprofen = RE_IBU.containsMatchIn(bag),
    antihistamine = RE_ANTI.containsMatchIn(bag),
    vitaminD = isMulti || RE_VITD.containsMatchIn(bag),
    vitaminA = isMulti || RE_VITA.containsMatchIn(bag),
    iron = RE_IRON.containsMatchIn(bag),
    zinc = RE_ZINC.containsMatchIn(bag),
    calcium = RE_CALC.containsMatchIn(bag),
    melatonin = RE_MELA.containsMatchIn(bag),
  )
}

internal fun evaluateNativeCatalogHiddenOverlap(products: List<JSONObject>): List<HiddenOverlapFinding> {
  if (products.size < 2) return emptyList()
  val signals = products.map(::extractSignals)
  val findings = mutableListOf<HiddenOverlapFinding>()

  if (signals.count { it.acetaminophen } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "hidden_acetaminophen_duplication",
        isDanger = true,
        titleFa = "خطر بحرانی هم‌پوشانی استامینوفن (مسمومیت کبدی)",
        detailFa = "هر دو فرآورده انتخاب‌شده حاوی استامینوفن هستند (از جمله استامینوفن پنهان در شربت‌های ترکیبی سرماخوردگی).",
        actionFa = "هرگز هم‌زمان داده نشوند؛ مجموع دوز استامینوفن از همه منابع باید از سقف ۲۴ ساعته کمتر باشد.",
      ),
    )
  }

  if (signals.count { it.ibuprofen } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "duplicate_ibuprofen",
        isDanger = true,
        titleFa = "هشدار مصرف تکراری ایبوپروفن (NSAID)",
        detailFa = "هر دو فرآورده حاوی ایبوپروفن هستند و مصرف هم‌زمان خطر آسیب معده و کلیه کودک را افزایش می‌دهد.",
        actionFa = "فقط یک برند ایبوپروفن با فاصله حداقل ۶ تا ۸ ساعت استفاده شود.",
      ),
    )
  }

  if (signals.count { it.antihistamine } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "duplicate_antihistamine",
        isDanger = true,
        titleFa = "هشدار تجمیع آنتی‌هیستامین (خواب‌آلودگی شدید یا بی‌قراری)",
        detailFa = "هر دو فرآورده دارای جزء آنتی‌هیستامین هستند (مثل ستیریزین + شربت سرماخوردگی حاوی کلرفنیرآمین/دیفن‌هیدرامین).",
        actionFa = "بدون تجویز پزشک هم‌زمان مصرف نشوند.",
      ),
    )
  }

  if (signals.count { it.vitaminD } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "cumulative_vitamin_d",
        isDanger = false,
        titleFa = "هشدار تجمیع ویتامین D از دو فرآورده",
        detailFa = "هر دو فرآورده منبع ویتامین D (یا مولتی‌ویتامین/قطره A+D/شربت کلسیم حاوی D3) هستند.",
        actionFa = "مجموع واحد روزانه ویتامین D از همه مکمل‌ها و شیرخشک را بررسی کنید تا از سقف مجاز سنی (NIH UL) فراتر نرود.",
      ),
    )
  }

  if (signals.count { it.vitaminA } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "cumulative_vitamin_a",
        isDanger = false,
        titleFa = "هشدار تجمیع ویتامین A محلول در چربی",
        detailFa = "هر دو فرآورده حاوی ویتامین A هستند؛ ویتامین A در بدن ذخیره می‌شود و مصرف هم‌زمان قطره A+D و مولتی‌ویتامین خطر تجمع دارد.",
        actionFa = "قطره A+D و مولتی‌ویتامین حاوی ویتامین A را بدون هماهنگی پزشک هم‌زمان ندهید.",
      ),
    )
  }

  if (signals.count { it.iron } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "cumulative_iron",
        isDanger = true,
        titleFa = "هشدار تجمیع آهن المنتال",
        detailFa = "هر دو فرآورده حاوی آهن هستند؛ تجمیع آهن می‌تواند باعث مسمومیت گوارشی و سیستمیک در کودکان شود.",
        actionFa = "مجموع میلی‌گرم آهن المنتال روزانه را بررسی کرده و فقط یک مکمل آهن طبق نظر پزشک استفاده کنید.",
      ),
    )
  }

  if (signals.count { it.zinc } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "cumulative_zinc",
        isDanger = false,
        titleFa = "هشدار تجمیع زینک (روی)",
        detailFa = "هر دو فرآورده حاوی زینک هستند؛ مصرف مداوم بیش از سقف مجاز سنی می‌تواند باعث تهوع و اختلال جذب مس شود.",
        actionFa = "مجموع میلی‌گرم روی در ۲۴ ساعت را از جدول هر دو بسته جمع بزنید.",
      ),
    )
  }

  if (signals.any { it.iron } && signals.any { it.calcium }) {
    findings.add(
      HiddenOverlapFinding(
        id = "iron_calcium_absorption",
        isDanger = false,
        titleFa = "تداخل جذبی کلسیم و آهن",
        detailFa = "کلسیم جذب خوراکی آهن را در روده کاهش می‌دهد.",
        actionFa = "بین مصرف مکمل آهن و شربت کلسیم (یا لبنیات) دست‌کم ۲ ساعت فاصله بگذارید.",
      ),
    )
  }

  if (signals.count { it.melatonin } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "duplicate_sleep_aid",
        isDanger = true,
        titleFa = "هشدار مصرف هم‌زمان دو فرآورده خواب‌آور / ملاتونین",
        detailFa = "هر دو فرآورده از گروه خواب‌آور یا ملاتونین کودکان هستند و ریسک خواب‌آلودگی بیش‌ازحد دارند.",
        actionFa = "هم‌زمان مصرف نشوند و تنها زیر نظر پزشک اطفال بررسی شوند.",
      ),
    )
  }

  return findings
}

@androidx.compose.runtime.Composable
internal fun NativeCatalogHiddenOverlapPanel(products: List<JSONObject>) {
  val findings = androidx.compose.runtime.remember(products) { evaluateNativeCatalogHiddenOverlap(products) }
  if (findings.isEmpty()) return

  androidx.compose.material3.Surface(
    color = androidx.compose.material3.MaterialTheme.colorScheme.errorContainer,
    shape = androidx.compose.foundation.shape.RoundedCornerShape(12.dp),
    modifier = androidx.compose.ui.Modifier
      .fillMaxWidth()
      .padding(vertical = 6.dp)
      .testTag("catalog_hidden_overlap_audit"),
  ) {
    androidx.compose.foundation.layout.Column(
      modifier = androidx.compose.ui.Modifier.padding(12.dp),
      verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp),
    ) {
      androidx.compose.material3.Text(
        "هشدار هوشمند تجمیع و هم‌پوشانی پنهان (${com.example.domain.util.PersianNormalizer.toPersianDigits(findings.size.toString())} مورد)",
        fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
        color = androidx.compose.material3.MaterialTheme.colorScheme.onErrorContainer,
      )
      findings.forEach { finding ->
        androidx.compose.material3.Surface(
          color = if (finding.isDanger) {
            androidx.compose.material3.MaterialTheme.colorScheme.surface
          } else {
            androidx.compose.material3.MaterialTheme.colorScheme.secondaryContainer
          },
          shape = androidx.compose.foundation.shape.RoundedCornerShape(8.dp),
          modifier = androidx.compose.ui.Modifier.fillMaxWidth(),
        ) {
          androidx.compose.foundation.layout.Column(
            modifier = androidx.compose.ui.Modifier.padding(10.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(2.dp),
          ) {
            androidx.compose.material3.Text(
              finding.titleFa,
              fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
              style = androidx.compose.material3.MaterialTheme.typography.labelLarge,
              color = if (finding.isDanger) {
                androidx.compose.material3.MaterialTheme.colorScheme.error
              } else {
                androidx.compose.material3.MaterialTheme.colorScheme.onSecondaryContainer
              },
            )
            androidx.compose.material3.Text(
              finding.detailFa,
              style = androidx.compose.material3.MaterialTheme.typography.bodySmall,
            )
            androidx.compose.material3.Text(
              finding.actionFa,
              fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold,
              style = androidx.compose.material3.MaterialTheme.typography.bodySmall,
            )
          }
        }
      }
    }
  }
}

