package com.example.ui.screens

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.G6pdReview
import com.example.domain.util.G6PD_UNKNOWN_FA
import com.example.ui.components.SectionCard

@Composable
fun G6pdReviewDeskNative(){
  val context=LocalContext.current
  val data=remember(context){G6pdReview.load(runCatching{context.assets.open("g6pd-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
  var query by remember{mutableStateOf("")}
  var expanded by remember{mutableStateOf(false)}
  val risks=mapOf("HIGH" to "پرخطر","MEDIUM" to "ریسک متوسط","LOW_TO_NO" to "ریسک افزوده کم تا ناچیز")
  val strengths=mapOf("STRONG" to "قوی","MODERATE" to "متوسط","OPTIONAL" to "اختیاری")
  SectionCard(modifier=Modifier.testTag("g6pd_review_desk")){
    Text("فاویسم | بازبینی علمی G6PD",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
    if(data==null){Text("رجیستر قابل اعتبارسنجی نیست؛ بررسی متوقف است.",color=MaterialTheme.colorScheme.error)}
    else{
      Text("نسخه ${data.revision} • ${data.entries.size} ماده منتخب • فقط بررسی داروساز؛ بدون مجوز مصرف.",style=MaterialTheme.typography.bodySmall)
      SelectionContainer{Text("CPIC 2023 — جدول ۲\n${data.source.url}",style=MaterialTheme.typography.bodySmall)}
      OutlinedTextField(value=query,onValueChange={query=it.take(100)},label={Text("نام دقیق ماده مؤثره (فارسی یا انگلیسی)")},singleLine=true,modifier=Modifier.fillMaxWidth().testTag("g6pd_ingredient_search"))
      if(query.isNotBlank()){
        val found=G6pdReview.find(data,query)
        if(found==null)Text(G6PD_UNKNOWN_FA,style=MaterialTheme.typography.bodySmall)
        else{
          Text("${found.fa} — ${risks[found.risk]}",fontWeight=FontWeight.Bold)
          Text("قوت توصیه CPIC: ${strengths[found.strength]}؛ نیازمند بررسی بالینی. این نتیجه ایمنی مصرف را تأیید نمی‌کند.",style=MaterialTheme.typography.bodySmall)
        }
      }
      OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن فهرست مواد" else "مواد بررسی‌شده در این نسخه")}
      if(expanded)data.entries.forEach{e->OutlinedButton(onClick={query=e.ingredient},modifier=Modifier.fillMaxWidth()){Text("${e.fa} — ${risks[e.risk]}")}}
      data.limitationsFa.forEach{Text("• $it",style=MaterialTheme.typography.bodySmall)}
    }
  }
}
