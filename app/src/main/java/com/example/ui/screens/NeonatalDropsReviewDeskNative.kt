package com.example.ui.screens
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.NeonatalDropsReview
import com.example.ui.components.SectionCard
@Composable
fun NeonatalDropsReviewDeskNative(){
 val context=LocalContext.current
 val data=remember(context){NeonatalDropsReview.load(runCatching{context.assets.open("neonatal-drops-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
 var selected by remember{mutableStateOf("")}
 var expanded by remember{mutableStateOf(false)}
 var product by remember{mutableStateOf("")}
 var device by remember{mutableStateOf("")}
 var source by remember{mutableStateOf("")}
 var ml by remember{mutableStateOf("")}
 var factor by remember{mutableStateOf("")}
 var confirmed by remember{mutableStateOf(false)}
 SectionCard(modifier=Modifier.testTag("neonatal_drops_review_desk")){
 Text("قطره‌های نوزاد | بازبینی علمی",style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
 if(data==null)Text("رجیستر معتبر نیست.",color=MaterialTheme.colorScheme.error)
 else{
 Text("فقط بازبینی داروساز؛ پنج گروه منتخب، بدون تأیید مصرف",style=MaterialTheme.typography.bodySmall)
 data.entries.forEach{e->OutlinedButton(onClick={selected=if(selected==e.id)"" else e.id},modifier=Modifier.fillMaxWidth()){Text(e.titleFa)}}
 data.entries.firstOrNull{it.id==selected}?.let{e->
 Text(e.unitFa,fontWeight=FontWeight.Bold);Text(e.reviewFa,style=MaterialTheme.typography.bodySmall)
 data.sources.filter{it.id in e.sourceIds}.forEach{s->SelectionContainer{Text("${s.title}\n${s.url}",style=MaterialTheme.typography.bodySmall)}}
 }
 OutlinedButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text(if(expanded)"بستن محاسبه نظری" else "محاسبه نظری قطره")}
 if(expanded){
 Text("فقط ضریب مستند همین فرآورده و وسیله؛ نه دستور مصرف. اطلاعات بیمار وارد نکنید.",style=MaterialTheme.typography.bodySmall)
 OutlinedTextField(value=product,onValueChange={product=it.take(150);confirmed=false},label={Text("نام و غلظت دقیق فرآورده")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=device,onValueChange={device=it.take(150);confirmed=false},label={Text("شناسه قطره‌چکان")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=source,onValueChange={source=it.take(150);confirmed=false},label={Text("مرجع ضریب")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=ml,onValueChange={ml=it.take(30);confirmed=false},label={Text("حجم ثبت‌شده mL")},modifier=Modifier.fillMaxWidth())
 OutlinedTextField(value=factor,onValueChange={factor=it.take(30);confirmed=false},label={Text("ضریب مستند قطره در هر mL")},modifier=Modifier.fillMaxWidth())
 Row{Checkbox(checked=confirmed,onCheckedChange={confirmed=it});Text("ضریب مستند همین فرآورده و وسیله را بررسی کرده‌ام؛ نه تأیید دوز.",style=MaterialTheme.typography.bodySmall)}
 val count=NeonatalDropsReview.theoreticalCount(product,device,source,confirmed,ml,factor)
 Text(if(count==null)"محاسبه ناممکن؛ اطلاعات و تأیید مستند لازم است." else "تعداد نظری: حدود "+String.format(java.util.Locale.ROOT,"%.6g",count)+" قطره؛ به تعداد قابل مصرف گرد نمی‌شود و مجوز مصرف نیست.",style=MaterialTheme.typography.bodySmall)
 }
 }
 }
}
