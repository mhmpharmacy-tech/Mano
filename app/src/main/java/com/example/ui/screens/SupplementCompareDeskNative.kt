package com.example.ui.screens
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.SupplementLabelDraft
import com.example.domain.util.SupplementCompareReview
import com.example.domain.util.supplementReviewNutrients
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard
import com.example.ui.components.ManoInput
@Composable
private fun SupplementLabelFields(title:String,d:SupplementLabelDraft,change:(SupplementLabelDraft)->Unit){
 Text(title,fontWeight=FontWeight.Bold)
 ManoInput(value=d.product,onValueChange={change(d.copy(product=it.take(150),confirmed=false))},label="نام دقیق و شناسه فرآورده")
 ManoInput(value=d.labelRef,onValueChange={change(d.copy(labelRef=it.take(150),confirmed=false))},label="مرجع برچسب / نسخه / تاریخ")
 ManoInput(value=d.servingMl,onValueChange={change(d.copy(servingMl=it.take(30),confirmed=false))},label="حجم مبنای جدول (mL)",forceLtrValue=true)
 ManoInput(value=d.packMl,onValueChange={change(d.copy(packMl=it.take(30),confirmed=false))},label="حجم بسته mL (اختیاری)",forceLtrValue=true)
 ManoInput(value=d.priceToman,onValueChange={change(d.copy(priceToman=it.take(30),confirmed=false))},label="قیمت بسته تومان (اختیاری)",forceLtrValue=true)
 supplementReviewNutrients.forEach{(id,label)->ManoInput(value=d.amounts[id].orEmpty(),onValueChange={change(d.copy(amounts=d.amounts+(id to it.take(30)),confirmed=false))},label=label+" در حجم مبنا",placeholder="خالی = نامعلوم",forceLtrValue=true)}
 Row{Checkbox(checked=d.confirmed,onCheckedChange={change(d.copy(confirmed=it))});Text("اعداد و واحدهای همین برچسب را ثبت کرده‌ام؛ نه تأیید مصرف.",style=MaterialTheme.typography.bodySmall)}
}
@Composable
fun SupplementCompareDeskNative(){
 var a by remember{mutableStateOf(SupplementLabelDraft())};var b by remember{mutableStateOf(SupplementLabelDraft())};var expanded by remember{mutableStateOf(false)}
 val result=SupplementCompareReview.compare(a,b)
 fun fmt(n:Double?)=if(n==null)"نامعلوم" else String.format(java.util.Locale.ROOT,"%.6g",n)
 ManoCard(title="مقایسه برچسب مولتی‌ویتامین‌ها",testTag="supplement_compare_review"){
 Text("بازبینی داروساز؛ آهن و زینک المنتال، ویتامین A فقط RAE ثبت‌شده و D فقط IU. صفر فقط در صورت تصریح برچسب؛ خالی نامعلوم. اطلاعات بیمار وارد نکنید.",style=MaterialTheme.typography.bodySmall)
 ManoButton(text=if(expanded)"بستن مقایسه" else "ورود دو برچسب و مقایسه",onClick={expanded=!expanded},variant=ManoButtonVariant.Outlined,fullWidth=true)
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
