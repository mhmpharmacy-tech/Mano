package com.example.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ShowChart
import androidx.compose.material.icons.rounded.Bedtime
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.MonitorWeight
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardType
import com.example.domain.model.GrowthMeasurement
import com.example.domain.util.ClinicalNumberInput
import com.example.domain.util.GrowthMetric
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.ui.util.ManoDoctorPdfExporter
import com.example.R
import com.example.data.ManoSourcesAndClinicalSeed
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.DeviceGuide
import com.example.domain.model.MascotPose
import com.example.domain.model.MilestoneItem
import com.example.domain.model.ReviewStatus
import com.example.ui.components.AgeSelectorRow
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ClinicalBulletList
import com.example.ui.components.ClinicalNote
import com.example.ui.components.InteractiveOralSyringeLabCard
import com.example.ui.components.MedicationUseAcademySection
import com.example.ui.components.InteractiveThermometerLabCard
import com.example.ui.components.LtrText
import com.example.ui.components.ManoBannerFrame
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCircularProgressSize
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoFramedIllustration
import com.example.ui.components.ManoHealthRingTone
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoHealthStatusRingCard
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoPoseAvatar
import com.example.ui.components.PharmacistCtaCard
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SourceBadge
import com.example.ui.components.WhoGrowthChartCard
import com.example.ui.components.NativeWhoGrowthChartCard
import com.example.ui.theme.AquaSurface
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.DarkSky
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoTintedSurface

@Composable
fun GrowthScreen(
  selectedAgeBand: AgeBand?,
  milestones: List<MilestoneItem>,
  checkedMilestoneIds: Set<String>,
  onSelectAgeBand: (AgeBand?) -> Unit,
  onToggleMilestone: (String) -> Unit,
  onOpenGrowthArticle: () -> Unit,
  onOpen3DWeighingGuide: () -> Unit = {},
  childProfile: ChildProfileDemo? = null,
  savedHeightCm: String = "",
  savedNutritionPlansCount: Int = 0,
  onOpenNutritionAdvisor: () -> Unit = {},
  openHistory: Boolean = false,
  history: List<GrowthMeasurement> = emptyList(),
  onSaveMeasurement: suspend (Double?, Double?, Double?, Double?, String?) -> Unit,
  onDeleteMeasurement: (String) -> Unit = {},
  vaccineProgressSummaryFa: String = "",
  onOpenVaccinesSchedule: () -> Unit = {},
  onOpenSafeSleepArticle: () -> Unit = {},
  onShowFeedback: (String) -> Unit = {},
) {
  val context = LocalContext.current
  var showHistory by rememberSaveable { mutableStateOf(openHistory) }
  var weight by rememberSaveable { mutableStateOf("") }
  var height by rememberSaveable { mutableStateOf("") }
  var headCirc by rememberSaveable { mutableStateOf("") }
  var saving by remember { mutableStateOf(false) }
  var saveMessage by rememberSaveable { mutableStateOf<String?>(null) }
  var exportMessage by rememberSaveable { mutableStateOf<String?>(null) }
  val scope = rememberCoroutineScope()
  val kg = ClinicalNumberInput.decimal(weight)
  val cm = ClinicalNumberInput.decimal(height)
  val hcCm = ClinicalNumberInput.decimal(headCirc)
  val invalidWeight = weight.isNotBlank() && (kg == null || kg <= 0)
  val invalidHeight = height.isNotBlank() && (cm == null || cm <= 0)
  val invalidHeadCirc = headCirc.isNotBlank() && (hcCm == null || hcCm !in 28.0..56.0)
  val newestFirst = remember(history) { history.sortedByDescending { it.recordedAtMs } }
  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      state = rememberLazyListState(initialFirstVisibleItemIndex = if (openHistory) 1 else 0),
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("growth_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "رشد کودک",
          descriptionFa = "ثبت اندازه‌ها و پیگیری روند رشد با داده واقعی؛ تفسیر تخصصی جداگانه انجام می‌شود.",
          icon = Icons.AutoMirrored.Rounded.ShowChart,
          accent = com.example.ui.theme.InfoBlue,
          modifier = Modifier.testTag("care_growth_intro"),
        )
      }
      item {
        Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            ManoFramedIllustration(R.drawable.mano_orbit_calm, "مانو کید و پایش رشد کودک", width = 48.dp, aspectRatio = 1f)
            Text("ثبت وزن و قد امروز", modifier = Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
          }
          Text("وزن، قد، دور سر (۰ تا ۲۴ ماه) یا ترکیبی از آن‌ها را از روی اندازه‌گیری امروز وارد کنید.", style = MaterialTheme.typography.bodySmall)
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ManoInput(
              value = weight,
              onValueChange = { weight = it; saveMessage = null },
              label = "وزن (kg)",
              enabled = !saving,
              forceLtrValue = true,
              errorText = if (invalidWeight) "باید عدد مثبت باشد." else null,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
              modifier = Modifier.weight(1f),
              testTag = "growth_new_weight",
            )
            ManoInput(
              value = height,
              onValueChange = { height = it; saveMessage = null },
              label = "قد (cm)",
              enabled = !saving,
              forceLtrValue = true,
              errorText = if (invalidHeight) "باید عدد مثبت باشد." else null,
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
              modifier = Modifier.weight(1f),
              testTag = "growth_new_height",
            )
          }
          ManoInput(
            value = headCirc,
            onValueChange = { headCirc = it; saveMessage = null },
            label = "دور سر اختیاری (cm، ۰ تا ۲۴ ماه)",
            enabled = !saving,
            forceLtrValue = true,
            errorText = if (invalidHeadCirc) "مقدار دور سر باید بین ۲۸ تا ۵۶ سانتی‌متر باشد." else null,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            modifier = Modifier.fillMaxWidth(),
            testTag = "growth_new_head_circ",
          )
          ManoButton(
            text = if (saving) "در حال ذخیره..." else "ذخیره اندازه روی این دستگاه",
            onClick = {
              if (!saving) {
                saving = true
                scope.launch {
                  try {
                    onSaveMeasurement(kg, cm, hcCm, null, null)
                    weight = ""
                    height = ""
                    headCirc = ""
                    showHistory = true
                    saveMessage = "اندازه امروز ذخیره شد."
                  } catch (e: java.io.IOException) {
                    saveMessage = "ذخیره انجام نشد. دوباره تلاش کنید."
                  } finally {
                    saving = false
                  }
                }
              }
            },
            variant = ManoButtonVariant.Primary,
            enabled = !saving && !invalidWeight && !invalidHeight && !invalidHeadCirc && (kg != null || cm != null || hcCm != null),
            loading = saving,
            fullWidth = true,
            testTag = "growth_save_measurement",
          )
          saveMessage?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
          ManoButton(
            text = if (showHistory) "بستن سابقه اندازه‌ها" else "دیدن روند وزن، قد و دور سر",
            onClick = { showHistory = !showHistory },
            variant = ManoButtonVariant.Outlined,
            testTag = "growth_toggle_history",
          )
        }
      }
      if (showHistory) {
        if (history.isEmpty()) item { Text("هنوز اندازه‌ای در این دفتر ثبت نشده است.") }
        items(newestFirst, key = { it.id }) { measurement ->
          Row(
            modifier = Modifier.fillMaxWidth().testTag("growth_history_row"),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Text(remember(measurement.recordedAtMs) { measurementTimeFa(measurement.recordedAtMs) }, style = MaterialTheme.typography.labelLarge)
              Text(remember(measurement) { measurement.summaryFa() }, style = MaterialTheme.typography.bodySmall)
            }
            IconButton(
              onClick = { onDeleteMeasurement(measurement.id) },
              modifier = Modifier.testTag("growth_delete_${measurement.id}"),
            ) {
              Icon(
                imageVector = Icons.Rounded.DeleteOutline,
                contentDescription = "حذف این اندازه‌گیری",
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
        }
      }

      item {
        val canExportGrowthPdf = history.isNotEmpty() || milestones.any { it.id in checkedMilestoneIds }
        SectionCard(modifier = Modifier.testTag("growth_pdf_export_card")) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Icon(Icons.Rounded.PictureAsPdf, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text("خروجی PDF استاندارد جدول رشد", style = MaterialTheme.typography.titleMedium)
              Text(
                text =
                  if (canExportGrowthPdf) {
                    "گزارش راست‌چین A4 شامل جدول وزن، قد و دور سر، روند تغییرات و مهارت‌های رشدی ثبت‌شده جهت ارائه به پزشک."
                  } else {
                    "ابتدا حداقل یک اندازه وزن/قد/دور سر یا مهارت رشدی ثبت کنید تا فایل PDF برای پزشک ساخته شود."
                  },
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
          ) {
            ManoButton(
              text = "دریافت / اشتراک PDF",
              onClick = {
                val res =
                  ManoDoctorPdfExporter.exportAndShareGrowthTablePdf(
                    context = context,
                    childProfile = childProfile,
                    selectedAgeBand = selectedAgeBand,
                    history = history,
                    milestones = milestones,
                    checkedMilestoneIds = checkedMilestoneIds,
                  )
                val msg =
                  if (res.isSuccess) "فایل PDF جدول رشد آماده اشتراک‌گذاری شد."
                  else "امکان ساخت یا اشتراک‌گذاری PDF در این دستگاه فراهم نشد."
                exportMessage = msg
                onShowFeedback(msg)
              },
              enabled = canExportGrowthPdf,
              variant = ManoButtonVariant.Primary,
              leadingIcon = Icons.Rounded.PictureAsPdf,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
              modifier = Modifier.weight(1.15f),
              testTag = "growth_export_pdf_btn",
            )
            ManoButton(
              text = "چاپ A4",
              onClick = {
                val ok =
                  ManoDoctorPdfExporter.printGrowthTablePdf(
                    context = context,
                    childProfile = childProfile,
                    selectedAgeBand = selectedAgeBand,
                    history = history,
                    milestones = milestones,
                    checkedMilestoneIds = checkedMilestoneIds,
                  )
                val msg =
                  if (ok) "صفحه چاپ و ذخیره PDF باز شد."
                  else "سرویس چاپ در این دستگاه در دسترس نیست."
                exportMessage = msg
                onShowFeedback(msg)
              },
              enabled = canExportGrowthPdf,
              variant = ManoButtonVariant.Secondary,
              leadingIcon = Icons.Rounded.Print,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
              modifier = Modifier.weight(0.85f),
              testTag = "growth_print_pdf_btn",
            )
          }
          exportMessage?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary) }
        }
      }

      item {
        val visibleCheckedCount =
          remember(milestones, checkedMilestoneIds) {
            milestones.count { it.id in checkedMilestoneIds }
          }
        val milestoneProgress =
          if (milestones.isNotEmpty()) {
            (visibleCheckedCount.toFloat() / milestones.size.toFloat()).coerceIn(0f, 1f)
          } else {
            0f
          }
        Column(verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.cardItemGap)) {
          ManoHealthStatusRingCard(
            title = "مهارت‌های رشدی کودک",
            subtitle = "این فهرست برای پیگیری و گفت‌وگو با پزشک است. ارزیابی تخصصی رشد به معاینه نیاز دارد.",
            progress = milestoneProgress,
            valueText = "$visibleCheckedCount/${milestones.size}",
            subLabel = "مهارت",
            ringSize = ManoCircularProgressSize.LARGE,
            tone = if (milestoneProgress >= 1f && milestones.isNotEmpty()) ManoHealthRingTone.EMERALD else ManoHealthRingTone.TURQUOISE,
            modifier = Modifier.testTag("growth_milestones_progress_ring"),
          )
          ManoButton(
            text = "دربارهٔ رشد و تکامل",
            onClick = onOpenGrowthArticle,
            variant = ManoButtonVariant.Outlined,
          )
        }
      }

      item {
        AgeSelectorRow(selectedAgeBand = selectedAgeBand, onSelect = onSelectAgeBand)
      }

      // Recorded measurements only; native WHO reference rendering awaits validation.
      item {
        WhoGrowthChartCard(
          childProfile = childProfile,
          savedHeightCm = savedHeightCm,
          selectedAgeBand = selectedAgeBand,
          onOpen3DWeighingGuide = onOpen3DWeighingGuide,
        )
      }

      item {
        NativeWhoGrowthChartCard(
          history = history,
          onSaveTrendPoint = { metric, sex, ageMonths, value ->
            scope.launch {
              onSaveMeasurement(
                if (metric == GrowthMetric.WEIGHT_FOR_AGE) value else null,
                if (metric == GrowthMetric.HEIGHT_FOR_AGE) value else null,
                if (metric == GrowthMetric.HEAD_CIRCUMFERENCE_FOR_AGE) value else null,
                ageMonths,
                sex.id,
              )
              showHistory = true
            }
          },
        )
      }

      item {
        NutritionGrowthEntryCard(
          childProfile = childProfile,
          selectedAgeBand = selectedAgeBand,
          savedHeightCm = savedHeightCm,
          checkedMilestonesCount = checkedMilestoneIds.size,
          savedPlansCount = savedNutritionPlansCount,
          onOpenNutritionAdvisor = onOpenNutritionAdvisor,
        )
      }

      item {
        SectionCard(modifier = Modifier.testTag("growth_vaccines_entry_card")) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Icon(Icons.Rounded.Vaccines, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text("برنامه واکسیناسیون و یادآور پیش از موعد", style = MaterialTheme.typography.titleMedium)
              Text(
                text =
                  vaccineProgressSummaryFa.ifBlank {
                    "ثبت تاریخ تولد، پیگیری نوبت‌های واکسن و دریافت اعلان پیش از موعد"
                  },
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
          ManoButton(
            text = "مدیریت برنامه واکسیناسیون",
            onClick = onOpenVaccinesSchedule,
            variant = ManoButtonVariant.Primary,
            leadingIcon = Icons.Rounded.Vaccines,
            fullWidth = true,
            testTag = "growth_open_vaccines_btn",
          )
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("growth_safe_sleep_entry_card")) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Icon(Icons.Rounded.Bedtime, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text("خواب ایمن نوزاد و روتین شبانه کودک", style = MaterialTheme.typography.titleMedium)
              Text(
                text = "اصول ABC خواب ایمن (AAP)، ساعات استاندارد خواب هر سن و هشدار پرهیز از داروهای خواب‌آور.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
          ManoButton(
            text = "مطالعه راهنمای خواب ایمن",
            onClick = onOpenSafeSleepArticle,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Bedtime,
            fullWidth = true,
            testTag = "growth_open_safe_sleep_btn",
          )
        }
      }

      items(milestones, key = { it.id }) { item ->
        val checked = item.id in checkedMilestoneIds
        Surface(
          color = manoCardSurface(),
          shape = ManoComponentDefaults.CardShape,
          border = BorderStroke(1.dp, if (checked) MaterialTheme.colorScheme.primary.copy(alpha = 0.45f) else manoBorderColor()),
          modifier =
            Modifier
.fillMaxWidth()
.clickable { onToggleMilestone(item.id) }
.minimumInteractiveComponentSize()
.testTag("milestone_item_${item.id}"),
        ) {
          Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
              Checkbox(checked = checked, onCheckedChange = { onToggleMilestone(item.id) })
              Spacer(Modifier.width(6.dp))
              Column(modifier = Modifier.weight(1f)) {
                Text("${item.ageBand.labelFa} • ${item.domainFa}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                Text(item.descriptionFa, style = MaterialTheme.typography.bodyMedium)
              }
            }
            Text(
              text = "نکته پیگیری با پزشک: ${item.watchOutFa}",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
      }
    }
  }
}

private data class PediatricSkinVisualGuide(
  val id: String,
  val titleFa: String,
  val badgeFa: String,
  @param:DrawableRes val imageResId: Int,
  val imageDescFa: String,
  val bulletsFa: List<String>,
  val redFlagNoteFa: String,
  val isDiaperFlow: Boolean = false,
)

@Composable
fun SkinScreen(
  onNavigateSymptomDiaper: () -> Unit,
  onOpenDiaperArticle: () -> Unit,
  onNavigateAskPharmacist: () -> Unit,
  onNavigateSymptomSkinRash: () -> Unit = onNavigateSymptomDiaper,
) {
  val skinGuides =
    remember {
      listOf(
        PediatricSkinVisualGuide(
          id = "glass_test",
          titleFa = "آزمون لیوان شیشه‌ای و بثورات همراه تب",
          badgeFa = "غربالگری فوری",
          imageResId = R.drawable.img_guide_skin_glass_test,
          imageDescFa = "راهنمای تصویری آزمون لیوان شیشه‌ای روی پوست کودک",
          bulletsFa = listOf(
            "لیوان شیشه‌ای شفاف را به آرامی روی لکه پوستی فشار دهید.",
            "لکه‌های بنفش یا قرمز تیره که با فشار لیوان محو نمی‌شوند نشانه اورژانسی‌اند.",
          ),
          redFlagNoteFa = "در صورت محو نشدن لکه یا همراهی با تب بالا و بی‌حالی بلافاصله به نزدیک‌ترین مرکز اورژانس مراجعه کنید.",
        ),
        PediatricSkinVisualGuide(
          id = "eczema",
          titleFa = "اگزما (درماتیت آتوپیک) و خشکی پوست",
          badgeFa = "مراقبت سد پوستی",
          imageResId = R.drawable.img_guide_skin_eczema,
          imageDescFa = "تصویر آموزشی نواحی شایع اگزمای کودک و مرطوب‌سازی پس از حمام",
          bulletsFa = listOf(
            "شایع روی گونه‌ها، چین آرنج، پشت زانو و مچ با خشکی و خارش.",
            "حمام کوتاه ولرم ۵ تا ۱۰ دقیقه‌ای و زدن کرم امولینت بدون عطر ظرف ۳ دقیقه.",
          ),
          redFlagNoteFa = "پوسته زرد عسلی، ترشح چرکی یا خارش شدید مانع خواب نیازمند ویزیت پزشک است.",
        ),
        PediatricSkinVisualGuide(
          id = "hives_heat",
          titleFa = "کهیر آلرژیک و عرق‌سوز (میلیاریا)",
          badgeFa = "تفکیک خارش و گرما",
          imageResId = R.drawable.img_guide_skin_hives_heat,
          imageDescFa = "تصویر آموزشی تفاوت برجستگی‌های کهیر و دانه‌های ریز عرق‌سوز کودک",
          bulletsFa = listOf(
            "عرق‌سوز: دانه‌های ریز صورتی در چین گردن و کمر در هوای گرم ← خنک کردن و لباس نخی.",
            "کهیر: برجستگی‌های صورتی خارش‌دار متحرک ← پرهیز از خاراندن و مشورت با پزشک/داروساز.",
          ),
          redFlagNoteFa = "کهیر همراه تورم لب/پلک، خس‌خس یا تنگی نفس اورژانس فوری (آنافیلاکسی) است.",
        ),
        PediatricSkinVisualGuide(
          id = "diaper_candida",
          titleFa = "سوختگی پوشک و عفونت قارچی (کاندیدا)",
          badgeFa = "ناحیه پوشک",
          imageResId = R.drawable.img_hyg_diaper_cream,
          imageDescFa = "کرم محافظ زینک اکساید بدون عطر برای سوختگی پوشک نوزاد",
          bulletsFa = listOf(
            "شست‌وشو با آب ولرم، هواخوری کوتاه و لایه ضخیم زینک اکساید بدون اسانس.",
            "قرمزی براق داخل چین کشاله ران با نقاط قرمز اقماری نیازمند بررسی قارچ توسط پزشک است.",
          ),
          redFlagNoteFa = "هرگز پماد کورتونی قوی یا ترکیبی (مثل بتامتازون/کلوبتازول) زیر پوشک نزنید.",
          isDiaperFlow = true,
        ),
      )
    }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("skin_screen_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        SectionCard {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            ManoFramedIllustration(
              resId = R.drawable.mano_orbit_attentive,
              contentDescription = "ربات مهربان مانو کید همراه مراقبت پوست کودک",
              width = 88.dp,
              aspectRatio = 1.0f,
              accentColor = MaterialTheme.colorScheme.primary,
            )
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Text("مشکلات پوستی و مراقبت پوشک", style = MaterialTheme.typography.headlineSmall)
                SourceBadge(reviewStatus = ReviewStatus.APPROVED)
              }
              Text(
                text = "راهنمای تصویری آزمون لیوان، اگزما، کهیر، عرق‌سوز و سوختگی پوشک (آموزشی و غیرتشخیصی).",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            ManoButton(
              text = "ارزیابی بثورات پوستی",
              onClick = onNavigateSymptomSkinRash,
              variant = ManoButtonVariant.Primary,
              fullWidth = true,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "skin_triage_rash_btn",
            )
            ManoButton(
              text = "بررسی پوشک",
              onClick = onNavigateSymptomDiaper,
              variant = ManoButtonVariant.Secondary,
              fullWidth = true,
              contentPadding = PaddingValues(horizontal = 8.dp, vertical = 10.dp),
              modifier = Modifier.weight(1f),
              testTag = "skin_triage_diaper_btn",
            )
          }
        }
      }

      items(skinGuides, key = { it.id }) { guide ->
        SectionCard(modifier = Modifier.testTag("skin_visual_guide_${guide.id}")) {
          Image(
            painter = androidx.compose.ui.res.painterResource(id = guide.imageResId),
            contentDescription = guide.imageDescFa,
            contentScale = androidx.compose.ui.layout.ContentScale.Crop,
            modifier =
              Modifier
.fillMaxWidth()
.aspectRatio(4f / 3f)
.clip(ManoComponentDefaults.CardShape),
          )
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Text(
              text = guide.titleFa,
              style = MaterialTheme.typography.titleMedium,
              color = MaterialTheme.colorScheme.primary,
              modifier = Modifier.weight(1f),
            )
            Surface(
              color = MaterialTheme.colorScheme.primaryContainer,
              shape = RoundedCornerShape(50),
            ) {
              Text(
                text = guide.badgeFa,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
              )
            }
          }
          ClinicalBulletList(
            items = guide.bulletsFa,
            bulletColor = MaterialTheme.colorScheme.primary,
          )
          Text(
            text = "زمان مراجعه پزشکی: ${guide.redFlagNoteFa}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.error,
          )
          ManoButton(
            text = if (guide.isDiaperFlow) "بررسی نشانه‌های خطر پوشک" else "بررسی نشانه‌های خطر پوستی",
            onClick = if (guide.isDiaperFlow) onNavigateSymptomDiaper else onNavigateSymptomSkinRash,
            variant = ManoButtonVariant.Secondary,
            fullWidth = true,
          )
        }
      }

      item {
        ManoButton(
          text = "مطالعه مقاله کامل مراقبت پوشک",
          onClick = onOpenDiaperArticle,
          variant = ManoButtonVariant.Secondary,
          fullWidth = true,
          testTag = "skin_diaper_article_btn",
        )
      }

      item {
        SeverityAlert(
          severity = AlertSeverity.DANGER,
          title = "هشدار حیاتی: ممنوعیت مصرف خودسرانه کورتون‌های قوی زیر پوشک و روی صورت",
          body = "پوست مرطوب زیر پوشک جذب کورتون موضعی (مانند بتامتازون یا کلوبتازول) را چند برابر می‌کند و می‌تواند به نازک شدن پوست و تشدید عفونت قارچی منجر شود. پودر تالک نیز به دلیل خطر استنشاق ریوی در نوزادان ممنوع است.",
          showCautionMascot = true,
        )
      }

      item {
        PharmacistCtaCard(
          title = "پرسش درباره کرم محافظ یا پوست حساس",
          onClick = onNavigateAskPharmacist,
        )
      }
    }
  }
}

@Composable
fun DevicesScreen(
  guides: List<DeviceGuide>,
  onNavigateSymptoms: () -> Unit,
  childProfile: ChildProfileDemo? = null,
  childBirthDateEpochMs: Long? = null,
  onNavigate3DStudio: () -> Unit = {},
  onOpen3DWithDose: (Float) -> Unit = {},
  onNavigateAskPharmacist: (String) -> Unit = {},
  onNavigateSupplementsHygiene: () -> Unit = {},
  initialAcademyGuideId: String? = null,
) {
  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("devices_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        SectionCard {
          ManoBannerFrame(
            resId = R.drawable.img_devices_kit,
            contentDescription = "نمای استودیویی مانو در کنار نبولایزر، اسپیسر، دماسنج و سرنگ mL کودک",
            aspectRatio = 1.34f,
          )
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            ManoPoseAvatar(pose = MascotPose.EXPLAIN, size = 64.dp)
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Text("آموزش تعاملی مصرف دارو و تجهیزات خانگی", style = MaterialTheme.typography.headlineSmall)
              Text(
                text = "اسپری تنفسی و بینی، سوسپانسیون آنتی‌بیوتیک، قطره چشمی و گوشی، مولتی‌ویتامین، سرنگ مدرج و دماسنج دیجیتال.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
        }
      }

      item {
        MedicationUseAcademySection(initialGuideId = initialAcademyGuideId)
      }

      item {
        InteractiveOralSyringeLabCard(
          childProfile = childProfile,
          childBirthDateEpochMs = childBirthDateEpochMs,
          onOpen3DWithDose = onOpen3DWithDose,
        )
      }

      item {
        InteractiveThermometerLabCard()
      }

      items(guides, key = { it.id }) { guide ->
        SectionCard {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Text(guide.titleFa, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary, modifier = Modifier.weight(1f))
            SourceBadge(reviewStatus = guide.review.status)
          }
          Text(guide.subtitleFa, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Surface(color = manoTintedSurface(AquaSurface, DarkSky, lightAlpha = 1f, darkAlpha = 0.16f), shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
            Text(
              text = guide.distinctionNoteFa,
              style = MaterialTheme.typography.bodyMedium,
              color = MaterialTheme.colorScheme.onSurface,
              modifier = Modifier.padding(12.dp),
            )
          }
          ClinicalBulletList(
            items = guide.stepsFa,
            bulletColor = MaterialTheme.colorScheme.primary,
          )
          SeverityAlert(
            severity = AlertSeverity.CAUTION,
            title = "نکات ایمنی مهم",
            body = guide.cautionNotesFa.joinToString("\n\n• ", prefix = "• "),
          )
        }
      }

      item {
        ClinicalNote(
          title = "نیاز به بررسی علائم دارید؟",
          items = listOf("ابزارهای خانگی فقط کمک‌کننده‌اند؛ در تنفس سخت یا تب نوزاد، هدایتگر علائم را شروع کنید."),
          sources = listOf(ManoSourcesAndClinicalSeed.srcAapMedication, ManoSourcesAndClinicalSeed.srcNiceFever),
        )
      }

      item {
        ManoButton(
          text = "رفتن به هدایتگر علائم کودک",
          onClick = onNavigateSymptoms,
          variant = ManoButtonVariant.Secondary,
          fullWidth = true,
        )
      }
    }
  }
}
