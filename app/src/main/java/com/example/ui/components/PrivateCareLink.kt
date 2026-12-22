package com.example.ui.components

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.unit.dp
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import com.example.BuildConfig

internal enum class PrivateCareDestination(val path: String, val label: String, val titleFa: String) {
  PROFILE("my-child", "حساب مستقل کودک در مرورگر", "پرونده کودک"),
  DESK("ask-pharmacist", "ارتباط خصوصی با داروساز در مرورگر", "پرسش دارویی و داروساز"),
  CARDS("care-cards", "کارت مراقبت خصوصی در مرورگر", "کارت مراقبت مانو"),
}

internal fun privateCareUrl(origin: String, destination: PrivateCareDestination, atlasProductKey: String? = null): String? {
  val pattern = Regex("https://(?:care-review[.]invalid|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?[.]manokid[.](?:ir|com))(?::[0-9]{1,5})?")
  if (!pattern.matches(origin)) return null
  val port = origin.substringAfterLast(':').toIntOrNull()
  if (port != null && port !in 1..65535) return null
  val topic = if (destination == PrivateCareDestination.DESK && atlasProductKey != null && Regex("(base|family):[a-zA-Z0-9_-]{1,150}").matches(atlasProductKey)) "?topic=" + java.net.URLEncoder.encode("atlas:" + atlasProductKey, "UTF-8") else ""
  return "$origin/?autostart=1#/${destination.path}$topic"
}

@Composable
internal fun PrivateCareReviewScreen(destination: PrivateCareDestination, atlasProductKey: String? = null) {
  Column(
    modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    Text(destination.titleFa, style = MaterialTheme.typography.headlineSmall)
    PrivateCareLink(destination, atlasProductKey)
    Text("این سه بخش فقط از حساب مستقل استفاده می‌کنند؛ فرم محلی یا ورود گوگل در این مسیر در دسترس نیست.", style = MaterialTheme.typography.bodySmall)
    if (destination == PrivateCareDestination.DESK) {
      Text("برای وضعیت فوری به اورژانس اطفال مراجعه کنید. این مسیر برای پرسش غیرفوری است.")
    }
  }
}

@Composable
private fun PrivateCareLink(destination: PrivateCareDestination, atlasProductKey: String? = null) {
  val context = LocalContext.current
  val url = privateCareUrl(BuildConfig.CARE_REVIEW_ORIGIN, destination, atlasProductKey)
  SectionCard(modifier = Modifier.testTag("private_care_review_${destination.path}")) {
    Text("حساب مستقل و خصوصی مراقبت مانو", style = MaterialTheme.typography.titleSmall)
    Text("حساب مستقل در مرورگر امن باز می‌شود؛ هیچ اطلاعات یا توکنی از پرونده محلی ارسال نمی‌شود.")
    if (atlasProductKey != null && destination == PrivateCareDestination.DESK) Text("فقط شناسه عمومی محصول برای آماده‌سازی پرسش منتقل می‌شود؛ ارسال درخواست نیازمند تأیید شماست.", style = MaterialTheme.typography.bodySmall)
    if (url == null) {
      Text("نشانی سرور خصوصی هنوز تنظیم نشده است.")
    } else {
      ManoButton(
        text = destination.label,
        onClick = {
          // Select browsers rather than app-link handlers; never open a WebView.
          val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
            selector = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_BROWSER)
          }
          try {
            context.startActivity(intent)
          } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, "مرورگر در دسترس نیست.", Toast.LENGTH_SHORT).show()
          } catch (_: SecurityException) {
            Toast.makeText(context, "بازکردن مرورگر ممکن نیست.", Toast.LENGTH_SHORT).show()
          }
        },
        variant = ManoButtonVariant.Outlined,
        fullWidth = true,
        testTag = "private_care_link_${destination.path}",
      )
    }
  }
}
