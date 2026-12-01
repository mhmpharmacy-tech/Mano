package com.example.ui.components

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import org.json.JSONObject

@Composable
internal fun ApprovedPackagePhoto(category: String, productId: String, name: String) {
  val context = LocalContext.current
  val photo = remember(context, category, productId) {
    if (!BuildConfig.CARE_REVIEW_BUILD) null else {
      fun readPhoto(registry: String, listName: String, folder: String, candidate: Boolean) = runCatching {
        val root = context.assets.open(registry).bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
        require(root.getInt("schemaVersion") == 1)
        if (candidate) require(root.getString("status") == "visual_review_only")
        val list = root.getJSONArray(listName)
        val match = (0 until list.length()).any { i ->
          val entry = list.getJSONObject(i)
          entry.getString("category") == category && entry.getString("id") == productId
        }
        if (!match) null else context.assets.open("$folder/$category/$productId.webp").use {
          BitmapFactory.decodeStream(it)?.asImageBitmap()?.let { bitmap -> bitmap to candidate }
        }
      }.getOrNull()
      readPhoto("photo-approvals.json", "approved", "photos", false)
        ?: readPhoto("photo-candidates.json", "candidates", "candidate-photos", true)
    }
  }
  val bitmap = photo?.first
  Column(modifier = Modifier.width(80.dp), horizontalAlignment = Alignment.CenterHorizontally) {
  Surface(
    color = if (bitmap == null) manoCardSurface() else Color.White,
    shape = RoundedCornerShape(12.dp),
    border = BorderStroke(1.dp, manoBorderColor()),
    modifier = Modifier.size(80.dp),
  ) {
    Box(contentAlignment = Alignment.Center) {
      if (bitmap != null) {
        Image(bitmap = bitmap, contentDescription = if (photo?.second == true) "تصویر پیشنهادی برای بازبینی $name" else "تصویر بسته‌بندی $name", contentScale = ContentScale.Fit, modifier = Modifier.size(78.dp))
      } else {
        Text("تصویر تأیید نشده", style = MaterialTheme.typography.labelSmall,
          textAlign = TextAlign.Center, modifier = Modifier.padding(4.dp))
      }
    }
  }
    if (photo?.second == true) {
      Text("در حال بازبینی", style = MaterialTheme.typography.labelSmall,
        textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp))
    }
  }
}
