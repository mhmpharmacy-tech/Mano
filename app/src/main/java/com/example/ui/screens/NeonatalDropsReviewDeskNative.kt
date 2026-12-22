package com.example.ui.screens
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.text.font.FontWeight
import com.example.domain.util.NeonatalDropsReview
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard
import com.example.ui.components.ManoInput
@Composable
fun NeonatalDropsReviewDeskNative(){
 val context=androidx.compose.ui.platform.LocalContext.current
 val data=remember(context){NeonatalDropsReview.load(runCatching{context.assets.open("neonatal-drops-review.json").bufferedReader().use{it.readText()}}.getOrNull())}
 var selected by remember{mutableStateOf("")}
 var expanded by remember{mutableStateOf(false)}
 var product by remember{mutableStateOf("")}
 var device by remember{mutableStateOf("")}
 var source by remember{mutableStateOf("")}
 var ml by remember{mutableStateOf("")}
 var factor by remember{mutableStateOf("")}
 var confirmed by remember{mutableStateOf(false)}
 ManoCard(title="قطره‌های نوزاد | بازبینی علمی",testTag="neonatal_drops_review_desk"){
 if(data==null)Text("رجیستر معتبر نیست.",color=MaterialTheme.colorScheme.error)
 else{
 Text("فقط بازبینی داروساز؛ پنج گروه منتخب، بدون تأیید مصرف",style=MaterialTheme.typography.bodySmall)
 data.entries.forEach{e->
  ManoButton(
   text=e.titleFa,
   onClick={selected=if(selected==e.id)"" else e.id},
   variant=if(selected==e.id) ManoButtonVariant.Secondary else ManoButtonVariant.Outlined,
   fullWidth=true,
  )
 }
 data.entries.firstOrNull{it.id==selected}?.let{e->
 Text(e.unitFa,fontWeight=FontWeight.Bold);Text(e.reviewFa,style=MaterialTheme.typography.bodySmall)
 data.sources.filter{it.id in e.sourceIds}.forEach{s->SelectionContainer{Text("${s.title}\n${s.url}",style=MaterialTheme.typography.bodySmall)}}
 }
 ManoButton(text=if(expanded)"بستن محاسبه نظری" else "محاسبه نظری قطره",onClick={expanded=!expanded},variant=ManoButtonVariant.Outlined,fullWidth=true)
 if(expanded){
 Text("فقط ضریب مستند همین فرآورده و وسیله؛ نه دستور مصرف. اطلاعات بیمار وارد نکنید.",style=MaterialTheme.typography.bodySmall)
 ManoInput(value=product,onValueChange={product=it.take(150);confirmed=false},label="نام و غلظت دقیق فرآورده")
 ManoInput(value=device,onValueChange={device=it.take(150);confirmed=false},label="شناسه قطره‌چکان")
 ManoInput(value=source,onValueChange={source=it.take(150);confirmed=false},label="مرجع ضریب")
 ManoInput(value=ml,onValueChange={ml=it.take(30);confirmed=false},label="حجم ثبت‌شده mL",forceLtrValue=true)
 ManoInput(value=factor,onValueChange={factor=it.take(30);confirmed=false},label="ضریب مستند قطره در هر mL",forceLtrValue=true)
 Row{Checkbox(checked=confirmed,onCheckedChange={confirmed=it});Text("ضریب مستند همین فرآورده و وسیله را بررسی کرده‌ام؛ نه تأیید دوز.",style=MaterialTheme.typography.bodySmall)}
 val count=NeonatalDropsReview.theoreticalCount(product,device,source,confirmed,ml,factor)
 Text(if(count==null)"محاسبه ناممکن؛ اطلاعات و تأیید مستند لازم است." else "تعداد نظری: حدود "+String.format(java.util.Locale.ROOT,"%.6g",count)+" قطره؛ به تعداد قابل مصرف گرد نمی‌شود و مجوز مصرف نیست.",style=MaterialTheme.typography.bodySmall)
 }
 }
 }
}
