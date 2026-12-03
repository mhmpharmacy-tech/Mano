package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BookmarkAdded
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.SavedLabReviewRecord
import com.example.domain.util.LabParameterEntryInput
import com.example.domain.util.LabRangeComparison
import com.example.domain.util.LabReviewUrgency
import com.example.domain.util.PediatricLabBriefContext
import com.example.domain.util.PediatricLabPanelId
import com.example.domain.util.PediatricLabReview
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ManoCompactScreenHeader
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.theme.CautionAmber
import com.example.ui.theme.CautionSurface
import com.example.ui.theme.DangerCrimson
import com.example.ui.theme.DangerSurface
import com.example.ui.theme.DarkCoral
import com.example.ui.theme.DarkGold
import com.example.ui.theme.DarkSage
import com.example.ui.theme.DeepForest
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SuccessEmerald
import com.example.ui.theme.SuccessSurface
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.theme.manoTintedSurface
import com.example.ui.util.ClinicalReportPdfHelper
import com.example.ui.util.ManoLinkShareHelper
import java.text.DateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LabsScreen(
  childProfile: ChildProfileDemo? = null,
  savedLabReviews: List<SavedLabReviewRecord> = emptyList(),
  onSaveLabReview: (SavedLabReviewRecord) -> Unit = {},
  onDeleteLabReview: (String) -> Unit = {},
  onNavigateAskPharmacist: () -> Unit = {},
  onShowFeedback: (String) -> Unit = {},
  onBack: () -> Unit = {},
) {
  BackHandler(onBack = onBack)

  val context = LocalContext.current
  val colors = ManoTheme.colors
  val spacing = ManoTheme.spacing
  val borderColor = manoBorderColor()
  val cardSurface = manoCardSurface()
  val cautionAccent = manoSemanticAccent(CautionAmber, DarkGold)
  val dangerAccent = manoSemanticAccent(DangerCrimson, DarkCoral)
  val successAccent = manoSemanticAccent(SuccessEmerald, DarkSage)

  var selectedPanelId by remember { mutableStateOf(PediatricLabPanelId.CBC) }
  var labDateFa by remember { mutableStateOf("") }
  var samplingOrNotesFa by remember { mutableStateOf("") }
  var showAgeContext by remember { mutableStateOf(false) }
  val checkedRedFlagIds = remember { mutableStateMapOf<String, Boolean>() }
  val entryInputs = remember(selectedPanelId) {
    mutableStateMapOf<String, LabParameterEntryInput>().apply {
      PediatricLabReview.getPanel(selectedPanelId).parameters.forEach { param ->
        put(
          param.id,
          LabParameterEntryInput(
            parameterId = param.id,
            unitText = param.commonUnits.firstOrNull().orEmpty(),
          ),
        )
      }
    }
  }

  val panel = remember(selectedPanelId) { PediatricLabReview.getPanel(selectedPanelId) }
  val activeRedFlagSet = checkedRedFlagIds.filterValues { it }.keys
  val reviewResult =
    PediatricLabReview.evaluate(
      panelId = selectedPanelId,
      entries = entryInputs.values.toList(),
      checkedRedFlagIds = activeRedFlagSet,
    )
  val briefText =
    PediatricLabReview.buildBriefFa(
      result = reviewResult,
      context =
        PediatricLabBriefContext(
          childAliasFa = childProfile?.aliasFa.orEmpty(),
          childAgeLabelFa = childProfile?.ageBand?.labelFa.orEmpty(),
          childWeightKgText = childProfile?.weightKgText.orEmpty(),
          labDateFa = labDateFa,
          samplingOrNotesFa = samplingOrNotesFa,
        ),
    )

  val alertSeverity =
    when (reviewResult.urgency) {
      LabReviewUrgency.URGENT_PHYSICIAN_OR_115 -> AlertSeverity.DANGER
      LabReviewUrgency.PHYSICIAN_REVIEW_RECOMMENDED, LabReviewUrgency.NEEDS_REFERENCE_RANGE -> AlertSeverity.CAUTION
      else -> AlertSeverity.SUCCESS
    }

  val saveCurrentRecord: () -> Unit = {
    val nowMs = System.currentTimeMillis()
    val timeLabel = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT, Locale.forLanguageTag("fa-IR")).format(Date(nowMs))
    val activeRedFlagLabels =
      PediatricLabReview.RED_FLAGS.filter { it.id in activeRedFlagSet }.map { it.labelFa }
    onSaveLabReview(
      SavedLabReviewRecord(
        id = "lab_$nowMs",
        panelId = panel.id.id,
        panelTitleFa = panel.titleFa,
        urgency = reviewResult.urgency.name,
        headlineFa = reviewResult.headlineFa,
        childAliasFa = childProfile?.aliasFa?.ifBlank { "کودک من" } ?: "کودک من",
        labDateFa = labDateFa.trim(),
        summaryTextFa = briefText,
        activeRedFlagsFa = activeRedFlagLabels,
        createdAtMs = nowMs,
        createdAtLabelFa = timeLabel,
      ),
    )
    onShowFeedback("گزارش آزمایش در تاریخچه پرونده کودک ذخیره شد.")
  }

  val exportPdf: (String, String) -> Unit = { titleFa, textFa ->
    val result =
      ClinicalReportPdfHelper.generateAndSharePdf(
        context = context,
        filePrefix = "mano_lab_report",
        titleFa = titleFa,
        subtitleFa = "پرونده کودک: ${childProfile?.aliasFa.orEmpty().ifBlank { "کودک من" }}",
        badgeFa = "گزارش آزمایش کودک",
        bodyTextFa = textFa,
        footerNoteFa = PediatricLabReview.NON_DIAGNOSTIC_DISCLAIMER_FA,
      )
    if (result.isFailure) {
      onShowFeedback("امکان ساخت یا اشتراک‌گذاری PDF در این دستگاه فراهم نشد.")
    }
  }

  val summaryAndHistoryContent: @Composable () -> Unit = {
    Column(verticalArrangement = Arrangement.spacedBy(spacing.sectionGap)) {
      SectionCard(modifier = Modifier.testTag("labs_result_card")) {
        SeverityAlert(
          severity = alertSeverity,
          title = reviewResult.headlineFa,
          body = buildString {
            append(reviewResult.actionGuidanceFa)
            panel.pharmacistPreparationTipsFa.forEach { tip ->
              append("\n• ")
              append(tip)
            }
          },
        )

        Surface(
          color = colors.background,
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, borderColor),
          modifier = Modifier.fillMaxWidth().testTag("labs_brief_preview"),
        ) {
          Text(
            text = briefText,
            style = MaterialTheme.typography.bodySmall,
            color = colors.ink,
            modifier = Modifier.padding(12.dp),
          )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
          Button(
            onClick = saveCurrentRecord,
            colors = ButtonDefaults.buttonColors(containerColor = DeepForest, contentColor = PureWhite),
            modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("labs_save_history_btn"),
          ) {
            Icon(Icons.Rounded.BookmarkAdded, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text("ذخیره در پرونده")
          }
          OutlinedButton(
            onClick = { exportPdf("گزارش آزمایش ${panel.titleFa}", briefText) },
            modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("labs_export_pdf_btn"),
          ) {
            Icon(Icons.Rounded.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text("خروجی PDF")
          }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
          OutlinedButton(
            onClick = {
              val copied = ManoLinkShareHelper.copyToClipboard(context, "MANO Pediatric Lab Brief", briefText, sensitive = true)
              onShowFeedback(if (copied) "خلاصه ساختاریافته آزمایش کپی شد." else "امکان کپی خلاصه فراهم نشد.")
            },
            modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("labs_copy_brief_btn"),
          ) {
            Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text("کپی خلاصه")
          }
          OutlinedButton(
            onClick = onNavigateAskPharmacist,
            modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag("labs_ask_pharmacist_btn"),
          ) {
            Icon(Icons.Rounded.LocalPharmacy, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text("سؤال از داروساز")
          }
        }
      }

      SectionCard(modifier = Modifier.testTag("labs_saved_history_card")) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          Icon(Icons.Rounded.History, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
          Text(
            text = "تاریخچه آزمایش‌های ذخیره‌شده (${savedLabReviews.size})",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = colors.ink,
          )
        }
        if (savedLabReviews.isEmpty()) {
          Text(
            text = "هنوز گزارش آزمایشی در پرونده ذخیره نشده است. با دکمه «ذخیره در پرونده» سوابق آزمایش را برای مراجعات بعدی نگه دارید.",
            style = MaterialTheme.typography.bodySmall,
            color = colors.muted,
          )
        } else {
          savedLabReviews.forEach { record ->
            Surface(
              color = colors.background,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, borderColor),
              modifier = Modifier.fillMaxWidth().testTag("saved_lab_item_${record.id}"),
            ) {
              Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically,
                ) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(record.panelTitleFa, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = colors.ink)
                    Text(
                      text = "${record.childAliasFa} • ${record.createdAtLabelFa}",
                      style = MaterialTheme.typography.labelSmall,
                      color = colors.muted,
                    )
                  }
                  IconButton(
                    onClick = { onDeleteLabReview(record.id) },
                    modifier = Modifier.minimumInteractiveComponentSize(),
                  ) {
                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "حذف گزارش آزمایش", tint = dangerAccent)
                  }
                }
                Text(record.headlineFa, style = MaterialTheme.typography.bodySmall, color = colors.ink)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  OutlinedButton(
                    onClick = { exportPdf("گزارش آزمایش ${record.panelTitleFa}", record.summaryTextFa) },
                    modifier = Modifier.minimumInteractiveComponentSize(),
                  ) {
                    Icon(Icons.Rounded.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("PDF")
                  }
                  OutlinedButton(
                    onClick = {
                      val copied = ManoLinkShareHelper.copyToClipboard(context, "MANO Lab History", record.summaryTextFa, sensitive = true)
                      onShowFeedback(if (copied) "خلاصه آزمایش از تاریخچه کپی شد." else "امکان کپی فراهم نشد.")
                    },
                    modifier = Modifier.minimumInteractiveComponentSize(),
                  ) {
                    Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("کپی")
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  BoxWithConstraints(
    modifier = Modifier.fillMaxSize().background(colors.background).testTag("labs_screen"),
    contentAlignment = Alignment.TopCenter,
  ) {
    val isWideLayout = maxWidth >= 840.dp
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = if (isWideLayout) 1120.dp else 840.dp).testTag("labs_list"),
      contentPadding = PaddingValues(horizontal = spacing.screenHorizontal, vertical = 12.dp),
      verticalArrangement = Arrangement.spacedBy(spacing.sectionGap),
    ) {
      item {
        ManoCompactScreenHeader(
          titleFa = "بررسی ساختاریافته آزمایش کودک",
          subtitleFa = "مقایسه با بازه مرجع چاپ‌شده آزمایشگاه • بدون تشخیص خودکار",
          illustrationResId = R.drawable.mano_orbit_calm,
          accentColor = MaterialTheme.colorScheme.primary,
          modifier = Modifier.testTag("labs_hero_card"),
        )
      }

      item {
        SeverityAlert(
          severity = AlertSeverity.CAUTION,
          title = "ابزار سازمان‌دهی — جایگزین تفسیر پزشک نیست",
          body = PediatricLabReview.NON_DIAGNOSTIC_DISCLAIMER_FA,
        )
      }

      val formSection: @Composable () -> Unit = {
        Column(verticalArrangement = Arrangement.spacedBy(spacing.sectionGap)) {
          // Step 1: Select Lab Panel
          SectionCard(modifier = Modifier.testTag("labs_panel_selector")) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Science, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                Text(
                  text = "گام ۱ · انتخاب نوع آزمایش",
                  style = MaterialTheme.typography.titleSmall,
                  fontWeight = FontWeight.Bold,
                  color = colors.ink,
                )
              }
              OutlinedButton(
                onClick = {
                  entryInputs.clear()
                  panel.parameters.forEach { param ->
                    entryInputs[param.id] = LabParameterEntryInput(param.id, unitText = param.commonUnits.firstOrNull().orEmpty())
                  }
                  checkedRedFlagIds.clear()
                  labDateFa = ""
                  samplingOrNotesFa = ""
                },
                modifier = Modifier.minimumInteractiveComponentSize().testTag("labs_reset_btn"),
              ) {
                Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("پاک کردن")
              }
            }

            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
              PediatricLabReview.PANELS.forEach { p ->
                val selected = p.id == selectedPanelId
                FilterChip(
                  selected = selected,
                  onClick = { selectedPanelId = p.id },
                  label = { Text(p.titleFa, style = MaterialTheme.typography.labelMedium) },
                  colors =
                    FilterChipDefaults.filterChipColors(
                      containerColor = cardSurface,
                      selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                      selectedLabelColor = MaterialTheme.colorScheme.primary,
                    ),
                  modifier = Modifier.minimumInteractiveComponentSize().testTag("lab_panel_${p.id.id}"),
                )
              }
            }

            TextButton(
              onClick = { showAgeContext = !showAgeContext },
              modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize(),
            ) {
              Text(
                text = "نکته سنی و آزمایشگاهی این پنل",
                style = MaterialTheme.typography.labelMedium,
                modifier = Modifier.weight(1f),
              )
              Icon(
                imageVector = if (showAgeContext) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                contentDescription = if (showAgeContext) "بستن نکته سنی" else "نمایش نکته سنی",
              )
            }
            if (showAgeContext) {
              Text(
                text = panel.ageContextWarningFa,
                style = MaterialTheme.typography.bodySmall,
                color = colors.muted,
              )
            }
          }

          // Step 2: Urgent Red-Flag Screening
          SectionCard(modifier = Modifier.testTag("labs_redflags_card")) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = dangerAccent, modifier = Modifier.size(20.dp))
              Text(
                text = "گام ۲ · غربالگری نشانه‌های خطر فوری",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = dangerAccent,
              )
            }
            PediatricLabReview.RED_FLAGS.forEach { rf ->
              val checked = checkedRedFlagIds[rf.id] == true
              Surface(
                onClick = { checkedRedFlagIds[rf.id] = !checked },
                color =
                  if (checked) manoTintedSurface(DangerSurface, DarkCoral, lightAlpha = 0.9f, darkAlpha = 0.2f)
                  else colors.background,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (checked) dangerAccent else borderColor),
                modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("lab_redflag_${rf.id}"),
              ) {
                Row(
                  modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                  Checkbox(
                    checked = checked,
                    onCheckedChange = { checkedRedFlagIds[rf.id] = it },
                  )
                  Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(rf.labelFa, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold, color = colors.ink)
                    if (checked) {
                      Text(rf.urgentAdviceFa, style = MaterialTheme.typography.labelSmall, color = dangerAccent)
                    }
                  }
                }
              }
            }
          }

          // Step 3: Parameter Entry with Required Printed Lab Reference Range
          SectionCard(modifier = Modifier.testTag("labs_entries_card")) {
            Text(
              text = "گام ۳ · ثبت مقدار نتیجه و بازه مرجع چاپ‌شده برگه",
              style = MaterialTheme.typography.titleSmall,
              fontWeight = FontWeight.Bold,
              color = colors.ink,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
              OutlinedTextField(
                value = labDateFa,
                onValueChange = { labDateFa = it },
                label = { Text("تاریخ آزمایش (اختیاری)") },
                singleLine = true,
                modifier = Modifier.weight(1f),
              )
              OutlinedTextField(
                value = samplingOrNotesFa,
                onValueChange = { samplingOrNotesFa = it },
                label = { Text("یادداشت / روش نمونه") },
                singleLine = true,
                modifier = Modifier.weight(1f),
              )
            }

            panel.parameters.forEach { param ->
              val current = entryInputs[param.id] ?: LabParameterEntryInput(param.id, unitText = param.commonUnits.firstOrNull().orEmpty())
              val eval = reviewResult.evaluations.firstOrNull { it.parameterId == param.id }
              val statusTint =
                when (eval?.comparison) {
                  LabRangeComparison.BELOW_LAB_REF, LabRangeComparison.ABOVE_LAB_REF -> cautionAccent
                  LabRangeComparison.REQUIRES_LAB_RANGE -> dangerAccent
                  LabRangeComparison.WITHIN_LAB_REF -> successAccent
                  else -> colors.muted
                }
              val statusBg =
                when (eval?.comparison) {
                  LabRangeComparison.BELOW_LAB_REF, LabRangeComparison.ABOVE_LAB_REF ->
                    manoTintedSurface(CautionSurface, DarkGold, lightAlpha = 0.9f, darkAlpha = 0.16f)
                  LabRangeComparison.REQUIRES_LAB_RANGE ->
                    manoTintedSurface(DangerSurface, DarkCoral, lightAlpha = 0.9f, darkAlpha = 0.16f)
                  LabRangeComparison.WITHIN_LAB_REF ->
                    manoTintedSurface(SuccessSurface, DarkSage, lightAlpha = 0.9f, darkAlpha = 0.16f)
                  else -> colors.background
                }

              Surface(
                color = colors.background,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, borderColor),
                modifier = Modifier.fillMaxWidth().testTag("lab_param_${param.id}"),
              ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                  ) {
                    Text(param.labelFa, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = colors.ink)
                    if (eval != null) {
                      Surface(
                        color = statusBg,
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, statusTint.copy(alpha = 0.45f)),
                      ) {
                        Text(
                          text = eval.statusLabelFa,
                          style = MaterialTheme.typography.labelSmall,
                          fontWeight = FontWeight.Bold,
                          color = statusTint,
                          modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                        )
                      }
                    }
                  }
                  Text(param.parentGuidanceFa, style = MaterialTheme.typography.bodySmall, color = colors.muted)

                  if (param.commonUnits.size > 1) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                      param.commonUnits.forEach { u ->
                        FilterChip(
                          selected = current.unitText == u,
                          onClick = { entryInputs[param.id] = current.copy(unitText = u) },
                          label = { Text(u, style = MaterialTheme.typography.labelSmall) },
                          modifier = Modifier.minimumInteractiveComponentSize(),
                        )
                      }
                    }
                  }

                  Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedTextField(
                      value = current.measuredValueText,
                      onValueChange = { entryInputs[param.id] = current.copy(measuredValueText = it) },
                      label = { Text("نتیجه (${current.unitText})") },
                      singleLine = true,
                      modifier = Modifier.weight(1f).testTag("lab_val_${param.id}"),
                    )
                    OutlinedTextField(
                      value = current.refMinText,
                      onValueChange = { entryInputs[param.id] = current.copy(refMinText = it) },
                      label = { Text("حداقل مرجع") },
                      singleLine = true,
                      modifier = Modifier.weight(1f).testTag("lab_min_${param.id}"),
                    )
                    OutlinedTextField(
                      value = current.refMaxText,
                      onValueChange = { entryInputs[param.id] = current.copy(refMaxText = it) },
                      label = { Text("حداکثر مرجع") },
                      singleLine = true,
                      modifier = Modifier.weight(1f).testTag("lab_max_${param.id}"),
                    )
                  }

                  if (eval != null && eval.comparison != LabRangeComparison.INCOMPLETE) {
                    Text(eval.noteFa, style = MaterialTheme.typography.bodySmall, color = statusTint)
                  }
                }
              }
            }
          }
        }
      }

      if (isWideLayout) {
        item {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(spacing.sectionGap),
            verticalAlignment = Alignment.Top,
          ) {
            Column(modifier = Modifier.weight(1.25f)) { formSection() }
            Column(modifier = Modifier.weight(1f)) { summaryAndHistoryContent() }
          }
        }
      } else {
        item { formSection() }
        item { summaryAndHistoryContent() }
      }
    }
  }
}
