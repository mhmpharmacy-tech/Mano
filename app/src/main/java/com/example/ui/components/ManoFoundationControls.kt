package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.ManoIdentityPalette
import com.example.ui.theme.ManoTheme

/**
 * Standardized 48dp icon action button using restrained 14.dp corner radius and subtle border.
 */
@Composable
fun ManoIconButton(
  icon: ImageVector,
  contentDescription: String,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  enabled: Boolean = true,
  selected: Boolean = false,
  tint: Color = MaterialTheme.colorScheme.primary,
  testTag: String = "mano_icon_button",
) {
  val colors = ManoTheme.colors
  val haptic = LocalHapticFeedback.current
  val interactionSource = remember { MutableInteractionSource() }
  val isPressed by interactionSource.collectIsPressedAsState()
  val pressScale by animateFloatAsState(
    targetValue = if (isPressed && enabled) 0.93f else 1f,
    animationSpec = spring(dampingRatio = 0.72f, stiffness = 580f),
    label = "manoIconButtonScale",
  )
  val containerColor = if (selected) colors.sage.container else colors.glassSurface
  val borderColor = if (selected) colors.sage.accent.copy(alpha = 0.45f) else colors.border
  val resolvedTint = if (enabled) tint else colors.muted.copy(alpha = 0.48f)

  IconButton(
    onClick = {
      haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
      onClick()
    },
    enabled = enabled,
    interactionSource = interactionSource,
    modifier = modifier
      .minimumInteractiveComponentSize()
      .size(48.dp)
      .graphicsLayer {
        scaleX = pressScale
        scaleY = pressScale
      }
      .testTag(testTag),
  ) {
    Surface(
      color = containerColor,
      shape = ManoComponentDefaults.ButtonShape,
      border = BorderStroke(ManoComponentDefaults.SubtleBorderWidth, borderColor),
      modifier = Modifier.size(40.dp),
    ) {
      Box(contentAlignment = Alignment.Center) {
        Icon(
          imageVector = icon,
          contentDescription = contentDescription,
          tint = resolvedTint,
          modifier = Modifier.size(20.dp),
        )
      }
    }
  }
}

/**
 * Standardized text input field with RTL label/supporting text, optional LTR value direction
 * for numeric doses or Latin medicine names, and explicit error/success states.
 */
@Composable
fun ManoInput(
  value: String,
  onValueChange: (String) -> Unit,
  label: String,
  modifier: Modifier = Modifier,
  placeholder: String? = null,
  supportingText: String? = null,
  errorText: String? = null,
  isSuccess: Boolean = false,
  enabled: Boolean = true,
  readOnly: Boolean = false,
  singleLine: Boolean = true,
  forceLtrValue: Boolean = false,
  visualTransformation: VisualTransformation = VisualTransformation.None,
  leadingIcon: ImageVector? = null,
  trailingIcon: (@Composable () -> Unit)? = null,
  keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
  keyboardActions: KeyboardActions = KeyboardActions.Default,
  testTag: String = "mano_input",
  inputModifier: Modifier = Modifier,
) {
  val colors = ManoTheme.colors
  val isError = !errorText.isNullOrBlank()
  val textStyle =
    if (forceLtrValue) {
      MaterialTheme.typography.bodyMedium.copy(textDirection = TextDirection.Ltr)
    } else {
      MaterialTheme.typography.bodyMedium
    }

  val activeBorderColor =
    when {
      isError -> colors.coral.accent
      isSuccess -> colors.sage.accent
      else -> MaterialTheme.colorScheme.primary
    }

  Column(
    modifier = modifier.fillMaxWidth(),
    verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.xxs),
  ) {
    OutlinedTextField(
      value = value,
      onValueChange = onValueChange,
      enabled = enabled,
      readOnly = readOnly,
      singleLine = singleLine,
      isError = isError,
      textStyle = textStyle,
      label = { Text(text = label, style = MaterialTheme.typography.bodySmall) },
      placeholder = placeholder?.let { { Text(text = it, style = MaterialTheme.typography.bodySmall, color = colors.muted) } },
      leadingIcon = leadingIcon?.let { { Icon(imageVector = it, contentDescription = null, modifier = Modifier.size(20.dp)) } },
      trailingIcon = trailingIcon,
      keyboardOptions = keyboardOptions,
      keyboardActions = keyboardActions,
      visualTransformation = visualTransformation,
      shape = ManoComponentDefaults.ButtonShape,
      colors = OutlinedTextFieldDefaults.colors(
        focusedContainerColor = colors.card,
        unfocusedContainerColor = if (colors.isDark) colors.elevated else colors.background,
        disabledContainerColor = colors.background,
        errorContainerColor = colors.coral.container.copy(alpha = 0.42f),
        focusedBorderColor = activeBorderColor,
        unfocusedBorderColor = if (isSuccess) colors.olive.accent else colors.border,
        errorBorderColor = colors.coral.accent,
        focusedLabelColor = activeBorderColor,
        unfocusedLabelColor = colors.muted,
        focusedLeadingIconColor = activeBorderColor,
        unfocusedLeadingIconColor = colors.muted,
        focusedTextColor = colors.ink,
        unfocusedTextColor = colors.ink,
      ),
      modifier = inputModifier
        .fillMaxWidth()
        .heightIn(min = 56.dp)
        .testTag(testTag),
    )

    val caption = errorText ?: supportingText
    if (!caption.isNullOrBlank()) {
      Text(
        text = caption,
        style = MaterialTheme.typography.bodySmall,
        color = when {
          isError -> colors.coral.accentInk
          isSuccess -> colors.sage.accentInk
          else -> colors.muted
        },
        modifier = Modifier.padding(horizontal = 4.dp),
      )
    }
  }
}

/**
 * Standardized accessible selector dropdown using restrained corner radius and 48dp targets.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun <T> ManoSelect(
  label: String,
  options: List<T>,
  selectedOption: T?,
  onOptionSelected: (T) -> Unit,
  optionLabel: (T) -> String,
  modifier: Modifier = Modifier,
  enabled: Boolean = true,
  errorText: String? = null,
  testTag: String = "mano_select",
) {
  var expanded by remember { mutableStateOf(false) }

  ExposedDropdownMenuBox(
    expanded = expanded && enabled,
    onExpandedChange = { if (enabled) expanded = !expanded },
    modifier = modifier.fillMaxWidth(),
  ) {
    ManoInput(
      value = selectedOption?.let(optionLabel).orEmpty(),
      onValueChange = {},
      label = label,
      readOnly = true,
      enabled = enabled,
      errorText = errorText,
      trailingIcon = {
        Icon(
          imageVector = Icons.Rounded.KeyboardArrowDown,
          contentDescription = null,
          modifier = Modifier.size(20.dp),
        )
      },
      testTag = testTag,
      modifier = Modifier.menuAnchor(MenuAnchorType.PrimaryNotEditable, enabled),
    )

    ExposedDropdownMenu(
      expanded = expanded && enabled,
      onDismissRequest = { expanded = false },
    ) {
      options.forEach { option ->
        DropdownMenuItem(
          text = {
            Text(
              text = optionLabel(option),
              style = MaterialTheme.typography.bodyMedium,
              maxLines = 2,
              overflow = TextOverflow.Ellipsis,
            )
          },
          onClick = {
            onOptionSelected(option)
            expanded = false
          },
          modifier = Modifier.heightIn(min = 48.dp),
        )
      }
    }
  }
}

/**
 * High-contrast clinical alert banner aligned strictly to semantic safety colors.
 */
@Composable
fun ManoClinicalAlert(
  title: String,
  message: String,
  severity: AlertSeverity,
  modifier: Modifier = Modifier,
  actionLabel: String? = null,
  onAction: (() -> Unit)? = null,
  testTag: String = "mano_clinical_alert",
) {
  val isDark = LocalManoDarkTheme.current
  val colors = ManoTheme.colors
  val (container, ink, border, icon) =
    when (severity) {
      AlertSeverity.DANGER -> Quad(colors.coral.container, colors.coral.accentInk, colors.coral.border, Icons.Rounded.WarningAmber)
      AlertSeverity.CAUTION -> Quad(
        colors.gold.container,
        colors.gold.accentInk,
        if (isDark) colors.gold.border else ManoIdentityPalette.Caution.copy(alpha = 0.36f),
        Icons.Rounded.ErrorOutline,
      )
      AlertSeverity.INFO -> Quad(colors.sky.container, colors.sky.accentInk, colors.sky.border, Icons.Rounded.Info)
      AlertSeverity.SUCCESS -> Quad(colors.sage.container, colors.sage.accentInk, colors.sage.border, Icons.Rounded.CheckCircle)
    }

  Surface(
    color = container,
    shape = ManoComponentDefaults.ButtonShape,
    border = BorderStroke(ManoComponentDefaults.SubtleBorderWidth, border),
    modifier = modifier.fillMaxWidth().testTag(testTag),
  ) {
    Column(
      modifier = Modifier.fillMaxWidth().padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sm),
    ) {
      Row(
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sm),
      ) {
        Icon(
          imageVector = icon,
          contentDescription = null,
          tint = ink,
          modifier = Modifier.size(20.dp).padding(top = 2.dp),
        )
        Column(
          modifier = Modifier.weight(1f),
          verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.xxs),
        ) {
          Text(
            text = title,
            style = MaterialTheme.typography.titleSmall,
            color = ink,
          )
          Text(
            text = message,
            style = MaterialTheme.typography.bodySmall,
            color = colors.ink,
          )
        }
      }
      if (!actionLabel.isNullOrBlank() && onAction != null) {
        ManoButton(
          text = actionLabel,
          onClick = onAction,
          variant = if (severity == AlertSeverity.DANGER) ManoButtonVariant.Destructive else ManoButtonVariant.Secondary,
          testTag = "${testTag}_action",
        )
      }
    }
  }
}

private data class Quad<A, B, C, D>(val first: A, val second: B, val third: C, val fourth: D)

/**
 * Standardized confirmation / clinical review modal dialog with restrained radius and 48dp buttons.
 */
@Composable
fun ManoDialog(
  title: String,
  onDismissRequest: () -> Unit,
  confirmLabel: String,
  onConfirm: () -> Unit,
  modifier: Modifier = Modifier,
  dismissLabel: String? = null,
  destructive: Boolean = false,
  confirmEnabled: Boolean = true,
  confirmLoading: Boolean = false,
  dismissEnabled: Boolean = true,
  confirmTestTag: String? = null,
  dismissTestTag: String? = null,
  icon: ImageVector? = null,
  testTag: String = "mano_dialog",
  body: @Composable ColumnScope.() -> Unit,
) {
  val colors = ManoTheme.colors
  AlertDialog(
    onDismissRequest = onDismissRequest,
    shape = ManoComponentDefaults.CardShape,
    containerColor = colors.card,
    titleContentColor = colors.ink,
    textContentColor = colors.ink,
    icon = icon?.let {
      {
        Icon(
          imageVector = it,
          contentDescription = null,
          tint = if (destructive) colors.coral.accentInk else MaterialTheme.colorScheme.primary,
          modifier = Modifier.size(28.dp),
        )
      }
    },
    title = {
      Text(
        text = title,
        style = MaterialTheme.typography.titleMedium,
      )
    },
    text = {
      Column(
        verticalArrangement = Arrangement.spacedBy(ManoTheme.spacing.sm),
        content = body,
      )
    },
    confirmButton = {
      ManoButton(
        text = confirmLabel,
        onClick = onConfirm,
        variant = if (destructive) ManoButtonVariant.Destructive else ManoButtonVariant.Primary,
        enabled = confirmEnabled,
        loading = confirmLoading,
        testTag = confirmTestTag ?: "${testTag}_confirm",
      )
    },
    dismissButton = dismissLabel?.let { label ->
      {
        ManoButton(
          text = label,
          onClick = onDismissRequest,
          variant = ManoButtonVariant.Outlined,
          enabled = dismissEnabled,
          testTag = dismissTestTag ?: "${testTag}_dismiss",
        )
      }
    },
    modifier = modifier.testTag(testTag),
  )
}

@Composable
fun ManoLoadingState(
  message: String,
  modifier: Modifier = Modifier,
  testTag: String = "mano_loading_state",
) {
  ManoCard(
    tone = ManoCardTone.Surface,
    modifier = modifier,
    testTag = testTag,
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.md),
      modifier = Modifier.semantics { contentDescription = message },
    ) {
      CircularProgressIndicator(
        modifier = Modifier.size(24.dp),
        strokeWidth = 2.6.dp,
        color = MaterialTheme.colorScheme.primary,
      )
      Text(
        text = message,
        style = MaterialTheme.typography.bodyMedium,
        color = ManoTheme.colors.ink,
      )
    }
  }
}

@Composable
fun ManoErrorState(
  title: String,
  message: String,
  onRetry: (() -> Unit)? = null,
  retryLabel: String = "تلاش مجدد",
  modifier: Modifier = Modifier,
  testTag: String = "mano_error_state",
) {
  ManoClinicalAlert(
    title = title,
    message = message,
    severity = AlertSeverity.DANGER,
    actionLabel = if (onRetry != null) retryLabel else null,
    onAction = onRetry,
    modifier = modifier,
    testTag = testTag,
  )
}

@Composable
fun ManoOfflineState(
  title: String = "حالت آفلاین فعال است",
  message: String = "اتصال به سرور برقرار نیست. راهنماهای ذخیره‌شده قابل مطالعه است اما هیچ ثبت دارو یا ارسال پرونده‌ای بدون اتصال تأیید نمی‌شود.",
  onRetry: (() -> Unit)? = null,
  retryLabel: String = "بررسی اتصال",
  modifier: Modifier = Modifier,
  testTag: String = "mano_offline_state",
) {
  ManoCard(
    tone = ManoCardTone.Caution,
    title = title,
    subtitle = message,
    headerIcon = Icons.Rounded.CloudOff,
    modifier = modifier,
    testTag = testTag,
  ) {
    if (onRetry != null) {
      ManoButton(
        text = retryLabel,
        onClick = onRetry,
        variant = ManoButtonVariant.Secondary,
        leadingIcon = Icons.Rounded.Refresh,
        testTag = "${testTag}_retry",
      )
    }
  }
}
