package com.example

import com.example.domain.util.HygieneTopicFilter
import com.example.ui.components.PediatricSupplementCatalog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PediatricHygieneCatalogDedupTest {

  @Test
  fun skinComparatorDoesNotBorrowClaimsFromOtherPacks() {
    val all = PediatricSupplementCatalog.allCompareCategories().flatMap { it.variants }
    val hydro = all.single { it.id == "hyg_hydroderm_diaper" }
    val matilda = all.single { it.id == "hyg_matilda_atopic_cleansing" }
    assertEquals("حداقل سن روی بستهٔ فعلی تأیید نشده است", hydro.ageRangeFa)
    assertFalse(hydro.highlightsFa.any { it.contains("فاقد لانولین") })
    assertFalse(hydro.ingredients.any { it.nameFa.contains("Bioecolia") })
    assertEquals("حداقل سن روی بستهٔ فعلی تأیید نشده است", matilda.ageRangeFa)
    assertTrue(matilda.dosageFormFa.contains("آبکشی‌شدنی"))
    assertFalse(matilda.howToUseFa.contains("ظرف ۳ دقیقه"))
  }

  @Test
  fun nasalSalineDoesNotAssignGenericAdviceToAnyNamedPack() {
    assertEquals("سالین بینی", PediatricSupplementCatalog.allCompareCategories().single { it.id == "cmp_saline" }.labelFa)
    val variants = PediatricSupplementCatalog.allCompareCategories().flatMap { it.variants }
    val nasal = listOf("hyg_saline_drops", "hyg_saline_spray").map { id ->
      variants.single { it.id == id }
    }
    nasal.forEach { variant ->
      assertEquals("به دستور همان فرآورده بستگی دارد", variant.ageRangeFa)
      assertTrue(variant.howToUseFa.orEmpty().contains("دستور مصرف همان بسته"))
      val displayed = listOf(variant.nameFa, variant.brandMakerFa, variant.searchAliases.orEmpty()).joinToString()
      listOf("رینوسالتین", "نوزالین", "سپتومار", "سینادارو", "۰٫۹٪").forEach { name ->
        assertFalse(displayed.contains(name))
      }
    }
  }

  @Test
  fun babyland378SeparatesPositioningFromFirstToothBrushing() {
    val variants = PediatricSupplementCatalog.allCompareCategories().flatMap { it.variants }
    val infant = variants.single { it.id == "hyg_babyland_brush_0_2" }
    assertEquals("۰ تا ۲ سال (ردهٔ مسواک)", infant.ageRangeFa)
    assertTrue(infant.howToUseFa.orEmpty().contains("با رویش اولین دندان شیری، نه در یک سن ثابت"))
    assertEquals("۳ تا ۵ سال", variants.single { it.id == "hyg_babyland_brush_2_5" }.ageRangeFa)
  }

  @Test
  fun allCatalogVariantsAcrossCompareCategoriesHaveZeroDuplicates() {
    val compareCategories = PediatricSupplementCatalog.allCompareCategories()
    val categoryIds = compareCategories.map { it.id }
    assertEquals("Duplicate compare category IDs", categoryIds.size, categoryIds.toSet().size)

    val allVariants = compareCategories.flatMap { it.variants }
    val variantIds = allVariants.map { it.id }
    assertEquals("Duplicate variant IDs detected", variantIds.size, variantIds.toSet().size)

    val variantNames = allVariants.map { it.nameFa.trim() }
    assertEquals("Duplicate Persian product names detected", variantNames.size, variantNames.toSet().size)

    val hygieneVariants = compareCategories.filter { it.isHygiene }.flatMap { it.variants }
    hygieneVariants.forEach { variant ->
      val combined = "${variant.id} ${variant.nameFa} ${variant.searchAliases}"
      assertFalse(
        "Held antipyretic ParaKid must not appear in hygiene catalog: ${variant.id}",
        combined.contains("parakid", ignoreCase = true) || combined.contains("پاراکید"),
      )
    }

    // Existing core hygiene SKUs remain singular (not duplicated)
    assertEquals(1, hygieneVariants.count { it.id == "hyg_firooz_shampoo" })
    assertEquals(1, hygieneVariants.count { it.id == "hyg_irox_diaper" })
    assertEquals(1, hygieneVariants.count { it.id == "hyg_firooz_bottle_wash" })
    assertEquals(1, hygieneVariants.count { it.id == "hyg_firooz_toothpaste" })
  }

  @Test
  fun newIranianHygieneGuidesAliasesAnd19SkusResolveCleanly() {
    val newGuideAndAliasIds =
      listOf(
        "hyg_sun_eczema_scalp",
        "rec_sun_eczema_scalp",
        "hyg_anti_lice",
        "rec_anti_lice",
        "hyg_feeding_baby_gear",
        "rec_feeding_baby_gear",
      )

    newGuideAndAliasIds.forEach { id ->
      val guide = PediatricSupplementCatalog.forGuideId(id)
      assertNotNull("Expected catalog resolution for $id", guide)
      assertTrue("Expected at least 2 variants for $id", guide!!.variants.size >= 2)
    }

    // Every HygieneTopicFilter (except ALL) resolves to a populated catalog
    HygieneTopicFilter.entries
      .filter { it != HygieneTopicFilter.ALL }
      .forEach { filter ->
        val guide = PediatricSupplementCatalog.forGuideId(filter.id)
        assertNotNull("HygieneTopicFilter ${filter.id} has no catalog", guide)
        assertTrue(guide!!.variants.isNotEmpty())
      }

    val allVariantIds =
      PediatricSupplementCatalog.allCompareCategories()
        .flatMap { it.variants }
        .map { it.id }
        .toSet()

    val requiredNewSkus =
      listOf(
        "hyg_babyfirst_sunscreen",
        "hyg_irox_atopix",
        "hyg_irox_antidandruff",
        "hyg_prime_ls_antilice",
        "hyg_sivand_antilice",
        "hyg_babyland_brush_0_2",
        "hyg_babyland_brush_2_5",
        "hyg_doctors_brush_protector",
        "hyg_babyland_anticolic_bottle",
        "hyg_babyland_pacifier",
        "hyg_babyland_nipple_toy_care",
        "hyg_instaheal_soducram",
        "hyg_sivand_cz_cream",
        "hyg_irox_vaseline_zinc",
        "hyg_sivand_syndet",
        "hyg_irox_sweet_sleep",
        "hyg_olivex_baby_shampoo",
        "hyg_firooz_lotion_oil",
        "hyg_firooz_detangler",
      )

    requiredNewSkus.forEach { sku ->
      assertTrue("Missing expected Iranian SKU on Android: $sku", sku in allVariantIds)
    }
  }

  @Test
  fun clinicalSafetyGuardrailsArePreservedOnAndroidHygieneEntries() {
    val prime =
      PediatricSupplementCatalog.forGuideId("hyg_anti_lice")!!
        .variants
        .first { it.id == "hyg_prime_ls_antilice" }
    assertTrue(prime.storageOrSafetyNoteFa.contains("قابل اشتعال"))
    assertTrue(prime.timingFa.contains("۷ تا ۱۰"))

    val sunscreen =
      PediatricSupplementCatalog.forGuideId("hyg_sun_eczema_scalp")!!
        .variants
        .first { it.id == "hyg_babyfirst_sunscreen" }
    assertTrue(sunscreen.storageOrSafetyNoteFa.contains("زیر ۶ ماه"))

    val feedingVariants = PediatricSupplementCatalog.forGuideId("hyg_feeding_baby_gear")!!.variants
    val pacifier = feedingVariants.first { it.id == "hyg_babyland_pacifier" }
    assertTrue(pacifier.storageOrSafetyNoteFa.contains("عسل"))
    val careKit = feedingVariants.first { it.id == "hyg_babyland_nipple_toy_care" }
    assertTrue(careKit.storageOrSafetyNoteFa.contains("مجرای داخلی گوش"))
  }
  @Test
  fun conflictingHygienePackshotsAreHeldUntilExactIdentityVerification() {
    val variants = PediatricSupplementCatalog.allCompareCategories().flatMap { it.variants }
    listOf("hyg_sivand_cz_cream", "hyg_irox_vaseline_zinc", "hyg_sivand_syndet").forEach { id ->
      val variant = variants.first { it.id == id }
      assertEquals("Unverified image for $id", 0, variant.photoResId)
    }
  }
  @Test
  fun babylandCode379HasExactAgeRange() {
    val variant = PediatricSupplementCatalog.allCompareCategories().flatMap { it.variants }.first { it.id == "hyg_babyland_brush_2_5" }
    assertEquals("۳ تا ۵ سال", variant.ageRangeFa)
    assertTrue(variant.brandMakerFa.contains("کد ۳۷۹"))
    assertTrue(!variant.nameFa.contains("+۶"))
  }
  @Test
  fun v8HygieneUnitsAreSeparateAndOnlyReviewedAtopixPhotoIsAvailable() {
    val variants=PediatricSupplementCatalog.allCompareCategories().flatMap { it.variants }
    listOf("hyg_sivand_cz_cream", "hyg_sivand_syndet", "hyg_irox_vaseline_zinc", "hyg_irox_atopix", "hyg_firooz_plain_oil_200", "hyg_babyland_bottle_cleanser_500", "hyg_babyland_toy_cleanser_500", "hyg_firooz_lotion_oil", "hyg_babyland_nipple_toy_care").forEach { id ->
      val matches=variants.filter { it.id==id }
      assertEquals(id,1,matches.size)
      val expected = if (id == "hyg_irox_atopix") R.drawable.img_hyg_irox_atopix_archive else 0
      assertEquals(id, expected, matches.single().photoResId)
    }
    listOf("hyg_firooz_plain_oil_200", "hyg_babyland_bottle_cleanser_500", "hyg_babyland_toy_cleanser_500").forEach { id ->
      assertTrue(variants.first { it.id==id }.ingredients.isEmpty())
    }
  }
}
