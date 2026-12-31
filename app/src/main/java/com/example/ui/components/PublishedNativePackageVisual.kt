package com.example.ui.components

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.BorderStroke
import androidx.compose.ui.draw.clip
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import java.security.MessageDigest
import org.json.JSONObject

internal data class PublishedNativeVisual(
    val productKey: String, val name: String, val kind: String,
    val sha256: String, val assetPath: String, val bytes: ByteArray
) {
    val caption: String get() = when (kind) {
        "manufacturer_visual" -> "تصویر رسمی سازنده"
        "reference_reconstruction" -> "بازسازی تصویری بسته · متن برچسب معتبر نیست"
        "photographic_reference" -> "عکس بسته‌بندی"
        else -> "مرجع تصویری بسته"
    }
}

private data class AliasPin(val key: String, val sha: String, val path: String, val kind: String)
private val publicAliases = mapOf(
    "base:pharmanutra-sideral-gocce" to AliasPin("variant:var_iron_sideral", "f00d3c3c9b9d05c64fbbac251f0950f7562ca7abbdbf926e99916bce946ea324", "/assets/images/products/sideral-gocce.webp", "photographic_reference"),
    "family:dayonix-irofix-syrup-150" to AliasPin("variant:var_iron_irofix_syrup", "b3ef359b7c016d757a543b97723871e80945249ab01ad633f0edd098afaecd19", "/assets/images/products/irofix-syrup-150.webp", "photographic_reference"),
    "base:kharazmi-calcicare" to AliasPin("family:kharazmi-calcicare-200", "60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d", "/assets/images/published-products/60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d.png", "package_reference")
)

/** Exact published keys only. A malformed/duplicate direct entry cannot fall back to an alias. */
internal fun publicNativePackageName(key: String, name: String): String =
  if (key == "family:nan-expertpro-lf") name.replace(Regex("\\s*—\\s*مستقل از AL\\s*110\\s*$", RegexOption.IGNORE_CASE), "") else name

internal fun readPublishedNativeVisual(
    registry: JSONObject, origin: String, id: String, read: (String) -> ByteArray
): PublishedNativeVisual? = runCatching {
    require(origin in setOf("base", "family") && id.isNotBlank())
    require(registry.opt("schemaVersion") == 1 && registry.optString("publicationScope") == "package_visual_only")
    val rows = registry.getJSONArray("entries")
    val key = "$origin:$id"
    fun entries(k: String) = (0 until rows.length()).mapNotNull { rows.optJSONObject(it) }.filter { it.opt("productKey") == k }
    val direct = entries(key)
    val pin = if (direct.isEmpty()) publicAliases[key] else null
    val entry = (if (pin == null) direct else entries(pin.key)).single()
    val hash = entry.getString("sha256")
    val path = entry.getString("path")
    val kind = entry.getString("visualKind")
    val name = publicNativePackageName(entry.getString("productKey"), entry.getString("name"))
    require(Regex("[a-f0-9]{64}").matches(hash) && name.isNotBlank())
    require(kind in setOf("manufacturer_visual", "reference_reconstruction", "package_reference", "photographic_reference"))
    require(entry.opt("clinicalApprovalGranted") == false)
    require(!entry.has("labelTextVerified") || entry.opt("labelTextVerified") == false)
    require(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}").matches(entry.getString("publicationAuthorizedOn")))
    if (pin != null) {
        require(hash == pin.sha && path == pin.path && kind == pin.kind)
        if (pin.key.startsWith("variant:")) require(entry.optString("publicationAuthorizedOn") == "2026-12-13")
    } else {
        require(Regex("/assets/images/published-products/$hash\\.(webp|jpg|png)").matches(path))
    }
    val hasStudio = entry.has("studioPath") && entry.has("studioSha256")
    val assetPath: String
    val expectedAssetSha: String
    if (hasStudio) {
        val studioPath = entry.getString("studioPath")
        val studioHash = entry.getString("studioSha256")
        require(Regex("[a-f0-9]{64}").matches(studioHash))
        require(Regex("/assets/images/studio-packshots/(?:published|products|representatives)/$hash\\.webp").matches(studioPath))
        assetPath = "published-package-visuals/" + studioPath.removePrefix("/assets/images/")
        expectedAssetSha = studioHash
    } else {
        assetPath = "published-package-visuals/" + path.removePrefix("/assets/images/")
        expectedAssetSha = hash
    }
    val bytes = read(assetPath)
    require(bytes.isNotEmpty())
    val actual = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it.toInt() and 255) }
    require(actual == expectedAssetSha)
    PublishedNativeVisual(entry.getString("productKey"), name, kind, hash, assetPath, bytes)
}.getOrNull()

private fun decodePublishedVisual(bytes: ByteArray, target: Int): android.graphics.Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / sample > target * 2) sample *= 2
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
}

/** Returns false on an unreadable image so the existing text-first fallback remains available. */
@Composable
internal fun PublishedNativePackagePhoto(visual: PublishedNativeVisual): Boolean {
    val bitmap = remember(visual.sha256) { decodePublishedVisual(visual.bytes, 384)?.asImageBitmap() } ?: return false
    var opened by remember(visual.sha256) { mutableStateOf(false) }
    var zoomed by remember(visual.sha256) { mutableStateOf(false) }
    val colors = ManoTheme.colors
    Column(Modifier.width(92.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            color = colors.packshotStage,
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, manoBorderColor().copy(alpha = 0.72f)),
            shadowElevation = 2.dp,
            modifier = Modifier.size(84.dp).clickable(onClickLabel = "بزرگ‌نمایی تصویر") { zoomed = false; opened = true },
        ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize().padding(4.dp)) {
                Image(
                    bitmap,
                    contentDescription = "تصویر بسته‌بندی " + visual.name,
                    contentScale = ContentScale.Fit,
                    modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(12.dp)),
                )
            }
        }
        Text(visual.caption, style = MaterialTheme.typography.labelSmall,
            textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
    }
    if (opened) {
        val full = remember(visual.sha256) { decodePublishedVisual(visual.bytes, 1024)?.asImageBitmap() }
        Dialog(onDismissRequest = { opened = false }) {
            Surface(shape = ManoComponentDefaults.CardShape, color = MaterialTheme.colorScheme.surface) {
                Column(Modifier.padding(14.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(visual.name, style = MaterialTheme.typography.titleSmall)
                    Text(visual.caption, style = MaterialTheme.typography.bodySmall)
                    Text("تصویر صرفاً برای شناسایی بسته است؛ متن برچسب، ترکیبات و دستور مصرف باید جداگانه بررسی شوند.", style = MaterialTheme.typography.bodySmall)
                    if (full != null) {
                        ManoButton(text = if (zoomed) "نمایش متناسب با صفحه" else "بزرگ‌نمایی جزئیات",
                            onClick = { zoomed = !zoomed }, variant = ManoButtonVariant.Outlined)
                        Surface(
                            color = colors.packshotStage,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, manoBorderColor().copy(alpha = 0.72f)),
                            shadowElevation = 2.dp,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            if (zoomed) {
                                Box(Modifier.fillMaxWidth().heightIn(max = 320.dp).padding(6.dp).verticalScroll(rememberScrollState()).horizontalScroll(rememberScrollState())) {
                                    Image(full, contentDescription = visual.name, contentScale = ContentScale.Fit, modifier = Modifier.size(720.dp))
                                }
                            } else {
                                Image(full, contentDescription = visual.name, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxWidth().heightIn(max = 320.dp).padding(6.dp))
                            }
                        }
                    }
                    ManoButton(text = "بستن تصویر", onClick = { opened = false },
                        variant = ManoButtonVariant.Outlined, modifier = Modifier.align(Alignment.End))
                }
            }
        }
    }
    return true
}
