package com.example.ui.components

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.BuildConfig
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import org.json.JSONObject

@Composable
internal fun ApprovedPackagePhoto(category: String, productId: String, name: String, family: Boolean = false, identity: JSONObject? = null) {
  val context = LocalContext.current
  val published = remember(context, productId, family) {
    runCatching {
      val registry = context.assets.open("published-package-visuals/registry.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      readPublishedNativeVisual(registry, if (family) "family" else "base", productId) { path ->
        context.assets.open(path).use { it.readBytes() }
      }
    }.getOrNull()
  }
  if (published != null && PublishedNativePackagePhoto(published)) return
  val selectedRepresentative = remember(context, category, productId, family) {
    if (!family || category != "medicine" || !BuildConfig.CARE_REVIEW_BUILD) null else runCatching {
      val registry = context.assets.open("family-photo-library.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      require(registry.getInt("schemaVersion") == 1)
      val approved = registry.optJSONObject("representatives")?.optJSONObject(productId)
      val candidates = context.assets.open("family-photo-candidates.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      val entry = approved ?: candidates.takeIf { it.getInt("schemaVersion") == 1 && it.getString("status") == "visual_review_only" }?.optJSONObject("representatives")?.optJSONObject(productId)
      entry?.let {
        it.getString("id") to it.getString("name")
      }
    }.getOrNull()
  }
  val selectedImageProductId = selectedRepresentative?.first ?: productId
  var opened by remember(category, productId, family) { mutableStateOf(false) }
  var zoomed by remember(category, productId, family) { mutableStateOf(false) }
  val photo = remember(context, category, productId, family) {
    if (!BuildConfig.CARE_REVIEW_BUILD) null else {
      fun readPhoto(registry: String, listName: String, folder: String, candidate: Boolean, exactReference: Boolean = false) = runCatching {
        val root = context.assets.open(registry).bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
        require(root.getInt("schemaVersion") == 1)
        if (exactReference) require(root.getString("status") == "exact_product_reference_review_only")
        else if (candidate) require(root.getString("status") == "visual_review_only")
        val imageId = if (exactReference) productId else selectedImageProductId
        val list = root.getJSONArray(listName)
        val match = (0 until list.length()).any { i ->
          val entry = list.getJSONObject(i)
          entry.getString("category") == category && entry.getString("id") == imageId && (!exactReference || (entry.optString("scope") == "exact_product_reference_only" && entry.optString("reusePermission") == "owner_attested" && entry.opt("photoApproved") == false && entry.opt("labelVerified") == false && entry.opt("clinicalApproved") == false))
        }
        if (!match) null else context.assets.open("$folder/$category/$imageId.webp").use {
          BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = if (exactReference) 1 else 4 })?.asImageBitmap()?.let { bitmap -> Triple(bitmap, candidate, folder) }
        }
      }.getOrNull()
      if (family) readPhoto("family-photo-library.json", "entries", "family-photos", false)
        ?: readPhoto("family-photo-candidates.json", "candidates", "family-candidate-photos", true)
        ?: readPhoto("family-reference-photos.json", "entries", "family-reference-photos", true, true)
      else readPhoto("photo-approvals.json", "approved", "photos", false)
        ?: readPhoto("photo-candidates.json", "candidates", "candidate-photos", true)
    }
  }
  val referenceOnly = photo?.third == "family-reference-photos"
  val representative = if (referenceOnly) null else selectedRepresentative
  val imageProductId = representative?.first ?: productId
  val imageName = representative?.second ?: name
  val processed = remember(context, category, imageProductId, family, photo?.second) {
    if (!family || photo?.second != false) false else runCatching {
      val registry = context.assets.open("family-photo-library.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      val entries = registry.getJSONArray("entries")
      (0 until entries.length()).any { index ->
        val entry = entries.getJSONObject(index)
        entry.optString("category") == category && entry.optString("id") == imageProductId && entry.optString("imageOrigin") == "processed_photograph"
      }
    }.getOrDefault(false)
  }
  val reconstructed = remember(context, category, imageProductId, family, photo?.second) {
    if (photo?.second != true) false else runCatching {
      val filename = if (family) "family-photo-candidates.json" else "photo-candidates.json"
      val registry = context.assets.open(filename).bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      val entries = registry.getJSONArray("candidates")
      (0 until entries.length()).any { index ->
        val entry = entries.getJSONObject(index)
        entry.optString("category") == category && entry.optString("id") == imageProductId &&
          entry.optString("imageOrigin") == "reference_reconstruction"
      }
    }.getOrDefault(false)
  }
  val bitmap = photo?.first
  // A missing public package image must not suggest a different package.
  if (bitmap == null && !BuildConfig.CARE_REVIEW_BUILD) {
    Surface(color = manoCardSurface(), shape = RoundedCornerShape(14.dp), border = BorderStroke(1.dp, manoBorderColor()), modifier = Modifier.width(92.dp)) {
      Text("تصویر دقیق بسته در دسترس نیست؛ مشخصات نوشتاری را بررسی کنید", color = MaterialTheme.colorScheme.onSurface, style = MaterialTheme.typography.labelSmall, textAlign = TextAlign.Center, modifier = Modifier.padding(8.dp))
    }
    return
  }
  val active = identity?.opt("active") as? String
  val form = identity?.opt("form") as? String
  val strength = identity?.opt("strength") as? String
  val generatedForm = remember(context, form, family, category) {
    if (!BuildConfig.CARE_REVIEW_BUILD || !family || category != "medicine" || form.isNullOrBlank()) null else runCatching {
      val atlas = context.assets.open("form-atlas.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      require(atlas.getInt("schemaVersion") == 1 && atlas.getString("kind") == "generated_dosage_form_illustration")
      val key = atlas.getJSONObject("forms").getString(form)
      val r = atlas.getJSONObject("regions").getJSONArray(key)
      val image = context.assets.open("form-atlas.webp").use { BitmapFactory.decodeStream(it) } ?: error("Missing form image")
      require(image.width == atlas.getInt("width") && image.height == atlas.getInt("height"))
      android.graphics.Bitmap.createBitmap(image,r.getInt(0),r.getInt(1),r.getInt(2),r.getInt(3)).asImageBitmap()
    }.getOrNull()
  }
  if (bitmap == null && family && category == "medicine" && !active.isNullOrBlank() && !form.isNullOrBlank() && !strength.isNullOrBlank()) {
    Surface(color = manoCardSurface(), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, manoBorderColor()), modifier = Modifier.width(220.dp)) {
      Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        androidx.compose.foundation.layout.Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
          if (generatedForm != null) {
            Image(bitmap = generatedForm, contentDescription = null, modifier = Modifier.size(84.dp), contentScale = ContentScale.Fit)
          } else {
            Surface(color = Color.White, shape = RoundedCornerShape(4.dp), border = BorderStroke(1.dp, manoBorderColor()), modifier = Modifier.size(40.dp,64.dp)) {}
          }
          Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(active, style = MaterialTheme.typography.titleSmall)
            Text(form, style = MaterialTheme.typography.bodySmall)
            Text(strength, style = MaterialTheme.typography.titleSmall)
          }
        }
        Text((if (generatedForm != null) "تصویر بازسازی‌شدهٔ شکل دارویی" else "نمای شماتیک") + " · عکس واقعی نیست · مشخصات گزارش‌شده، نیازمند تأیید داروساز", style = MaterialTheme.typography.labelSmall)
      }
    }
    return
  }
  val formKind = remember(category, name, form) { resolveDosageFormKind(category, name, form) }
  val colors = ManoTheme.colors
  Column(modifier = Modifier.width(92.dp), horizontalAlignment = Alignment.CenterHorizontally) {
  Surface(
    color = if (bitmap == null) colors.glassSurface else colors.packshotStage,
    shape = RoundedCornerShape(16.dp),
    border = BorderStroke(1.dp, manoBorderColor().copy(alpha = 0.72f)),
    shadowElevation = 2.dp,
    modifier = Modifier.size(84.dp).then(if (bitmap != null) Modifier.clickable(onClickLabel = "بزرگ‌نمایی تصویر") { zoomed = false; opened = true } else Modifier),
  ) {
    Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxWidth().padding(4.dp)) {
      if (bitmap != null) {
        Image(bitmap = bitmap, contentDescription = if (representative != null) "تصویر نماینده برای بازبینی $imageName" else if (photo?.second == true) "تصویر پیشنهادی برای بازبینی $name" else "تصویر بسته‌بندی $name", contentScale = ContentScale.Fit, modifier = Modifier.size(76.dp))
      } else {
        Image(
          painter = painterResource(formKind.drawableRes),
          contentDescription = "${formKind.labelFa} — ${formKind.captionFa}",
          contentScale = ContentScale.Crop,
          modifier = Modifier.size(76.dp),
        )
      }
    }
  }
    if (photo != null) {
      val status = if (photo.second) { if (referenceOnly) "مرجع همین بسته · در انتظار تأیید" else if (reconstructed) "بازسازی تصویری · عکس واقعی نیست · تأیید نشده" else if (representative != null) "عکس نماینده · تأیید نشده" else "تصویر پیشنهادی · تأیید نشده" } else if (processed) { if (representative != null) "عکس پردازش‌شده نماینده · تأییدشده" else "عکس پردازش‌شده · تأییدشده" } else { if (representative != null) "عکس واقعی نماینده · تأییدشده" else "عکس واقعی · تأییدشده" }
      Text(status, style = MaterialTheme.typography.labelSmall,
        textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
    } else {
      Text(
        formKind.captionFa,
        style = MaterialTheme.typography.labelSmall,
        textAlign = TextAlign.Center,
        modifier = Modifier.padding(top = 4.dp),
      )
    }
  }
  if (opened && photo != null) {
    val full = remember(context, category, productId, family, photo.second) {
      runCatching {
        val folder = photo.third
        context.assets.open("$folder/$category/$imageProductId.webp").use { BitmapFactory.decodeStream(it)?.asImageBitmap() }
      }.getOrNull()
    }
    Dialog(onDismissRequest = { opened = false }) {
      Surface(shape = ManoComponentDefaults.CardShape, color = MaterialTheme.colorScheme.surface) {
        Column(modifier = Modifier.padding(14.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
          Text(imageName, style = MaterialTheme.typography.titleSmall)
          if (representative != null) Text("عکس نماینده است؛ برند و حجم بسته ممکن است با محصول انتخاب‌شده تفاوت داشته باشد.", style = MaterialTheme.typography.bodySmall)
          if (reconstructed) Text("این تصویر بازسازی شده و برای خواندن اطلاعات برچسب معتبر نیست.", style = MaterialTheme.typography.bodySmall)
          Text("مشاهده بسته‌بندی برای بازبینی؛ غلظت، حجم و هویت فرآورده باید از برچسب و منبع معتبر تأیید شوند. این تصویر مجوز مصرف نیست.", style = MaterialTheme.typography.bodySmall)
          if (full != null) {
            ManoButton(
              text = if (zoomed) "نمایش متناسب با صفحه" else "بزرگ‌نمایی جزئیات",
              onClick = { zoomed = !zoomed },
              variant = ManoButtonVariant.Outlined,
            )
            Surface(
              color = colors.packshotStage,
              shape = RoundedCornerShape(14.dp),
              border = BorderStroke(1.dp, manoBorderColor().copy(alpha = 0.72f)),
              shadowElevation = 2.dp,
              modifier = Modifier.fillMaxWidth(),
            ) {
              if (zoomed) {
                Box(Modifier.fillMaxWidth().heightIn(max = 320.dp).padding(6.dp).verticalScroll(rememberScrollState()).horizontalScroll(rememberScrollState())) {
                  Image(bitmap = full, contentDescription = imageName, contentScale = ContentScale.Fit, modifier = Modifier.size(720.dp))
                }
              } else {
                Image(bitmap = full, contentDescription = imageName, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxWidth().heightIn(max = 320.dp).padding(6.dp))
              }
            }
          } else Text("تصویر در دسترس نیست", style = MaterialTheme.typography.bodySmall)
          ManoButton(
            text = "بستن تصویر",
            onClick = { opened = false },
            variant = ManoButtonVariant.Outlined,
            modifier = Modifier.align(Alignment.End),
          )
        }
      }
    }
  }
}
