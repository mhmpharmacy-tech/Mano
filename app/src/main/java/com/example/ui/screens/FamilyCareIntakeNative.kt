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
import com.example.ui.components.SectionCard
import org.json.JSONObject

fun comparePrintedLabRange(value:String,low:String,high:String,unit:String,confirmed:Boolean,rangeUnit:String=unit):String? {
 if(!confirmed || unit.isBlank() || unit.length>40 || rangeUnit.length>40 || unit.trim()!=rangeUnit.trim())return null
 fun number(raw:String):java.math.BigDecimal? {
  val v=raw.trim().map { ch -> when(ch){ in '۰'..'۹' -> ('0'.code+ch.code-'۰'.code).toChar(); in '٠'..'٩' -> ('0'.code+ch.code-'٠'.code).toChar(); '٫'->'.'; else->ch } }.joinToString("")
  if(v.length>24||!Regex("""-?\d+(?:\.\d+)?""").matches(v))return null
  return v.toBigDecimalOrNull()
 }
 val v=number(value)?:return null;val l=number(low)?:return null;val h=number(high)?:return null
 if(l>=h)return null
 return when { v<l->"below";v>h->"above";else->"within" }
}
@Composable private fun familyRegistry():JSONObject?{
 val context=LocalContext.current
 return remember(context){runCatching{JSONObject(context.assets.open("family-care-intake.json").bufferedReader().use{it.readText()})}.getOrNull()?.takeIf{it.optInt("schemaVersion")==1&&it.optString("mode")=="review_only"}}
}
@Composable fun ComplementaryFoodGuideNative(){
 var expanded by remember{mutableStateOf(false)}
 val reg=familyRegistry()
 SectionCard(modifier=Modifier.testTag("complementary_food_guide")){
  TextButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text("سرلاک و غذاهای کمکی",fontWeight=FontWeight.Bold)}
  if(expanded){
   val items=reg?.optJSONArray("foodGuide")
   if(items==null)Text("راهنما در دسترس نیست؛ از منبع معتبر و متخصص استفاده کنید.")
   else for(i in 0 until items.length())Text(items.getString(i),style=MaterialTheme.typography.bodySmall)
   Text("مرجع: WHO 2023 — غذای کمکی؛ فهرست بازار ایران صرفاً برای بررسی داروساز است.",style=MaterialTheme.typography.bodySmall)
  }
 }
}
@Composable fun LabRangeWorksheetNative(onEdit: () -> Unit = {}){
 val context=LocalContext.current
 val labIndex=remember(context){runCatching{JSONObject(context.assets.open("pediatric-lab-review-index.json").bufferedReader().use{it.readText()})}.getOrNull()?.takeIf{it.opt("schemaVersion")==1&&it.optString("mode")=="lab_parameter_index_review_only"}}
 val panels=labIndex?.optJSONArray("panels")
 val presets=remember(panels){buildList<Triple<JSONObject,JSONObject,Boolean>>{
  if(panels!=null)for(i in 0 until panels.length()){
   val panel=panels.optJSONObject(i)?:continue
   val parameters=panel.optJSONArray("parameters")?:continue
   for(j in 0 until parameters.length()){
    val parameter=parameters.optJSONObject(j)?:continue
    add(Triple(panel,parameter,panel.opt("arithmeticAllowed")==true))
   }
  }
 }}
 var presetId by remember{mutableStateOf("")}
 var presetOpen by remember{mutableStateOf(false)}
 val preset=presets.find{it.second.optString("id")==presetId}
 val canCompare=labIndex!=null&&panels!=null&&(presetId.isEmpty()||preset?.third==true)
 var expanded by remember{mutableStateOf(false)}
 var name by remember{mutableStateOf("")};var value by remember{mutableStateOf("")};var low by remember{mutableStateOf("")};var high by remember{mutableStateOf("")};var unit by remember{mutableStateOf("")}
 var rangeUnit by remember{mutableStateOf("")}
 var confirmed by remember{mutableStateOf(false)};var critical by remember{mutableStateOf(false)}
 SectionCard(modifier=Modifier.testTag("child_lab_worksheet")){
  TextButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text("بررسی آزمایش کودک من — کاربرگ آموزشی",fontWeight=FontWeight.Bold)}
  if(expanded){
   Text("نتیجه، واحد و محدودهٔ مخصوص سن کودک را از همان برگه وارد کنید. کاربرگ فقط جای عدد در محدوده را نشان می‌دهد. اطلاعات در همین صفحه می‌ماند؛ نام کودک را وارد نکنید.",style=MaterialTheme.typography.bodySmall)
   if(labIndex==null||panels==null)Text("فهرست آزمایش معتبر نیست؛ مقایسه متوقف شد.",color=MaterialTheme.colorScheme.error)
   Box{
    OutlinedButton(onClick={presetOpen=true},modifier=Modifier.fillMaxWidth()){Text(preset?.second?.optString("labelFa")?:"انتخاب آزمایش از فهرست")}
    DropdownMenu(expanded=presetOpen,onDismissRequest={presetOpen=false}){
     DropdownMenuItem(text={Text("ورود نام آزمایش دیگر")},onClick={presetId="";name="";value="";low="";high="";unit="";rangeUnit="";confirmed=false;presetOpen=false;onEdit()})
     presets.forEach{(panel,parameter,_)->
      DropdownMenuItem(text={Column{Text(panel.optString("titleFa"),style=MaterialTheme.typography.bodySmall);Text(parameter.optString("labelFa"))}},onClick={
       presetId=parameter.optString("id");name=parameter.optString("labelFa");value="";low="";high="";unit="";rangeUnit="";confirmed=false;presetOpen=false;onEdit()
      })
     }
    }
   }
   preset?.let{(_,parameter,allowed)->
    val examples=parameter.optJSONArray("reportedUnitExamples")
    if(examples!=null)Text("نمونه واحدهای گزارش: "+(0 until examples.length()).joinToString(" / "){examples.optString(it)}+" — واحد واقعی را از برگه وارد کنید؛ هیچ واحدی خودکار انتخاب نمی‌شود.",style=MaterialTheme.typography.bodySmall)
    if(!allowed)Text("این گروه به ارزیابی اختصاصی پزشک نیاز دارد؛ در این کاربرگ نتیجه عددی طبقه‌بندی نمی‌شود.",fontWeight=FontWeight.Bold)
   }
   OutlinedTextField(name,{name=it.take(80);confirmed=false;onEdit()},label={Text("نام آزمایش")},modifier=Modifier.fillMaxWidth(),singleLine=true,readOnly=presetId.isNotEmpty())
   OutlinedTextField(value,{value=it.take(40);confirmed=false;onEdit()},label={Text("نتیجه عددی")},modifier=Modifier.fillMaxWidth(),singleLine=true)
   OutlinedTextField(low,{low=it.take(40);confirmed=false;onEdit()},label={Text("حد پایین چاپ‌شده")},modifier=Modifier.fillMaxWidth(),singleLine=true)
   OutlinedTextField(high,{high=it.take(40);confirmed=false;onEdit()},label={Text("حد بالای چاپ‌شده")},modifier=Modifier.fillMaxWidth(),singleLine=true)
   OutlinedTextField(unit,{unit=it.take(40);confirmed=false;onEdit()},label={Text("واحد کنار نتیجه")},modifier=Modifier.fillMaxWidth(),singleLine=true)
   OutlinedTextField(rangeUnit,{rangeUnit=it.take(40);confirmed=false;onEdit()},label={Text("واحد محدوده مرجع")},modifier=Modifier.fillMaxWidth(),singleLine=true)
   if(!critical && unit.isNotBlank() && rangeUnit.isNotBlank() && unit.trim()!=rangeUnit.trim())Text("واحدها یکسان نیستند. واحدها را از روی برگه بررسی کنید؛ تبدیل خودکار انجام نمی‌شود.")
   Row{Checkbox(confirmed,{confirmed=it;onEdit()},enabled=canCompare&&!critical);Text("هر دو حد مرجع و واحدها از همان گزارش و متناسب با سن کودک هنگام نمونه‌گیری رونویسی شده‌اند.")}
   Row{Checkbox(critical,{critical=it;confirmed=false;onEdit()});Text("آزمایشگاه نتیجه را بحرانی یا نیازمند تماس فوری اعلام کرده است.")}
   val result=if(canCompare&&name.isNotBlank()&&!critical)comparePrintedLabRange(value,low,high,unit,confirmed,rangeUnit)else null
   if(critical)Text("طبق دستور فوری آزمایشگاه عمل کنید و منتظر مانو نمانید.",color=MaterialTheme.colorScheme.error,fontWeight=FontWeight.Bold)
   else if(result!=null)Text(when(result){"below"->"کمتر از حد پایین چاپ‌شده";"above"->"بیشتر از حد بالای چاپ‌شده";else->"در محدوده عددی چاپ‌شده"}+" — معادل سالم یا بیمار بودن نیست.")
   else Text("تا تکمیل اطلاعات معتبر و تأیید شما، نتیجه عددی نمایش داده نمی‌شود.")
   TextButton(onClick={presetId="";name="";value="";low="";high="";unit="";rangeUnit="";confirmed=false;critical=false;onEdit()}){Text("پاک کردن کاربرگ")}
   Text("مرجع: MedlinePlus — خواندن نتایج آزمایش",style=MaterialTheme.typography.bodySmall)
  }
 }
}
@Composable fun FamilyCareProductIntakeNative(){
 var expanded by remember{mutableStateOf(false)}
 var query by remember{mutableStateOf("")}
 var onlyMissing by remember{mutableStateOf(false)}
 var group by remember{mutableStateOf("all")}
 var category by remember{mutableStateOf("all")}
 var categoryOpen by remember{mutableStateOf(false)}
 val categories=linkedMapOf("all" to "همه محصولات","formula" to "شیرخشک","food" to "سرلاک و غذای کمکی","cough" to "سرفه و سرماخوردگی","medicine" to "دارو","supplement" to "مکمل","appetite_growth" to "محصولات عرضه‌شده برای اشتها و رشد","colic_support" to "کولیک و نفخ","teething" to "دندان‌درآوردن","oral_care" to "بهداشت دهان و دندان", "diaper_care" to "محافظت پوست ناحیه پوشک", "skin_care" to "مراقبت پوست کودک", "baby_cleanser" to "شوینده کودک", "sun_care" to "ضدآفتاب کودک", "special_formula" to "شیرخشک تخصصی — صرفاً شناسایی", "special_nutrition" to "غذای ویژه پزشکی — صرفاً شناسایی")
 val groups=mapOf("all" to "همه", "analgesic" to "تب و درد", "antihistamine" to "آنتی‌هیستامین", "antibiotic" to "آنتی‌بیوتیک", "gastrointestinal" to "گوارش", "oral_antifungal" to "ضدقارچ خوراکی", "nasal" to "فرآورده‌های بینی", "respiratory" to "فرآورده‌های تنفسی — صرفاً شناسایی", "ophthalmic" to "فرآورده‌های چشمی", "otic" to "فرآورده‌های گوشی", "dermatologic" to "داروهای موضعی پوست — صرفاً شناسایی", "antiparasitic" to "ضدانگل — صرفاً شناسایی", "antiviral" to "ضدویروس — صرفاً شناسایی")
 val reg=familyRegistry()
 SectionCard{
  TextButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text("فهرست تکمیلی فرآورده‌های ایران — صرفاً بازبینی",fontWeight=FontWeight.Bold)}
  if(expanded){
   Text("شواهد فروشگاهی/دایرکتوری؛ موجودی، IRC، بسته، دوز، سن و تصویر تأیید نشده‌اند.",style=MaterialTheme.typography.bodySmall)
   OutlinedTextField(query,{query=it.take(100)},label={Text("جست‌وجوی نام یا شرکت")},modifier=Modifier.fillMaxWidth(),singleLine=true)
   Row{Checkbox(onlyMissing,{onlyMissing=it});Text("فقط محصولات بدون مرجع عکس")}
   Box{OutlinedButton(onClick={categoryOpen=true}){Text(categories.getValue(category))};DropdownMenu(expanded=categoryOpen,onDismissRequest={categoryOpen=false}){categories.forEach{(key,label)->DropdownMenuItem(text={Text(label)},onClick={category=key;group="all";categoryOpen=false})}}}
   if(category=="medicine")Column{groups.forEach{(key,label)->FilterChip(selected=group==key,onClick={group=key},label={Text(label)})}}
   val items=reg?.optJSONArray("products")
   if(items==null)Text("فهرست در دسترس نیست.")
   else for(i in 0 until items.length()){
    val p=items.getJSONObject(i)
    fun norm(s:String)=s.replace('ي','ی').replace('ك','ک').lowercase().trim()
    if((category!="all" && p.optString("category")!=category) || (group!="all" && p.optString("drugGroup")!=group) || !norm(p.getString("name")+" "+p.getString("brand")).contains(norm(query)) || (onlyMissing && p.optJSONObject("photoReference")!=null))continue
    Text(p.getString("name"),fontWeight=FontWeight.Bold)
    Text(p.getString("brand")+" — نیازمند تطبیق برچسب",style=MaterialTheme.typography.bodySmall)
    SelectionContainer{Text(p.getString("source"),style=MaterialTheme.typography.bodySmall)}
    val photo=p.optJSONObject("photoReference")
    if(photo!=null){Text("مرجع عکس؛ فایل در این نما نمایش داده نمی‌شود",style=MaterialTheme.typography.bodySmall);SelectionContainer{Text(photo.getString("page"),style=MaterialTheme.typography.bodySmall)}}else Text("عکس دقیق هنوز پیدا نشده است.",style=MaterialTheme.typography.bodySmall)
    HorizontalDivider()
   }
  }
 }
}
