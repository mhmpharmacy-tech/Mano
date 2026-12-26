package com.example.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddPhotoAlternate
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.automirrored.rounded.CompareArrows
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Inventory2
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import kotlinx.coroutines.delay
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.domain.util.PersianNormalizer
import com.example.ui.theme.ManoColorFamily
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface

const val MAX_ATLAS_COMPARE_ITEMS = 3

/** Pure selection helper enforcing max 3 unique keys while preserving insertion order. */
fun toggleAtlasCompareSelection(
    current: List<String>,
    key: String,
    maxItems: Int = MAX_ATLAS_COMPARE_ITEMS,
): Pair<List<String>, Boolean> {
    if (key in current) return (current - key) to true
    if (current.size >= maxItems) return current to false
    return (current + key) to true
}

internal data class AtlasCompareItem(
    val key: String,
    val name: String,
    val categoryLabel: String,
    val visual: PublishedNativeVisual?,
    val profile: CatalogReferenceProfile?,
    val fallbackActive: String,
    val fallbackForm: String,
    val fallbackStrength: String,
    val fallbackPack: String,
    val fallbackMaker: String,
)

/**
 * Pure-white photo stage that is directly tappable to add/remove a product
 * from the comparison tray (up to 3 items). Minimum 48.dp touch targets enforced.
 */
@Composable
internal fun AtlasSelectablePhotoStage(
    productName: String,
    productKey: String,
    visual: PublishedNativeVisual?,
    isSelected: Boolean,
    selectionOrder: Int?,
    onToggleSelect: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val activeFam = atlasDomainColor(AtlasInfoDomain.ACTIVE)
    val haptics = LocalHapticFeedback.current
    val scale by animateFloatAsState(
        targetValue = if (isSelected) 0.985f else 1f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessMedium,
        ),
        label = "atlas_photo_select_scale",
    )
    val borderColor = if (isSelected) activeFam.accent else manoBorderColor()
    val borderWidth = if (isSelected) 2.dp else 1.dp

    val a11yLabel = if (isSelected) {
        "$productName انتخاب شده برای مقایسه؛ برای حذف لمس کنید"
    } else {
        "انتخاب $productName برای مقایسه با لمس عکس"
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 140.dp)
            .scale(scale)
            .clip(RoundedCornerShape(14.dp))
            .background(ManoTheme.colors.packshotStage)
            .clickable(role = Role.Checkbox) {
                haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onToggleSelect()
            }
            .semantics {
                selected = isSelected
                contentDescription = a11yLabel
            }
            .testTag("atlas_photo_select_$productKey"),
    ) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = if (visual != null) Color.White else ManoTheme.colors.packshotStage,
            border = BorderStroke(borderWidth, borderColor),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(10.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 112.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    if (visual != null) {
                        val rendered = PublishedNativePackagePhoto(visual)
                        if (!rendered) {
                            AtlasPhotoFallbackContent()
                        }
                    } else {
                        AtlasPhotoFallbackContent()
                    }
                }
                if (visual != null && visual.productKey != productKey) {
                    Text(
                        text = "مرجع تصویری مرتبط: ${visual.name}؛ عکس دقیق محصول انتخابی نیست.",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                    )
                }
            }
        }

        // Top corner selection indicator pill
        Surface(
            shape = RoundedCornerShape(999.dp),
            color = if (isSelected) activeFam.accent else manoCardSurface().copy(alpha = 0.94f),
            border = BorderStroke(1.dp, if (isSelected) activeFam.accent else manoBorderColor()),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(8.dp),
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = if (isSelected) Icons.Rounded.Check else Icons.Rounded.AddPhotoAlternate,
                    contentDescription = null,
                    tint = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(14.dp),
                )
                val badgeText = if (isSelected && selectionOrder != null) {
                    "انتخاب ${PersianNormalizer.toPersianDigits(selectionOrder.toString())}"
                } else {
                    "مقایسه با عکس"
                }
                Text(
                    text = badgeText,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun AtlasPhotoFallbackContent() {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
        modifier = Modifier.padding(vertical = 12.dp),
    ) {
        Icon(
            imageVector = Icons.Rounded.Inventory2,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.65f),
            modifier = Modifier.size(34.dp),
        )
        Text(
            text = "مرجع تصویری در این نسخه موجود نیست",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )
        Text(
            text = "برای افزودن به مقایسه، همین کادر را لمس کنید",
            style = MaterialTheme.typography.labelSmall,
            color = ManoTheme.colors.cyan.accentInk,
            textAlign = TextAlign.Center,
        )
    }
}

/**
 * Persistent floating comparison tray anchored at the bottom of the Atlas screen.
 * Appears smoothly when >= 1 product photo is selected.
 */
@Composable
internal fun AtlasFloatingCompareBar(
    pickedItems: List<AtlasCompareItem>,
    onRemove: (String) -> Unit,
    onClearAll: () -> Unit,
    onCompare: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val activeFam = atlasDomainColor(AtlasInfoDomain.ACTIVE)
    val haptics = LocalHapticFeedback.current
    val isReady = pickedItems.size >= 2
    val ctaPulse = remember { Animatable(1f) }

    // One-shot spring readiness pulse when the user reaches >= 2 selected products.
    LaunchedEffect(isReady) {
        if (isReady) {
            ctaPulse.snapTo(1f)
            ctaPulse.animateTo(
                targetValue = 1.035f,
                animationSpec = tween(durationMillis = 120),
            )
            ctaPulse.animateTo(
                targetValue = 1f,
                animationSpec = spring(
                    dampingRatio = Spring.DampingRatioLowBouncy,
                    stiffness = Spring.StiffnessMediumLow,
                ),
            )
        }
    }

    AnimatedVisibility(
        visible = pickedItems.isNotEmpty(),
        enter = slideInVertically(
            animationSpec = spring(
                dampingRatio = Spring.DampingRatioLowBouncy,
                stiffness = Spring.StiffnessMediumLow,
            ),
            initialOffsetY = { it + (it / 4) },
        ) + fadeIn(animationSpec = tween(durationMillis = 220)) + scaleIn(
            initialScale = 0.94f,
            animationSpec = spring(
                dampingRatio = Spring.DampingRatioLowBouncy,
                stiffness = Spring.StiffnessMedium,
            ),
        ),
        exit = slideOutVertically(
            animationSpec = tween(durationMillis = 180),
            targetOffsetY = { it },
        ) + fadeOut(animationSpec = tween(durationMillis = 150)),
        modifier = modifier,
    ) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = manoCardSurface(),
            shadowElevation = 8.dp,
            border = BorderStroke(1.2.dp, activeFam.border),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp)
                .testTag("native_atlas_floating_compare_bar"),
        ) {
            Column(
                modifier = Modifier
                    .animateContentSize(
                        animationSpec = spring(
                            dampingRatio = Spring.DampingRatioNoBouncy,
                            stiffness = Spring.StiffnessMedium,
                        ),
                    )
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            text = "انتخاب‌شده برای مقایسه:",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = activeFam.accentInk,
                        )
                        AnimatedContent(
                            targetState = pickedItems.size,
                            transitionSpec = {
                                val slideDir = if (targetState > initialState) -1 else 1
                                (slideInVertically(
                                    animationSpec = spring(
                                        dampingRatio = Spring.DampingRatioLowBouncy,
                                        stiffness = Spring.StiffnessMedium,
                                    ),
                                ) { it * slideDir } + fadeIn(tween(160))) togetherWith
                                    (slideOutVertically(tween(140)) { -it * slideDir } + fadeOut(tween(120)))
                            },
                            label = "atlas_compare_count_flip",
                        ) { count ->
                            Text(
                                text = PersianNormalizer.toPersianDigits(count.toString()),
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.ExtraBold,
                                color = activeFam.accent,
                            )
                        }
                        Text(
                            text = "از ${PersianNormalizer.toPersianDigits(MAX_ATLAS_COMPARE_ITEMS.toString())}",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = activeFam.accentInk,
                        )
                    }
                    IconButton(
                        onClick = {
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            onClearAll()
                        },
                        modifier = Modifier.testTag("native_atlas_clear_compare"),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.DeleteOutline,
                            contentDescription = "پاک کردن همه انتخاب‌ها",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }

                // Miniature photo thumbnails row with staggered spring pop-in
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    pickedItems.forEachIndexed { index, item ->
                        key(item.key) {
                            AtlasAnimatedCompareSlot(
                                item = item,
                                index = index,
                                activeFam = activeFam,
                                onRemove = {
                                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onRemove(item.key)
                                },
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }
                    repeat((MAX_ATLAS_COMPARE_ITEMS - pickedItems.size).coerceAtLeast(0)) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
                            border = BorderStroke(1.dp, manoBorderColor()),
                            modifier = Modifier
                                .weight(1f)
                                .height(74.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = "+ عکس",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }

                Button(
                    onClick = onCompare,
                    enabled = isReady,
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp)
                        .graphicsLayer {
                            scaleX = ctaPulse.value
                            scaleY = ctaPulse.value
                        }
                        .testTag("native_atlas_compare"),
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.CompareArrows,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(Modifier.width(6.dp))
                    AnimatedContent(
                        targetState = pickedItems.size,
                        transitionSpec = { fadeIn(tween(150)) togetherWith fadeOut(tween(120)) },
                        label = "atlas_compare_cta_text",
                    ) { count ->
                        Text(
                            text = if (count >= 2) {
                                "مقایسه اکنون (${PersianNormalizer.toPersianDigits(count.toString())} محصول)"
                            } else {
                                "حداقل ۲ محصول را از روی عکس انتخاب کنید"
                            },
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AtlasAnimatedCompareSlot(
    item: AtlasCompareItem,
    index: Int,
    activeFam: ManoColorFamily,
    onRemove: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val slotScale = remember { Animatable(0.72f) }
    val slotAlpha = remember { Animatable(0f) }

    LaunchedEffect(item.key) {
        delay(index * 45L)
        slotAlpha.animateTo(1f, animationSpec = tween(durationMillis = 160))
    }
    LaunchedEffect(item.key) {
        delay(index * 45L)
        slotScale.animateTo(
            targetValue = 1f,
            animationSpec = spring(
                dampingRatio = Spring.DampingRatioLowBouncy,
                stiffness = Spring.StiffnessMedium,
            ),
        )
    }

    Surface(
        shape = RoundedCornerShape(12.dp),
        color = activeFam.container,
        border = BorderStroke(1.dp, activeFam.border),
        modifier = modifier.graphicsLayer {
            scaleX = slotScale.value
            scaleY = slotScale.value
            alpha = slotAlpha.value
        },
    ) {
        Box(modifier = Modifier.padding(4.dp)) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 8.dp, bottom = 2.dp, start = 4.dp, end = 4.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color.White),
                    contentAlignment = Alignment.Center,
                ) {
                    val vis = item.visual
                    if (vis != null) {
                        PublishedNativePackagePhoto(vis)
                    } else {
                        Icon(
                            imageVector = Icons.Rounded.Inventory2,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(22.dp),
                        )
                    }
                }
                Text(
                    text = item.name,
                    style = MaterialTheme.typography.labelSmall,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = 2.dp),
                )
            }
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .minimumInteractiveComponentSize()
                    .size(24.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.surface)
                    .clickable(onClick = onRemove)
                    .semantics { contentDescription = "حذف ${item.name} از مقایسه" },
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.size(14.dp),
                )
            }
        }
    }
}

private enum class MultiDiffStatus { SAME_TEXT, DIFFERENT_TEXT, UNKNOWN }

private fun evaluateRowDiff(values: List<String>, normalize: (String) -> String): MultiDiffStatus {
    val unknowns = setOf("", "unknown", "نامشخص", "نامعلوم", "تأیید نشده", "تایید نشده", "-", "–", "—")
    val cleaned = values.map { normalize(it) }
    val known = cleaned.filter { v -> v !in unknowns && !v.startsWith("نامشخص") }
    if (known.size < 2) return MultiDiffStatus.UNKNOWN
    return if (known.distinct().size == 1 && known.size == values.size) {
        MultiDiffStatus.SAME_TEXT
    } else {
        MultiDiffStatus.DIFFERENT_TEXT
    }
}

/**
 * Sticky-header, color-coded 2- or 3-product comparison matrix dialog.
 * Preserves the exact 6 fixed MANO section families and highlights differences.
 */
@Composable
internal fun AtlasMultiCompareDialog(
    items: List<AtlasCompareItem>,
    normalizeText: (String) -> String,
    onClose: () -> Unit,
    onRemove: (String) -> Unit,
) {
    val activeFam = atlasDomainColor(AtlasInfoDomain.ACTIVE)
    val strengthFam = atlasDomainColor(AtlasInfoDomain.STRENGTH)
    val usageFam = atlasDomainColor(AtlasInfoDomain.USAGE)
    val safetyFam = atlasDomainColor(AtlasInfoDomain.SAFETY)
    val warnFam = atlasDomainColor(AtlasInfoDomain.WARNINGS)
    val storageFam = atlasDomainColor(AtlasInfoDomain.STORAGE)

    val horizontalScroll = rememberScrollState()
    val colWidth = if (items.size == 3) 148.dp else 168.dp

    val distinctCategories = items.map { it.categoryLabel }.distinct()

    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 20.dp)
                .heightIn(max = 680.dp)
                .testTag("native_atlas_comparison_result"),
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.AutoMirrored.Rounded.CompareArrows, contentDescription = null, tint = activeFam.accent, modifier = Modifier.size(24.dp))
                    Column(modifier = Modifier.weight(1f).padding(horizontal = 8.dp)) {
                        Text(
                            text = "مقایسه کنارهم (${PersianNormalizer.toPersianDigits(items.size.toString())} محصول)",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "یکسان بودن متن به معنی معادل‌بودن یا مجوز جایگزینی نیست.",
                            style = MaterialTheme.typography.labelSmall,
                            color = warnFam.accentInk,
                        )
                    }
                    IconButton(onClick = onClose) {
                        Icon(imageVector = Icons.Rounded.Close, contentDescription = "بستن مقایسه")
                    }
                }

                if (distinctCategories.size > 1) {
                    Surface(
                        color = warnFam.container,
                        border = BorderStroke(1.dp, warnFam.border),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 4.dp),
                    ) {
                        Row(
                            modifier = Modifier.padding(8.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(Icons.Rounded.ReportProblem, contentDescription = null, tint = warnFam.accent, modifier = Modifier.size(16.dp))
                            Text(
                                text = "محصولات انتخاب‌شده از دسته‌های متفاوت هستند؛ مقایسه فقط برای شناخت تفاوت‌ها است.",
                                style = MaterialTheme.typography.labelSmall,
                                color = warnFam.accentInk,
                            )
                        }
                    }
                }

                HorizontalDivider(color = manoBorderColor())

                // Sticky Product Photo & Name Headers (horizontally scrollable for 3 cols)
                Column(modifier = Modifier.horizontalScroll(horizontalScroll)) {
                    Row(
                        modifier = Modifier
                            .background(manoCardSurface())
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        items.forEach { item ->
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color.White,
                                border = BorderStroke(1.dp, manoBorderColor()),
                                modifier = Modifier.width(colWidth),
                            ) {
                                Column(
                                    modifier = Modifier.padding(8.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    Box(
                                        modifier = Modifier.size(58.dp),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        val vis = item.visual
                                        if (vis != null) {
                                            PublishedNativePackagePhoto(vis)
                                        } else {
                                            Icon(
                                                imageVector = Icons.Rounded.Inventory2,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                            )
                                        }
                                    }
                                    Text(
                                        text = item.name,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                        textAlign = TextAlign.Center,
                                        color = MaterialTheme.colorScheme.onSurface,
                                    )
                                    Text(
                                        text = item.categoryLabel,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                    if (items.size > 2) {
                                        IconButton(
                                            onClick = { onRemove(item.key) },
                                        ) {
                                            Icon(
                                                imageVector = Icons.Rounded.Close,
                                                contentDescription = "حذف ${item.name}",
                                                modifier = Modifier.size(16.dp),
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    HorizontalDivider(color = manoBorderColor())

                    // Scrollable attribute comparison rows grouped with the exact 6 MANO colors
                    Column(
                        modifier = Modifier
                            .verticalScroll(rememberScrollState())
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        val rows = listOf(
                            Triple("مواد مؤثره و ترکیبات", activeFam) { it: AtlasCompareItem ->
                                it.profile?.activeSummaryText ?: it.fallbackActive.ifBlank { "نامشخص" }
                            },
                            Triple("غلظت گزارش‌شده", strengthFam) { it: AtlasCompareItem ->
                                (it.profile?.reportedStrengthDisplayFa ?: it.profile?.reportedStrengthFa)
                                    ?: it.fallbackStrength.ifBlank { "نامشخص" }
                            },
                            Triple("شکل و بسته‌بندی", strengthFam) { it: AtlasCompareItem ->
                                listOfNotNull(
                                    (it.profile?.dosageFormFa ?: it.fallbackForm).takeIf(String::isNotBlank),
                                    (it.profile?.reportedPackDisplayFa ?: it.profile?.reportedPackFa ?: it.fallbackPack).takeIf(String::isNotBlank),
                                ).joinToString(" • ").ifBlank { "نامشخص" }
                            },
                            Triple("زبان برچسب جلد", strengthFam) { it: AtlasCompareItem ->
                                when (it.profile?.labelScriptPriority) {
                                    "persian_primary" -> "برچسب فارسی ثبت‌شده"
                                    "non_persian_reference" -> "نمای مرجع غیرفارسی"
                                    else -> "نیازمند بررسی بصری زبان جلد"
                                }
                            },
                            Triple("سازنده و صاحب پروانه", strengthFam) { it: AtlasCompareItem ->
                                it.profile?.makerSummaryText ?: it.fallbackMaker.ifBlank { "نامشخص" }
                            },
                            Triple("نحوه مصرف و رده سنی", usageFam) { it: AtlasCompareItem ->
                                val age = it.profile?.ageGroupFa?.takeIf { s -> !s.startsWith("نامشخص") }
                                listOfNotNull(it.profile?.administrationFa, age).joinToString(" | ").ifBlank { "نامشخص" }
                            },
                            Triple("ایمنی، تداخلات و فاویسم", safetyFam) { it: AtlasCompareItem ->
                                it.profile?.g6pdRiskFa?.let { g -> "G6PD: $g — ${it.profile.interactionsFa}" }
                                    ?: it.profile?.interactionsFa ?: "نامشخص"
                            },
                            Triple("هشدارها، فراخوان و تعارض", warnFam) { it: AtlasCompareItem ->
                                listOfNotNull(
                                    it.profile?.recallNoticeFa,
                                    it.profile?.identityConflictFa,
                                    it.profile?.warningsFa,
                                ).joinToString(" | ").ifBlank { "نامشخص" }
                            },
                            Triple("شرایط نگهداری", storageFam) { it: AtlasCompareItem ->
                                it.profile?.storageFa ?: "نامشخص"
                            },
                        )

                        rows.forEach { (label, family, getter) ->
                            val values = items.map(getter)
                            val diff = evaluateRowDiff(values, normalizeText)
                            val badgeText = when (diff) {
                                MultiDiffStatus.SAME_TEXT -> "متن یکسان؛ تأیید نشده"
                                MultiDiffStatus.DIFFERENT_TEXT -> "متفاوت؛ نیازمند بررسی"
                                MultiDiffStatus.UNKNOWN -> "اطلاعات کافی نیست"
                            }
                            val badgeFamily = when (diff) {
                                MultiDiffStatus.DIFFERENT_TEXT -> warnFam
                                MultiDiffStatus.SAME_TEXT -> activeFam
                                MultiDiffStatus.UNKNOWN -> safetyFam
                            }
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = family.container,
                                border = BorderStroke(1.dp, family.border),
                            ) {
                                Column(
                                    modifier = Modifier.padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            text = label,
                                            style = MaterialTheme.typography.labelMedium,
                                            fontWeight = FontWeight.Bold,
                                            color = family.accentInk,
                                        )
                                        Spacer(Modifier.width(8.dp))
                                        AtlasFamilyPill(label = badgeText, family = badgeFamily)
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        values.forEach { value ->
                                            Surface(
                                                shape = RoundedCornerShape(8.dp),
                                                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.85f),
                                                border = BorderStroke(0.8.dp, family.border),
                                                modifier = Modifier.width(colWidth),
                                            ) {
                                                Text(
                                                    text = value,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurface,
                                                    modifier = Modifier.padding(8.dp),
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                HorizontalDivider(color = manoBorderColor())
                OutlinedButton(
                    onClick = onClose,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp)
                        .heightIn(min = 48.dp),
                ) {
                    Text("بستن مقایسه")
                }
            }
        }
    }
}
