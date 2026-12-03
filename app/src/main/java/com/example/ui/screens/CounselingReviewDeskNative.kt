package com.example.ui.screens
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.CounselingReview
import com.example.domain.util.CounselingReviewDraft
import com.example.domain.util.CounselingReviewSection
import com.example.ui.components.SectionCard

@Composable fun CounselingReviewDeskNative(productName: String = ""){
 val context=LocalContext.current
 val registry=remember(context){CounselingReview.read(runCatching{context.assets.open("counseling-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
 var expanded by remember(productName){mutableStateOf(false)}
 var draft by remember(productName){mutableStateOf(CounselingReviewDraft(product=productName))}
 var confirmed by remember(productName){mutableStateOf(false)}
 fun change(d:CounselingReviewDraft){draft=d;confirmed=false}
 SectionCard(modifier=Modifier.testTag("counseling_review_desk")){
  Text("پرونده مشاوره اختصاصی فرآورده",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
  Text("مستندسازی عمومی فرآورده برای بازبینی مستقل، نه نسخه بیمار. اطلاعات شخصی کودک یا خانواده وارد نکنید. تغییر نام، شناسه بسته یا مرجع برچسب، مستندات بخش‌ها را پاک می‌کند تا اطلاعات نسخه قبلی منتقل نشود.",style=MaterialTheme.typography.bodySmall)
  if(registry==null)Text("رجیستر معتبر نیست؛ بازبینی متوقف است.",color=MaterialTheme.colorScheme.error)
  else{
   OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن پرونده" else "تکمیل پرونده مستندات")}
   if(expanded){
    Column(verticalArrangement=Arrangement.spacedBy(4.dp)){
     OutlinedTextField(value=draft.product,onValueChange={change(draft.copy(product=it.take(1000),identity="",label="",sections=emptyMap()))},label={Text("نام دقیق فرآورده و سازنده")},modifier=Modifier.fillMaxWidth(),singleLine=true)
     OutlinedTextField(value=draft.identity,onValueChange={change(draft.copy(identity=it.take(1000),label="",sections=emptyMap()))},label={Text("شناسه بسته، شکل و غلظت")},modifier=Modifier.fillMaxWidth(),singleLine=true)
     OutlinedTextField(value=draft.label,onValueChange={change(draft.copy(label=it.take(1000),sections=emptyMap()))},label={Text("مرجع برچسب، نسخه و تاریخ")},modifier=Modifier.fillMaxWidth(),singleLine=true)
     registry.fields.forEach{f->
      val s=draft.sections[f.id]?:CounselingReviewSection()
      fun section(v:CounselingReviewSection){change(draft.copy(sections=draft.sections+(f.id to v)))}
      Text(f.title,fontWeight=FontWeight.Bold,style=MaterialTheme.typography.bodySmall)
      var menu by remember(productName,f.id){mutableStateOf(false)}
      val statuses=mapOf("unknown" to "نامعلوم","documented" to "مستند اولیه","not_applicable" to "عدم کاربرد گزارش‌شده")
      OutlinedButton(onClick={menu=true},modifier=Modifier.fillMaxWidth().testTag("counseling_status_"+f.id)){Text(statuses[s.status].orEmpty())}
      DropdownMenu(expanded=menu,onDismissRequest={menu=false}){statuses.forEach{(id,title)->DropdownMenuItem(text={Text(title)},onClick={section(CounselingReviewSection(status=id));menu=false})}}
      if(s.status!="unknown"){
       OutlinedTextField(value=s.note,onValueChange={section(s.copy(note=it.take(1000)))},label={Text("متن مستند یا دلیل عدم کاربرد")},modifier=Modifier.fillMaxWidth(),singleLine=true)
       OutlinedTextField(value=s.source,onValueChange={section(s.copy(source=it.take(1000)))},label={Text("مرجع دقیق، نسخه و بخش")},modifier=Modifier.fillMaxWidth(),singleLine=true)
      }
     }
     Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){
      Checkbox(checked=confirmed,onCheckedChange={confirmed=it})
      Text("صرفاً مستندسازی اولیه؛ بررسی مستقل لازم است.",style=MaterialTheme.typography.bodySmall,modifier=Modifier.weight(1f))
     }
     OutlinedButton(onClick={change(CounselingReviewDraft(product=productName))},modifier=Modifier.fillMaxWidth()){Text("پاک کردن پیش‌نویس")}
     val output=CounselingReview.build(registry,draft,confirmed)
     if(output==null)Text("هویت، مرجع، اطلاعات بخش‌های انتخاب‌شده و تأیید رونویسی لازم است.",style=MaterialTheme.typography.bodySmall)
     else SelectionContainer{Text(output,style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("counseling_review_draft"))}
    }
   }
  }
 }
}
