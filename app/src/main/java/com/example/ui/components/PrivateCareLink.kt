package com.example.ui.components

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import com.example.BuildConfig

internal enum class PrivateCareDestination(val path: String, val label: String) {
  PROFILE("my-child", "حساب مستقل کودک در مرورگر"),
  DESK("ask-pharmacist", "ارتباط خصوصی با داروساز در مرورگر"),
  CARDS("care-cards", "کارت مراقبت خصوصی در مرورگر"),
}

internal fun privateCareUrl(origin: String, destination: PrivateCareDestination): String? {
  val pattern = Regex("https://(?:care-review[.]invalid|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?[.]manokid[.](?:ir|com))(?::[0-9]{1,5})?")
  if (!pattern.matches(origin)) return null
  val port = origin.substringAfterLast(':').toIntOrNull()
  if (port != null && port !in 1..65535) return null
  return "$origin/?autostart=1#/${destination.path}"
}

internal fun LazyListScope.privateCareLink(destination: PrivateCareDestination) {
  if (!BuildConfig.CARE_REVIEW_BUILD) return
  item { PrivateCareLink(destination) }
}

@Composable
private fun PrivateCareLink(destination: PrivateCareDestination) {
  val context = LocalContext.current
  val url = privateCareUrl(BuildConfig.CARE_REVIEW_ORIGIN, destination)
  SectionCard(modifier = Modifier.testTag("private_care_review_${destination.path}")) {
    Text("نسخه آزمایشی خصوصی — فقط داده ساختگی", style = MaterialTheme.typography.titleSmall)
    Text("حساب مستقل در مرورگر امن باز می‌شود؛ هیچ اطلاعات یا توکنی از پرونده محلی ارسال نمی‌شود.")
    if (url == null) {
      Text("نشانی سرور خصوصی هنوز تنظیم نشده است.")
    } else {
      OutlinedButton(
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
        modifier = Modifier.fillMaxWidth().testTag("private_care_link_${destination.path}"),
      ) { Text(destination.label) }
    }
  }
}
