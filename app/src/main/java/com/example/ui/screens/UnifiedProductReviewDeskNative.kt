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

@Composable fun UnifiedProductReviewDeskNative(){
 val context=LocalContext.current
 val data=remember(context){runCatching{JSONObject(context.assets.open("unified-product-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 var expanded by remember{mutableStateOf(false)}
 var query by remember{mutableStateOf("")}
 var group by remember{mutableStateOf("all")}
 var menu by remember{mutableStateOf(false)}
 var page by remember{mutableStateOf(0)}
 var detail by remember{mutableStateOf("")}
 var chosen by remember{mutableStateOf(emptyList<String>())}
 val items=remember(data){val a=data?.optJSONArray("items");if(data?.optString("mode")!="review_only"||data.optInt("schemaVersion")!=1||a==null)emptyList() else (0 until a.length()).mapNotNull{a.optJSONObject(it)}.takeIf{rows->rows.size==a.length()&&rows.map{it.optString("key")}.distinct().size==rows.size&&rows.all{it.optString("identityStatus")=="needs_exact_irc_match"&&it.has("irc")&&it.isNull("irc")&&it.has("gtin")&&it.isNull("gtin")&&it.has("labelVerified")&&!it.optBoolean("labelVerified",true)&&it.has("clinicalApproved")&&!it.optBoolean("clinicalApproved",true)&&it.has("photoApproved")&&!it.optBoolean("photoApproved",true)&&it.optString("stock")=="unknown"}}?:emptyList()}
 val groups=remember(data){val g=data?.optJSONObject("groups");linkedMapOf("all" to "همه").apply{g?.keys()?.forEach{put(it,g.optString(it))}}}
 val states=mapOf("pending" to "منبع بررسی نشده","manufacturer_reference" to "مرجع سازنده؛ اولیه","retail_reference" to "مرجع فروشگاهی؛ اولیه","conflict" to "تعارض منبع","market_reference" to "مرجع بازار؛ اولیه")
 fun norm(s:String)=s.replace('ي','ی').replace('ك','ک').map{ch->when(ch){in '۰'..'۹'->('0'.code+ch.code-'۰'.code).toChar();in '٠'..'٩'->('0'.code+ch.code-'٠'.code).toChar();'\u200c','ـ'->' ';else->ch}}.joinToString("").lowercase().trim()
 val rows=items.filter{(group=="all"||it.optString("group")==group)&&norm(it.optString("name")+" "+it.optString("company")+" "+it.optString("id")).contains(norm(query))}
 SectionCard(modifier=Modifier.testTag("unified_product_review")){
  TextButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text("بانک یکپارچه فرآورده‌های ایران — بازبینی داروساز",fontWeight=FontWeight.Bold)}
  if(expanded){
   if(items.isEmpty())Text("رجیستر در دسترس یا معتبر نیست.")
   else {
    Text("${items.size} رکورد منبع؛ نه تعداد محصولات یکتای تأییدشده",style=MaterialTheme.typography.bodySmall)
    OutlinedTextField(query,{query=it.take(100);page=0;chosen=emptyList();detail=""},label={Text("جست‌وجوی نام یا شرکت")},modifier=Modifier.fillMaxWidth(),singleLine=true)
    Box{OutlinedButton(onClick={menu=true}){Text(groups[group]?:group)};DropdownMenu(expanded=menu,onDismissRequest={menu=false}){groups.forEach{(key,label)->DropdownMenuItem(text={Text(label)},onClick={group=key;page=0;chosen=emptyList();detail="";menu=false})}}}
    Text("${rows.size} نتیجه؛ هیچ عکس یا دوز جدیدی تأیید نشده",style=MaterialTheme.typography.bodySmall)
    rows.drop(page*12).take(12).forEach{p->
     val key=p.getString("key")
     TextButton(onClick={detail=if(detail==key)"" else key},modifier=Modifier.fillMaxWidth()){Text(p.getString("name"),fontWeight=FontWeight.Bold)}
     Text(states[p.optString("sourceStatus")]?:"نامشخص",style=MaterialTheme.typography.bodySmall)
     Row{Checkbox(checked=key in chosen,enabled=key in chosen||chosen.size<2,onCheckedChange={v->chosen=if(v)chosen+key else chosen-key});Text("انتخاب برای مقایسه مستندات")}
     if(detail==key)UnifiedEvidenceNative(p,states)
     HorizontalDivider()
    }
    Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){TextButton(enabled=page>0,onClick={page--}){Text("قبلی")};TextButton(enabled=(page+1)*12<rows.size,onClick={page++}){Text("بعدی")};TextButton(onClick={chosen=emptyList()}){Text("پاک کردن انتخاب")}}
    if(chosen.size==2){val pair=items.filter{it.optString("key") in chosen};if(pair.size==2&&listOf("group","sourceCategory","drugGroup").all{pair[0].optString(it)==pair[1].optString(it)}){Text("مقایسه هویت و مستندات — نه جایگزینی",fontWeight=FontWeight.Bold);pair.forEach{UnifiedEvidenceNative(it,states)}}else Text("دو محصول از یک دسته و گروه دارویی انتخاب کنید.")}
   }
  }
 }
}
@Composable private fun UnifiedEvidenceNative(p:JSONObject,states:Map<String,String>){
 val missing="نامشخص — نیازمند تطبیق"
 fun value(k:String)=if(p.isNull(k))missing else p.optString(k,missing)
 val ing=p.optJSONArray("ingredients")
 Text(p.optString("name"),fontWeight=FontWeight.Bold)
 Text("شرکت گزارش‌شده: "+value("company"))
 Text("بسته ساختاریافته: "+value("pack"))
 Text("ترکیبات اولیه: "+if(ing==null||ing.length()==0)missing else (0 until ing.length()).joinToString("، "){ing.optString(it)})
 Text("وضعیت شواهد: "+(states[p.optString("sourceStatus")]?:missing))
 Text("IRC / GTIN، سن، دوز و برچسب: "+missing)
 Text(if(p.isNull("photoReference"))"مرجع عکس ثبت نشده در این رجیستر" else "مرجع عکس؛ فایل و مجوز انتشار تأیید نشده")
 if(!p.isNull("note"))Text(p.optString("note"),style=MaterialTheme.typography.bodySmall)
 val sources=p.optJSONArray("sources")
 if(sources!=null)SelectionContainer{Column{for(i in 0 until sources.length())Text(sources.optString(i),style=MaterialTheme.typography.bodySmall)}}
 Text("موجودی نامعلوم · بدون تأیید بالینی",style=MaterialTheme.typography.bodySmall)
}
