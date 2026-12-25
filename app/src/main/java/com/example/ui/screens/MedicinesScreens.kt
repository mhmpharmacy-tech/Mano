package com.example.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.ui.draw.scale
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import com.example.ui.components.manoSmoothEntrance
import com.example.ui.theme.ManoMotion
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.CompareArrows
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Air
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Checklist
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.CleanHands
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Colorize
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DeviceThermostat
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Inventory2
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Medication
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Checkbox
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCircularProgressSize
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoTurquoiseLoadingRing
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.SuggestionChipDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.MedicationDoseLogCloud
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.MascotPose
import com.example.domain.model.MedicationCheckCategory
import com.example.domain.model.MedicationMonograph
import com.example.domain.model.MedicationSafetyCategory
import com.example.domain.model.MedicationSafetyChecklistCatalog
import com.example.domain.model.SymptomFlow
import com.example.domain.model.StaffAccessStatus
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.MedicationClinicalBridge
import com.example.domain.util.MedicationSafetyTier
import com.example.domain.util.RecordedLiquidLabel
import com.example.domain.util.parseReportedLiquidLabel
import com.example.domain.util.parseActualDoseTimeMs
import com.example.domain.util.isRecordedDoseAmountValid
import com.example.domain.util.DevelopmentalPreVisitState
import com.example.domain.util.FeverDoseTimelineSnapshot
import com.example.domain.util.ManoDomainLinks
import com.example.domain.util.DosageFormFilter
import com.example.domain.util.MedicationOverlapEngine
import com.example.domain.util.ProductDisambiguation
import com.example.ui.auth.CloudSyncAuthCard
import com.example.ui.components.MedicationSafetyTierPill
import com.example.ui.components.MedicineAudienceTab
import com.example.ui.components.MedicineAudienceTabRow
import com.example.ui.components.PharmacistMedicationReferenceContent
import com.example.ui.util.ManoLinkShareHelper
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ClinicalBulletList
import com.example.ui.components.ClinicalNote
import com.example.ui.components.EmptyState
import com.example.ui.components.FeverDoseTimelineCard
import com.example.ui.components.InteractiveOralSyringeLabCard
import com.example.ui.components.LtrText
import com.example.ui.components.PharmacyClinicSummaryCard
import com.example.ui.components.ManoFramedIllustration
import com.example.ui.components.MedicationChecklistActionsCard
import com.example.ui.components.MedicationChecklistCategoryHeader
import com.example.ui.components.MedicationChecklistHeaderCard
import com.example.ui.components.MedicationChecklistStepCard
import com.example.ui.components.MedicineCard
import com.example.ui.components.PediatricSuspensionReferenceCard
import com.example.ui.components.PharmacistCtaCard
import com.example.ui.components.ScientificHealthProductComparisonSection
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SourceBadge
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkSage
import com.example.ui.theme.SageCare
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.SuccessSurface
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.example.ui.viewmodel.CloudDataState
import com.google.firebase.auth.FirebaseUser

private enum class MedicinesSubTab(val labelFa: String, val tag: String) {
  KNOWLEDGE_BASE("پایگاه دانش", "med_tab_kb"),
  SYRINGE_DOSE_LAB("سرنگ دوز وزن/سن", "med_tab_syringe"),
  OVERLAP_CHECKER("بررسی هشدارهای دارویی", "med_tab_overlap"),
  PRODUCT_COMPARISON("مقایسه علمی محصولات", "med_tab_comparison"),
  DOSE_LOGBOOK("خط زمانی تب و دارو (۲۴س)", "med_tab_logbook"),
  SAFETY_CHECKLIST("چک‌لیست ایمنی دارو", "med_tab_checklist"),
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicinesScreen(
  query: String,
  medications: List<MedicationMonograph>,
  allMedicationsCatalog: List<MedicationMonograph> = medications,
  onQueryChange: (String) -> Unit,
  onOpenMedication: (String) -> Unit,
  onNavigateDevices: () -> Unit,
  onNavigateAskPharmacist: () -> Unit,
  selectedCategory: MedicationSafetyCategory? = null,
  onCategorySelect: (MedicationSafetyCategory?) -> Unit = {},
  childProfile: ChildProfileDemo? = null,
  childBirthDateEpochMs: Long? = null,
  currentUser: FirebaseUser? = null,
  doseLogsState: CloudDataState<List<MedicationDoseLogCloud>> = CloudDataState.Success(emptyList()),
  timelineSnapshot: FeverDoseTimelineSnapshot =
    FeverDoseTimelineEngine.buildSnapshot(emptyList(), emptyList(), emptyList(), emptyList()),
  onAddDoseLog: (slug: String, nameFa: String, formFa: String, volumeMl: String, timeLabel: String, noteFa: String, label: RecordedLiquidLabel, onDone: () -> Unit) -> Unit = { _, _, _, _, _, _, _, _ -> },
  onDeleteDoseLog: (id: String, isCloud: Boolean) -> Unit = { _, _ -> },
  onAddFeverLog: (tempCelsius: Float, siteFa: String, timeLabelFa: String, caregiverFa: String, noteFa: String, onDone: () -> Unit) -> Unit = { _, _, _, _, _, _ -> },
  onDeleteFeverLog: (id: String, isCloud: Boolean) -> Unit = { _, _ -> },
  onOpen3DWithDose: (Float) -> Unit = {},
  onOpenUrgentDoctorGuide: () -> Unit = {},
  selectedSymptomFlow: SymptomFlow? = null,
  savedVisitDraftsCount: Int = 0,
  onOpenVisitDraftStudio: () -> Unit = {},
  startOnTimeline: Boolean = false,
  onTimelineStartConsumed: () -> Unit = {},
  checkedMedSafetyIds: Set<String> = emptySet(),
  onToggleMedSafetyCheck: (String) -> Unit = {},
  onResetMedSafetyChecklist: () -> Unit = {},
  startOnChecklist: Boolean = false,
  onChecklistStartConsumed: () -> Unit = {},
  requestedSubTabKey: String? = null,
  onSubTabKeyConsumed: () -> Unit = {},
  onCloudAuthSuccess: () -> Unit = {},
  onCloudAuthError: (String) -> Unit = {},
  onSignedOut: () -> Unit = {},
  openTemperatureEntry: Boolean = false,
  developmentalPreVisit: DevelopmentalPreVisitState = DevelopmentalPreVisitState(),
) {
  val context = LocalContext.current
  val bridgeManifest = remember(context) {
    MedicationClinicalBridge.loadManifest(
      runCatching {
        context.assets.open("medication-clinical-bridge.json").bufferedReader().use { it.readText() }
      }.getOrNull(),
    )
  }
  val checklistProgress = remember(checkedMedSafetyIds) { MedicationSafetyChecklistCatalog.evaluateProgress(checkedMedSafetyIds) }
  var focusTemperatureEntry by rememberSaveable { mutableStateOf(openTemperatureEntry) }
  var selectedDosageFormId by rememberSaveable { mutableStateOf(DosageFormFilter.ALL.id) }
  var selectedSafetyTierId by rememberSaveable { mutableStateOf("ALL") }
  val selectedDosageForm = remember(selectedDosageFormId) {
    DosageFormFilter.entries.firstOrNull { it.id == selectedDosageFormId } ?: DosageFormFilter.ALL
  }
  val selectedSafetyTier = remember(selectedSafetyTierId) {
    MedicationSafetyTier.entries.firstOrNull { it.id == selectedSafetyTierId }
  }
  val formFilteredMedications = remember(medications, allMedicationsCatalog, query, selectedCategory, selectedDosageForm, selectedSafetyTier, bridgeManifest) {
    val basePool =
      if (query.isNotBlank() && bridgeManifest != null) {
        val q = query.trim().lowercase()
        val bridgeMatches =
          allMedicationsCatalog.filter { med ->
            val catOk = selectedCategory == null || med.category == selectedCategory
            val bridge = MedicationClinicalBridge.findBySlug(bridgeManifest, med.slug)
            catOk && bridge != null && (
              bridge.canonicalId.lowercase().contains(q) ||
                bridge.searchableKeywordsFa.any { it.lowercase().contains(q) }
              )
          }
        (medications + bridgeMatches).distinctBy { it.slug }
      } else {
        medications
      }

    basePool.filter { med ->
      val formOk =
        if (selectedDosageForm == DosageFormFilter.ALL) {
          true
        } else {
          val haystack = "${med.nameFa} ${med.genericNameEn} ${med.dosageFormAlertFa} ${med.treatsFa} ${med.aliasesSearchTermsFa.joinToString(" ")}"
          ProductDisambiguation.matchesDosageFormFilter(haystack, selectedDosageForm)
        }
      val tierOk =
        if (selectedSafetyTier == null) {
          true
        } else {
          MedicationClinicalBridge.findBySlug(bridgeManifest, med.slug)?.resolvedSafetyTier() == selectedSafetyTier
        }
      formOk && tierOk
    }
  }
  var activeSubTab by rememberSaveable {
    mutableStateOf(
      when {
        startOnChecklist -> MedicinesSubTab.SAFETY_CHECKLIST
        openTemperatureEntry || startOnTimeline -> MedicinesSubTab.DOSE_LOGBOOK
        requestedSubTabKey == "checklist" -> MedicinesSubTab.SAFETY_CHECKLIST
        requestedSubTabKey == "timeline" -> MedicinesSubTab.DOSE_LOGBOOK
        requestedSubTabKey == "syringe" -> MedicinesSubTab.SYRINGE_DOSE_LAB
        requestedSubTabKey == "overlap" -> MedicinesSubTab.OVERLAP_CHECKER
        requestedSubTabKey == "comparison" -> MedicinesSubTab.PRODUCT_COMPARISON
        else -> MedicinesSubTab.KNOWLEDGE_BASE
      }
    )
  }

  LaunchedEffect(startOnTimeline) {
    if (startOnTimeline) {
      activeSubTab = MedicinesSubTab.DOSE_LOGBOOK
      onTimelineStartConsumed()
    }
  }

  LaunchedEffect(startOnChecklist) {
    if (startOnChecklist) {
      activeSubTab = MedicinesSubTab.SAFETY_CHECKLIST
      onChecklistStartConsumed()
    }
  }

  LaunchedEffect(requestedSubTabKey) {
    if (!requestedSubTabKey.isNullOrBlank()) {
      activeSubTab =
        when (requestedSubTabKey.lowercase()) {
          "timeline" -> MedicinesSubTab.DOSE_LOGBOOK
          "checklist" -> MedicinesSubTab.SAFETY_CHECKLIST
          "syringe" -> MedicinesSubTab.SYRINGE_DOSE_LAB
          "overlap" -> MedicinesSubTab.OVERLAP_CHECKER
          "comparison" -> MedicinesSubTab.PRODUCT_COMPARISON
          else -> MedicinesSubTab.KNOWLEDGE_BASE
        }
      onSubTabKeyConsumed()
    }
  }

  // Overlap checker selections
  val catalog = remember(allMedicationsCatalog) { allMedicationsCatalog }
  var firstMedIndex by remember(catalog) { mutableIntStateOf(0) }
  var secondMedIndex by remember(catalog) { mutableIntStateOf(if (catalog.size > 3) 3 else 0) }

  // Checklist expanded rationale IDs preserved across LazyColumn item recycling
  var expandedChecklistTipIds by remember { mutableStateOf(emptySet<String>()) }

  // Dose log form state
  var selectedLogMedSlug by remember(catalog) { mutableStateOf("") }
  var dosageFormInput by remember { mutableStateOf("") }
  var volumeMlInput by remember { mutableStateOf("") }
  var timeLabelInput by remember { mutableStateOf("") }
  var selectedDoseCaregiver by remember { mutableStateOf("") }
  var reportedMg by remember { mutableStateOf("") }
  var reportedMl by remember { mutableStateOf("") }
  var labelConfirmed by remember { mutableStateOf(false) }
  var weightAtDose by remember { mutableStateOf("") }
  fun clearLabel() { reportedMg = ""; reportedMl = ""; labelConfirmed = false; weightAtDose = "" }
  var logNoteInput by remember { mutableStateOf("") }
  var logFormError by remember { mutableStateOf<String?>(null) }

  val quickSearchSuggestions =
    remember {
      listOf("استامینوفن", "ایبوپروفن", "آنتی‌بیوتیک", "ORS", "قطره آهن", "شربت سرفه")
    }
  val cardSurface = manoCardSurface()
  val borderColor = manoBorderColor()
  val successAccent = manoSemanticAccent(SuccessEmerald, DarkSage)
  val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)
  val coralAccent = manoSemanticAccent(CoralCare, DarkCoral)
  val sageAccent = manoSemanticAccent(SageCare, DarkSage)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      state = rememberLazyListState(initialFirstVisibleItemIndex = if (openTemperatureEntry) 1 else 0),
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("medicines_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          SectionCard {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
              ManoFramedIllustration(
                resId = R.drawable.img_mano_orbit_hero,
                contentDescription = "ربات مانو کید برای ایمنی داروهای کودک",
                width = 90.dp,
                aspectRatio = 1.0f,
                accentColor = MaterialTheme.colorScheme.primary,
              )
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(text = "ایمنی مصرف دارو", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                Text("داروهای کودک و ایمنی مصرف", style = MaterialTheme.typography.headlineSmall)
                Text(
                  text = "پایگاه دانش داروها، بررسی هشدارهای دارویی، مقایسه علمی محصولات سلامت و سرنگ mL.",
                  style = MaterialTheme.typography.bodySmall,
                  color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
              }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
              ManoButton(
                text = "چک‌لیست ایمنی (${checklistProgress.checkedCount}/${checklistProgress.totalCount})",
                onClick = { activeSubTab = MedicinesSubTab.SAFETY_CHECKLIST },
                variant = ManoButtonVariant.Secondary,
                leadingIcon = if (checklistProgress.isAllCriticalReady) Icons.Rounded.CheckCircle else Icons.Rounded.Checklist,
                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
                modifier = Modifier.weight(1f),
                testTag = "medicines_open_checklist_btn",
              )
              ManoButton(
                text = "مقایسه علمی محصولات",
                onClick = { activeSubTab = MedicinesSubTab.PRODUCT_COMPARISON },
                variant = ManoButtonVariant.Secondary,
                leadingIcon = Icons.AutoMirrored.Rounded.CompareArrows,
                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
                modifier = Modifier.weight(1f),
                testTag = "medicines_open_comparison_btn",
              )
            }
          }

          // Mode Switcher FlowRow with spring icon emphasis & subtle haptic feedback
          val tabHaptic = LocalHapticFeedback.current
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
            modifier = Modifier.fillMaxWidth().testTag("medicines_mode_tabs"),
          ) {
            MedicinesSubTab.entries.forEach { tab ->
              val selected = activeSubTab == tab
              val icon =
                when (tab) {
                  MedicinesSubTab.KNOWLEDGE_BASE -> Icons.AutoMirrored.Rounded.MenuBook
                  MedicinesSubTab.SYRINGE_DOSE_LAB -> Icons.Rounded.Vaccines
                  MedicinesSubTab.OVERLAP_CHECKER -> Icons.Rounded.Shield
                  MedicinesSubTab.PRODUCT_COMPARISON -> Icons.AutoMirrored.Rounded.CompareArrows
                  MedicinesSubTab.DOSE_LOGBOOK -> Icons.Rounded.EditNote
                  MedicinesSubTab.SAFETY_CHECKLIST -> Icons.Rounded.Checklist
                }
              val iconScale by
                animateFloatAsState(
                  targetValue = if (selected) 1.12f else 0.96f,
                  animationSpec = ManoMotion.TabIconSpring,
                  label = "medSubTabScale_${tab.name}",
                )
              FilterChip(
                selected = selected,
                onClick = {
                  if (activeSubTab != tab) {
                    tabHaptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    activeSubTab = tab
                  }
                },
                leadingIcon = { Icon(icon, contentDescription = null, modifier = Modifier.size(16.dp).scale(iconScale)) },
                label = { Text(tab.labelFa, style = MaterialTheme.typography.labelMedium, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal) },
                colors =
                  FilterChipDefaults.filterChipColors(
                    containerColor = cardSurface,
                    selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                    selectedLabelColor = MaterialTheme.colorScheme.primary,
                  ),
                modifier = Modifier.minimumInteractiveComponentSize().testTag(tab.tag),
              )
            }
          }
        }
      }

      when (activeSubTab) {
        MedicinesSubTab.KNOWLEDGE_BASE -> {
          item {
            SeverityAlert(
              severity = AlertSeverity.INFO,
              title = "این بخش برای آماده‌سازی ایمن است، نه تجویز خودسرانه",
              body =
                "راهنماهای والدین به زبان ساده برای خواندن غلظت (mg/mL)، تکان دادن شربت، فاصله زمانی و پیشگیری از اشتباه خانگی نوشته شده‌اند. داروهای «نیازمند نسخه پزشک» بدون معاینه تجویز نمی‌شوند و جزئیات تخصصی فارماکولوژی در میز داروساز نگهداری می‌شود.",
              actionLabel = "مکمل‌ها و بهداشت کودک",
              onAction = onNavigateDevices,
              modifier = Modifier.testTag("parent_medication_guard_banner"),
            )
          }

          item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              ManoInput(
                value = query,
                onValueChange = onQueryChange,
                label = "جست‌وجوی نام دارو (مثلاً استامینوفن، آموکسی‌سیلین، آهن)",
                leadingIcon = Icons.Rounded.Search,
                trailingIcon = {
                  if (query.isNotEmpty()) {
                    ManoIconButton(
                      icon = Icons.Rounded.Close,
                      contentDescription = "پاک کردن جست‌وجو",
                      onClick = { onQueryChange("") },
                      testTag = "medicines_search_clear",
                    )
                  }
                },
                singleLine = true,
                testTag = "medicines_search_input",
              )

              LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth().testTag("medicines_quick_chips"),
              ) {
                items(quickSearchSuggestions) { term ->
                  SuggestionChip(
                    onClick = { onQueryChange(term) },
                    label = { Text(term, style = MaterialTheme.typography.labelMedium) },
                    colors = SuggestionChipDefaults.suggestionChipColors(containerColor = cardSurface),
                    border = BorderStroke(1.dp, borderColor),
                    modifier = Modifier.testTag("quick_med_chip_$term"),
                  )
                }
              }

              LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth().testTag("medicines_category_chips"),
              ) {
                item {
                  FilterChip(
                    selected = selectedCategory == null,
                    onClick = { onCategorySelect(null) },
                    leadingIcon = { Icon(Icons.Rounded.Apps, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    label = { Text("همه داروها") },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                    modifier = Modifier.testTag("med_cat_all"),
                  )
                }
                items(MedicationSafetyCategory.entries) { cat ->
                  val catIcon =
                    when (cat) {
                      MedicationSafetyCategory.FEVER_PAIN -> Icons.Rounded.DeviceThermostat
                      MedicationSafetyCategory.HYDRATION_GI -> Icons.Rounded.WaterDrop
                      MedicationSafetyCategory.RESPIRATORY_ALLERGY -> Icons.Rounded.Air
                      MedicationSafetyCategory.ANTIBIOTICS -> Icons.Rounded.Vaccines
                      MedicationSafetyCategory.VITAMINS_SUPPLEMENTS -> Icons.Rounded.WbSunny
                      MedicationSafetyCategory.TOPICAL_SKIN -> Icons.Rounded.Spa
                    }
                  FilterChip(
                    selected = selectedCategory == cat,
                    onClick = { onCategorySelect(if (selectedCategory == cat) null else cat) },
                    leadingIcon = { Icon(catIcon, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    label = { Text(cat.labelFa) },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                    modifier = Modifier.testTag("med_cat_${cat.id}"),
                  )
                }
              }

              LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth().testTag("medicines_dosage_form_chips"),
              ) {
                items(DosageFormFilter.entries) { form ->
                  val formIcon =
                    when (form) {
                      DosageFormFilter.ALL -> Icons.Rounded.Layers
                      DosageFormFilter.DROPS -> Icons.Rounded.Colorize
                      DosageFormFilter.SYRUP_SUSPENSION -> Icons.Rounded.Medication
                      DosageFormFilter.SACHET_POWDER -> Icons.Rounded.Inventory2
                      DosageFormFilter.TOPICAL -> Icons.Rounded.CleanHands
                      DosageFormFilter.FORMULA -> Icons.Rounded.ChildCare
                    }
                  FilterChip(
                    selected = selectedDosageForm == form,
                    onClick = { selectedDosageFormId = form.id },
                    leadingIcon = { Icon(formIcon, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    label = { Text(form.labelFa, style = MaterialTheme.typography.labelMedium) },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                    modifier = Modifier.testTag("med_form_${form.id}"),
                  )
                }
              }

              LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth().testTag("medicines_safety_tier_chips"),
              ) {
                item {
                  FilterChip(
                    selected = selectedSafetyTier == null,
                    onClick = { selectedSafetyTierId = "ALL" },
                    label = { Text("همه سطوح ایمنی", style = MaterialTheme.typography.labelMedium) },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                    modifier = Modifier.minimumInteractiveComponentSize().testTag("med_tier_all"),
                  )
                }
                items(MedicationSafetyTier.entries) { tier ->
                  FilterChip(
                    selected = selectedSafetyTier == tier,
                    onClick = { selectedSafetyTierId = if (selectedSafetyTier == tier) "ALL" else tier.id },
                    label = { Text(tier.labelFa, style = MaterialTheme.typography.labelMedium) },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                    modifier = Modifier.minimumInteractiveComponentSize().testTag("med_tier_${tier.id}"),
                  )
                }
              }

              Text(
                text =
                  if (query.isBlank() && selectedCategory == null && selectedDosageForm == DosageFormFilter.ALL && selectedSafetyTier == null) {
                    "${formFilteredMedications.size} راهنمای ایمنی دارو در پایگاه دانش"
                  } else {
                    "${formFilteredMedications.size} نتیجه یافت شد"
                  },
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }

          if (formFilteredMedications.isEmpty()) {
            item {
              com.example.ui.components.ManoSectionEmptyStateCard(
                domain = com.example.ui.components.ManoEmptyStateDomain.MEDICINES,
                titleFa = "دارویی با این عبارت پیدا نشد",
                subtitleFa = "عبارت جست‌وجو یا فیلتر دسته‌بندی و شکل دارویی را پاک کنید یا سوال دارویی خود را برای داروساز بفرستید.",
                nextStepsFa = listOf(
                  "فیلتر جست‌وجو و شکل دارویی را پاک کنید تا همه راهنماهای دارویی نمایش داده شوند.",
                  "نام ماده مؤثر (مثل استامینوفن یا ایبوپروفن) را امتحان کنید یا از داروساز بپرسید.",
                ),
                primaryActionLabelFa = "نمایش همه داروها",
                onPrimaryAction = {
                  onQueryChange("")
                  onCategorySelect(null)
                  selectedDosageFormId = DosageFormFilter.ALL.id
                  selectedSafetyTierId = "ALL"
                },
                secondaryActionLabelFa = "پرسش از داروساز",
                onSecondaryAction = onNavigateAskPharmacist,
              )
            }
          } else {
            items(formFilteredMedications, key = { it.slug }) { med ->
              MedicineCard(medication = med, onOpen = { onOpenMedication(med.slug) })
            }
          }

          item(key = "pediatric_suspension_reference") {
            PediatricSuspensionReferenceCard()
          }

          item(key = "verified_otc_packaging_gallery") {
            com.example.ui.components.VerifiedPediatricOtcPackagingCard()
          }

          item(key = "home_medicine_cabinet") {
            com.example.ui.components.HomeMedicineCabinetCard()
          }

          item(key = "g6pd_active_shield") {
            com.example.ui.components.G6pdActiveShieldCard()
          }
        }

        MedicinesSubTab.SYRINGE_DOSE_LAB -> {
          if (!checklistProgress.isAllCriticalReady) {
            item {
              Surface(
                color = manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 0.55f, darkAlpha = 0.16f),
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, cautionAccent.copy(alpha = 0.35f)),
                modifier = Modifier.fillMaxWidth().testTag("syringe_checklist_gate_banner"),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                  ) {
                    Icon(
                      imageVector = Icons.Rounded.Shield,
                      contentDescription = null,
                      tint = cautionAccent,
                      modifier = Modifier.size(18.dp),
                    )
                    Text(
                      text = "چک‌لیست ایمنی پیش از دارو: ${checklistProgress.checkedCount}/${checklistProgress.totalCount}",
                      style = MaterialTheme.typography.labelMedium,
                      fontWeight = FontWeight.SemiBold,
                      color = cautionAccent,
                    )
                  }
                  ManoButton(
                    text = "بررسی چک‌لیست",
                    onClick = { activeSubTab = MedicinesSubTab.SAFETY_CHECKLIST },
                    variant = ManoButtonVariant.Secondary,
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                    testTag = "syringe_open_checklist_btn",
                  )
                }
              }
            }
          }
          item {
            InteractiveOralSyringeLabCard(
              childProfile = childProfile,
              childBirthDateEpochMs = childBirthDateEpochMs,
              onOpen3DWithDose = onOpen3DWithDose,
              onLogRecommendedDose = { medFormName, mlText ->
                // An educational suggestion is not an administration record.
                volumeMlInput = ""
                dosageFormInput = ""
                selectedLogMedSlug = ""
                timeLabelInput = ""
                clearLabel()
                logFormError = null
                activeSubTab = MedicinesSubTab.DOSE_LOGBOOK
              },
            )
          }
        }

        MedicinesSubTab.OVERLAP_CHECKER -> {
          if (catalog.isNotEmpty()) {
            val medA = catalog[firstMedIndex.coerceIn(catalog.indices)]
            val medB = catalog[secondMedIndex.coerceIn(catalog.indices)]
            val result = MedicationOverlapEngine.evaluatePair(medA, medB)

            item {
              SectionCard(modifier = Modifier.testTag("overlap_checker_card")) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  Box(
                    modifier =
                      Modifier
                        .width(4.dp)
                        .height(26.dp)
                        .clip(RoundedCornerShape(50))
                        .background(coralAccent)
                  )
                  Text("بررسی هم‌پوشانی و تداخل دو دارو", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                }
                Text(
                  text = "دو دارو را انتخاب کنید تا هشدارهای تکراری (مثل استامینوفن پنهان در شربت سرماخوردگی) یا فاصله زمانی ایمن را ببینید.",
                  style = MaterialTheme.typography.bodySmall,
                  color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                Text("داروی اول:", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                  catalog.forEachIndexed { idx, med ->
                    FilterChip(
                      selected = firstMedIndex == idx,
                      onClick = { firstMedIndex = idx },
                      label = { Text(med.nameFa.substringBefore(" ("), style = MaterialTheme.typography.labelMedium) },
                      colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                      modifier = Modifier.testTag("overlap_first_${med.slug}"),
                    )
                  }
                }

                HorizontalDivider(color = borderColor)

                Text("داروی دوم:", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                  catalog.forEachIndexed { idx, med ->
                    FilterChip(
                      selected = secondMedIndex == idx,
                      onClick = { secondMedIndex = idx },
                      label = { Text(med.nameFa.substringBefore(" ("), style = MaterialTheme.typography.labelMedium) },
                      colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                      modifier = Modifier.testTag("overlap_second_${med.slug}"),
                    )
                  }
                }
              }
            }

            item {
              SeverityAlert(
                severity = result.severity,
                title = result.titleFa,
                body = result.summaryFa + "\n\n" + result.actionStepsFa.joinToString("\n• ", prefix = "• "),
                showCautionMascot = result.severity == AlertSeverity.DANGER,
                modifier = Modifier.testTag("overlap_result_alert"),
              )
            }
          }
        }

        MedicinesSubTab.PRODUCT_COMPARISON -> {
          item {
            ScientificHealthProductComparisonSection()
          }
        }

        MedicinesSubTab.DOSE_LOGBOOK -> {
          item {
            FeverDoseTimelineCard(
              focusTemperatureEntry = focusTemperatureEntry,
              onTemperatureEntryFocused = { focusTemperatureEntry = false },
              snapshot = timelineSnapshot,
              childProfile = childProfile,
              isCloudSynced = currentUser != null,
              onSaveTempLog = onAddFeverLog,
              onDeleteTempLog = onDeleteFeverLog,
              onDeleteDoseLog = onDeleteDoseLog,
              onOpenUrgentDoctorGuide = onOpenUrgentDoctorGuide,
              selectedSymptomFlow = selectedSymptomFlow,
              savedVisitDraftsCount = savedVisitDraftsCount,
              onOpenVisitDraftStudio = onOpenVisitDraftStudio,
            )
          }

          item {
            PharmacyClinicSummaryCard(
              childProfile = childProfile,
              timelineSnapshot = timelineSnapshot,
              childBirthDateEpochMs = childBirthDateEpochMs,
              developmentalPreVisit = developmentalPreVisit,
            )
          }

          item {
            val selectedMed = catalog.firstOrNull { it.slug == selectedLogMedSlug }
            SectionCard(modifier = Modifier.testTag("dose_log_form_card")) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(
                  modifier =
                    Modifier
                      .width(4.dp)
                      .height(26.dp)
                      .clip(RoundedCornerShape(50))
                      .background(sageAccent)
                )
                Text("ثبت نوبت مصرف دارو (برای نمودار و جلوگیری از دوز تکراری)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
              }

              Text("انتخاب دارو:", style = MaterialTheme.typography.labelLarge)
              LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(catalog, key = { it.slug }) { med ->
                  FilterChip(
                    selected = selectedLogMedSlug == med.slug,
                    onClick = { selectedLogMedSlug = med.slug; dosageFormInput = ""; volumeMlInput = ""; clearLabel() },
                    label = { Text(med.nameFa.substringBefore(" (")) },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                  )
                }
              }

              ManoInput(
                value = volumeMlInput,
                onValueChange = {
                  volumeMlInput = it
                  labelConfirmed = false
                  logFormError = null
                },
                label = "مقدار داده‌شده توسط والد (مثلاً 2.5 mL یا ۱۰ قطره)",
                singleLine = true,
                forceLtrValue = true,
                testTag = "dose_log_volume_input",
              )

              Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                ManoInput(
                  value = dosageFormInput,
                  onValueChange = { dosageFormInput = it; labelConfirmed = false },
                  label = "شکل دارو",
                  singleLine = true,
                  modifier = Modifier.weight(1f),
                  testTag = "dose_log_form_input",
                )
                ManoInput(
                  value = timeLabelInput,
                  onValueChange = { timeLabelInput = it; weightAtDose = "" },
                  label = "تاریخ و ساعت واقعی",
                  placeholder = "2026-12-02 08:30",
                  singleLine = true,
                  forceLtrValue = true,
                  modifier = Modifier.weight(1f),
                  testTag = "dose_log_time_input",
                )
              }

              val ingredient = when (selectedLogMedSlug) { "acetaminophen-pediatric", "acetaminophen" -> "acetaminophen"; "ibuprofen-pediatric", "ibuprofen" -> "ibuprofen"; else -> "" }
              if (ingredient.isNotEmpty()) {
                Text("غلظت روی برچسب همین فرآورده (اختیاری)", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                Text("اگر نامطمئن هستید خالی بگذارید؛ مقدار میلی‌گرم نامعلوم می‌ماند. شکل را دقیقاً قطره، شربت یا سوسپانسیون وارد کنید.", style = MaterialTheme.typography.bodySmall)
                ManoInput(
                  value = reportedMg,
                  onValueChange = { reportedMg = it; labelConfirmed = false },
                  label = "مقدار ماده مؤثره (mg)",
                  singleLine = true,
                  forceLtrValue = true,
                  testTag = "native_label_mg",
                )
                ManoInput(
                  value = reportedMl,
                  onValueChange = { reportedMl = it; labelConfirmed = false },
                  label = "حجم متناظر (mL)",
                  singleLine = true,
                  forceLtrValue = true,
                  testTag = "native_label_ml",
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                  Checkbox(checked = labelConfirmed, onCheckedChange = { labelConfirmed = it }, modifier = Modifier.testTag("native_label_confirm"))
                  Text("برچسب را خوانده‌ام؛ فقط ماده مؤثره انتخاب‌شده را دارد. این تأیید خانواده است، نه تأیید داروساز.", style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                }
                ManoInput(
                  value = weightAtDose,
                  onValueChange = { weightAtDose = it },
                  label = "وزن اندازه‌گیری‌شده همین نوبت (kg، اختیاری)",
                  singleLine = true,
                  forceLtrValue = true,
                  testTag = "native_weight_at_dose",
                )
                Text("وزن فعلی پرونده جایگزین وزن زمان مصرف نمی‌شود. محدوده محاسباتی: ۳ تا ۴۰ کیلوگرم؛ وزن خارج از محدوده برای محاسبه وزنی استفاده نمی‌شود.", style = MaterialTheme.typography.bodySmall)
                if (labelConfirmed && parseReportedLiquidLabel(ingredient, reportedMg, reportedMl, true).provenance != "caregiver-reported") Text("غلظت ناقص یا نامعتبر؛ مقدار نامعلوم است.", color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
              }

              Text("ثبت‌کننده / مراقب (برای پیشگیری از دوز تکراری):", style = MaterialTheme.typography.labelLarge)
              FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("مادر", "پدر", "همراه").forEach { role ->
                  FilterChip(
                    selected = selectedDoseCaregiver == role,
                    onClick = { selectedDoseCaregiver = role },
                    label = { Text(role) },
                    colors = FilterChipDefaults.filterChipColors(containerColor = cardSurface),
                    modifier = Modifier.testTag("dose_caregiver_chip_$role"),
                  )
                }
              }

              ManoInput(
                value = logNoteInput,
                onValueChange = { logNoteInput = it },
                label = "توضیح کوتاه (مثلاً پس از غذا با سرنگ مدرج)",
                singleLine = true,
                testTag = "dose_log_note_input",
              )

              val formCooldownWarning =
                remember(timelineSnapshot, selectedLogMedSlug) {
                  val statuses = FeverDoseTimelineEngine.evaluateCooldownStatuses(timelineSnapshot)
                  val slugNorm = selectedLogMedSlug.lowercase()
                  when {
                    slugNorm.contains("acetaminophen") || slugNorm.contains("cough-cold") ->
                      statuses.firstOrNull { it.medicationKey == "acetaminophen" }?.duplicateCaregiverWarningFa
                    slugNorm.contains("ibuprofen") ->
                      statuses.firstOrNull { it.medicationKey == "ibuprofen" }?.duplicateCaregiverWarningFa
                    else -> null
                  }
                }
              if (formCooldownWarning != null) {
                SeverityAlert(
                  severity = AlertSeverity.DANGER,
                  title = "هشدار فاصله زمانی دارو",
                  body = formCooldownWarning,
                  showCautionMascot = false,
                  modifier = Modifier.testTag("dose_form_cooldown_warning_banner"),
                )
              }

              if (logFormError != null) {
                Text(logFormError!!, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
              }

              Surface(
                color =
                  if (checklistProgress.isAllCriticalReady) manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.50f, darkAlpha = 0.16f)
                  else manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 0.55f, darkAlpha = 0.16f),
                shape = RoundedCornerShape(12.dp),
                border =
                  BorderStroke(
                    1.dp,
                    if (checklistProgress.isAllCriticalReady) successAccent.copy(alpha = 0.35f)
                    else cautionAccent.copy(alpha = 0.35f),
                  ),
                modifier = Modifier.fillMaxWidth().testTag("dose_log_checklist_gate_banner"),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                  ) {
                    Icon(
                      imageVector = if (checklistProgress.isAllCriticalReady) Icons.Rounded.CheckCircle else Icons.Rounded.Shield,
                      contentDescription = null,
                      tint = if (checklistProgress.isAllCriticalReady) successAccent else cautionAccent,
                      modifier = Modifier.size(18.dp),
                    )
                    Text(
                      text = "چک‌لیست ایمنی پیش از دارو: ${checklistProgress.checkedCount}/${checklistProgress.totalCount}",
                      style = MaterialTheme.typography.labelMedium,
                      fontWeight = FontWeight.SemiBold,
                      color = if (checklistProgress.isAllCriticalReady) successAccent else cautionAccent,
                    )
                  }
                  ManoButton(
                    text = if (checklistProgress.isAllCriticalReady) "مرور" else "بررسی چک‌لیست",
                    onClick = { activeSubTab = MedicinesSubTab.SAFETY_CHECKLIST },
                    variant = ManoButtonVariant.Secondary,
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                    testTag = "dose_log_open_checklist_btn",
                  )
                }
              }

              ManoButton(
                text = if (currentUser != null) "ثبت نوبت و همگام‌سازی ابری" else "ثبت نوبت در خط زمانی نشست",
                onClick = {
                  val vol = volumeMlInput.trim()
                  if (selectedMed == null || dosageFormInput.isBlank() || !isRecordedDoseAmountValid(vol)) {
                    logFormError = "دارو، شکل واقعی و مقدار مصرف‌شده با واحد (mL، mg، قطره یا عدد) را وارد کنید."
                  } else if (parseActualDoseTimeMs(timeLabelInput) == null) {
                    logFormError = "تاریخ و ساعت واقعی غیرآینده را به شکل YYYY-MM-DD HH:mm وارد کنید."
                  } else {
                    val label = if (vol.trim().endsWith("ml", ignoreCase = true)) parseReportedLiquidLabel(ingredient, reportedMg, reportedMl, labelConfirmed, weightAtDose) else RecordedLiquidLabel()
                    val medName = when (ingredient) {
                      "acetaminophen" -> "استامینوفن کودکان"
                      "ibuprofen" -> "ایبوپروفن کودکان"
                      else -> selectedMed.nameFa
                    }
                    val cleanNote = logNoteInput.trim()
                    val mergedNote = if (selectedDoseCaregiver.isBlank()) cleanNote else "مراقب: $selectedDoseCaregiver • $cleanNote"
                    onAddDoseLog(selectedLogMedSlug, medName, dosageFormInput.trim(), vol, timeLabelInput.trim(), mergedNote, label) {
                      volumeMlInput = ""
                      timeLabelInput = ""
                      logNoteInput = ""
                      clearLabel()
                    }
                  }
                },
                fullWidth = true,
                leadingIcon = Icons.Rounded.Add,
                testTag = "dose_log_save_btn",
              )
            }
          }

          if (currentUser != null && doseLogsState is CloudDataState.Loading) {
            item {
              Box(modifier = Modifier.fillMaxWidth().padding(20.dp), contentAlignment = Alignment.Center) {
                ManoTurquoiseLoadingRing(
                  size = ManoCircularProgressSize.MEDIUM,
                  contentDescriptionFa = "در حال بارگذاری دفترچه ابری دارو",
                )
              }
            }
          } else if (currentUser != null && doseLogsState is CloudDataState.Error) {
            item {
              SeverityAlert(
                severity = AlertSeverity.DANGER,
                title = "خطا در بارگذاری دفترچه ابری",
                body = doseLogsState.message,
              )
            }
          } else {
            val timelineDoses = timelineSnapshot.dosePoints.reversed()
            if (timelineDoses.isEmpty()) {
              item {
                EmptyState(
                  title = "هنوز نوبت مصرفی در ۲۴ ساعت اخیر ثبت نشده است",
                  subtitle = "با ثبت هر نوبت، شمارش معکوس فاصله ایمن ۴ تا ۶ ساعته به صورت خودکار فعال می‌شود.",
                  pose = MascotPose.SAVED,
                )
              }
            } else {
              items(timelineDoses, key = { it.id }) { log ->
                SectionCard(modifier = Modifier.testTag("dose_log_item_${log.id}")) {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                  ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                      Text(log.medicationNameFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                      Text(
                        text = "${log.volumeMlText} • ${log.dosageFormFa} • ساعت ${log.givenAtLabelFa}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary,
                      )
                      val caregiverLine = log.caregiverFa.trim().takeIf { it.isNotEmpty() }
                      if (caregiverLine != null) {
                        Text(
                          "ثبت‌کننده: $caregiverLine",
                          style = MaterialTheme.typography.labelSmall,
                          color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                      }
                      if (log.noteFa.isNotBlank()) {
                        Text(log.noteFa, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                      }
                    }
                    ManoIconButton(
                      icon = Icons.Rounded.DeleteOutline,
                      contentDescription = "حذف رکورد مصرف",
                      onClick = { onDeleteDoseLog(log.id, log.isSyncedCloud) },
                      tint = MaterialTheme.colorScheme.error,
                    )
                  }
                }
              }
            }
          }

          item {
            CloudSyncAuthCard(
              currentUser = currentUser,
              titleFa = "همگام‌سازی زنده مادر و پدر در فضای ابری",
              descriptionFa = "برای همگام‌سازی خودکار تب و نوبت‌های دارو بین دو گوشی والدین و حفظ دائمی گزارش، با حساب گوگل وارد شوید.",
              onAuthSuccess = onCloudAuthSuccess,
              onAuthError = onCloudAuthError,
              onSignedOut = onSignedOut,
            )
          }
        }

        MedicinesSubTab.SAFETY_CHECKLIST -> {
          item {
            MedicationChecklistHeaderCard(
              checkedIds = checkedMedSafetyIds,
              childProfile = childProfile,
              timelineSnapshot = timelineSnapshot,
            )
          }
          MedicationCheckCategory.entries.forEach { category ->
            item(key = "cat_header_${category.id}") {
              MedicationChecklistCategoryHeader(
                category = category,
                checkedIds = checkedMedSafetyIds,
              )
            }
            val categorySteps = MedicationSafetyChecklistCatalog.items.filter { it.category == category }
            items(categorySteps, key = { it.id }) { step ->
              MedicationChecklistStepCard(
                item = step,
                checked = step.id in checkedMedSafetyIds,
                onToggle = { onToggleMedSafetyCheck(step.id) },
                onOpenDoseLogbook = { activeSubTab = MedicinesSubTab.DOSE_LOGBOOK },
                onOpenSyringeLab = { activeSubTab = MedicinesSubTab.SYRINGE_DOSE_LAB },
                onOpenOverlapChecker = { activeSubTab = MedicinesSubTab.OVERLAP_CHECKER },
                expanded = step.id in expandedChecklistTipIds,
                onToggleExpanded = {
                  expandedChecklistTipIds =
                    if (step.id in expandedChecklistTipIds) expandedChecklistTipIds - step.id
                    else expandedChecklistTipIds + step.id
                },
              )
            }
          }
          item {
            MedicationChecklistActionsCard(
              checkedIds = checkedMedSafetyIds,
              onResetChecklist = onResetMedSafetyChecklist,
              onOpenDoseLogbook = { activeSubTab = MedicinesSubTab.DOSE_LOGBOOK },
              onOpenSyringeLab = { activeSubTab = MedicinesSubTab.SYRINGE_DOSE_LAB },
              onOpenOverlapChecker = { activeSubTab = MedicinesSubTab.OVERLAP_CHECKER },
            )
          }
        }
      }

      item {
        PharmacistCtaCard(
          title = "پرسش درباره غلظت یا تداخل دارویی",
          onClick = onNavigateAskPharmacist,
        )
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MedicineDetailScreen(
  medication: MedicationMonograph?,
  onBack: () -> Unit,
  onNavigateAskPharmacist: () -> Unit,
  onShowFeedback: (String) -> Unit = {},
  currentUser: FirebaseUser? = null,
  staffAccess: StaffAccessStatus = StaffAccessStatus(),
  onOpenPharmacistPortal: () -> Unit = onNavigateAskPharmacist,
  onNavigateMedicationAcademy: (String) -> Unit = {},
) {
  if (medication == null) {
    Box(modifier = Modifier.fillMaxSize().padding(16.dp), contentAlignment = Alignment.Center) {
      EmptyState(title = "کارت دارو یافت نشد", subtitle = "به فهرست داروها برگردید.", actionLabel = "بازگشت", onAction = onBack)
    }
    return
  }

  val context = LocalContext.current
  val canonicalUrl = ManoDomainLinks.medicineUrl(medication.slug)
  val bridgeManifest = remember(context) {
    MedicationClinicalBridge.loadManifest(
      runCatching {
        context.assets.open("medication-clinical-bridge.json").bufferedReader().use { it.readText() }
      }.getOrNull(),
    )
  }
  val bridgeEntry = remember(bridgeManifest, medication.slug) {
    MedicationClinicalBridge.findBySlug(bridgeManifest, medication.slug)
  }
  val isVerifiedPharmacist = remember(currentUser?.uid, staffAccess) {
    MedicationClinicalBridge.canAccessPharmacistReference(currentUser != null, staffAccess)
  }
  var activeAudienceTab by rememberSaveable(medication.slug, currentUser?.uid, isVerifiedPharmacist) {
    mutableStateOf(MedicineAudienceTab.FAMILY)
  }

  val dosageSeverity =
    when (bridgeEntry?.dosageFormAlertSeverity) {
      "danger" -> AlertSeverity.DANGER
      "info" -> AlertSeverity.INFO
      else -> AlertSeverity.CAUTION
    }
  val warningsSeverity =
    when (bridgeEntry?.avoidanceAlertSeverity) {
      "danger" -> AlertSeverity.DANGER
      "info" -> AlertSeverity.INFO
      else -> AlertSeverity.CAUTION
    }

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("medicine_detail_list"),
      contentPadding = ManoTheme.spacing.screenContentPadding,
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sectionGap),
    ) {
      item {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          ManoButton(
            text = "بازگشت",
            onClick = onBack,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.AutoMirrored.Rounded.ArrowBack,
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
          )
          Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
            val detailCategoryFamily =
              when {
                medication.isHighRiskWarning -> ManoTheme.colors.coral
                medication.category == MedicationSafetyCategory.FEVER_PAIN -> ManoTheme.colors.sage
                medication.category == MedicationSafetyCategory.HYDRATION_GI ||
                  medication.category == MedicationSafetyCategory.RESPIRATORY_ALLERGY -> ManoTheme.colors.cyan
                medication.category == MedicationSafetyCategory.ANTIBIOTICS -> ManoTheme.colors.lavender
                medication.category == MedicationSafetyCategory.VITAMINS_SUPPLEMENTS -> ManoTheme.colors.gold
                else -> ManoTheme.colors.olive
              }
            Surface(
              color = detailCategoryFamily.container,
              border = BorderStroke(0.8.dp, detailCategoryFamily.border),
              shape = RoundedCornerShape(50),
            ) {
              Text(
                text = medication.category.labelFa,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = detailCategoryFamily.accentInk,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
              )
            }
            SourceBadge(reviewStatus = medication.review.status)
            ManoIconButton(
              icon = Icons.Rounded.Share,
              contentDescription = "اشتراک‌گذاری لینک دارو",
              onClick = {
                val shareBody = ManoDomainLinks.buildMedicineShareText(medication)
                ManoLinkShareHelper.shareTextWithLink(context, medication.nameFa, shareBody)
                  .onFailure {
                    ManoLinkShareHelper.copyToClipboard(context, medication.nameFa, canonicalUrl)
                    onShowFeedback("لینک کارت دارو در حافظه کپی شد.")
                  }
              },
              testTag = "medicine_share_button",
            )
          }
        }
      }

      item {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text(medication.nameFa, style = MaterialTheme.typography.headlineMedium)
          LtrText(text = medication.genericNameEn, color = MaterialTheme.colorScheme.onSurfaceVariant)
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
          ) {
            Surface(
              color =
                if (medication.isPrescriptionOnly) ManoTheme.colors.coral.container
                else ManoTheme.colors.sage.container,
              border =
                BorderStroke(
                  0.8.dp,
                  if (medication.isPrescriptionOnly) ManoTheme.colors.coral.border
                  else ManoTheme.colors.sage.border,
                ),
              shape = RoundedCornerShape(50),
              modifier = Modifier.testTag("medicine_detail_rx_badge_${medication.slug}"),
            ) {
              Text(
                text =
                  if (medication.isPrescriptionOnly) "نیازمند نسخه پزشک"
                  else "حمایتی / مشورت با داروساز",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
                color =
                  if (medication.isPrescriptionOnly) ManoTheme.colors.coral.accentInk
                  else ManoTheme.colors.sage.accentInk,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
              )
            }
            if (bridgeEntry != null) {
              MedicationSafetyTierPill(
                tier = bridgeEntry.resolvedSafetyTier(),
                labelFa = bridgeEntry.safetyTierLabelFa,
                testTag = "medicine_detail_safety_tier_${medication.slug}",
              )
            }
          }
          MedicineAudienceTabRow(
            activeTab = activeAudienceTab,
            isVerifiedPharmacist = isVerifiedPharmacist,
            onSelectTab = { activeAudienceTab = it },
          )
          Surface(
            color = manoCardSurface(),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier =
              Modifier
                .fillMaxWidth()
                .clickable {
                  ManoLinkShareHelper.copyToClipboard(context, medication.nameFa, canonicalUrl)
                  onShowFeedback("لینک مستقیم کارت دارو کپی شد.")
                }
                .minimumInteractiveComponentSize()
                .testTag("medicine_domain_link_pill"),
          ) {
            Row(
              modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              Icon(Icons.Rounded.Link, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
              Box(modifier = Modifier.weight(1f)) {
                LtrText(text = canonicalUrl.removePrefix("https://"), color = MaterialTheme.colorScheme.primary)
              }
              Icon(Icons.Rounded.ContentCopy, contentDescription = "کپی لینک دارو", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(16.dp))
            }
          }
        }
      }

      if (activeAudienceTab == MedicineAudienceTab.PHARMACIST) {
        item(key = "medicine_detail_pharmacist_tab_${medication.slug}") {
          Box(
            modifier =
              Modifier
                .fillMaxWidth()
                .manoSmoothEntrance(
                  staggerIndex = 0,
                  distanceDp = 14.dp,
                  entranceKey = activeAudienceTab,
                ),
          ) {
            PharmacistMedicationReferenceContent(
              slug = medication.slug,
              medicationNameFa = medication.nameFa,
              hasAuthenticatedUser = currentUser != null,
              staffAccess = staffAccess,
              bridgeManifest = bridgeManifest,
              onOpenPharmacistPortal = onOpenPharmacistPortal,
              onShowFeedback = onShowFeedback,
            )
          }
        }
      } else {
        if (medication.photoResId != null) {
          item(key = "medicine_detail_family_photo_${medication.slug}") {
            val provenance =
              remember(medication.slug) {
                ProductDisambiguation.resolveAssetProvenance(
                  productIdOrSlug = medication.slug,
                  hasEducationalDrawable = true,
                )
              }
            val provDotColor =
              when (provenance.kind) {
                com.example.domain.util.AssetProvenanceKind.VERIFIED_PACKAGING -> ManoTheme.colors.olive.accent
                com.example.domain.util.AssetProvenanceKind.EDUCATIONAL_ILLUSTRATION -> ManoTheme.colors.cyan.accent
                com.example.domain.util.AssetProvenanceKind.PENDING_VERIFICATION -> ManoTheme.colors.gold.accent
              }
            SectionCard(modifier = Modifier.testTag("medicine_detail_photo_card_${medication.slug}")) {
              Surface(
                color = ManoTheme.colors.packshotStage,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, manoBorderColor().copy(alpha = 0.72f)),
                shadowElevation = 2.dp,
                modifier = Modifier.fillMaxWidth().aspectRatio(1f),
              ) {
                Image(
                  painter = androidx.compose.ui.res.painterResource(id = medication.photoResId),
                  contentDescription = "${provenance.labelFa} برای ${medication.nameFa}",
                  contentScale = androidx.compose.ui.layout.ContentScale.Fit,
                  modifier =
                    Modifier
                      .fillMaxSize()
                      .padding(12.dp)
                      .clip(RoundedCornerShape(12.dp))
                      .testTag("medicine_detail_photo_${medication.slug}"),
                )
              }
              Surface(
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(0.8.dp, manoBorderColor().copy(alpha = 0.72f)),
                shape = RoundedCornerShape(8.dp),
                modifier = Modifier.testTag("medicine_detail_provenance_${medication.slug}"),
              ) {
                Row(
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(5.dp),
                  modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                ) {
                  Box(
                    modifier = Modifier.size(6.dp).clip(CircleShape).background(provDotColor),
                  )
                  Text(
                    text = provenance.labelFa,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = ManoTheme.colors.muted,
                  )
                }
              }
              Text(
                text = "${provenance.detailFa} پیش از مصرف همیشه نام ژنریک انگلیسی و غلظت (mg/mL) روی شیشه واقعی خود را با داروساز تطبیق دهید.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
        }

        if (medication.parentPracticalTipFa.isNotBlank()) {
          item {
            SectionCard(modifier = Modifier.testTag("medicine_detail_practical_tip")) {
              Text(
                text = "خلاصه ساده و کاربردی برای والدین",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary,
              )
              Text(
                text = medication.parentPracticalTipFa,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
              )
              Text(
                text =
                  if (medication.isPrescriptionOnly)
                    "مصرف این گروه بدون نسخه پزشک مجاز نیست؛ بخش تخصصی فارماکولوژی فقط در تب «مرجع تخصصی داروساز» با احراز هویت داروساز قابل مرور است."
                  else
                    "برای انتخاب برند مناسب سن و محاسبه دقیق حجم، نام دارو روی بطری را با داروساز مطابقت دهید.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
            }
          }
        }

        item {
          SeverityAlert(
            severity = dosageSeverity,
            title =
              when (dosageSeverity) {
                AlertSeverity.DANGER -> "هشدار حیاتی محدودیت سنی و شکل دارویی"
                AlertSeverity.INFO -> "راهنمای آرام تشخیص شکل دارویی"
                else -> "نکته دقت در شکل و غلظت دارو"
              },
            body = medication.dosageFormAlertFa,
            modifier = Modifier.testTag("medicine_detail_concentration_alert"),
          )
        }

        item {
          SeverityAlert(
            severity = warningsSeverity,
            title =
              if (warningsSeverity == AlertSeverity.DANGER)
                "چه مواردی را بدون ارزیابی پزشک نباید داد؟ (هشدار حیاتی)"
              else
                "نکات پرهیز و احتیاط پیش از مصرف",
            body = medication.whatNotToGiveFa.joinToString("\n\n• ", prefix = "• "),
            showCautionMascot = warningsSeverity == AlertSeverity.DANGER,
            modifier = Modifier.testTag("medicine_detail_warnings"),
          )
        }

      item {
        SectionCard {
          Text("کاربرد و حداقل سن برچسب", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
          ClinicalBulletList(
            items = listOf(
              "کاربرد: ${medication.treatsFa}",
              "حداقل سن: ${medication.labeledMinimumAgeFa}",
            ),
            bulletColor = MaterialTheme.colorScheme.primary,
          )
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("medicine_detail_precautions")) {
          Text("اصول زمان‌بندی، احتیاط‌ها و عوارض شایع", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
          ClinicalBulletList(
            items = medication.timingAndPrecautionsFa,
            bulletColor = MaterialTheme.colorScheme.primary,
          )
          Text("تداخلات مهم:", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurface)
          ClinicalBulletList(
            items = medication.interactionCautionsFa,
            bulletColor = manoSemanticAccent(CautionAmber, DarkGold),
          )
          Text("عوارض شایع:", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurface)
          ClinicalBulletList(
            items = medication.commonSideEffectsFa,
            bulletColor = MaterialTheme.colorScheme.secondary,
          )
        }
      }

      if (medication.storageAndShelfLifeFa.isNotBlank()) {
        item {
          SectionCard(modifier = Modifier.testTag("medicine_detail_storage")) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Icon(Icons.Rounded.Inventory2, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
              Text("شرایط نگهداری و مصرف پس از باز شدن", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
            }
            Text(medication.storageAndShelfLifeFa, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
          }
        }
      }

      item {
        SectionCard {
          Text("نکات کاربردی هنگام امتناع کودک و زمان مراجعه", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
          ClinicalBulletList(
            items = medication.refusalTipsFa,
            bulletColor = MaterialTheme.colorScheme.primary,
          )
          Text("چه زمانی مشاوره فوری لازم است:", style = MaterialTheme.typography.titleSmall, color = manoSemanticAccent(CoralCare, DarkCoral))
          ClinicalBulletList(
            items = medication.whenToSeekAdviceFa,
            bulletColor = manoSemanticAccent(CoralCare, DarkCoral),
          )
        }
      }

      // Locked Educational Dosing-Workflow Preview
      item {
        val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)
        Surface(
          color = manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 0.7f, darkAlpha = 0.16f),
          shape = RoundedCornerShape(18.dp),
          modifier = Modifier.fillMaxWidth().testTag("locked_dose_preview"),
        ) {
          Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Icon(Icons.Rounded.Lock, contentDescription = null, tint = cautionAccent)
              Text(
                text = "شرایط و الزامات محاسبه ایمن دوز (راهنمای آموزشی)",
                style = MaterialTheme.typography.titleMedium,
                color = cautionAccent,
              )
            }
            Text(
              text = "برای پیشگیری از خطای دوز و غلظت، پیش از استفاده از مقادیر مرجع، بررسی موارد زیر الزامی است:",
              style = MaterialTheme.typography.bodyMedium,
              color = MaterialTheme.colorScheme.onSurface,
            )
            medication.lockedDoseRule.requiredInputsFa.forEach { req ->
              Text("✓ $req", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
            }
            Text("موارد نیازمند احتیاط والد:", style = MaterialTheme.typography.labelLarge, color = cautionAccent)
            ClinicalBulletList(
              items = medication.lockedDoseRule.blockingReasonsFa,
              bulletColor = cautionAccent,
            )
          }
        }
      }

      item {
        SectionCard(modifier = Modifier.testTag("medicine_detail_academy_card")) {
          Text("آموزش تعاملی نحوه مصرف دارو", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
          Text(
            text = "چک‌لیست مرحله‌به‌مرحله، زمان‌سنج و محاسبه تاریخ دورریزی متناسب با شکل دارویی را انتخاب کنید.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
          )
          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
          ) {
            listOf(
              "inhaler_spacer" to "اسپری تنفسی و دمیار",
              "nasal_spray" to "اسپری بینی",
              "antibiotic_suspension" to "سوسپانسیون",
              "eye_drops" to "قطره چشمی",
              "ear_drops" to "قطره گوشی",
              "oral_syringe_dropper" to "سرنگ و قطره‌چکان",
            ).forEach { (id, label) ->
              FilterChip(
                selected = false,
                onClick = { onNavigateMedicationAcademy(id) },
                label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                modifier = Modifier.minimumInteractiveComponentSize().testTag("med_detail_academy_$id"),
              )
            }
          }
        }
      }

      item {
        PharmacistCtaCard(
          title = "تطبیق غلظت این دارو با داروساز",
          onClick = onNavigateAskPharmacist,
        )
      }

      item {
        ClinicalNote(
          title = "منابع و وضعیت بازبینی",
          items = listOf("وضعیت: ${medication.review.status.labelFa}", medication.review.notes),
          sources = medication.sources,
          reviewStatus = medication.review.status,
        )
      }
      }
    }
  }
}
