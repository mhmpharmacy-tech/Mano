package com.example.ui.components

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import org.json.JSONObject

private data class ArchiveReference(val path:String,val width:Int,val height:Int,val mode:String)

@Composable internal fun PreservedPackshotEvidence(productKey:String) {
    if (!BuildConfig.CARE_REVIEW_BUILD) return
    val context=LocalContext.current
    val refs=remember(context,productKey) {
        runCatching {
            val exact=context.assets.open("family-reference-photos.json").bufferedReader().use{JSONObject(it.readText())}.getJSONArray("entries")
            if((0 until exact.length()).any{"family:"+exact.getJSONObject(it).getString("id")==productKey}) emptyList<ArchiveReference>()
            else context.assets.list("").orEmpty().filter{it.matches(Regex("20261206(?:-[a-zA-Z0-9]+)?"))}.sorted().flatMap{folder->
                runCatching {
                    val manifest=context.assets.open("$folder/manifest.json").bufferedReader().use{JSONObject(it.readText())}
                    require(manifest.getInt("schemaVersion")==1)
                    val entries=manifest.getJSONArray("entries")
                    (0 until entries.length()).mapNotNull{index->
                        val r=entries.getJSONObject(index)
                        val file=r.optString("file")
                        if(r.optString("productKey")!=productKey || !listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported").all{r.opt(it)==false} || !file.matches(Regex("[a-zA-Z0-9._-]+[.](jpg|jpeg|png|webp)"))) null
                        else ArchiveReference("$folder/$file",r.getInt("width"),r.getInt("height"),manifest.getString("mode"))
                    }
                }.getOrDefault(emptyList<ArchiveReference>())
            }
        }.getOrDefault(emptyList<ArchiveReference>())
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
                if(bitmap!=null) Surface(color=Color(0xFFFFFDF8),shape=RoundedCornerShape(12.dp),modifier=Modifier.fillMaxWidth()) {
                    Image(bitmap=bitmap,contentDescription="مرجع تصویری تأییدنشده برای تطبیق بسته",modifier=Modifier.padding(12.dp).fillMaxWidth().heightIn(max=320.dp),contentScale=ContentScale.Fit)
                }
                else Text("تصویر در دسترس نیست",style=MaterialTheme.typography.bodySmall)
                Text("در انتظار تطبیق · "+ref.width+" × "+ref.height+when(ref.mode){"historical_review_only"->" · مرجع تاریخی";"thumbnail_review_only"->" · تصویر کم‌وضوح";"launch_press_review_only"->" · تصویر رونمایی";"identification_only"->" · صرفاً شناسایی";else->""},style=MaterialTheme.typography.labelSmall)
            }
        }
    }
}
