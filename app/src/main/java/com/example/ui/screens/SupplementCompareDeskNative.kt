package com.example.ui.screens
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.SupplementLabelDraft
import com.example.domain.util.SupplementCompareReview
import com.example.domain.util.supplementReviewNutrients
import com.example.ui.components.SectionCard
@Composable
private fun SupplementLabelFields(title:String,d:SupplementLabelDraft,change:(SupplementLabelDraft)->Unit){
 Text(title,fontWeight=FontWeight.Bold)
 OutlinedTextField(value=d.product,onValueChange={change(d.copy(product=it.take(150),confirmed=false))},label={Text("نام دقیق و شناسه فرآورده")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=d.labelRef,onValueChange={change(d.copy(labelRef=it.take(150),confirmed=false))},label={Text("مرجع برچسب / نسخه / تاریخ")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=d.servingMl,onValueChange={change(d.copy(servingMl=it.take(30),confirmed=false))},label={Text("حجم مبنای جدول (mL)")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=d.packMl,onValueChange={change(d.copy(packMl=it.take(30),confirmed=false))},label={Text("حجم بسته mL (اختیاری)")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=d.priceToman,onValueChange={change(d.copy(priceToman=it.take(30),confirmed=false))},label={Text("قیمت بسته تومان (اختیاری)")},modifier=Modifier.fillMaxWidth())
 supplementReviewNutrients.forEach{(id,label)->OutlinedTextField(value=d.amounts[id].orEmpty(),onValueChange={change(d.copy(amounts=d.amounts+(id to it.take(30)),confirmed=false))},label={Text(label+" در حجم مبنا")},placeholder={Text("خالی = نامعلوم")},modifier=Modifier.fillMaxWidth())}
 Row{Checkbox(checked=d.confirmed,onCheckedChange={change(d.copy(confirmed=it))});Text("اعداد و واحدهای همین برچسب را ثبت کرده‌ام؛ نه تأیید مصرف.",style=MaterialTheme.typography.bodySmall)}
}
@Composable
fun SupplementCompareDeskNative(){
 var a by remember{mutableStateOf(SupplementLabelDraft())};var b by remember{mutableStateOf(SupplementLabelDraft())};var expanded by remember{mutableStateOf(false)}
 val result=SupplementCompareReview.compare(a,b)
 fun fmt(n:Double?)=if(n==null)"نامعلوم" else String.format(java.util.Locale.ROOT,"%.6g",n)
 SectionCard(modifier=Modifier.testTag("supplement_compare_review")){
 Text("مقایسه برچسب مولتی‌ویتامین‌ها",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
 Text("بازبینی داروساز؛ آهن و زینک المنتال، ویتامین A فقط RAE ثبت‌شده و D فقط IU. صفر فقط در صورت تصریح برچسب؛ خالی نامعلوم. اطلاعات بیمار وارد نکنید.",style=MaterialTheme.typography.bodySmall)
 OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن مقایسه" else "ورود دو برچسب و مقایسه")}
 if(expanded){
 SupplementLabelFields("فرآورده اول",a){a=it};SupplementLabelFields("فرآورده دوم",b){b=it}
 if(result==null)Text("نام، مرجع برچسب، حجم مبنا و تأیید ورود هر دو لازم است.",style=MaterialTheme.typography.bodySmall)
 else{
 Text("مقدار محاسباتی در هر ۱ mL؛ نه دوز مصرفی",fontWeight=FontWeight.Bold)
 result.rows.forEach{row->
 Text(row.label+" • اول: "+fmt(row.left)+" • دوم: "+fmt(row.right),style=MaterialTheme.typography.bodySmall)
 Text(when(row.overlap){"PRESENT"->"ماده در هر دو گزارش شده؛ نیازمند بررسی دریافت تجمعی";"UNKNOWN"->"هم‌پوشانی نامعلوم";else->"هم‌پوشانی در این دو داده مشاهده نشد؛ نه تأیید ایمنی"},style=MaterialTheme.typography.bodySmall)
 }
 Text("قیمت محاسباتی هر mL (تومان): اول "+fmt(result.leftPricePerMl)+" • دوم "+fmt(result.rightPricePerMl),style=MaterialTheme.typography.bodySmall)
 }
 Text("قیمت بر واحد حجم یا مقدار بیشتر نشانه ارزش درمانی نیست؛ دریافت روزانه و حدود ایمنی تعیین نمی‌شود. داده‌ها محلی و بدون ثبت رسمی‌اند.",style=MaterialTheme.typography.bodySmall)
 }
 SelectionContainer{Text("منابع: NIH ODS\nhttps://ods.od.nih.gov/factsheets/Iron-HealthProfessional/\nhttps://ods.od.nih.gov/factsheets/Zinc-HealthProfessional/\nhttps://ods.od.nih.gov/factsheets/VitaminA-HealthProfessional/",style=MaterialTheme.typography.bodySmall)}
 }
}
