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
import com.example.domain.util.AntibioticLabelReview
import com.example.ui.components.SectionCard

@Composable fun AntibioticLabelDeskNative(){
 val context=LocalContext.current
 val d=remember(context){AntibioticLabelReview.read(runCatching{context.assets.open("antibiotic-label-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
 var expanded by remember{mutableStateOf(false)}
 var id by remember{mutableStateOf("")}
 var values by remember{mutableStateOf<Map<String,String>>(emptyMap())}
 var confirmed by remember{mutableStateOf(false)}
 SectionCard(modifier=Modifier.testTag("antibiotic_label_desk")){
  Text("تطبیق برچسب آنتی‌بیوتیک اطفال",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
  Text("فقط پیش‌نویس داروساز؛ حجم نهایی با حلال افزودنی متفاوت است. هیچ عددی پیش‌فرض نیست؛ اطلاعات بیمار وارد نکنید.",style=MaterialTheme.typography.bodySmall)
  if(d==null){Text("رجیستر معتبر نیست؛ بازبینی متوقف است.",color=MaterialTheme.colorScheme.error)}
  else{
   OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن فرم" else "باز کردن فرم فرآورده واقعی")}
   if(expanded){
    Column(verticalArrangement=Arrangement.spacedBy(4.dp)){
     d.drugs.forEach{drug->OutlinedButton(onClick={id=drug.id;values=emptyMap();confirmed=false},modifier=Modifier.fillMaxWidth().testTag("antibiotic_group_"+drug.id)){Text(drug.title)}}
     val drug=d.drugs.find{it.id==id}
     if(drug!=null){
      Text("مواد مورد بررسی: "+drug.ingredients.joinToString("، "),style=MaterialTheme.typography.bodySmall,fontWeight=FontWeight.Bold)
      d.fields.filter{it.id!="strength2"||drug.ingredients.size==2}.forEach{field->
       val title=field.label+when(field.id){"strength1"->" — "+drug.ingredients[0];"strength2"->" — "+drug.ingredients[1];else->""}
       OutlinedTextField(value=values[field.id].orEmpty(),onValueChange={values=values+(field.id to it.take(if(field.id=="waterMl")30 else 1000));confirmed=false},label={Text(title)},modifier=Modifier.fillMaxWidth().testTag("antibiotic_label_"+field.id))
      }
      Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){
       Checkbox(checked=confirmed,onCheckedChange={confirmed=it})
       Text("اطلاعات از بروشور همین بسته رونویسی شده؛ هیچ تأیید بالینی ثبت نشده است.",style=MaterialTheme.typography.bodySmall,modifier=Modifier.weight(1f))
      }
      SelectionContainer{Text("نمونه مراجع خارجی؛ برای تطبیق مستقل:\n"+drug.sources.joinToString("\n"),style=MaterialTheme.typography.bodySmall)}
      val draft=AntibioticLabelReview.draft(d,id,values,confirmed)
      if(draft==null)Text("فیلدهای لازم یا تأیید رونویسی کامل نیست؛ پیش‌نویس صادر نمی‌شود. حجم حلال نامعلوم خالی بماند.",style=MaterialTheme.typography.bodySmall)
      else SelectionContainer{Text(draft,style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("antibiotic_label_draft"))}
     }
    }
   }
  }
 }
}
