package com.example.ui.components

import androidx.annotation.DrawableRes
import com.example.R

internal enum class DosageFormKind(
  @DrawableRes val drawableRes: Int,
  val labelFa: String,
) {
  SYRUP_BOTTLE(R.drawable.img_form_syrup_bottle, "شربت یا سوسپانسیون خوراکی"),
  ORAL_DROPS(R.drawable.img_form_oral_drops, "قطره یا اسپری کودک"),
  SACHET_POWDER(R.drawable.img_form_sachet_powder, "ساشه، پودر یا فرم جویدنی"),
  FORMULA_TIN(R.drawable.img_form_formula_tin, "شیرخشک یا غذای کمکی"),
  SKIN_TUBE(R.drawable.img_form_skin_tube, "کرم، پماد یا فرآورده موضعی");

  val captionFa: String get() = "تصویرسازی شکل دارویی · عکس واقعی بسته نیست"
}

private val FORMULA_REGEX = Regex(
  """شیر\s*خشک|سرلاک|فرنی|حریره|پوره|غذا|formula|cereal|\bnan\b|aptamil|bebelac|biomil|similac|infatrini|alfamino|neocate|pediasure""",
  RegexOption.IGNORE_CASE,
)
private val SKIN_REGEX = Regex(
  """کرم|پماد|ژل\b|لوسیون|شامپو|بالم|مرطوب|ضد\s*آفتاب|سوختگی|موضعی|cream|ointment|balm|lotion|gel|shampoo|vaseline|rub""",
  RegexOption.IGNORE_CASE,
)
private val SACHET_REGEX = Regex(
  """ساشه|پودر|گرانول|قرص|کپسول|پاستیل|جویدنی|ژله|sachet|powder|granule|capsule|tablet|chewable|gumm|\bors\b""",
  RegexOption.IGNORE_CASE,
)
private val DROPS_REGEX = Regex(
  """قطره|دراپ|چکان|اسپری|نبول|استنشاق|چشمی|گوشی|بینی|drop|gocce|spray|nasal|otic|ophthalmic|\bmdi\b|\bneb\b""",
  RegexOption.IGNORE_CASE,
)

internal fun resolveDosageFormKind(
  category: String,
  name: String,
  form: String? = null,
): DosageFormKind {
  val cat = category.lowercase()
  val text = "${name.lowercase()} ${(form ?: "").lowercase()}"

  return when {
    cat in setOf("infant_formula", "formula", "special_formula", "special_nutrition", "baby_food") ||
      FORMULA_REGEX.containsMatchIn(text) -> DosageFormKind.FORMULA_TIN

    cat in setOf("skin_care", "baby_care") ||
      SKIN_REGEX.containsMatchIn(text) -> DosageFormKind.SKIN_TUBE

    SACHET_REGEX.containsMatchIn(text) -> DosageFormKind.SACHET_POWDER

    cat == "vitamin_ad" || DROPS_REGEX.containsMatchIn(text) -> DosageFormKind.ORAL_DROPS

    else -> DosageFormKind.SYRUP_BOTTLE
  }
}
