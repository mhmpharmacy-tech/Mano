package com.example.ui.screens
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.CoughReview
import com.example.domain.util.COUGH_UNKNOWN_FA
import com.example.ui.components.SectionCard
@Composable
fun CoughReviewDeskNative(){
 val context=LocalContext.current
 val data=remember(context){CoughReview.load(runCatching{context.assets.open("cough-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
 var query by remember{mutableStateOf("")}
 var group by remember{mutableStateOf("ALL")}
 var expanded by remember{mutableStateOf(false)}
 SectionCard(modifier=Modifier.testTag("cough_review_desk")){
  Text("شربت‌های سرفه | بازبینی علمی",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
  if(data==null)Text("رجیستر معتبر نیست؛ بررسی متوقف است.",color=MaterialTheme.colorScheme.error)
  else{
   Text("${data.entries.size} ماده منتخب • نسخه ${data.revision} • بدون تأیید مصرف",style=MaterialTheme.typography.bodySmall)
   mapOf("ALL" to "همه","CHEMICAL" to "دارویی غیرگیاهی","HERBAL" to "گیاهی","FOOD" to "ماده غذایی").forEach{(k,v)->OutlinedButton(onClick={group=k;query="";expanded=true},modifier=Modifier.fillMaxWidth()){Text(if(group==k)"$v (انتخاب شده)" else v)}}
   OutlinedTextField(value=query,onValueChange={query=it.take(100)},label={Text("نام دقیق ماده مؤثره")},singleLine=true,modifier=Modifier.fillMaxWidth().testTag("cough_ingredient_search"))
   if(query.isNotBlank()){
    val match=CoughReview.find(data,query)
    if(match==null)Text(COUGH_UNKNOWN_FA,style=MaterialTheme.typography.bodySmall)
    else{
     Text("${match.fa} • ${match.roleFa}",fontWeight=FontWeight.Bold)
     Text(match.ageEvidenceFa,style=MaterialTheme.typography.bodySmall)
     Text(match.warningFa,style=MaterialTheme.typography.bodySmall)
     Text("نیازمند بررسی بالینی؛ نه مجوز مصرف",style=MaterialTheme.typography.bodySmall)
     data.sources.filter{it.id in match.sourceIds}.forEach{s->SelectionContainer{Text("${s.title}\n${s.locator}\n${s.url}",style=MaterialTheme.typography.bodySmall)}}
    }
   }
   OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن فهرست" else "فهرست مواد منتخب")}
   if(expanded)data.entries.filter{group=="ALL"||it.group==group}.forEach{e->OutlinedButton(onClick={query=e.ingredient},modifier=Modifier.fillMaxWidth()){Text("${e.fa} • ${e.roleFa}")}}
   data.limitationsFa.forEach{Text("• $it",style=MaterialTheme.typography.bodySmall)}
  }
 }
}
