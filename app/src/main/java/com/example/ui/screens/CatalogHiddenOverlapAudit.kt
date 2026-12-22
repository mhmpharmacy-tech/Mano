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
  val distinct = products.filter { it.optString("key").isNotBlank() }.distinctBy { it.optString("key") }
  if (distinct.size < 2) return emptyList()
  val signals = distinct.map(::extractSignals)
  val findings = mutableListOf<HiddenOverlapFinding>()

  if (signals.count { it.acetaminophen } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "hidden_acetaminophen_duplication",
        isDanger = true,
        titleFa = "خطر بحرانی هم‌پوشانی استامینوفن (مسمومیت کبدی)",
        detailFa = "نام یا ترکیبات گزارش‌شده نشان‌دهنده احتمال وجود استامینوفن در هر دو فرآورده است؛ برچسب هر دو بسته بررسی شود.",
        actionFa = "پیش از مصرف هم‌زمان، داروساز ماده مؤثره و مجموع دریافت را بررسی کند. در احتمال مصرف بیش‌ازحد، حتی بدون علامت، ارزیابی فوری پزشکی لازم است.",
      ),
    )
  }

  if (signals.count { it.ibuprofen } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "duplicate_ibuprofen",
        isDanger = true,
        titleFa = "هشدار مصرف تکراری ایبوپروفن (NSAID)",
        detailFa = "احتمال تکرار ایبوپروفن وجود دارد؛ مصرف تکراری می‌تواند خطر آسیب گوارشی و کلیوی را افزایش دهد.",
        actionFa = "تا بررسی برچسب و دستور پزشک یا داروساز، فرآورده‌ها هم‌زمان داده نشوند؛ این هشدار تعیین فاصله یا دوز نیست.",
      ),
    )
  }

  if (signals.count { it.antihistamine } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "duplicate_antihistamine",
        isDanger = true,
        titleFa = "هشدار تجمیع آنتی‌هیستامین (خواب‌آلودگی شدید یا بی‌قراری)",
        detailFa = "احتمال وجود آنتی‌هیستامین در هر دو فرآورده از نام یا ترکیبات گزارش‌شده مطرح است؛ ترکیبات واقعی بررسی شوند.",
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
        detailFa = "احتمال هم‌پوشانی ویتامین D وجود دارد؛ همه مولتی‌ویتامین‌ها و فرآورده‌های کلسیم الزاماً حاوی D3 نیستند.",
        actionFa = "داروساز ترکیب، واحد، سن و مجموع دریافت از منابع مختلف را بررسی کند؛ مقدار نامعلوم را صفر فرض نکنید.",
      ),
    )
  }

  if (signals.count { it.vitaminA } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "cumulative_vitamin_a",
        isDanger = false,
        titleFa = "هشدار تجمیع ویتامین A محلول در چربی",
        detailFa = "احتمال هم‌پوشانی ویتامین A وجود دارد؛ وجود و شکل شیمیایی آن در هر بسته باید بررسی شود.",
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
        detailFa = "احتمال هم‌پوشانی آهن مطرح است؛ وجود آهن و مقدار المنتال آن در هر بسته باید بررسی شود. مصرف بیش‌ازحد آهن می‌تواند مسمومیت جدی ایجاد کند.",
        actionFa = "پیش از مصرف هم‌زمان، داروساز مقدار آهن المنتال و دستور درمان را بررسی کند؛ در احتمال مسمومیت، ارزیابی فوری پزشکی لازم است.",
      ),
    )
  }

  if (signals.count { it.zinc } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "cumulative_zinc",
        isDanger = false,
        titleFa = "هشدار تجمیع زینک (روی)",
        detailFa = "احتمال هم‌پوشانی زینک مطرح است؛ وجود و مقدار المنتال آن روی هر دو بسته بررسی شود.",
        actionFa = "داروساز مجموع دریافت و واحدهای هم‌ارز را بررسی کند؛ این هشدار محاسبه مقدار مصرف نیست.",
      ),
    )
  }

  if (signals.indices.any { i -> signals[i].iron && signals.indices.any { j -> i != j && signals[j].calcium } }) {
    findings.add(
      HiddenOverlapFinding(
        id = "iron_calcium_absorption",
        isDanger = false,
        titleFa = "تداخل جذبی کلسیم و آهن",
        detailFa = "در صورت تأیید وجود آهن و کلسیم در دو فرآورده مستقل، احتمال تداخل جذب نیازمند بررسی است.",
        actionFa = "فاصله مصرف براساس فرآورده، شکل آهن و دستور پزشک یا داروساز تعیین شود؛ فاصله ثابت از نام تجاری استنباط نشود.",
      ),
    )
  }

  if (signals.count { it.melatonin } >= 2) {
    findings.add(
      HiddenOverlapFinding(
        id = "duplicate_sleep_aid",
        isDanger = true,
        titleFa = "هشدار مصرف هم‌زمان دو فرآورده خواب‌آور / ملاتونین",
        detailFa = "نام یا ترکیبات گزارش‌شده احتمال هم‌پوشانی فرآورده‌های خواب‌آور را مطرح می‌کند؛ وجود ملاتونین یا ترکیب گیاهی در هر بسته تأیید نشده است.",
        actionFa = "هم‌زمان مصرف نشوند و تنها زیر نظر پزشک اطفال بررسی شوند.",
      ),
    )
  }

  return findings
}

@androidx.compose.runtime.Composable
internal fun NativeCatalogHiddenOverlapPanel(products: List<JSONObject>) {
  val findings = androidx.compose.runtime.remember(products) { evaluateNativeCatalogHiddenOverlap(products) }
  if (products.map { it.optString("key") }.filter { it.isNotBlank() }.distinct().size < 2) return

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
      androidx.compose.material3.Text("این غربالگری احتمالی بر پایه نام و داده‌های گزارش‌شده است؛ نبود هشدار به معنی بی‌خطر بودن مصرف هم‌زمان نیست. ترکیب واقعی هر بسته و نظر داروساز لازم است.", style = androidx.compose.material3.MaterialTheme.typography.bodySmall)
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

