package com.example
import com.example.domain.util.IranProductEvidence
import com.example.domain.util.buildProductCounselingWorksheet
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.*
import org.junit.Test
import java.io.File

class IranProductEvidenceTest{
 @Test fun draftLedgerAndTampering(){
  val file=listOf(File("../src/data/clinical-rules/iran-product-evidence.json"),File("src/data/clinical-rules/iran-product-evidence.json")).first{it.isFile}
  val raw=file.readText()
  val d=requireNotNull(IranProductEvidence.read(raw))
  assertEquals("special_formula",d.products.single{it.id=="aptamil-pepti-1"}.reviewGroup)
  assertEquals("supplement",d.products.single{it.id=="vitabiotics-osteocare"}.reviewGroup)
  assertNull(IranProductEvidence.read(raw.replace("\"special_formula\"","\"supplement\"")))
  assertNull(IranProductEvidence.read(raw.replace("\"reviewGroup\"","\"unexpectedGroup\"")))
  assertEquals(97,d.products.size)
  assertEquals(0,d.products.count{it.status=="pending"})
  assertEquals(3,d.products.count{it.status=="conflict"})
  assertEquals(74,d.products.count{it.status=="retail_reference"})
  assertEquals(20,d.products.count{it.status=="manufacturer_reference"})
  assertEquals(97,IranProductEvidence.filter(d,"","RESEARCHED").size)
  assertEquals(0,IranProductEvidence.filter(d,"","pending").size)
  assertEquals(setOf("eurhovital-ferrokids","eurhovital-kinder-multivitamin","irox-sweet-sleep-shampoo"),IranProductEvidence.filter(d,"","conflict").map{it.id}.toSet())
  assertEquals(0,IranProductEvidence.filter(d,"irox-nappy-cream-20","conflict").size)
  for((id,status,pack) in listOf(Triple("irox-nappy-cream-20","manufacturer_reference","90 گرم"),Triple("irox-baby-body-lotion","retail_reference","100 گرم"),Triple("firooz-baby-moisturizing-cream","retail_reference","75 گرم"))){
   val row=d.products.single{it.id==id}
   assertEquals(status,row.status)
   assertEquals(pack,row.pack)
   assertTrue(requireNotNull(buildProductCounselingWorksheet(raw,id)).contains("NEEDS_CLINICAL_REVIEW"))
  }
  assertEquals("conflict",d.products.single{it.id=="eurhovital-ferrokids"}.status)
  assertEquals("manufacturer_reference",d.products.single{it.id=="vitalogic-osteo-wellchild"}.status)
  assertNotNull(d.products.single{it.id=="vitalogic-osteo-wellchild"}.reportedIdentityEvidence)
  assertNull(IranProductEvidence.read(raw.replace("review_only","published")))
  assertNull(IranProductEvidence.read(raw.replace("not_cleared","cleared")))
  assertNull(IranProductEvidence.read(raw.replace("unknown","available")))
 }
 @Test fun worksheetsAreCategorySpecificAndNeverApprove(){
  val raw=listOf(File("../src/data/clinical-rules/iran-product-evidence.json"),File("src/data/clinical-rules/iran-product-evidence.json")).first{it.isFile}.readText()
  val d=requireNotNull(IranProductEvidence.read(raw))
  d.products.forEach{p->
   val w=requireNotNull(buildProductCounselingWorksheet(raw,p.id))
   assertTrue(w.contains(p.id)&&w.contains(p.nameFa)&&w.contains("NEEDS_CLINICAL_REVIEW")&&w.contains("بازبین مستقل"))
   assertTrue(w.contains(when(p.categoryId){"infant_formula"->"نسبت آماده‌سازی";"baby_care"->"محل مصرف";else->"واحد مصرف برچسب"}))
  }
  assertNull(buildProductCounselingWorksheet(raw,"missing"))
  assertNull(buildProductCounselingWorksheet(raw.replace("review_only","published"),d.products.first().id))
 }

 @Test fun legacyEvidenceReaderAcceptsReportedIdentityButRejectsTampering(){
  val raw=listOf(File("../src/data/clinical-rules/iran-product-evidence.json"),File("src/data/clinical-rules/iran-product-evidence.json")).first{it.isFile}.readText()
  val d=requireNotNull(IranProductEvidence.read(raw))
  assertNotNull(d.products.single{it.id=="bsk-liposofer"}.reportedIdentityEvidence)
  val root = Json.parseToJsonElement(raw).jsonObject
  fun altered(change: (JsonObject) -> JsonObject): String {
   val rows = root.getValue("products").jsonArray.map { value ->
    if (value.jsonObject["id"] == JsonPrimitive("bsk-liposofer")) change(value.jsonObject) else value
   }
   return JsonObject(root + ("products" to JsonArray(rows))).toString()
  }
  fun alteredEvidence(change: (JsonObject) -> JsonObject) = altered { row ->
   JsonObject(row + ("reportedIdentityEvidence" to change(row.getValue("reportedIdentityEvidence").jsonObject)))
  }
  assertNull(IranProductEvidence.read(alteredEvidence { JsonObject(it + ("source" to JsonPrimitive("https://example.org/other"))) }))
  assertNull(IranProductEvidence.read(alteredEvidence { JsonObject(it + ("status" to JsonPrimitive("APPROVED"))) }))
  assertNull(IranProductEvidence.read(alteredEvidence {
   val identity = JsonObject(it.getValue("identity").jsonObject + ("dose" to JsonPrimitive(1)))
   JsonObject(it + ("identity" to identity))
  }))
  assertNull(IranProductEvidence.read(altered { JsonObject(it + ("reportedIdentityEvidence" to JsonNull)) }))
  assertNull(IranProductEvidence.read(altered { JsonObject(it + ("status" to JsonPrimitive("retail_reference"))) }))
 }
}
