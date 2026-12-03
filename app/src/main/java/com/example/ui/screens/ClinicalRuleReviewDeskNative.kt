package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.util.PharmacotherapyKb
import com.example.domain.util.PHARMACOTHERAPY_UNKNOWN_FA
import com.example.domain.util.clinicalReviewWorksheet
import com.example.domain.util.clinicalReviewGapsFa
import com.example.domain.util.buildClinicalReviewWorksheetText
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCard
import com.example.ui.components.SectionCard

@Composable
fun ClinicalRuleReviewDeskNative() {
  val context = LocalContext.current
  val raw = remember(context) { runCatching { context.assets.open("fever-rule-review.json").bufferedReader().use { it.readText() } }.getOrNull() }
  val desk = remember(raw) { clinicalReviewWorksheet(raw) }
  var selected by remember { mutableStateOf("") }
  ManoCard(title = "میز بازبینی علمی قواعد", testTag = "clinical_rule_review_desk") {
    if (desk == null) {
      Text("رجیستر معتبر نیست؛ بازبینی متوقف است.", color = MaterialTheme.colorScheme.error)
    } else {
      Text("نسخه ${desk.revision} • ${desk.rules.size} قاعده در انتظار بررسی • صفر قاعده جدید فعال", style = MaterialTheme.typography.bodySmall)
      Text("فقط آماده‌سازی مستندات؛ هیچ اطلاعات بیمار یا تأیید رسمی ثبت نمی‌شود.", style = MaterialTheme.typography.bodySmall)
      Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        desk.rules.forEach { rule ->
          ManoButton(
            text = rule.titleFa,
            onClick = { selected = if (selected == rule.id) "" else rule.id },
            variant = if (selected == rule.id) ManoButtonVariant.Secondary else ManoButtonVariant.Outlined,
            fullWidth = true,
            testTag = "clinical_review_${rule.id}",
          )
          if (selected == rule.id) {
            Text("اطلاعات لازم: " + rule.inputsFa.joinToString("، "), style = MaterialTheme.typography.bodySmall)
            Text("منابع پیشنهادی، نیازمند تطبیق نسخه", fontWeight = FontWeight.Bold)
            SelectionContainer {
              Column { rule.sources.forEach { source -> Text("${source.publisher} — ${source.locator}\n${source.url}", style = MaterialTheme.typography.bodySmall) } }
            }
            Text("شروط باقی‌مانده", fontWeight = FontWeight.Bold)
            clinicalReviewGapsFa.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
            Text("برگه بازبینی (متن را برای کپی انتخاب کنید)", fontWeight = FontWeight.Bold)
            SelectionContainer { Text(buildClinicalReviewWorksheetText(raw,rule.id).orEmpty(), style = MaterialTheme.typography.bodySmall) }
          }
        }
      }
    }
  }
  G6pdReviewDeskNative()
  CoughReviewDeskNative()
  NeonatalDropsReviewDeskNative()
  SupplementCompareDeskNative()
  AntibioticLabelDeskNative()
  CounselingReviewDeskNative()
  UnifiedProductReviewDeskNative()
  IranProductEvidenceDeskNative()
  FamilyCareProductIntakeNative()
  PharmacotherapyReferenceReviewNative()

}

@Composable private fun PharmacotherapyReferenceReviewNative(){
  val context=LocalContext.current
  val raw=remember(context){runCatching{context.assets.open("pediatric-pharmacotherapy-kb.json").bufferedReader().use{it.readText()}}.getOrNull()}
  val data=remember(raw){PharmacotherapyKb.load(raw)}
  var query by remember{mutableStateOf("")}
  var selectedId by remember{mutableStateOf("")}
  SectionCard(modifier=Modifier.testTag("pharmacotherapy_reference_review")){
    Text("بانک فارماکوتراپی اطفال — پیش‌نویس تخصصی",fontWeight=FontWeight.Bold)
    if(data==null){
      Text("بانک فارماکوتراپی معتبر نیست؛ بازبینی متوقف شد.",color=MaterialTheme.colorScheme.error)
    }else{
      Text("فقط بازبینی داروساز؛ تأیید بالینی مستقل نشده است. نه دستور درمان، نه محاسبه دوز بیمار و نه انتشار برای خانواده.",fontWeight=FontWeight.Bold,style=MaterialTheme.typography.bodySmall)
      Text("نسخه "+data.revision+" · "+data.entries.size+" رکورد در انتظار بازبینی",style=MaterialTheme.typography.bodySmall)
      data.limitationsFa.forEach{Text(it,style=MaterialTheme.typography.bodySmall)}
      OutlinedTextField(value=query,onValueChange={query=it;selectedId=""},label={Text("جستجوی ژنریک یا دسته دارویی")},singleLine=true,modifier=Modifier.fillMaxWidth().testTag("pharmacotherapy_reference_search"))
      val entries=PharmacotherapyKb.search(data,query)
      if(entries.isEmpty())Text(PHARMACOTHERAPY_UNKNOWN_FA)
      entries.forEach{entry->
        OutlinedButton(onClick={selectedId=if(selectedId==entry.id)"" else entry.id},modifier=Modifier.fillMaxWidth().testTag("pharmacotherapy_reference_"+entry.id)){Text(entry.genericNameFa+" — "+entry.genericName)}
        if(selectedId==entry.id){
          Text("نیازمند بازبینی بالینی — انتشار غیرمجاز",fontWeight=FontWeight.Bold)
          val fields=listOf(
            "زمینه فرآورده ایران" to entry.brandNameContextFa,
            "دسته دارویی" to entry.pharmacologicClass,
            "مکانیسم اثر" to entry.mechanismOfAction,
            "اندیکاسیون" to entry.indication,
            "دوزینگ اطفال" to entry.pediatricDosing,
            "دوز وزنی" to entry.weightBasedDosing,
            "حداکثر تک‌دوز" to entry.maximumSingleDose,
            "حداکثر روزانه" to entry.maximumDailyDose,
            "فاصله مصرف" to entry.frequency,
            "طول دوره" to entry.duration,
            "حداقل سن" to entry.minimumAge,
            "موارد منع مصرف" to entry.contraindications,
            "احتیاط‌ها" to entry.precautions,
            "تعدیل کلیوی" to entry.renalAdjustment,
            "تعدیل کبدی" to entry.hepaticAdjustment,
            "تداخلات دارویی" to entry.drugInteractions,
            "عوارض جانبی" to entry.adverseEffects,
            "پایش" to entry.monitoring,
            "نحوه مصرف" to entry.administration,
            "نگهداری" to entry.storage,
            "مشاوره داروساز" to entry.counseling,
            "وضعیت Off-label" to entry.offLabelStatus
          )
          SelectionContainer{
            Column(modifier=Modifier.testTag("pharmacotherapy_draft_sheet")){
              fields.forEach{(label,value)->Text(label+": "+value,style=MaterialTheme.typography.bodySmall)}
              Text("ارجاع ثبت‌شده در پیش‌نویس؛ اعتبارسنجی مستقل نشده است.",style=MaterialTheme.typography.bodySmall)
              Text(entry.evidenceSource.publisher+" — "+entry.evidenceSource.section+"\n"+entry.evidenceSource.url+"\n"+entry.evidenceSource.retrievedOn,style=MaterialTheme.typography.bodySmall)
            }
          }
        }
      }
      Text("ثبت امضا، خروجی برای خانواده و بررسی اجرایی نسخه در این مرحله فعال نیست.",style=MaterialTheme.typography.bodySmall)
    }
  }
}
