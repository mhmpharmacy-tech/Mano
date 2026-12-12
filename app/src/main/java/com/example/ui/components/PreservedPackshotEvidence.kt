package com.example.ui.components

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import com.example.ui.theme.WarmIvory
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import org.json.JSONObject

private const val selectedPrivateFolder = "20261209-selectedprivate"
private val selectedPrivateHoldKeys = setOf("base:biogaia-drops","base:supramil-2","base:nan-ha-1","base:bebelac-3","base:aptamil-pepti-1")
private fun selectedManifest(m:JSONObject):Boolean = m.optString("mode")=="private_selected_reference_review_only" && m.optString("installedFromArchiveSha256")=="bca5c6c530e370c36905bfc7ae710cbf782849c608a902d2f6967f2a76f02a31" && m.optString("sourceArchiveSha256")=="2a4170b9b763a0ad453bfadc4c738d7e03cbd8df9e2c413c138f4162b6b6afc0" && m.optString("catalogBlob")=="ae9c3ceb611aac14d79939e80cccdf5376fca4c3" && m.optString("ownerScopeBlob")=="6220c216c50ab7848ad97031c3ad12ef84248ad7"
private fun eligibleSelected(r:JSONObject,m:JSONObject):Boolean = selectedManifest(m) && r.opt("productKey") is String && r.optString("productKey") !in selectedPrivateHoldKeys && !r.optString("productKey").contains("recall") && listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed").all{r.opt(it)==false} && !r.has("representativeFor") && r.optString("sha256").matches(Regex("[a-f0-9]{64}")) && r.optString("file").matches(Regex("[a-f0-9]{64}[.](webp|jpg|jpeg|png)")) && r.optString("file").substringBefore(".")==r.optString("sha256") && r.optInt("width") in 250..4096 && r.optInt("height") in 250..4096 && ((r.optString("origin")=="historical_visual_match_private" && r.optString("historicalStatus")=="historical_visual_match") || (r.optString("origin")=="owner_approved_processed_preview" && r.optString("historicalStatus")=="owner_preview_only"))
private val privateCompactPackshotFolders = listOf(acceptedIranFolder,iranPrivateFolder,selectedPrivateFolder,"20261207-v83private","20261206-v93private","20261206-v94private","20261206-v95private","20261206-v96private","20261206-v97private","20261206-v102private","20261206-v103private","20261206-v105private","20261208-v109private","20261208-v112private","20261208-v113private","20261208-v115private","20261208-v119private","20261208-v121private")

// Explicitly include vetted newer private overlays; retain historical December 6 discovery.
internal fun isPreservedPackshotFolder(folder: String): Boolean =
    folder in privateCompactPackshotFolders || folder.matches(Regex("20261206(?:-[a-zA-Z0-9]+)?"))

private data class ArchiveReference(val path:String,val width:Int,val height:Int,val mode:String,val representativeName:String?=null,val origin:String="",val visualLabel:String="",val visualNote:String="")

@Composable internal fun PreservedPackshotEvidence(productKey:String) {
    if (!BuildConfig.CARE_REVIEW_BUILD) return
    val context=LocalContext.current
    val v16=remember(context,productKey) { context.assets.v16Display(setOf(productKey)).firstOrNull() }
    if(v16!=null){
        val bitmap=remember(context,v16){runCatching{context.assets.open("$v16DisplayFolder/"+v16.getString("file")).use{BitmapFactory.decodeStream(it)?.asImageBitmap()}}.getOrNull()}
        if(bitmap!=null){
            Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
                Image(bitmap=bitmap,contentDescription=v16DisplayLabel(v16),modifier=Modifier.fillMaxWidth().heightIn(max=320.dp),contentScale=ContentScale.Fit)
                Text(v16DisplayLabel(v16)+" · فقط برای بازبینی داخلی داروساز، نه تأیید دوز یا مصرف.",style=MaterialTheme.typography.bodySmall)
            }
            return
        }
    }
    val refs=remember(context,productKey) {
        runCatching {
            val exact=context.assets.open("family-reference-photos.json").bufferedReader().use{JSONObject(it.readText())}.getJSONArray("entries")
            if((0 until exact.length()).any{"family:"+exact.getJSONObject(it).getString("id")==productKey}) emptyList<ArchiveReference>()
            else context.assets.list("").orEmpty().filter(::isPreservedPackshotFolder).sorted().flatMap{folder->
                runCatching references@{
                    val manifest=context.assets.open("$folder/manifest.json").bufferedReader().use{JSONObject(it.readText())}
                    require(manifest.getInt("schemaVersion")==1)
                    if (folder == iranPrivateFolder || folder == acceptedIranFolder) {
                        return@references context.assets.iranPackshots(manifest, setOf(productKey), folder).map { row ->
                            ArchiveReference(
                                "$folder/${row.getString("file")}", row.getInt("width"), row.getInt("height"),
                                manifest.getString("mode"), origin = iranReferenceOrigin,
                                visualLabel = iranVisualLabel(row), visualNote = row.optString("noteFa")
                            )
                        }
                    }
                    val entries=manifest.getJSONArray("entries")
                    val mode=manifest.getString("mode")
                    (0 until entries.length()).mapNotNull{index->
                        val r=entries.getJSONObject(index)
                        if (r.opt("origin") == iranReferenceOrigin) return@mapNotNull null
                        val file=r.optString("file")
                        val isExact=r.optString("productKey")==productKey
                        val aliases=r.optJSONArray("representativeFor")
                        val representativeName=r.optString("representativeName")
                        val isAlias=mode=="private_bulk_packshot_review_only" && r.opt("productionDisplayAllowed")==false && representativeName.isNotBlank() && aliases!=null && (0 until aliases.length()).any{aliases.optString(it)==productKey}
                        if((folder==selectedPrivateFolder&&(!eligibleSelected(r,manifest)||!isExact)) || ((folder=="20261206-v93private"||folder=="20261206-v94private"||folder=="20261206-v95private"||folder=="20261206-v96private"||folder=="20261206-v97private"||folder=="20261206-v103private"||folder=="20261206-v105private")&&!eligibleV93(r)) || (folder=="20261207-v83private"&&!eligibleV83(r)) || (folder=="20261208-v121private"&&(!eligibleV121(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (folder=="20261208-v119private"&&(!eligibleV119(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (folder=="20261208-v115private"&&(!eligibleV115(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (folder=="20261208-v113private"&&(!eligibleV113(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (folder=="20261208-v112private"&&(!eligibleV112(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (folder=="20261208-v109private"&&(!eligibleV109(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (folder=="20261206-v102private"&&(!eligibleV102(r)||mode!="private_bulk_packshot_review_only"||!isExact)) || (!isExact && !isAlias) || !listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported").all{r.opt(it)==false} || !file.matches(Regex("[a-zA-Z0-9._-]+[.](jpg|jpeg|png|webp)"))) null
                        else ArchiveReference("$folder/$file",r.getInt("width"),r.getInt("height"),mode,if(isExact)null else representativeName,r.optString("origin"))
                    }
                }.getOrDefault(emptyList<ArchiveReference>())
            }
        }.getOrDefault(emptyList<ArchiveReference>()).let { rows -> rows.filter{it.representativeName==null}.ifEmpty{rows} }
    }
    if(refs.isEmpty())return
    var expanded by remember(productKey){mutableStateOf(false)}
    Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
        OutlinedButton(onClick={expanded=!expanded}){Text("مراجع تصویری برای تطبیق ("+refs.size+")")}
        if(expanded){
            Text("فقط بازبینی داخلی داروساز؛ تصاویر ممکن است تاریخی، کم‌وضوح یا مربوط به نسخه متفاوت بسته باشند. عکس تأییدشده محصول یا مدرک دوز و مصرف نیستند.",style=MaterialTheme.typography.bodySmall)
            refs.forEach{ref->
                val bitmap=remember(context,ref){runCatching{
                    context.assets.open(ref.path).use{BitmapFactory.decodeStream(it,null,BitmapFactory.Options().apply{
                        inSampleSize=if(maxOf(ref.width,ref.height)>2000) 4 else if(maxOf(ref.width,ref.height)>1000) 2 else 1
                    })?.asImageBitmap()}
                }.getOrNull()}
                if(bitmap!=null) Surface(color=WarmIvory,shape=RoundedCornerShape(12.dp),modifier=Modifier.fillMaxWidth()) {
                    Image(bitmap=bitmap,contentDescription="مرجع تصویری برای تطبیق بسته",modifier=Modifier.padding(12.dp).fillMaxWidth().heightIn(max=320.dp),contentScale=ContentScale.Fit)
                }
                else Text("تصویر در دسترس نیست",style=MaterialTheme.typography.bodySmall)
                ref.representativeName?.let{Text("تصویر نماینده: "+it+"؛ برند و حجم بسته ممکن است متفاوت باشد. به معنی تأیید هم‌ارزی درمانی یا قابلیت جایگزینی نیست.",style=MaterialTheme.typography.bodySmall)}
                Text(ref.visualLabel.ifBlank { "در انتظار تطبیق" }+" · "+ref.width+" × "+ref.height+originLabel(ref.origin)+when(ref.mode){"historical_review_only"->" · مرجع تاریخی";"thumbnail_review_only"->" · تصویر کم‌وضوح";"launch_press_review_only"->" · تصویر رونمایی";"identification_only"->" · صرفاً شناسایی";else->""},style=MaterialTheme.typography.labelSmall)
                if(ref.visualNote.isNotBlank())Text(ref.visualNote,style=MaterialTheme.typography.bodySmall)
            }
        }
    }
}

private fun originLabel(origin:String)=when(origin){
 iranReferenceOrigin -> " · مرجع بسته‌بندی بازار ایران برای تطبیق داخلی؛ تأیید انتشار ندارد"
 "historical_visual_match_private"->" · تطبیق بصری تاریخی؛ فقط بازبینی داخلی"
 "owner_approved_processed_preview"->" · پیش‌نمایش پردازش‌شده پذیرفته‌شده قبلی؛ نه تأیید برچسب"
 "owner_approved_reconstruction_preview"->" · بازسازی تصویری؛ عکس واقعی نیست"
 "processed_source_candidate"->" · مرجع پردازش‌شده؛ نیازمند تطبیق"
 "archived_source_candidate"->" · تطبیق بصری داخلی؛ تأیید انتشار ندارد"
 else->""
}
private fun eligibleV83(r:JSONObject):Boolean = r.opt("productKey") is String && r.opt("ownerVisualApproved")==true && r.opt("productionDisplayAllowed")==false && listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported").all{r.opt(it)==false} && r.optString("origin") in setOf("owner_approved_reconstruction_preview","processed_source_candidate") && r.optString("file").matches(Regex("[a-zA-Z0-9._-]+[.]png")) && r.optInt("width")==800 && r.optInt("height")==800

private fun eligibleV93(r:JSONObject):Boolean = r.opt("productKey") is String && r.opt("visualMatchApproved")==true && r.opt("productionDisplayAllowed")==false && listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported").all{r.opt(it)==false} && r.optString("origin")=="archived_source_candidate" && r.optString("file").matches(Regex("[a-zA-Z0-9._-]+[.](webp|jpg|jpeg|png)")) && r.optInt("width") in 250..4096 && r.optInt("height") in 250..4096

private fun eligibleV102(r:JSONObject):Boolean = r.opt("productKey") is String && r.opt("visualMatchApproved")==true && r.opt("productionDisplayAllowed")==false && listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported").all{r.opt(it)==false} && r.optString("origin")=="processed_source_candidate" && r.optString("processingMethod")=="background_isolation_only" && r.optString("originalSha256").matches(Regex("[a-f0-9]{64}")) && r.optString("file").matches(Regex("[a-zA-Z0-9._-]+[.]png")) && r.optInt("width")==600 && r.optInt("height")==600 && !r.has("representativeFor")
private fun eligibleV121(r:JSONObject):Boolean = eligibleV93(r) && r.optString("productKey") in setOf("family:dentikid-barij","family:olantin-sina-5","base:seagull-kids-sunscreen-spf30") && !r.has("representativeFor")
private fun eligibleV119(r:JSONObject):Boolean = eligibleV93(r) && r.optString("productKey") in setOf("base:razak-zinc-sulfate-10","family:pediabest-d3-30","family:bsk-colief-30") && !r.has("representativeFor")
private fun eligibleV115(r:JSONObject):Boolean = eligibleV93(r) && r.optString("productKey")=="base:vitaviva-melatonight" && !r.has("representativeFor")
private fun eligibleV113(r:JSONObject):Boolean = eligibleV93(r) && r.optString("productKey")=="family:farabiotic-sabular-sachet-10" && !r.has("representativeFor")
private fun eligibleV112(r:JSONObject):Boolean = eligibleV93(r) && r.optString("productKey") in setOf("family:vanda-bonizom-plus-150","family:bsk-klevikids-30","family:majan-rice-135","family:majan-wheat-honey-135","family:elvina-kids-sun-spray-150") && !r.has("representativeFor")
private fun eligibleV109(r:JSONObject):Boolean = r.opt("productKey") is String && r.opt("visualMatchApproved")==true && r.opt("productionDisplayAllowed")==false && listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported").all{r.opt(it)==false} && r.optString("origin")=="processed_source_candidate" && r.optString("processingMethod")=="background_isolation_only" && r.optString("originalSha256").matches(Regex("[a-f0-9]{64}")) && r.optString("file").matches(Regex("[a-zA-Z0-9._-]+[.]png")) && ((r.optString("productKey")=="family:farabiotic-ramnoflor-sachet-10" && r.optInt("width")==810 && r.optInt("height")==810)||(r.optString("productKey")=="family:farabiotic-atoflor-drops-5" && r.optInt("width")==670 && r.optInt("height")==670)) && !r.has("representativeFor")

@Composable internal fun PrivateCompactPackshot(members:List<JSONObject>,preferredKeys:List<String>,quiet:Boolean=false){
 val context=LocalContext.current
 val selected=remember(context,members,preferredKeys){
  if(!BuildConfig.CARE_REVIEW_BUILD)null else {
   val v16Rows=context.assets.v16Display(members.map { it.getString("key") }.toSet())
   val v16=preferredKeys.firstNotNullOfOrNull { key -> v16Rows.firstOrNull { it.optString("productKey")==key } } ?: v16Rows.firstOrNull()
   val rows=privateCompactPackshotFolders.flatMap{folder->
    runCatching{
     val m=context.assets.open("$folder/manifest.json").bufferedReader().use{JSONObject(it.readText())}
     if (folder == iranPrivateFolder || folder == acceptedIranFolder) {
         val keys = members.map { it.getString("key") }.toSet()
         return@runCatching context.assets.iranPackshots(m, keys, folder).filter { it.opt("visualMatchApproved") == true }.map { folder to it }
     }
     require(m.getInt("schemaVersion")==1&&(if(folder==selectedPrivateFolder)selectedManifest(m) else m.getString("mode")=="private_bulk_packshot_review_only"))
     val entries=m.getJSONArray("entries")
     (0 until entries.length()).map{entries.getJSONObject(it)}.filter{r->(if(folder==selectedPrivateFolder)eligibleSelected(r,m) else if(folder=="20261207-v83private")eligibleV83(r) else if(folder=="20261206-v102private")eligibleV102(r) else if(folder=="20261208-v109private")eligibleV109(r) else if(folder=="20261208-v112private")eligibleV112(r) else if(folder=="20261208-v113private")eligibleV113(r) else if(folder=="20261208-v115private")eligibleV115(r) else if(folder=="20261208-v119private")eligibleV119(r) else if(folder=="20261208-v121private")eligibleV121(r) else eligibleV93(r))&&members.any{it.optString("key")==r.optString("productKey")}}.map{folder to it}
    }.getOrDefault(emptyList())
   }
   val chosen=preferredKeys.firstNotNullOfOrNull{k->rows.firstOrNull{it.second.optString("productKey")==k}}?:rows.firstOrNull()
   val v16Bitmap=v16?.let{r->runCatching{context.assets.open("$v16DisplayFolder/"+r.getString("file")).use{BitmapFactory.decodeStream(it)?.asImageBitmap()}?.let{Triple(it,v16DisplayLabel(r),r.getString("displayTitle"))}}.getOrNull()}
   v16Bitmap ?: chosen?.let{(folder,r)->
    val p=members.first{it.optString("key")==r.optString("productKey")}
    runCatching{context.assets.open("$folder/"+r.getString("file")).use{BitmapFactory.decodeStream(it)?.asImageBitmap()}?.let{Triple(it,if(folder==iranPrivateFolder||folder==acceptedIranFolder)iranVisualLabel(r) else originLabel(r.optString("origin")).removePrefix(" · "),p.optString("name"))}}.getOrNull()
   }
  }
 }
 if(selected==null){if(!quiet)Text("تصویر نماینده در انتظار تطبیق",style=MaterialTheme.typography.bodySmall);return}
 Surface(color=androidx.compose.ui.graphics.Color.White,shape=RoundedCornerShape(8.dp)){
  Image(bitmap=selected.first,contentDescription="مرجع تصویری برای بازبینی داروساز",modifier=Modifier.size(80.dp),contentScale=ContentScale.Fit)
 }
 Text(selected.second+" · "+selected.third+"؛ فقط برای بازبینی، نه تصویر سایر قدرت‌ها یا تأیید مصرف.",style=MaterialTheme.typography.bodySmall)
}
