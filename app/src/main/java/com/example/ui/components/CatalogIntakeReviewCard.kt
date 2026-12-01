package com.example.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import org.json.JSONObject

private data class IntakeProduct(val id: String, val nameFa: String)
private data class IntakeCategory(val id: String, val titleFa: String, val products: List<IntakeProduct>)

private fun parseCatalog(source: String): List<IntakeCategory> {
  val root = JSONObject(source)
  require(root.getInt("schemaVersion") == 1 && root.getString("status") == "unverified_intake")
  val categories = root.getJSONArray("categories")
  return (0 until categories.length()).map { i ->
    val c = categories.getJSONObject(i)
    val products = c.getJSONArray("products")
    IntakeCategory(c.getString("id"), c.getString("titleFa"), (0 until products.length()).map { j ->
      val p = products.getJSONObject(j)
      IntakeProduct(p.getString("id"), p.getString("nameFa"))
    })
  }.also { list ->
    require(list.size == 10 && list.sumOf { it.products.size } == 97)
    require(list.flatMap { it.products }.map { it.id }.distinct().size == 97)
  }
}

@Composable
fun CatalogIntakeReviewCard() {
  if (!BuildConfig.CARE_REVIEW_BUILD) return
  val context = LocalContext.current
  val categories = remember(context) {
    runCatching {
      context.assets.open("pediatric-products.json").bufferedReader(Charsets.UTF_8).use { parseCatalog(it.readText()) }
    }.getOrNull()
  }
  var opened by remember { mutableStateOf(false) }
  var selecting by remember { mutableStateOf(false) }
  var categoryIndex by remember { mutableStateOf(0) }
  var query by remember { mutableStateOf("") }
  Surface(modifier = Modifier.fillMaxWidth()) {
    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
      OutlinedButton(onClick = { opened = !opened }) { Text("کاتالوگ ورودی — در انتظار اعتبارسنجی") }
      if (opened) {
        Text("صرفاً فهرست بازبینی؛ نام و هویت فرآورده، دوز، تصویر و ادعاها هنوز تأیید نشده‌اند. برای انتخاب یا تجویز استفاده نشود.")
        if (categories == null) {
          Text("کاتالوگ بازبینی در دسترس نیست.")
        } else {
          val category = categories[categoryIndex]
          val items = category.products.filter { (it.nameFa + " " + it.id).contains(query.trim(), ignoreCase = true) }
          OutlinedButton(onClick = { selecting = true }) { Text(category.titleFa) }
          DropdownMenu(expanded = selecting, onDismissRequest = { selecting = false }) {
            categories.forEachIndexed { index, cat ->
              DropdownMenuItem(text = { Text(cat.titleFa + " (" + cat.products.size + ")") }, onClick = {
                categoryIndex = index
                selecting = false
              })
            }
          }
          OutlinedTextField(value = query, onValueChange = { query = it }, label = { Text("جستجو در دسته") }, singleLine = true, modifier = Modifier.fillMaxWidth())
          Text("${items.size} مورد در انتظار بررسی")
          items.forEach { Text(it.nameFa, modifier = Modifier.padding(vertical = 4.dp)) }
        }
      }
    }
  }
}
