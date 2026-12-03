package com.example
import com.example.domain.util.IranProductEvidence
import com.example.domain.util.buildProductCounselingWorksheet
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
  assertEquals(6,d.products.count{it.status=="conflict"})
  assertEquals(72,d.products.count{it.status=="retail_reference"})
  assertEquals(19,d.products.count{it.status=="manufacturer_reference"})
  assertEquals(97,IranProductEvidence.filter(d,"","RESEARCHED").size)
  assertEquals(0,IranProductEvidence.filter(d,"","pending").size)
  assertEquals(6,IranProductEvidence.filter(d,"","conflict").size)
  assertEquals(1,IranProductEvidence.filter(d,"irox-nappy-cream-20","conflict").size)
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
  fun altered(change:(org.json.JSONObject,org.json.JSONObject)->Unit):String {
   val root=org.json.JSONObject(raw)
   val rows=root.getJSONArray("products")
   val row=(0 until rows.length()).map{rows.getJSONObject(it)}.single{it.getString("id")=="bsk-liposofer"}
   change(row,row.getJSONObject("reportedIdentityEvidence"))
   return root.toString()
  }
  assertNull(IranProductEvidence.read(altered{_,e->e.put("source","https://example.org/other")}))
  assertNull(IranProductEvidence.read(altered{_,e->e.put("status","APPROVED")}))
  assertNull(IranProductEvidence.read(altered{_,e->e.getJSONObject("identity").put("dose",1)}))
  assertNull(IranProductEvidence.read(altered{row,_->row.put("reportedIdentityEvidence",org.json.JSONObject.NULL)}))
  assertNull(IranProductEvidence.read(altered{row,_->row.put("status","retail_reference")}))
 }
}
