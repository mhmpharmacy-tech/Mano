package com.example.domain.util

enum class VerificationAuditStatus {
  FAMILY_VERIFIED,
  IRAN_LEAFLET_PENDING,
  CONFLICT_HOLD,
  PHOTO_QUARANTINE,
}

enum class VerificationAuditFilter(val labelFa: String) {
  ALL("همه موارد"),
  CONFLICT_HOLD("تعارض غلظت / نگهداری"),
  IRAN_LEAFLET_PENDING("در انتظار بروشور ایران"),
  PHOTO_QUARANTINE("قرنطینه تصویر"),
  FAMILY_VERIFIED("تاییدشده خانواده"),
}

data class VerificationRegisterMetrics(
  val familyMonographsCount: Int = 10,
  val pharmacistKbCount: Int = 30,
  val iranianDossiersCount: Int = 33,
  val provisionalStorageCount: Int = 30,
  val reconstitutionLeafletsPending: Int = 26,
  val reconstitutionTotalSkus: Int = 37,
  val quarantinedWatermarkPhotos: Int = 2,
  val blockedFormulaAssets: Int = 3,
)

data class MedicationVerificationAuditItem(
  val id: String,
  val titleFa: String,
  val status: VerificationAuditStatus,
  val statusBadgeFa: String,
  val scopeNoteFa: String,
  val evidenceRef: String,
  val requiredActionFa: String,
  val publishToFamilyAllowed: Boolean,
)

object MedicationVerificationAudit {
  val METRICS = VerificationRegisterMetrics()

  val ITEMS: List<MedicationVerificationAuditItem> =
    listOf(
      MedicationVerificationAuditItem(
        id = "audit_family_ten_monographs",
        titleFa = "۱۰ گروه دارویی راهنمای خانواده با تصویر آموزشی تأییدشده",
        status = VerificationAuditStatus.FAMILY_VERIFIED,
        statusBadgeFa = "تاییدشده · قفل ایمنی",
        scopeNoteFa =
          "تمامی ۱۰ مونوگراف خانواده دارای تصویر آموزشی هم‌سنجی‌شده (SHA-256) روی وب و اندروید هستند و ادعای هم‌ارزی کارتن برند خاص ندارند.",
        evidenceRef = "docs/review/MEDICATION_MODULE_VERIFICATION_REGISTER_2026-12-06.md",
        requiredActionFa = "حفظ برچسب «تصویر آموزشی کلاس دارویی» و کنترل دوز فقط از روی کارتن فیزیکی.",
        publishToFamilyAllowed = true,
      ),
      MedicationVerificationAuditItem(
        id = "audit_pharmacist_kb_boundary",
        titleFa = "مرز ۳۰ داروی فارماکوتراپی (REVIEW_ONLY) و ۳۳ پرونده بازار ایران",
        status = VerificationAuditStatus.FAMILY_VERIFIED,
        statusBadgeFa = "محدود به داروساز",
        scopeNoteFa =
          "دوزینگ وزنی، سقف دوز و پرونده‌های بازار ایران (iranLabelVerified: false) کاملاً از UI خانواده جدا بوده و فقط برای داروساز تأییدشده نمایش داده می‌شوند.",
        evidenceRef = "src/data/clinical-rules/pediatric-pharmacotherapy-kb.json",
        requiredActionFa = "حفظ قفل نقش سروری و عدم انتقال خودکار داده‌های REVIEW_ONLY به راهنمای خانواده.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_fefol_kids_iron_conflict",
        titleFa = "تعارض غلظت قطره آهن Fefol Kids (۷ در برابر ۱۴ میلی‌گرم)",
        status = VerificationAuditStatus.CONFLICT_HOLD,
        statusBadgeFa = "توقف دوزینگ · تعارض",
        scopeNoteFa =
          "روی جعبه تصویربرداری‌شده 7 mg/1 mL دیده می‌شود، اما مراجع ثانویه عدد 14 mg را بدون مخرج حجمی تأییدشده ثبت کرده‌اند (strength: null).",
        evidenceRef = "docs/review/RELEASE_HANDOFF_STATUS_2026-12-04.md (#6)",
        requiredActionFa = "بازبینی فیزیکی کارتن و بروشور رسمی ایران پیش از فعال‌سازی محاسبه‌گر عددی.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_asmavit_identity",
        titleFa = "تفکیک هویت شربت Asmavit (Vitabiotics) از داروهای آسم",
        status = VerificationAuditStatus.CONFLICT_HOLD,
        statusBadgeFa = "نیازمند ممیزی کارتن",
        scopeNoteFa =
          "در ورود بازاری در دسته سرفه آمده اما داروی آسم نیست؛ جدول ترکیبات خرده‌فروشی روی روی (Zinc) و مخرج حجمی تناقض دارد.",
        evidenceRef = "docs/review/RELEASE_HANDOFF_STATUS_2026-12-04.md (#6)",
        requiredActionFa = "تطبیق جدول ترکیبات هر ۵ میلی‌لیتر از روی برچسب فیزیکی فرآورده.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_al110_vs_nan_lf",
        titleFa = "تفکیک شیرخشک رژیمی AL 110 در برابر NAN Expertpro LF",
        status = VerificationAuditStatus.CONFLICT_HOLD,
        statusBadgeFa = "غیرقابل جایگزینی",
        scopeNoteFa =
          "ادغام یا جایگزینی این دو محصول مجاز نیست (mergeOrSubstitutionAuthorized: false)؛ شیرخشک بدون لاکتوز برای آلرژی پروتئین گاوی (CMPA) ایمن نیست.",
        evidenceRef = "docs/review/RELEASE_HANDOFF_STATUS_2026-12-04.md (#7)",
        requiredActionFa = "مقایسه کنار هم قوطی‌های وارداتی/تولیدی ایران پیش از هرگونه تغییر طبقه‌بندی.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_cef_coamox_storage",
        titleFa = "تعارض شرایط نگهداری سوسپانسیون Cefixime و Co-amoxiclav",
        status = VerificationAuditStatus.CONFLICT_HOLD,
        statusBadgeFa = "موقتی · بروشور الزامی",
        scopeNoteFa =
          "۳۰ رکورد نگهداری در وضعیت موقت و ۲۶ از ۳۷ فرآورده نیازمند رقیق‌سازی در انتظار تطبیق بروشور شرکت‌های ایرانی هستند.",
        evidenceRef = "docs/review/cefixime-storage-source-conflict-20261205.json",
        requiredActionFa = "ارجاع مداوم به تاریخ دورریزی و دمای نگهداری درج‌شده روی کارتن سازنده ایرانی.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_herbal_cough_leaflets",
        titleFa = "شربت‌های گیاهی سرفه کودکان (Peliom / Thymex / Tamavir)",
        status = VerificationAuditStatus.IRAN_LEAFLET_PENDING,
        statusBadgeFa = "REVIEW_ONLY · بروشور",
        scopeNoteFa =
          "حداقل سن مجاز و هشدارهای ترکیبی فرآورده‌های گیاهی بازار ایران نیازمند تطبیق با آخرین بروشور سازمان غذا و دارو است.",
        evidenceRef = "docs/review/MEDICATION_MODULE_VERIFICATION_REGISTER_2026-12-06.md",
        requiredActionFa = "عدم انتشار دوز سنی قطعی پیش از ثبت متن تأییدشده بروشور فارسی.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_acetaminophen_ibuprofen_cartons",
        titleFa = "تطبیق غلظت برندهای ایرانی استامینوفن، ایبوپروفن و ساشه ORS",
        status = VerificationAuditStatus.IRAN_LEAFLET_PENDING,
        statusBadgeFa = "تایید غلظت فیزیکی",
        scopeNoteFa =
          "تفکیک قطره ۱۰۰ mg/mL از شربت ۱۲۰ mg/5mL، ایبوپروفن ۱۰۰ از ۲۰۰ mg/5mL و ساشه ORS ۲۵۰ mL از ۱ لیتری باید مستقیماً از روی کارتن فیزیکی خوانده شود.",
        evidenceRef = "docs/review/MEDICATION_MODULE_VERIFICATION_REGISTER_2026-12-06.md",
        requiredActionFa = "تداوم الزام اسکن یا ورود دستی دقیق غلظت توسط والد هنگام ثبت مصرف.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_watermark_quarantine_iron",
        titleFa = "قرنطینه تصویر واترمارک‌دار FerroFort (BABYDAROO) و PediaBest (DARUTAMIN)",
        status = VerificationAuditStatus.PHOTO_QUARANTINE,
        statusBadgeFa = "قرنطینه تصویر فعال",
        scopeNoteFa =
          "هر دو تصویر به‌علت واترمارک فروشگاهی قرنطینه شده و جایگزین کارت تمیز فرم دارویی شده‌اند؛ تصویر SiderAL تمیز و فعال باقی مانده است.",
        evidenceRef = "src/data/catalog-review/central-asset-registry.json",
        requiredActionFa = "تهیه عکس تمیز رسمی تولیدکننده پیش از بازگردانی نمایش تصویر.",
        publishToFamilyAllowed = false,
      ),
      MedicationVerificationAuditItem(
        id = "audit_blocked_formula_assets",
        titleFa = "مسدودسازی نمایش تصاویر Bebelac 3 / Supramil 2 / BioGaia",
        status = VerificationAuditStatus.PHOTO_QUARANTINE,
        statusBadgeFa = "مسدود دائمی",
        scopeNoteFa =
          "به‌موجب پروتکل ممیزی بخش ۶، displayAllowed: false برای این ۳ قلم حفظ شده است.",
        evidenceRef = "src/data/catalog-review/central-asset-registry.json",
        requiredActionFa = "عدم نمایش در رابط کاربری والدین و حفظ کارت متنی غیرجایگزین.",
        publishToFamilyAllowed = false,
      ),
    )

  fun filter(filter: VerificationAuditFilter): List<MedicationVerificationAuditItem> =
    when (filter) {
      VerificationAuditFilter.ALL -> ITEMS
      VerificationAuditFilter.FAMILY_VERIFIED -> ITEMS.filter { it.status == VerificationAuditStatus.FAMILY_VERIFIED }
      VerificationAuditFilter.IRAN_LEAFLET_PENDING -> ITEMS.filter { it.status == VerificationAuditStatus.IRAN_LEAFLET_PENDING }
      VerificationAuditFilter.CONFLICT_HOLD -> ITEMS.filter { it.status == VerificationAuditStatus.CONFLICT_HOLD }
      VerificationAuditFilter.PHOTO_QUARANTINE -> ITEMS.filter { it.status == VerificationAuditStatus.PHOTO_QUARANTINE }
    }

  fun buildDigestFa(): String = buildString {
    appendLine("دفترچه ممیزی بانک دارویی و بروشورهای ایران — مانو کید (محدود به داروساز)")
    appendLine(
      "وضعیت کل: ${METRICS.familyMonographsCount} مونوگراف خانواده | ${METRICS.pharmacistKbCount} داروی REVIEW_ONLY | " +
        "${METRICS.iranianDossiersCount} پرونده ایران | ${METRICS.provisionalStorageCount} نگهداری موقت | " +
        "${METRICS.reconstitutionLeafletsPending}/${METRICS.reconstitutionTotalSkus} بروشور رقیق‌سازی در انتظار | " +
        "${METRICS.quarantinedWatermarkPhotos} تصویر قرنطینه + ${METRICS.blockedFormulaAssets} تصویر مسدود"
    )
    appendLine()
    ITEMS.forEachIndexed { idx, item ->
      appendLine("${idx + 1}. [${item.statusBadgeFa}] ${item.titleFa} — ${item.requiredActionFa} (${item.evidenceRef})")
    }
  }
}
