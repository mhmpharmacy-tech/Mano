package com.example.ui.screens
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.validateBaseReportedIdentity
import com.example.ui.components.SectionCard
import com.example.ui.components.ApprovedPackagePhoto
import com.example.ui.components.PreservedPackshotEvidence
import com.example.ui.components.PrivateCompactPackshot
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import org.json.JSONArray
import org.json.JSONObject

@Composable fun UnifiedProductReviewDeskNative(){
 val context=LocalContext.current
 val data=remember(context){runCatching{JSONObject(context.assets.open("unified-product-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 var expanded by remember{mutableStateOf(false)}
 var formulationView by remember{mutableStateOf(true)}
 var query by remember{mutableStateOf("")}
 var group by remember{mutableStateOf("all")}
 var menu by remember{mutableStateOf(false)}
 var status by remember{mutableStateOf("all")}
 var photo by remember{mutableStateOf("all")}
 var statusMenu by remember{mutableStateOf(false)}
 var photoMenu by remember{mutableStateOf(false)}
 var gap by remember{mutableStateOf("all")}
 var gapMenu by remember{mutableStateOf(false)}
 var page by remember{mutableStateOf(0)}
 var detail by remember{mutableStateOf("")}
 var chosen by remember{mutableStateOf(emptyList<String>())}
 val base=remember(context){runCatching{JSONObject(context.assets.open("iran-product-evidence.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val family=remember(context){runCatching{JSONObject(context.assets.open("family-care-intake.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val sourceItems=remember(data,base,family){validatedNativeProductRows(data,base,family)}
 val ownerScope=remember(context){runCatching{JSONObject(context.assets.open("owner-catalog-scope-v71.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val items=remember(sourceItems,ownerScope){ownerScopedNativeCatalogRows(sourceItems,ownerScope)}
 val catalogRegistry=remember(context){runCatching{JSONObject(context.assets.open("catalog-storage-brand-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val identityRegistryReady=remember(catalogRegistry,sourceItems){nativeIdentityRegistryReady(catalogRegistry,sourceItems)}
 val clinicalRegistry=remember(context){runCatching{JSONObject(context.assets.open("ingredient-clinical-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val clinicalGaps=remember(sourceItems,clinicalRegistry){nativeClinicalReviewGaps(sourceItems,clinicalRegistry)}

 val manufacturerFacts = remember(family,items) {
  val sources = family?.optJSONArray("products")
  buildMap<String,JSONObject> {
   if (items.isNotEmpty() && sources != null) for (i in 0 until sources.length()) {
    val source = sources.getJSONObject(i)
    val fact = source.optJSONObject("manufacturerEvidence") ?: continue
    if (source.isNull("clinicalApproval") && source.isNull("verifiedLabel") &&
        fact.optString("status") == "NEEDS_CLINICAL_REVIEW" && fact.optString("source").startsWith("https://"))
     put("family:" + source.getString("id"), fact)
   }
  }
 }
 val groups=remember(data){val g=data?.optJSONObject("groups");linkedMapOf("all" to "همه").apply{g?.keys()?.forEach{put(it,g.optString(it))}}}
 val states=mapOf("pending" to "منبع بررسی نشده","manufacturer_reference" to "مرجع سازنده؛ اولیه","retail_reference" to "مرجع فروشگاهی؛ اولیه","conflict" to "تعارض منبع","market_reference" to "مرجع بازار؛ اولیه")
 fun norm(s:String)=java.text.Normalizer.normalize(s,java.text.Normalizer.Form.NFKC).replace('ي','ی').replace('ى','ی').replace('ك','ک').map{ch->when(ch){in '۰'..'۹'->('0'.code+ch.code-'۰'.code).toChar();in '٠'..'٩'->('0'.code+ch.code-'٠'.code).toChar();'\u200c','\u200d','ـ'->' ';else->ch}}.joinToString("").lowercase(java.util.Locale.ROOT).replace(Regex("\\s+")," ").trim()
 val terms=norm(query).split(' ').filter{it.isNotBlank()}
 val photoStates=linkedMapOf("all" to "همه", "linked" to "مرجع ثبت‌شده", "missing" to "بدون مرجع ثبت‌شده")
 val gapStates=linkedMapOf("all" to "همه","missing_source" to "بدون مرجع محصول","missing_photo" to "بدون مرجع عکس","missing_pack" to "مقدار بسته نامشخص","missing_manufacturer" to "تولیدکننده صریحاً ثبت نشده","medicine_identity" to "مشخصات دارویی ناقص","clinical_unlinked" to "فاقد اتصال علمی ماده مؤثره","linked_missing_strength" to "دارای مرجع علمی؛ غلظت ثبت نشده","duplicate" to "نام یا شناسه مشابه")
 fun present(v:Any?)=v is String && v.isNotBlank()
 fun matchesGap(p:JSONObject):Boolean{
  val identity=p.optJSONObject("reportedIdentity")
  return when(gap){
   "all"->true
   "missing_source"->p.optJSONArray("sources")?.length()==0
   "missing_photo"->!present(p.opt("photoReference"))
   "missing_pack"->!present(identity?.opt("pack"))&&!present(p.opt("pack"))
   "missing_manufacturer"->!present(identity?.opt("manufacturer"))
   "medicine_identity"->p.optString("group")=="medicine"&&listOf("active","strength","form").any{!present(identity?.opt(it))}
   "clinical_unlinked","linked_missing_strength"->clinicalGaps?.get(gap)?.contains(p.optString("key"))==true
   "duplicate"->(p.optJSONArray("duplicateCandidates")?.length()?:0)>0
   else->false
  }
 }
 val rows=items.filter{p->
  val identity=p.optJSONObject("reportedIdentity")
  val fields=buildList<String>{
   listOf("name","company","id","pack").forEach{k->(p.opt(k) as? String)?.let{add(it)}}
   listOf("active","strength","form","pack","manufacturer","authorizationHolder").forEach{k->(identity?.opt(k) as? String)?.let{add(it)}}
   p.optJSONArray("ingredients")?.let{a->for(i in 0 until a.length()){(a.opt(i) as? String)?.let{add(it)}}}
  }
  val haystack=norm(fields.joinToString(" "))
  val linked=!p.isNull("photoReference")
  (group=="all"||p.optString("group")==group)&&(status=="all"||p.optString("sourceStatus")==status)&&(photo=="all"||(photo=="linked"&&linked)||(photo=="missing"&&!linked))&&matchesGap(p)&&terms.all{haystack.contains(it)}
 }
 SectionCard(modifier=Modifier.testTag("unified_product_review")){
  TextButton(onClick={expanded=!expanded},modifier=Modifier.fillMaxWidth()){Text("بانک یکپارچه فرآورده‌های ایران — بازبینی داروساز",fontWeight=FontWeight.Bold)}
  if(expanded){
   if(items.isEmpty())Text("رجیستر در دسترس یا معتبر نیست.")
   else {
    Text("${items.size} رکورد نمایشی؛ نه تعداد محصولات یکتای تأییدشده",style=MaterialTheme.typography.bodySmall)
    clinicalGaps?.get("clinical_unlinked")?.let { unlinked ->
     val eligible=items.filter{it.optString("group") in setOf("medicine","supplement","cough")}
     val pending=eligible.count{it.optString("key") in unlinked}
     Text("دامنه نمایشی دارو، مکمل و سرفه: ${eligible.size-pending} از ${eligible.size} رکورد دارای اتصال علمی؛ ${pending} در صف تکمیل اتصال. ${sourceItems.size-items.size} رکورد خارج از نمایش در سوابق منبع حفظ شده‌اند. اتصال علمی به معنی تأیید بالینی نیست.",style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("owner_scoped_clinical_coverage"))
    }
    OutlinedTextField(query,{query=it.take(100);page=0;detail=""},label={Text("جست‌وجوی نام، ترکیب، غلظت یا شرکت")},modifier=Modifier.fillMaxWidth(),singleLine=true)
    Box{OutlinedButton(onClick={menu=true}){Text(groups[group]?:group)};DropdownMenu(expanded=menu,onDismissRequest={menu=false}){groups.forEach{(key,label)->DropdownMenuItem(text={Text(label)},onClick={group=key;page=0;detail="";menu=false})}}}
    Box{OutlinedButton(onClick={statusMenu=true}){Text("شواهد: "+(states[status]?:"همه"))};DropdownMenu(expanded=statusMenu,onDismissRequest={statusMenu=false}){(mapOf("all" to "همه")+states).forEach{(key,label)->DropdownMenuItem(text={Text(label)},onClick={status=key;page=0;detail="";statusMenu=false})}}}
    Box{OutlinedButton(onClick={photoMenu=true}){Text("مرجع عکس: "+(photoStates[photo]?:"همه"))};DropdownMenu(expanded=photoMenu,onDismissRequest={photoMenu=false}){photoStates.forEach{(key,label)->DropdownMenuItem(text={Text(label)},onClick={photo=key;page=0;detail="";photoMenu=false})}}}
    Box{OutlinedButton(onClick={gapMenu=true}){Text("صف بازبینی: "+(gapStates[gap]?:"همه"))};DropdownMenu(expanded=gapMenu,onDismissRequest={gapMenu=false}){gapStates.forEach{(key,label)->DropdownMenuItem(text={Text(label)},onClick={gap=key;page=0;detail="";gapMenu=false})}}}
    Text("صف بازبینی فقط نواقص داده را مشخص می‌کند؛ ثبت نام تجاری یا شرکت معادل تأیید تولیدکننده نیست. IRC و GTIN اختیاری‌اند؛ برای هر محصول یک عکس واقعی کافی است. عکس نمایندهٔ دارو فقط با تطابق ماده، شکل و غلظت و عنوان صریح نماینده قابل استفاده است.",style=MaterialTheme.typography.bodySmall)
    if(!identityRegistryReady)Text("رجیستر تعارض هویت در دسترس یا معتبر نیست؛ گروه‌بندی، مقایسه و هم‌پوشانی متوقف شده‌اند.",style=MaterialTheme.typography.bodySmall)
    TextButton(enabled=identityRegistryReady,onClick={formulationView=!formulationView;page=0;detail="";chosen=emptyList()}){Text(if(formulationView)"نمای کامل رکوردهای منبع" else "نمای فشرده همه دسته‌ها")}
    if(chosen.isNotEmpty()){
     Text("انتخاب فعلی: "+chosen.mapNotNull{k->items.find{it.optString("key")==k}?.optString("name")}.joinToString(" / "),style=MaterialTheme.typography.bodySmall)
     TextButton(onClick={chosen=emptyList()}){Text("پاک کردن انتخاب")}
    }
    if (!identityRegistryReady) { /* Keep selection and comparisons locked until the identity registry is valid. */ }
    else if (chosen.any{k->nativeCatalogIdentityConflict(k,catalogRegistry)!=null||items.none{it.optString("key")==k&&it.optString("sourceStatus")!="conflict"}}) Text("مقایسه و هم‌پوشانی متوقف شد: تعارض هویت فرآورده باید رفع شود.")
    else if (chosen.size == 2) {
     val chosenProducts = chosen.mapNotNull{k->items.find{it.optString("key")==k}}
     NativeIngredientOverlap(chosenProducts)
     NativeCatalogHiddenOverlapPanel(chosenProducts)
     val pair = chosenProducts
     if (pair.size == 2 && comparableEvidence(pair[0], pair[1])) {
      NativeEvidenceComparison(pair, states)
     } else Text("مقایسه مجاز نیست: شیرخشک و غذای ویژه پزشکی تا بررسی بالینی فقط جداگانه نمایش داده می‌شوند؛ برای دارو نیز دسته، ماده مؤثره و شکل لازم باید مطابق باشد.")
    }
    val exactLookup=rows.any{it.optString("id").equals(query.trim(),ignoreCase=true)}
    if(formulationView&&identityRegistryReady&&!exactLookup){
     val exactReferences=remember(context){runCatching{JSONObject(context.assets.open("family-reference-photos.json").bufferedReader().use{it.readText()})}.getOrNull()}
     val formulations=remember(rows,catalogRegistry,ownerScope){nativeCompactCatalogEntries(rows,rows.filter{nativeCatalogIdentityConflict(it.optString("key"),catalogRegistry)!=null}.map{it.optString("key")}.toSet(),ownerScope)}
     Text("${formulations.size} کارت؛ داروها گروه‌بندی شده‌اند؛ رکوردهای تکراریِ تطبیق‌یافته یک کارت دارند. فقط بازبینی.",style=MaterialTheme.typography.bodySmall)
     formulations.drop(page*12).take(12).forEach{entry->
      val g=entry.card
      val members=if(g==null)entry.members else g.strengths.flatMap{it.members}
      if(g!=null){
       Text(g.title,fontWeight=FontWeight.Bold)
       val representative=nativeCompactCardRepresentative(entry,exactReferences,ownerScope)
       if(representative!=null){
        ApprovedPackagePhoto(category=representative.optString("sourceCategory"),productId=representative.optString("id"),name=representative.optString("name"),family=true,identity=representative.optJSONObject("reportedIdentity"))
        Text("مرجع بسته نماینده: "+representative.optJSONObject("reportedIdentity")?.optString("strength").orEmpty()+"؛ نه تصویر تمام قدرت‌ها.",style=MaterialTheme.typography.bodySmall)
       }else {
        val preferred=ownerScope?.optJSONObject("compactCatalogPolicy")?.optJSONArray("preferredRepresentativeKeys")
        PrivateCompactPackshot(members.filter{it.optString("sourceStatus")!="conflict"&&nativeCatalogIdentityConflict(it.optString("key"),catalogRegistry)==null},(0 until (preferred?.length()?:0)).mapNotNull{preferred?.optString(it)})
       }
       g.strengths.forEach{v->Text(v.strength+" — "+v.members.map{it.optString("name").substringBefore(" — ").substringBefore("،").trim()}.filter{it.isNotBlank()}.distinct().joinToString("، "),style=MaterialTheme.typography.bodySmall)}
       g.additionalStrengths.forEach{v->Text(v.optString("strength")+" · "+v.optString("brand")+" — مرجع سازنده؛ هنوز رکورد مستقل مانو نیست. "+v.optString("source"),style=MaterialTheme.typography.bodySmall)}
       Text("قدرت‌ها و برندها هم‌ارز تلقی نمی‌شوند.",style=MaterialTheme.typography.bodySmall)
      }
      if(g==null){PrivateCompactPackshot(listOfNotNull(entry.product).filter{it.optString("sourceStatus")!="conflict"&&nativeCatalogIdentityConflict(it.optString("key"),catalogRegistry)==null},emptyList(),quiet=true);if(members.size>1)Text("یک بسته نمایشی؛ رکوردهای منبع مستقل و تأیید علمی جداگانه محفوظ‌اند.",style=MaterialTheme.typography.bodySmall)}
      members.forEach{p->
       val key=p.getString("key")
       TextButton(onClick={detail=if(detail==key)"" else key},modifier=Modifier.fillMaxWidth()){Text(p.optString("name"),fontWeight=if(g==null)FontWeight.Bold else FontWeight.Normal)}
       Row{Checkbox(checked=key in chosen,enabled=identityRegistryReady&&p.optString("sourceStatus")!="conflict"&&nativeCatalogIdentityConflict(key,catalogRegistry)==null&&(key in chosen||chosen.size<2),onCheckedChange={v->chosen=if(v)chosen+key else chosen-key});Text("انتخاب برای بازبینی هم‌پوشانی / مقایسه مستندات")}
       if(detail==key) androidx.compose.runtime.key(key) {
        UnifiedEvidenceNative(p,states,manufacturerFacts[key]?.optString("source"),sourceItems,items)
        manufacturerFacts[key]?.let { ManufacturerEvidenceNative(it) }
        HistoricalRecallPanel(key)
        QuantitativeEvidenceNative(key)
        IngredientReferenceNative(p)
        CounselingReviewDeskNative(productName=p.getString("name"))
       }
      }
      HorizontalDivider()
     }
     Row{TextButton(enabled=page>0,onClick={page--}){Text("قبلی")};TextButton(enabled=(page+1)*12<formulations.size,onClick={page++}){Text("بعدی")}}
    }else{
    Text("${rows.size} نتیجه؛ هیچ عکس یا دوز جدیدی تأیید نشده",style=MaterialTheme.typography.bodySmall)
    if(gap in setOf("clinical_unlinked","linked_missing_strength")&&clinicalGaps==null)Text("رجیستر علمی در دسترس یا معتبر نیست؛ صف علمی قابل محاسبه نیست.")
    else if(rows.isEmpty())Text("رکوردی با این فیلترها پیدا نشد.")
    rows.drop(page*12).take(12).forEach{p->
     val key=p.getString("key")
     TextButton(onClick={detail=if(detail==key)"" else key},modifier=Modifier.fillMaxWidth()){Text(p.getString("name"),fontWeight=FontWeight.Bold)}
     Text(states[p.optString("sourceStatus")]?:"نامشخص",style=MaterialTheme.typography.bodySmall)
     Row{Checkbox(checked=key in chosen,enabled=identityRegistryReady&&p.optString("sourceStatus")!="conflict"&&nativeCatalogIdentityConflict(key,catalogRegistry)==null&&(key in chosen||chosen.size<2),onCheckedChange={v->chosen=if(v)chosen+key else chosen-key});Text("انتخاب برای بازبینی هم‌پوشانی / مقایسه مستندات")}
     if(detail==key) androidx.compose.runtime.key(key) {
      UnifiedEvidenceNative(p,states,manufacturerFacts[key]?.optString("source"),sourceItems,items)
      manufacturerFacts[key]?.let { ManufacturerEvidenceNative(it) }
      HistoricalRecallPanel(key)
      QuantitativeEvidenceNative(key)
      IngredientReferenceNative(p)
      androidx.compose.runtime.key(key) { CounselingReviewDeskNative(productName = p.getString("name")) }
     }
     HorizontalDivider()
    }
    Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){TextButton(enabled=page>0,onClick={page--}){Text("قبلی")};TextButton(enabled=(page+1)*12<rows.size,onClick={page++}){Text("بعدی")};TextButton(onClick={chosen=emptyList()}){Text("پاک کردن انتخاب")}}
    }
   }
  }
 }
}
/** Missing registry must not be interpreted as every product lacking a reference. */
internal fun nativeClinicalReviewGaps(items:List<JSONObject>,registry:JSONObject?):Map<String,Set<String>>? {
 if(registry==null||registry.opt("schemaVersion")!=1||registry.opt("mode")!="ingredient_reference_review_only")return null
 val profiles=registry.optJSONArray("profiles")?:return null
 if(profiles.length()==0)return null
 val eligible=items.filter{it.optString("group") in setOf("medicine","supplement","cough")}
 val unlinked=mutableSetOf<String>()
 val missing=mutableSetOf<String>()
 for(p in eligible){
  val key=p.getString("key")
  if(ingredientReviewFor(registry,p)==null)unlinked.add(key)
  else if((p.optJSONObject("reportedIdentity")?.opt("strength") as? String).isNullOrBlank())missing.add(key)
 }
 return mapOf("clinical_unlinked" to unlinked,"linked_missing_strength" to missing)
}

@Composable private fun NativeIngredientOverlap(pair:List<JSONObject>){
 if(pair.size!=2||pair[0].optString("key")==pair[1].optString("key")||pair.any{it.optString("group") !in setOf("medicine","supplement","cough")})return
 val context=LocalContext.current
 val registry=remember(context){runCatching{JSONObject(context.assets.open("ingredient-overlap-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 if(registry==null||registry.opt("schemaVersion")!=1||registry.opt("mode")!="selected_product_overlap_review_only"){
  Text("رجیستر هم‌پوشانی در دسترس یا معتبر نیست.");return
 }
 val labels=registry.optJSONObject("labels")?:return
 val rows=registry.optJSONArray("rows")?:return
 val all=(0 until rows.length()).map{rows.optJSONObject(it)?:run{Text("رجیستر هم‌پوشانی معتبر نیست.");return}}
 val records=pair.map{p->all.filter{it.optString("productKey")==p.optString("key")}}
 if(records.any{it.size>1}){Text("رجیستر هم‌پوشانی معتبر نیست.");return}
 val sets=mutableListOf<Set<String>>()
 for(list in records){
  val row=list.singleOrNull()
  if(row==null){sets.add(emptySet());continue}
  val m=row.optJSONArray("markers")
  if(m==null||row.opt("clinicalApproved")!=false||row.opt("labelVerified")!=false||!row.has("dose")||!row.isNull("dose")){
   Text("رجیستر هم‌پوشانی معتبر نیست.");return
  }
  val values=(0 until m.length()).map{m.optString(it)}.toSet()
  if(values.isEmpty()||values.size!=m.length()||values.any{!labels.has(it)}){Text("رجیستر هم‌پوشانی معتبر نیست.");return}
  sets.add(values)
 }
 val shared=sets[0].intersect(sets[1]).sorted()
 Text("بازبینی محدود مواد مشترک",fontWeight=FontWeight.Bold,modifier=Modifier.testTag("ingredient_overlap_review"))
 Text(pair.joinToString(" / "){it.optString("name")},style=MaterialTheme.typography.bodySmall)
 val missing=pair.filterIndexed{i,_->records[i].isEmpty()}.map{it.optString("name")}
 if(missing.isNotEmpty())Text("پوشش داده ناکافی: "+missing.joinToString("، ")+"؛ نتیجه منفی قابل تفسیر نیست.",fontWeight=FontWeight.Bold)
 if(shared.isNotEmpty())Text("ماده مشترک گزارش‌شده: "+shared.joinToString("، "){labels.optString(it)}+"؛ ترکیبات و مصرف هم‌زمان بررسی شود.",fontWeight=FontWeight.Bold)
 else if(missing.isEmpty())Text("در داده محدود موجود، هم‌پوشانی شناسایی نشد؛ این نتیجه به معنای نبود ماده مشترک یا ایمن بودن مصرف هم‌زمان نیست.")
 Text("فقط ۱۱ نشانگر منتخب از هویت گزارش‌شده و بسته تصویری؛ مقادیر و برچسب تأیید نشده‌اند. همه داروها، مکمل‌ها و منابع غذایی بررسی نشده‌اند. نه بررسی کامل تداخل و نه محاسبه دوز تجمعی.",style=MaterialTheme.typography.bodySmall)
}

private fun comparableEvidence(first: JSONObject, second: JSONObject): Boolean {
 if (listOf("group","sourceCategory","drugGroup").any { first.opt(it) != second.opt(it) }) return false
 if (first.optString("group") in setOf("formula", "special_formula", "special_nutrition")) return false
 if (first.optString("group") != "medicine") return true
 val active = first.optJSONObject("reportedIdentity")?.opt("active") as? String
 if (active.isNullOrBlank() || active != second.optJSONObject("reportedIdentity")?.opt("active")) return false
 val form = first.optJSONObject("reportedIdentity")?.opt("form") as? String
 if (form.isNullOrBlank() || form != second.optJSONObject("reportedIdentity")?.opt("form")) return false
 return true
}

private val reportedFields = mapOf("active" to "مادهٔ مؤثره", "strength" to "قدرت یا غلظت", "form" to "شکل فرآورده", "manufacturer" to "تولیدکننده", "authorizationHolder" to "صاحب پروانه")

@Composable private fun NativeEvidenceComparison(pair: List<JSONObject>, states: Map<String,String>) {
 Text("مقایسه مشخصات گزارش‌شده", fontWeight = FontWeight.Bold)
 val fields = buildList<Pair<String,List<String?>>> {
  add("فرآورده" to pair.map { it.optString("name").substringBefore(" — ").substringBefore("،") })
  reportedFields.forEach { (key,label) -> add(label to pair.map { it.optJSONObject("reportedIdentity")?.opt(key) as? String }) }
  add("مقدار بسته" to pair.map { (it.optJSONObject("reportedIdentity")?.opt("pack") as? String) ?: it.opt("pack") as? String })
  add("برند یا شرکت منبع" to pair.map { it.opt("company") as? String })
  add("ترکیبات ثبت‌شده" to pair.map { p -> p.optJSONArray("ingredients")?.let { a -> (0 until a.length()).joinToString("، ") { a.optString(it) } } })
  add("وضعیت شواهد" to pair.map { states[it.optString("sourceStatus")] })
 }
 fields.filter { (_, values) -> values.any { !it.isNullOrBlank() } }.forEach { (label,values) ->
  Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
   Text(label, Modifier.weight(0.8f), style = MaterialTheme.typography.labelSmall)
   values.forEach { Text(it?.takeIf(String::isNotBlank) ?: "نامشخص", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall) }
  }
  HorizontalDivider()
 }
 Text("تطبیق هویت و برچسب هر دو بسته در انتظار بررسی داروساز است. IRC و GTIN اختیاری‌اند. این مقایسه مبنای جایگزینی دارو یا شیرخشک نیست.", style = MaterialTheme.typography.bodySmall)
 NativeQuantitativeComparison(pair)
}

@Composable private fun NativeQuantitativeComparison(pair:List<JSONObject>){
 if(pair.size!=2)return
 val context=LocalContext.current
 val evidence=remember(context){runCatching{JSONObject(context.assets.open("quantitative-evidence-display.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val index=remember(context){runCatching{JSONObject(context.assets.open("quantitative-comparison-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 if(index==null||index.opt("schemaVersion")!=1||index.opt("mode")!="exact_reported_quantity_comparison_review_only")return
 val first=pair[0].optString("key")
 val second=pair[1].optString("key")
 val left=remember(evidence,first){quantitativeEvidenceRows(evidence,first)}
 val right=remember(evidence,second){quantitativeEvidenceRows(evidence,second)}
 if(left==null||right==null||(left.isEmpty()&&right.isEmpty()))return
 val allowed=index.optJSONArray("allowedComponents")?:return
 val allow=(0 until allowed.length()).map{allowed.optString(it)}.toSet()
 val mappings=index.optJSONArray("pairs")?:return
 val number=Regex("""^\d+(?:\.\d+)? (mg|mcg|IU|mcg RE|mg NE|mg alpha-TE)$""")
 val volume=Regex("""^\d+(?:\.\d+)? mL$""")
 val scopes=setOf("source_reported_not_verified","pictured_carton_transcription")
 val sections=buildList<Triple<JSONObject,JSONObject,List<Triple<String,String,String>>>>{
  for(i in 0 until mappings.length()){
   val m=mappings.optJSONObject(i)?:continue
   val reversed=m.optString("leftKey")==second&&m.optString("rightKey")==first
   if(!reversed&&!(m.optString("leftKey")==first&&m.optString("rightKey")==second))continue
   val l=left.find{it.optString("id")==m.optString(if(reversed)"rightId" else "leftId")}?:continue
   val r=right.find{it.optString("id")==m.optString(if(reversed)"leftId" else "rightId")}?:continue
   if(l.optString("scope") !in scopes||l.optString("scope")!=r.optString("scope"))continue
   val a=l.optJSONArray("entries")?:continue
   val b=r.optJSONArray("entries")?:continue
   val matches=m.optJSONArray("matches")?:continue
   val entries=buildList<Triple<String,String,String>>{
    for(j in 0 until matches.length()){
     val x=matches.optJSONObject(j)?:continue
     val u=a.optJSONObject(x.optInt(if(reversed)"rightEntry" else "leftEntry",-1))?:continue
     val v=b.optJSONObject(x.optInt(if(reversed)"leftEntry" else "rightEntry",-1))?:continue
     val unit1=number.matchEntire(u.optString("valueText"))?.groupValues?.get(1)
     val unit2=number.matchEntire(v.optString("valueText"))?.groupValues?.get(1)
     if(u.optString("component")!=v.optString("component")||u.optString("component") !in allow||!u.has("detail")||!v.has("detail")||!u.isNull("detail")||!v.isNull("detail")||!volume.matches(u.optString("basisText"))||u.optString("basisText")!=v.optString("basisText")||unit1==null||unit1!=unit2)continue
     add(Triple(u.optString("componentFa")+" ("+u.optString("component")+") · "+u.optString("basisText"),u.optString("valueText"),v.optString("valueText")))
    }
   }
   if(entries.isNotEmpty())add(Triple(l,r,entries))
  }
 }
 Text("مقایسه مقادیر گزارش‌شده",fontWeight=FontWeight.Bold)
 Text("فقط نام ثبت‌شده، واحد و حجم مبنای یکسان. شکل شیمیایی و برچسب ممکن است متفاوت باشد؛ این جدول معادل بودن، دوز، برتری یا جایگزینی را نشان نمی‌دهد. مقادیر محاسبه یا تبدیل نشده‌اند.",style=MaterialTheme.typography.bodySmall)
 if(sections.isEmpty())Text("جفت داده کمی قابل کنارهم‌گذاری با معیارهای فعلی وجود ندارد؛ جدول منابع هر محصول را جداگانه بررسی کنید.",style=MaterialTheme.typography.bodySmall)
 val handler=LocalUriHandler.current
 var linkError by remember(first,second){mutableStateOf(false)}
 sections.forEachIndexed{i,section->
  HorizontalDivider()
  Text("جفت منبع "+(i+1)+" · "+quantitativeScopeLabels[section.first.optString("scope")],fontWeight=FontWeight.Bold)
  Row(Modifier.fillMaxWidth()){Text(pair[0].optString("name"),Modifier.weight(1f),style=MaterialTheme.typography.bodySmall);Text(pair[1].optString("name"),Modifier.weight(1f),style=MaterialTheme.typography.bodySmall)}
  section.third.forEach{(label,a,b)->
   Text(label,fontWeight=FontWeight.Medium,style=MaterialTheme.typography.bodySmall)
   Row(Modifier.fillMaxWidth()){Text(a,Modifier.weight(1f));Text(b,Modifier.weight(1f))}
  }
  listOf(section.first,section.second).forEachIndexed{j,r->
   Text(pair[j].optString("name"),style=MaterialTheme.typography.bodySmall)
   TextButton(onClick={linkError=runCatching{handler.openUri(r.optString("sourceUrl"))}.isFailure}){Text(r.optString("sourceUrl"),style=MaterialTheme.typography.bodySmall)}
   r.optJSONArray("notes")?.let{a->for(k in 0 until a.length())Text(a.optString(k),style=MaterialTheme.typography.bodySmall)}
  }
 }
 if(linkError)Text("باز کردن منبع ممکن نبود.",style=MaterialTheme.typography.bodySmall)
}

/** Display candidates only; this is not an interchangeability or substitution decision. */
internal fun relatedReportedMedicineBrands(p:JSONObject, rows:List<JSONObject>):List<JSONObject>{
 val i=p.optJSONObject("reportedIdentity")?:return emptyList()
 val company=p.opt("company") as? String ?: return emptyList()
 val keys=listOf("active","strength","form")
 if(p.optString("group")!="medicine"||p.optString("sourceStatus")=="conflict"||company.isBlank()||keys.any{(i.opt(it) as? String).isNullOrBlank()})return emptyList()
 return rows.filter{q->
  val j=q.optJSONObject("reportedIdentity")
  val other=q.opt("company") as? String
  q.optString("key")!=p.optString("key")&&q.optString("group")=="medicine"&&q.optString("sourceStatus")!="conflict"&&!other.isNullOrBlank()&&other!=company&&j!=null&&keys.all{j.opt(it)==i.opt(it)}
 }
}

internal fun nativeReportedBrandGroup(p:JSONObject,rows:List<JSONObject>,registry:JSONObject?):List<JSONObject>{
 if(!nativeIdentityRegistryReady(registry,rows))return emptyList()
 if(registry==null)return emptyList()
 val groups=registry.optJSONArray("brandGroups")?:return emptyList()
 val g=(0 until groups.length()).mapNotNull{groups.optJSONObject(it)}.firstOrNull{group->
  val keys=group.optJSONArray("keys")?:return@firstOrNull false
  (0 until keys.length()).any{keys.optString(it)==p.optString("key")}
 }?:return emptyList()
 val array=g.optJSONArray("keys")?:return emptyList()
 val keys=(0 until array.length()).map{array.optString(it)}
 if(keys.firstOrNull()!=g.optString("representativeKey")||keys.distinct().size!=keys.size||keys.any{nativeCatalogIdentityConflict(it,registry)!=null})return emptyList()
 val identity=p.optJSONObject("reportedIdentity")?:return emptyList()
 val fields=listOf("active","strength","form")
 if(fields.any{(identity.opt(it) as? String).isNullOrBlank()})return emptyList()
 val special=Regex("""فورت|پلاس|گات|forte|plus|\bgut\b|retard|آهسته|extended""",RegexOption.IGNORE_CASE)
 val members=keys.map{key->rows.find{it.optString("key")==key}?:return emptyList()}
 if(members.any{q->val i=q.optJSONObject("reportedIdentity");q.optString("group")!="medicine"||q.optString("sourceCategory")!="medicine"||q.optString("sourceStatus")=="conflict"||(q.opt("company") as? String).isNullOrBlank()||special.containsMatchIn(q.optString("name"))||i==null||fields.any{i.opt(it)!=identity.opt(it)}})return emptyList()
 return if(members.map{it.optString("company")}.distinct().size>1)members else emptyList()
}
internal fun nativeStorageEvidence(key:String,registry:JSONObject?):JSONObject?{
 if(registry?.optInt("schemaVersion")!=1||registry.optString("mode")!="review_only")return null
 val rows=registry.optJSONArray("storage")?:return null
 val record=(0 until rows.length()).mapNotNull{rows.optJSONObject(it)}.filter{it.optString("key")==key}.singleOrNull()?:return null
 val refs=record.optJSONArray("sources")?:return null
 return record.takeIf{listOf("before","after","discard").all{k->!(record.opt(k) as? String).isNullOrBlank()}&&refs.length()>0&&(0 until refs.length()).all{i->refs.optString(i).startsWith("https://")}}
}

internal fun nativeCatalogIdentityConflict(key:String,registry:JSONObject?):JSONObject?{
 if(registry?.optInt("schemaVersion")!=1||registry.optString("mode")!="review_only")return null
 val rows=registry.optJSONArray("identityConflicts")?:return null
 return (0 until rows.length()).mapNotNull{rows.optJSONObject(it)}.firstOrNull{r->r.optString("key")==key&&r.optString("status")=="unresolved"&&r.opt("clinicalApproved")==false&&r.optString("reason").isNotBlank()&&r.optJSONArray("sources")?.let{refs->refs.length()>0&&(0 until refs.length()).all{refs.optString(it).startsWith("https://")}}==true}
}

@Composable private fun UnifiedEvidenceNative(p:JSONObject,states:Map<String,String>,manufacturerSource:String?,items:List<JSONObject>,visibleItems:List<JSONObject>){
 val missing="نامشخص — نیازمند تطبیق"
 fun value(k:String)=if(p.isNull(k))missing else p.optString(k,missing)
 val ing=p.optJSONArray("ingredients")
 Text(p.optString("name"),fontWeight=FontWeight.Bold)
 val context=LocalContext.current
 val registry=remember(context){runCatching{JSONObject(context.assets.open("catalog-storage-brand-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val conflict=remember(p,registry){nativeCatalogIdentityConflict(p.optString("key"),registry)}
 if(conflict!=null){
  Surface(
   color=MaterialTheme.colorScheme.errorContainer,
   shape=androidx.compose.foundation.shape.RoundedCornerShape(12.dp),
   modifier=Modifier.fillMaxWidth().padding(vertical=4.dp).testTag("product_identity_conflict"),
  ){
   Column(modifier=Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
    Text("هشدار تعارض هویت، غلظت یا فرمولاسیون — تأیید نشده",fontWeight=FontWeight.Bold,color=MaterialTheme.colorScheme.onErrorContainer)
    Text(conflict.optString("reason"),style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onErrorContainer)
    Text("تا تطبیق فیزیکی بسته ایران، مقایسه، جایگزینی و توصیه مصرف قفل است.",fontWeight=FontWeight.SemiBold,style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onErrorContainer)
    val refs=conflict.getJSONArray("sources")
    SelectionContainer{Column{for(i in 0 until refs.length())Text(refs.getString(i),style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onErrorContainer)}}
   }
  }
 }
 val standardDosing=remember(p,registry){
  if(p.opt("clinicalApproved")==true&&p.opt("labelVerified")==true) iranianStandardDosingMatch(p,registry,items) else null
 }
 if(standardDosing!=null){
  Surface(
   color=MaterialTheme.colorScheme.primaryContainer,
   shape=androidx.compose.foundation.shape.RoundedCornerShape(12.dp),
   modifier=Modifier.fillMaxWidth().padding(vertical=4.dp).testTag("iranian_standard_dosing_ready"),
  ){
   Column(modifier=Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
    Text("مرجع دوز استاندارد — کنترل بالینی و برچسب الزامی",fontWeight=FontWeight.Bold,color=MaterialTheme.colorScheme.onPrimaryContainer)
    Text("${standardDosing.titleFa} · غلظت: ${standardDosing.concentrationFa}",fontWeight=FontWeight.SemiBold,style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onPrimaryContainer)
    Text(standardDosing.dosingRuleFa,style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onPrimaryContainer)
    Text("فاصله مصرف: ${standardDosing.intervalFa}",style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onPrimaryContainer)
    Text("حد سنی: ${standardDosing.ageLimitFa}",style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.onPrimaryContainer)
    Text(standardDosing.safetyNoteFa,style=MaterialTheme.typography.labelSmall,color=MaterialTheme.colorScheme.onPrimaryContainer)
    standardDosing.calibratedFormulationId?.let { formulation ->
     InlineIranianSyringeCalculator(formulation = formulation)
    }
   }
  }
 }
 val related=remember(p,items,registry,visibleItems){val byKey=visibleItems.associateBy{it.optString("key")};nativeReportedBrandGroup(p,items,registry).mapNotNull{byKey[it.optString("key")]}}
 val representative=related.firstOrNull()?:p
 val storage=remember(p,registry){nativeStorageEvidence(p.optString("key"),registry)}
 ApprovedPackagePhoto(category=p.optString("sourceCategory"),productId=p.optString("id"),name=p.optString("name"),family=p.optString("origin")=="family",identity=p.optJSONObject("reportedIdentity"))
 PreservedPackshotEvidence(p.optString("key"))
 if(related.size>1){
  Text("نماینده پیشنهادی گروه (در انتظار تطبیق عکس): "+representative.optString("name"),fontWeight=FontWeight.Bold)
  Text("سایر نام‌های تجاری و شرکت‌های گزارش‌شده",fontWeight=FontWeight.Bold)
  related.drop(1).forEach{q->Text(q.optString("name")+" · "+q.optString("company"),style=MaterialTheme.typography.bodySmall)}
  Text("فقط گروه‌بندی نمایشی؛ نه تأیید قابلیت جایگزینی یا شرایط نگهداری مشترک.",style=MaterialTheme.typography.bodySmall)
 }
 if(p.optString("group") in setOf("medicine","supplement","cough")){
  Text("شرایط نگهداری اختصاصی فرآورده انتخاب‌شده",fontWeight=FontWeight.Bold)
  if(nativeRequiresPreparationStorageReview(p))Text("پیش از آماده‌سازی یا تحویل، روش آماده‌سازی، مقدار آب (در صورت نیاز)، دما و مهلت مصرف یا دورریزی را از برچسب همین بسته و با داروساز تأیید کنید. یخچالی بودن را از نام ماده مؤثره نتیجه نگیرید.",fontWeight=FontWeight.Medium,style=MaterialTheme.typography.bodySmall)
  Text("پیش از باز کردن یا آماده‌سازی: "+(storage?.optString("before")?:"هنوز از برچسب همین فرآورده تأیید نشده."),style=MaterialTheme.typography.bodySmall)
  Text("پس از باز کردن یا آماده‌سازی: "+(storage?.optString("after")?:"دما، نیاز به یخچال و مدت مصرف هنوز تأیید نشده‌اند."),style=MaterialTheme.typography.bodySmall)
  Text("مهلت مصرف یا دورریزی: "+(storage?.optString("discard")?:"نامعلوم؛ برچسب همین بسته بررسی شود."),style=MaterialTheme.typography.bodySmall)
  if(storage!=null){
   Text("اطلاعات اولیه منبع؛ برچسب همین بسته در ایران هنوز تأیید نشده.",style=MaterialTheme.typography.bodySmall)
   val refs=storage.getJSONArray("sources")
   SelectionContainer{Column{for(i in 0 until refs.length())Text(refs.getString(i),style=MaterialTheme.typography.bodySmall)}}
  }
  Text("دستور نگهداری یک برند را به برند دیگر تعمیم ندهید.",style=MaterialTheme.typography.bodySmall)
 }
 Text("نام تجاری یا شرکت درج‌شده در منبع: "+value("company"))
 val identity = p.optJSONObject("reportedIdentity")
 Text("مقدار بسته در منبع: "+((identity?.opt("pack") as? String) ?: value("pack")))
 if (identity != null) {
  reportedFields.forEach { (key, label) -> Text("$label: "+((identity.opt(key) as? String) ?: missing)) }
 }
 Text("ترکیبات اولیه: "+if(ing==null||ing.length()==0)missing else (0 until ing.length()).joinToString("، "){ing.optString(it)})
 Text("وضعیت شواهد: "+(states[p.optString("sourceStatus")]?:missing))
 Text("سن، دوز و برچسب: "+(if(standardDosing!=null)"مرجع دوز استاندارد؛ تطبیق شرایط فردی کودک الزامی است" else missing))
 Text(if(p.isNull("photoReference"))"مرجع عکس ثبت نشده در این رجیستر" else "مرجع عکس؛ فایل و مجوز انتشار تأیید نشده")
 val photoRef=p.opt("photoReference") as? String
 val duplicates=p.optJSONArray("duplicateCandidates")
 if(duplicates!=null&&duplicates.length()>0)Text("نام/شناسه مشابه؛ ادغام نشده: "+(0 until duplicates.length()).joinToString("، "){duplicates.optString(it)},style=MaterialTheme.typography.bodySmall)
 if(!p.isNull("note"))Text(p.optString("note"),style=MaterialTheme.typography.bodySmall)
 val sources=p.optJSONArray("sources")
 val links=linkedMapOf<String,Pair<String,MutableList<String>>>()
 fun addLink(url:String?,role:String){
  if(url.isNullOrBlank() || !url.startsWith("https://")) return
  val normalized=url.trim().substringBefore('#').trimEnd('/')
  val entry=links.getOrPut(normalized){Pair(url,mutableListOf())}
  if(role !in entry.second)entry.second.add(role)
 }
 if(sources!=null)for(i in 0 until sources.length())addLink(sources.optString(i),"مرجع محصول")
 addLink(photoRef,"مرجع عکس (تأیید نشده)")
 addLink(manufacturerSource,"اطلاعات سازنده")
 if(links.isNotEmpty())SelectionContainer{Column{links.values.forEach{(url,roles)->Text(roles.joinToString(" · ")+": "+url,style=MaterialTheme.typography.bodySmall)}}}
 Text("موجودی نامعلوم · بدون تأیید بالینی",style=MaterialTheme.typography.bodySmall)
}

@Composable private fun ManufacturerEvidenceNative(facts: JSONObject) {
 Text("مشخصات اعلام‌شده سازنده · در انتظار تأیید داروساز", fontWeight = FontWeight.Bold)
 if (!facts.isNull("stageFromCompletedMonths")) Text("مرحلهٔ غذایی از پایان " + facts.getInt("stageFromCompletedMonths") + " ماهگی")
 facts.optJSONObject("basis")?.let { basis ->
  Text("مقدار ترکیبات در " + basis.getInt("value") + " " + basis.getString("unit"))
  val amounts = facts.getJSONArray("amounts")
  for (i in 0 until amounts.length()) {
   val a = amounts.getJSONObject(i)
   Text(a.getString("ingredient") + " · " + a.get("value") + " " + a.getString("unit"))
  }
 }
 Text(facts.getString("note"))
 Text("تاریخ بررسی سازنده: "+facts.getString("checkedOn"),style=MaterialTheme.typography.bodySmall)
}

@Composable private fun HistoricalRecallPanel(productKey:String){
 // Deliberately show the warning even when its asset cannot be read.
 if(productKey!="family:alfamino-400-recall-review") return
 val context=LocalContext.current
 val registry=remember(context){runCatching{JSONObject(context.assets.open("recall-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 var lot by remember(productKey){mutableStateOf("")}
 Text("بررسی سری ساخت — فراخوان تاریخی",fontWeight=FontWeight.Bold)
 Text("تاریخ اطلاعیه: ۱ بهمن ۱۴۰۴ · داده ایستا؛ ابلاغیه جاری و بسته واقعی را بررسی کنید.",style=MaterialTheme.typography.bodySmall)
 OutlinedTextField(value=lot,onValueChange={lot=it.take(64)},label={Text("شماره LOT روی بسته")},singleLine=true,modifier=Modifier.fillMaxWidth(),textStyle=LocalTextStyle.current.copy(textDirection=androidx.compose.ui.text.style.TextDirection.Ltr))
 Text(recallResultLabel(checkHistoricalRecall(registry,productKey,lot)),style=MaterialTheme.typography.bodyMedium)
 val notices=registry?.takeIf{validateRecallRegistry(it)}?.optJSONArray("notices")
 val notice=notices?.let{a->(0 until a.length()).mapNotNull{a.optJSONObject(it)}.firstOrNull{it.optString("productKey")==productKey}}
 val sources=notice?.optJSONArray("sources")
 if(sources!=null)SelectionContainer{Column{for(i in 0 until sources.length())Text(sources.optString(i),style=MaterialTheme.typography.bodySmall)}}
}

private val quantitativeScopeLabels=mapOf(
 "source_reported_not_verified" to "گزارش منبع؛ برچسب تأیید نشده",
 "pictured_carton_transcription" to "رونویسی بسته تصویری؛ صرفاً همان نمونه",
 "historical_study_not_current_label" to "مطالعه تاریخی؛ نه برچسب فعلی",
 "foreign_market_not_local_label" to "فرمول بازار خارجی؛ نه برچسب ایران"
)
internal fun quantitativeEvidenceRows(data:JSONObject?,productKey:String):List<JSONObject>?{
 if(data==null||data.opt("schemaVersion")!=1||data.opt("mode")!="quantitative_evidence_display_review_only")return null
 val rows=data.optJSONArray("rows")?:return null
 val result=mutableListOf<JSONObject>()
 for(i in 0 until rows.length()){
  val row=rows.optJSONObject(i)?:return null
  if(row.optString("productKey")!=productKey)continue
  if(row.opt("clinicalApproved")!=false||row.opt("labelVerified")!=false||row.opt("eligibleForDoseCalculation")!=false||!row.has("dose")||!row.isNull("dose")||row.optString("scope") !in quantitativeScopeLabels)return null
  val uri=runCatching{java.net.URI(row.optString("sourceUrl"))}.getOrNull()
  if(uri?.scheme!="https"||uri.host.isNullOrBlank()||uri.userInfo!=null)return null
  val entries=row.optJSONArray("entries")?:return null
  if(entries.length()==0)return null
  for(j in 0 until entries.length()){
   val e=entries.optJSONObject(j)?:return null
   if(listOf("component","componentFa","valueText","basisText").any{(e.opt(it) as? String).isNullOrBlank()})return null
  }
  result.add(row)
 }
 return result
}
@Composable private fun QuantitativeEvidenceNative(productKey:String){
 val context=LocalContext.current
 val data=remember(context){runCatching{JSONObject(context.assets.open("quantitative-evidence-display.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val rows=remember(data,productKey){quantitativeEvidenceRows(data,productKey)}
 if(rows==null){Text("رجیستر کمی در دسترس یا معتبر نیست؛ نمایش متوقف شد.",style=MaterialTheme.typography.bodySmall);return}
 if(rows.isEmpty())return
 var expanded by remember(productKey){mutableStateOf(false)}
 TextButton(onClick={expanded=!expanded},modifier=Modifier.testTag("quantitative_evidence_review")){Text("ترکیبات کمی گزارش‌شده — بازبینی داروساز ("+rows.size+")",fontWeight=FontWeight.Bold)}
 if(expanded){
  Text("فقط بازبینی منابع؛ نه دوز، نه غلظت تأییدشده و نه مبنای جایگزینی. مقادیر منابع جداگانه‌اند؛ مبنای نامشخص یا متعارض را تبدیل نکنید.",fontWeight=FontWeight.Bold,style=MaterialTheme.typography.bodySmall)
  val handler=LocalUriHandler.current
  var linkError by remember(productKey){mutableStateOf(false)}
  rows.forEachIndexed{index,row->
   HorizontalDivider()
   Text("منبع "+(index+1)+" · "+quantitativeScopeLabels[row.optString("scope")],fontWeight=FontWeight.Bold)
   val entries=row.getJSONArray("entries")
   for(i in 0 until entries.length()){
    val e=entries.getJSONObject(i)
    Text(e.getString("componentFa")+" ("+e.getString("component")+") · "+e.getString("valueText")+" · "+e.getString("basisText"),style=MaterialTheme.typography.bodySmall)
    (e.opt("detail") as? String)?.let{Text("شکل درج‌شده در برچسب: "+it,style=MaterialTheme.typography.bodySmall)}
   }
   row.optJSONArray("notes")?.let{a->for(i in 0 until a.length())Text(a.optString(i),style=MaterialTheme.typography.bodySmall)}
   val url=row.getString("sourceUrl")
   TextButton(onClick={linkError=runCatching{handler.openUri(url)}.isFailure}){Text(url,style=MaterialTheme.typography.bodySmall)}
  }
  if(linkError)Text("باز کردن منبع ممکن نبود.",style=MaterialTheme.typography.bodySmall)
 }
}

@Composable private fun IngredientReferenceNative(p:JSONObject){
 val context=LocalContext.current
 val registry=remember(context){runCatching{JSONObject(context.assets.open("ingredient-clinical-review.json").bufferedReader().use{it.readText()})}.getOrNull()}
 val dossierRegistry=remember(context){if(com.example.BuildConfig.CARE_REVIEW_BUILD)runCatching{JSONObject(context.assets.open("international-clinical-dossiers.json").bufferedReader().use{it.readText()})}.getOrNull() else null}
 if(p.optString("group") !in setOf("medicine","cough","supplement"))return
 val r=ingredientReviewFor(registry,p)
 if(r==null){
  val dossier=remember(dossierRegistry,p){internationalDossierFor(dossierRegistry,p)}
  if(dossier!=null){
   var dossierExpanded by remember(p.optString("key")){mutableStateOf(false)}
   TextButton(onClick={dossierExpanded=!dossierExpanded},modifier=Modifier.testTag("international_clinical_dossier")){
    Text("پیش‌نویس پرونده علمی — بازبینی داخلی داروساز",fontWeight=FontWeight.Bold)
   }
   if(dossierExpanded){
    Surface(
     color=MaterialTheme.colorScheme.secondaryContainer,
     shape=androidx.compose.foundation.shape.RoundedCornerShape(10.dp),
     modifier=Modifier.fillMaxWidth().padding(vertical=4.dp),
    ){
     Text(
      "منابع و برچسب ایران هنوز تأیید نهایی نشده‌اند؛ این پیش‌نویس دستور مصرف، توصیه درمان یا مجوز محاسبه دوز نیست.",
      style=MaterialTheme.typography.labelMedium,
      fontWeight=FontWeight.Bold,
      color=MaterialTheme.colorScheme.onSecondaryContainer,
      modifier=Modifier.padding(10.dp),
     )
    }
    Text(dossier.optString("classNameFa"),fontWeight=FontWeight.Bold)
    Text(dossier.optString("scopeFa"),style=MaterialTheme.typography.bodySmall)
    Text("محدودیت سنی: "+dossier.optString("ageRestrictionFa"),fontWeight=FontWeight.SemiBold,style=MaterialTheme.typography.bodySmall,color=MaterialTheme.colorScheme.error)
    for((key,title) in listOf("warningsFa" to "هشدارهای پیشنهادی برای بازبینی","interactionsFa" to "تداخلات مهم")){
     Text(title,fontWeight=FontWeight.Bold)
     val a=dossier.optJSONArray(key)
     if(a!=null)for(i in 0 until a.length())Text("• "+a.optString(i),style=MaterialTheme.typography.bodySmall)
    }
    Text(dossier.optString("administrationFa"),style=MaterialTheme.typography.bodySmall)
    val uriHandler=LocalUriHandler.current
    var linkError by remember(p.optString("key")){mutableStateOf(false)}
    Text("منابع پیشنهادی؛ نیازمند اعتبارسنجی مستقل",fontWeight=FontWeight.Bold)
    val sources=dossier.optJSONArray("sources")
    if(sources!=null)for(i in 0 until sources.length()){
     val src=sources.optJSONObject(i)?:continue
     val url=src.optString("url")
     TextButton(onClick={linkError=runCatching{uriHandler.openUri(url)}.isFailure}){
      Text("${i+1}. [${src.optString("authority")}] ${src.optString("title")}",style=MaterialTheme.typography.bodySmall)
     }
    }
    if(linkError)Text("باز کردن لینک ممکن نبود.",style=MaterialTheme.typography.bodySmall)
   }
   return
  }
  Text("مرجع علمی اختصاصی این فرآورده هنوز متصل یا قابل نمایش نیست؛ هویت، تعارض منابع و برچسب نیازمند بررسی داروساز است.",style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("ingredient_reference_unavailable"))
  return
 }
 var expanded by remember(p.optString("key")){mutableStateOf(false)}
 TextButton(onClick={expanded=!expanded}){Text("مرجع علمی مادهٔ مؤثره — پیش‌نویس بازبینی",fontWeight=FontWeight.Bold)}
 if(expanded){
  Text("مرجع بین‌المللی مادهٔ مؤثره؛ نه برچسب ایرانی، نه دستور مصرف یا تأیید بالینی.",style=MaterialTheme.typography.bodySmall)
  if((p.optJSONObject("reportedIdentity")?.opt("strength") as? String).isNullOrBlank())Text("غلظت یا قدرت دقیق این فرآورده مشخص نیست؛ از این مرجع برای محاسبهٔ مقدار مصرف استفاده نشود.",fontWeight=FontWeight.Bold,style=MaterialTheme.typography.bodySmall,modifier=Modifier.testTag("ingredient_strength_unverified"))
  Text(r.optString("className"));Text(r.optString("scope"))
  for((key,title) in listOf("warnings" to "هشدارهای منتخب","interactions" to "تداخلات منتخب")){
   Text(title,fontWeight=FontWeight.Bold)
   val a=r.optJSONArray(key)
   if(a!=null)for(i in 0 until a.length())Text("• "+a.optString(i),style=MaterialTheme.typography.bodySmall)
  }
  Text(r.optString("administration"))
  Text("دوزینگ، حداقل سن، تنظیم کلیوی و کبدی، و شناسنامه برچسب ایران هنوز تأیید نشده‌اند.",style=MaterialTheme.typography.bodySmall)
  val uriHandler=LocalUriHandler.current
  var linkError by remember(p.optString("key")){mutableStateOf(false)}
  Text("منابع علمی — در انتظار تأیید نهایی",fontWeight=FontWeight.Bold)
  ingredientSourceLinks(r.optString("source"),r.optString("sourceSection")).forEachIndexed{index,url->
   TextButton(onClick={linkError=runCatching{uriHandler.openUri(url)}.isFailure}){
    Text("${index+1}. "+url,style=MaterialTheme.typography.bodySmall)
   }
  }
  if(linkError)Text("باز کردن لینک ممکن نبود؛ نشانی را از جزئیات کپی کنید.",style=MaterialTheme.typography.bodySmall)
  SelectionContainer{Text("جزئیات و بخش‌های منابع — "+r.optString("sourceSection")+"\n"+r.optString("source"),style=MaterialTheme.typography.bodySmall)}
 }
}

private fun sameCatalogValue(left: Any?, right: Any?): Boolean = when {
 left is JSONObject && right is JSONObject ->
  left.length() == right.length() && left.keys().asSequence().all { right.has(it) && sameCatalogValue(left.opt(it), right.opt(it)) }
 left is JSONArray && right is JSONArray ->
  left.length() == right.length() && (0 until left.length()).all { sameCatalogValue(left.opt(it), right.opt(it)) }
 left == null || right == null -> left === right
 else -> left == right
}

internal fun validatedNativeProductRows(data:JSONObject?,base:JSONObject?,family:JSONObject?):List<JSONObject>{
 if(data==null||base==null||family==null||data.opt("schemaVersion")!=1||data.opt("mode")!="review_only")return emptyList()
 val revisions=data.optJSONObject("sourceRevisions")?:return emptyList()
 if(revisions.opt("base")!=base.opt("revision")||revisions.opt("family")!=family.opt("revision"))return emptyList()
 val b=base.optJSONArray("products")?:return emptyList()
 val f=family.optJSONArray("products")?:return emptyList()
 val a=data.optJSONArray("items")?:return emptyList()
 if(a.length()!=b.length()+f.length())return emptyList()
 val mapping=mapOf("multivitamin" to "supplement","iron" to "supplement","zinc" to "supplement","vitamin_ad" to "supplement","probiotics" to "supplement","omega3" to "supplement","calcium_growth" to "appetite_growth","sleep" to "supplement","baby_care" to "skin_care","infant_formula" to "formula")
 val sourceRows = mutableMapOf<String, JSONObject>()
 for ((origin, source) in listOf("base" to b, "family" to f)) {
  for (i in 0 until source.length()) {
   val row = source.optJSONObject(i) ?: return emptyList()
   val id = row.opt("id") as? String ?: return emptyList()
   if (sourceRows.put("$origin:$id", row) != null) return emptyList()
  }
 }
 val keys=mutableSetOf<String>()
 val rows=mutableListOf<JSONObject>()
 for(i in 0 until a.length()){
  val x=a.optJSONObject(i)?:return emptyList()
  val id=x.opt("id") as? String?:return emptyList()
  val origin=x.opt("origin") as? String?:return emptyList()
  val key=x.opt("key") as? String?:return emptyList()
  if(origin !in setOf("base","family")||key!="$origin:$id"||!keys.add(key)||x.opt("name") !is String||x.opt("identityStatus")!="needs_exact_irc_match"||listOf("irc","gtin").any{!x.has(it)||!x.isNull(it)}||listOf("labelVerified","clinicalApproved","photoApproved").any{x.opt(it)!=false}||x.opt("stock")!="unknown")return emptyList()
  val p = sourceRows[key] ?: return emptyList()
  val photo = p.optJSONObject("photoReference")
  val (identityValid, baseIdentity)=if(origin=="base")baseReportedIdentityNative(p) else true to null
  if(!identityValid)return emptyList()
  val fields = if (origin == "base") mapOf(
   "company" to p.opt("manufacturer"), "pack" to p.opt("pack"), "ingredients" to p.opt("ingredients"),
   "sources" to p.opt("sources"), "sourceStatus" to p.opt("status"), "note" to p.opt("note"),
   "photoReference" to p.opt("photoReference"), "reportedIdentity" to (baseIdentity ?: JSONObject.NULL)
  ) else mapOf(
   "company" to p.opt("brand"), "pack" to JSONObject.NULL, "ingredients" to JSONArray(),
   "sources" to JSONArray().put((p.opt("source") as? String ?: return emptyList())), "sourceStatus" to "market_reference",
   "note" to (photo?.opt("note") ?: JSONObject.NULL), "photoReference" to (photo?.opt("page") ?: JSONObject.NULL),
   "reportedIdentity" to p.opt("reportedIdentity")
  )
  if (fields.any { (field, expected) -> !x.has(field) || !sameCatalogValue(x.opt(field), expected) }) return emptyList()
  if(origin=="base"){
   val category=p.optString("categoryId")
   val overrideGroup = p.opt("reviewGroup")
   if (overrideGroup != null &&
       !(category == "calcium_growth" && overrideGroup == "supplement") &&
       !(category == "infant_formula" && overrideGroup == "special_formula")) return emptyList()
   val group = overrideGroup ?: mapping[category] ?: return emptyList()
   if(x.opt("group")!=group||x.opt("sourceCategory")!=category||!x.has("drugGroup")||!x.isNull("drugGroup")||x.opt("name")!=p.opt("nameFa"))return emptyList()
  }else if(x.opt("group")!=p.opt("category")||x.opt("sourceCategory")!=p.opt("category")||x.opt("drugGroup")!=p.opt("drugGroup")||x.opt("name")!=p.opt("name"))return emptyList()
  rows.add(x)
 }
 return rows
}


/** Optional manufacturer-reported legacy identity, never a verified label. */
internal fun baseReportedIdentityNative(p: JSONObject): Pair<Boolean, JSONObject?> = runCatching {
 val row = Json.parseToJsonElement(p.toString()) as JsonObject
 val (valid, identity) = validateBaseReportedIdentity(row)
 valid to identity?.let { JSONObject(it.toString()) }
}.getOrDefault(false to null)

// Exact reported identity grouping for internal review, not a substitution decision.
internal data class NativeMedicineFormulation(val active:String,val form:String,val strength:String,val members:List<JSONObject>,val verifiedBrands:List<JSONObject>)
internal fun nativeMedicineFormulationGroups(rows:List<JSONObject>,conflicts:Set<String> = emptySet()):List<NativeMedicineFormulation>{
 val special=Regex("""فورت|پلاس|گات|forte|plus|\bgut\b|retard|آهسته|extended""",RegexOption.IGNORE_CASE)
 val grouped=linkedMapOf<List<String>,MutableList<JSONObject>>()
 for(p in rows){
  if(p.optString("group")!="medicine")continue
  val i=p.optJSONObject("reportedIdentity")?:continue
  val fields=listOf("active","form","strength").map{(i.opt(it) as? String).orEmpty()}
  if(fields.any{it.isBlank()})continue
  val separate=p.optString("sourceStatus")=="conflict"||p.optString("key") in conflicts||special.containsMatchIn(p.optString("name"))
  val key=fields+listOf(if(separate)p.optString("key") else "")
  grouped.getOrPut(key){mutableListOf()}.add(p)
 }
 return grouped.map{(key,members)->NativeMedicineFormulation(key[0],key[1],key[2],members,members.filter{p->p.opt("labelVerified")==true&&p.optString("sourceStatus")!="conflict"&&p.optString("key") !in conflicts&&!(p.optJSONObject("reportedIdentity")?.opt("manufacturer") as? String).isNullOrBlank()})}
}

/** Match the same four oral preparation forms as Web; never infer storage from active ingredient. */
fun nativeRequiresPreparationStorageReview(p:JSONObject):Boolean = p.optString("group")=="medicine" && p.optJSONObject("reportedIdentity")?.optString("form") in setOf("پودر تهیه سوسپانسیون خوراکی","پودر تهیه محلول خوراکی","گرانول خوراکی","گرانول انتریک کوتد خوراکی")

/** A missing or malformed conflict registry must never be treated as an empty list of conflicts. */
internal fun nativeIdentityRegistryReady(registry:JSONObject?,rows:List<JSONObject>):Boolean{
 if(registry?.optInt("schemaVersion")!=1||registry.optString("mode")!="review_only")return false
 val conflicts=registry.optJSONArray("identityConflicts")?:return false
 if(conflicts.length()==0||rows.isEmpty())return false
 val keys=rows.map{it.optString("key")}.toSet()
 val seen=mutableSetOf<String>()
 for(i in 0 until conflicts.length()){
  val conflict=conflicts.optJSONObject(i)?:return false
  val key=conflict.optString("key")
  if(key !in keys||!seen.add(key)||nativeCatalogIdentityConflict(key,registry)==null)return false
 }
 return true
}


// The owner scope affects the catalog view only; source evidence stays intact.
internal fun ownerScopedNativeCatalogRows(rows:List<JSONObject>,scope:JSONObject?):List<JSONObject>{
 if(scope?.optInt("schemaVersion")!=1||scope.optString("mode")!="review_only")return emptyList()
 val excluded=scope.optJSONArray("excludedKeys")?:return emptyList()
 val names=scope.optJSONObject("displayNames")?:return emptyList()
 val keys=rows.map{it.optString("key")}.toSet()
 val omitted=mutableSetOf<String>()
 for(i in 0 until excluded.length()){val key=excluded.optString(i);if(key !in keys||!omitted.add(key))return emptyList()}
 val renamed=names.keys().asSequence().toList()
 if(renamed.any{it !in keys||it in omitted||names.optString(it).isBlank()})return emptyList()
 return rows.filter{it.optString("key") !in omitted}.map{p->val key=p.optString("key");if(names.has(key))JSONObject(p.toString()).put("name",names.getString(key)) else p}
}


internal data class NativeCompactMedicineCard(val title:String,val strengths:List<NativeMedicineFormulation>,val additionalStrengths:List<JSONObject>)
internal fun nativeCompactMedicineCards(rows:List<JSONObject>,conflicts:Set<String>,scope:JSONObject?):List<NativeCompactMedicineCard>{
 val policy=scope?.optJSONObject("compactCatalogPolicy")
 val aliases=policy?.optJSONArray("displayAlias")
 val extras=policy?.optJSONArray("additionalStrengthEvidence")
 val special=Regex("""فورت|پلاس|گات|forte|plus|\bgut\b|retard|آهسته|extended""",RegexOption.IGNORE_CASE)
 val grouped=nativeMedicineFormulationGroups(rows,conflicts).groupBy{g->
  val separate=g.members.any{p->p.optString("sourceStatus")=="conflict"||p.optString("key") in conflicts||special.containsMatchIn(p.optString("name"))}
  listOf(g.active,g.form,if(separate)g.members.first().optString("key") else "")
 }
 return grouped.map{(key,groups)->
  val alias=(0 until (aliases?.length()?:0)).mapNotNull{aliases?.optJSONObject(it)}.firstOrNull{it.optString("active")==key[0]&&it.optString("form")==key[1]}
  val additional=if(key[2].isEmpty())(0 until (extras?.length()?:0)).mapNotNull{extras?.optJSONObject(it)}.filter{e->e.optString("active")==key[0]&&e.optString("form")==key[1]&&groups.none{it.strength==e.optString("strength")}} else emptyList()
  NativeCompactMedicineCard(alias?.optString("label")?:key[0]+" ("+key[1]+")",groups,additional)
 }
}


internal data class NativeCompactCatalogEntry(val card:NativeCompactMedicineCard?=null,val product:JSONObject?=null,val members:List<JSONObject> = listOfNotNull(product))
private fun calcicareNativeDisplayPair(rows:List<JSONObject>,conflicts:Set<String>):List<JSONObject>{
 val a=rows.firstOrNull{it.optString("key")=="base:kharazmi-calcicare"}?:return emptyList()
 val b=rows.firstOrNull{it.optString("key")=="family:kharazmi-calcicare-200"}?:return emptyList()
 if(listOf(a,b).any{it.optString("group")!="supplement"||it.optString("sourceStatus")=="conflict"||it.optString("key") in conflicts})return emptyList()
 val i=b.optJSONObject("reportedIdentity")?:return emptyList()
 fun values(p:JSONObject,k:String):List<String>{val v=p.optJSONArray(k)?:return emptyList();return (0 until v.length()).map{v.optString(it)}}
 if(a.optString("company")!="داروسازی خوارزمی"||a.optString("pack")!="200 mL"||b.optString("company")!="خوارزمی"||i.optString("pack")!="200 میلی‌لیتر"||i.optString("form")!="سوسپانسیون خوراکی"||i.optString("active")!="کلسیم + منیزیم + زینک + ویتامین D3"||values(a,"ingredients")!=listOf("کلسیم","منیزیم","روی","ویتامین D3")||b.optString("key") !in values(a,"duplicateCandidates")||a.optString("key") !in values(b,"duplicateCandidates"))return emptyList()
 return listOf(b,a)
}
internal fun nativeCompactCatalogEntries(rows:List<JSONObject>,conflicts:Set<String>,scope:JSONObject?):List<NativeCompactCatalogEntry>{
 val cards=nativeCompactMedicineCards(rows,conflicts,scope)
 val byKey=mutableMapOf<String,Int>()
 cards.forEachIndexed{index,c->c.strengths.forEach{g->g.members.forEach{p->byKey[p.optString("key")]=index}}}
 val seen=mutableSetOf<Int>()
 val pair=calcicareNativeDisplayPair(rows,conflicts);var pairAdded=false
 return buildList{for(p in rows){val index=byKey[p.optString("key")];if(index!=null){if(seen.add(index))add(NativeCompactCatalogEntry(card=cards[index]))}else if(pair.any{it.optString("key")==p.optString("key")}){if(!pairAdded){add(NativeCompactCatalogEntry(product=pair.first(),members=pair));pairAdded=true}}else add(NativeCompactCatalogEntry(product=p))}}
}
internal fun nativeCompactCardRepresentative(entry:NativeCompactCatalogEntry,references:JSONObject?,scope:JSONObject?):JSONObject?{
 if(references?.optInt("schemaVersion")!=1||references.optString("status")!="exact_product_reference_review_only")return null
 val list=references.optJSONArray("entries")?:return null
 val members=entry.card?.strengths?.flatMap{it.members}?:return null
 val exact=members.filter{p->p.optString("origin")=="family"&&(0 until list.length()).mapNotNull{list.optJSONObject(it)}.any{e->e.optString("category")==p.optString("sourceCategory")&&e.optString("id")==p.optString("id")&&e.optString("scope")=="exact_product_reference_only"&&e.optString("reusePermission")=="owner_attested"&&e.opt("photoApproved")==false&&e.opt("labelVerified")==false&&e.opt("clinicalApproved")==false}}
 val preferred=scope?.optJSONObject("compactCatalogPolicy")?.optJSONArray("preferredRepresentativeKeys")
 val keys=(0 until (preferred?.length()?:0)).map{preferred?.optString(it)}.toSet()
 return exact.firstOrNull{it.optString("key") in keys}?:exact.firstOrNull()
}
