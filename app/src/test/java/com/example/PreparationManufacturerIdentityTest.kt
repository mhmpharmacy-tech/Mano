package com.example

import com.example.ui.screens.validatedNativeProductRows
import com.example.ui.screens.nativeStorageEvidence
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import android.app.Application
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class PreparationManufacturerIdentityTest {
 private fun read(path:String):JSONObject = JSONObject(listOf(File("../"+path),File(path)).first{it.isFile}.readText())
 @Test fun exactManufacturerAndHolderRemainReportedOnly(){
  val dir="src/data/clinical-rules/"
  val rows=validatedNativeProductRows(read(dir+"unified-product-review.json"),read(dir+"iran-product-evidence.json"),read(dir+"family-care-intake.json"))
  val storage=read(dir+"catalog-storage-brand-review.json")
  val records=read("docs/review/preparation-manufacturer-identities-20261205.json").getJSONArray("records")
  assertEquals(5,records.length())
  for(j in 0 until records.length()){
   val e=records.getJSONObject(j);val key=e.getString("productKey");val p=rows.single{it.getString("key")==key};val i=p.getJSONObject("reportedIdentity")
   assertEquals(e.getString("reportedManufacturer"),i.getString("manufacturer"));assertEquals(e.getString("reportedAuthorizationHolder"),i.getString("authorizationHolder"));assertEquals(e.getString("reportedStrength"),i.getString("strength"));assertEquals(e.opt("reportedPack"),i.opt("pack"));assertFalse(p.getBoolean("clinicalApproved"));assertFalse(p.getBoolean("labelVerified"));assertFalse(p.getBoolean("photoApproved"));assertNull(nativeStorageEvidence(key,storage))
  }
 }
}
