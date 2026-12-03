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
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard
import com.example.ui.components.ManoInput

@Composable fun CounselingReviewDeskNative(productName: String = ""){
 val context=LocalContext.current
 val registry=remember(context){CounselingReview.read(runCatching{context.assets.open("counseling-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
 var expanded by remember(productName){mutableStateOf(false)}
 var draft by remember(productName){mutableStateOf(CounselingReviewDraft(product=productName))}
 var confirmed by remember(productName){mutableStateOf(false)}
 fun change(d:CounselingReviewDraft){draft=d;confirmed=false}
 ManoCard(title="پرونده مشاوره اختصاصی فرآورده",testTag="counseling_review_desk"){
  Text("مستندسازی عمومی فرآورده برای بازبینی مستقل، نه نسخه بیمار. اطلاعات شخصی کودک یا خانواده وارد نکنید. تغییر نام، شناسه بسته یا مرجع برچسب، مستندات بخش‌ها را پاک می‌کند تا اطلاعات نسخه قبلی منتقل نشود.",style=MaterialTheme.typography.bodySmall)
  if(registry==null)Text("رجیستر معتبر نیست؛ بازبینی متوقف است.",color=MaterialTheme.colorScheme.error)
  else{
   ManoButton(text=if(expanded)"بستن پرونده" else "تکمیل پرونده مستندات",onClick={expanded=!expanded},variant=ManoButtonVariant.Outlined,fullWidth=true)
   if(expanded){
    Column(verticalArrangement=Arrangement.spacedBy(6.dp)){
     ManoInput(value=draft.product,onValueChange={change(draft.copy(product=it.take(1000),identity="",label="",sections=emptyMap()))},label="نام دقیق فرآورده و سازنده")
     ManoInput(value=draft.identity,onValueChange={change(draft.copy(identity=it.take(1000),label="",sections=emptyMap()))},label="شناسه بسته، شکل و غلظت")
     ManoInput(value=draft.label,onValueChange={change(draft.copy(label=it.take(1000),sections=emptyMap()))},label="مرجع برچسب، نسخه و تاریخ")
     registry.fields.forEach{f->
      val s=draft.sections[f.id]?:CounselingReviewSection()
      fun section(v:CounselingReviewSection){change(draft.copy(sections=draft.sections+(f.id to v)))}
      Text(f.title,fontWeight=FontWeight.Bold,style=MaterialTheme.typography.bodySmall)
      var menu by remember(productName,f.id){mutableStateOf(false)}
      val statuses=mapOf("unknown" to "نامعلوم","documented" to "مستند اولیه","not_applicable" to "عدم کاربرد گزارش‌شده")
      ManoButton(text=statuses[s.status].orEmpty(),onClick={menu=true},variant=ManoButtonVariant.Outlined,fullWidth=true,testTag="counseling_status_"+f.id)
      DropdownMenu(expanded=menu,onDismissRequest={menu=false}){statuses.forEach{(id,title)->DropdownMenuItem(text={Text(title)},onClick={section(CounselingReviewSection(status=id));menu=false})}}
      if(s.status!="unknown"){
       ManoInput(value=s.note,onValueChange={section(s.copy(note=it.take(1000)))},label="متن مستند یا دلیل عدم کاربرد")
       ManoInput(value=s.source,onValueChange={section(s.copy(source=it.take(1000)))},label="مرجع دقیق، نسخه و بخش")
      }
     }
     Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){
      Checkbox(checked=confirmed,onCheckedChange={confirmed=it})
      Text("صرفاً مستندسازی اولیه؛ بررسی مستقل لازم است.",style=MaterialTheme.typography.bodySmall,modifier=Modifier.weight(1f))
     }
     ManoButton(text="پاک کردن پیش‌نویس",onClick={change(CounselingReviewDraft(product=productName))},variant=ManoButtonVariant.Outlined,fullWidth=true)
     val output=CounselingReview.build(registry,draft,confirmed)
     if(output==null)Text("هویت، مرجع، اطلاعات بخش‌های انتخاب‌شده و تأیید رونویسی لازم است.",style=MaterialTheme.typography.bodySmall)
     else SelectionContainer{Text(output,style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("counseling_review_draft"))}
    }
   }
  }
 }
}
