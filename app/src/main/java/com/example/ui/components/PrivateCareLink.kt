package com.example.ui.components

import android.widget.Toast
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import com.example.BuildConfig

internal enum class PrivateCareDestination(val path: String, val label: String) {
  PROFILE("my-child", "ورود به پرونده خصوصی در مرورگر"),
  DESK("ask-pharmacist", "درخواست و پیگیری با داروساز در مرورگر"),
  CARDS("care-cards", "مشاهده کارت‌های خصوصی در مرورگر"),
}

internal fun LazyListScope.privateCareLink(destination: PrivateCareDestination) {
  if (BuildConfig.CARE_ORIGIN.isEmpty()) return
  item {
    val context = LocalContext.current
    val browser = LocalUriHandler.current
    TextButton(onClick = {
      try {
        browser.openUri(BuildConfig.CARE_ORIGIN + "/?autostart=1#/" + destination.path)
      } catch (_: IllegalArgumentException) {
        Toast.makeText(context, "مرورگری برای باز کردن حساب مراقبت در دسترس نیست.", Toast.LENGTH_SHORT).show()
      } catch (_: android.content.ActivityNotFoundException) {
        Toast.makeText(context, "مرورگری برای باز کردن حساب مراقبت در دسترس نیست.", Toast.LENGTH_SHORT).show()
      }
    }) { Text(destination.label) }
  }
}
