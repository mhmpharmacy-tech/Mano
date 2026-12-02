package com.example.ui.screens
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.IranProductEvidence
import com.example.domain.util.iranEvidenceStatus
import com.example.domain.util.buildProductCounselingWorksheet
import com.example.ui.components.SectionCard

@Composable
private fun EvidenceSelection(label:String, options:Map<String,String>, value:String, change:(String)->Unit){
 var open by remember{mutableStateOf(false)}
 Text(label,style=MaterialTheme.typography.bodySmall)
 OutlinedButton(onClick={open=true},modifier=Modifier.fillMaxWidth()){Text(options[value].orEmpty())}
 DropdownMenu(expanded=open,onDismissRequest={open=false}){options.forEach{(id,title)->DropdownMenuItem(text={Text(title)},onClick={change(id);open=false})}}
}
@Composable
fun IranProductEvidenceDeskNative(){
 val context=LocalContext.current
 val raw=remember(context){runCatching{context.assets.open("iran-product-evidence.json").bufferedReader().use{it.readText()}}.getOrNull()}
 val d=remember(raw){IranProductEvidence.read(raw)}
 var expanded by remember{mutableStateOf(false)}
 var query by remember{mutableStateOf("")}
 var status by remember{mutableStateOf("RESEARCHED")}
 var selected by remember{mutableStateOf("")}
 SectionCard(modifier=Modifier.testTag("iran_product_evidence_desk")){
  Text("پرونده شواهد فرآورده‌های ایران",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
  if(d==null){Text("رجیستر معتبر نیست؛ بررسی متوقف است.",color=MaterialTheme.colorScheme.error)}
  else{
   Text("${d.products.size} نام ورودی • ${d.products.count{it.status=="pending"}} بررسی نشده • ${d.products.count{it.status=="conflict"}} تعارض • نسخه ${d.revision}",style=MaterialTheme.typography.bodySmall)
   Text("فقط بازبینی؛ نه تأیید مصرف، موجودی یا مجوز تصویر.",style=MaterialTheme.typography.bodySmall)
   OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن پرونده‌ها" else "مشاهده مستندات فرآورده")}
   if(expanded){
    EvidenceSelection("وضعیت",mapOf("RESEARCHED" to "بررسی اولیه و تعارض","ALL" to "همه")+iranEvidenceStatus,status){status=it;selected=""}
    OutlinedTextField(value=query,onValueChange={query=it.take(100);selected=""},label={Text("نام یا شناسه")},modifier=Modifier.fillMaxWidth().testTag("iran_evidence_search"))
    val results=IranProductEvidence.filter(d,query,status)
    Text("نتایج: ${results.size}",style=MaterialTheme.typography.bodySmall)
    if(results.isEmpty())Text("نتیجه‌ای در این فهرست نیست؛ نه نشانه عدم موجودی در بازار.",style=MaterialTheme.typography.bodySmall)
    else EvidenceSelection("انتخاب پرونده",mapOf("" to "انتخاب پرونده")+results.associate{it.id to it.nameFa},selected){selected=it}
    val p=results.find{it.id==selected}
    if(p!=null){
     var showWorksheet by remember(p.id){mutableStateOf(false)}
     Text(p.nameFa,fontWeight=FontWeight.Bold)
     Text(iranEvidenceStatus[p.status].orEmpty(),fontWeight=FontWeight.Bold)
     SelectionContainer{Text(listOf("شناسه داخلی: ${p.id}","سازنده: ${p.manufacturer?:"نامعلوم"} • کد سازنده: ${p.manufacturerSku?:"نامعلوم"}","بسته گزارش‌شده: ${p.pack?:"نامعلوم"}","ترکیبات گزارش‌شده (ناقص): ${p.ingredients.joinToString("، ").ifBlank{"نامعلوم"}}","یادداشت: ${p.note}","IRC و GTIN تأیید نشده‌اند؛ موجودی نامعلوم.","تصویر: ${if(p.photoStatus=="front_match_candidate")"نامزد تطبیق نمای جلو؛ نه تأیید بسته" else "تطبیق نشده"}؛ فاقد مجوز انتشار.","منابع برای بررسی مستقل:",p.sources.joinToString("\n")).joinToString("\n"),style=MaterialTheme.typography.bodySmall)}
     val worksheet=remember(raw,p.id){buildProductCounselingWorksheet(raw,p.id)}
     if(worksheet!=null){
      OutlinedButton(onClick={showWorksheet=!showWorksheet},modifier=Modifier.fillMaxWidth()){Text(if(showWorksheet)"بستن برگه" else "برگه مستندسازی همین فرآورده")}
      if(showWorksheet)SelectionContainer{Text(worksheet,style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("product_counseling_worksheet"))}
     }
    }
   }
  }
 }
}
