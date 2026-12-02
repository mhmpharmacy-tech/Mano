package com.example
import com.example.domain.util.AntibioticLabelReview
import org.junit.Assert.*
import org.junit.Test
import java.io.File

class AntibioticLabelReviewTest{
 @Test fun labelDraftDoesNotGuessOrApprove(){
  val raw=listOf(File("../src/data/clinical-rules/antibiotic-label-review.json"),File("src/data/clinical-rules/antibiotic-label-review.json")).first{it.isFile}.readText()
  val d=requireNotNull(AntibioticLabelReview.read(raw))
  assertEquals(4,d.drugs.size)
  assertNull(AntibioticLabelReview.read(raw.replace("review_only","active")))
  val base=mapOf("product" to "synthetic package","labelRef" to "synthetic label","strength1" to "۱۲۵","basisMl" to "۵","finalMl" to "60","preparation" to "synthetic","storage" to "synthetic","discard" to "synthetic","counseling" to "synthetic")
  val w=requireNotNull(AntibioticLabelReview.draft(d,"susp_amoxicillin",base,true))
  assertTrue(w.contains("نامعلوم؛ از حجم نهایی استنباط نشود")&&w.contains("NEEDS_CLINICAL_REVIEW"))
  assertNull(AntibioticLabelReview.draft(d,"susp_amoxicillin",base,false))
  assertNull(AntibioticLabelReview.draft(d,"susp_co_amoxiclav",base,true))
  assertNotNull(AntibioticLabelReview.draft(d,"susp_co_amoxiclav",base+("strength2" to "31.25"),true))
  assertNull(AntibioticLabelReview.draft(d,"susp_amoxicillin",base+("strength2" to "31.25"),true))
  assertNull(AntibioticLabelReview.draft(d,"susp_amoxicillin",base+("waterMl" to "0"),true))
  listOf("0","-1","1 25","1e3","Infinity","").forEach{assertNull(AntibioticLabelReview.positive(it))}
 }
}
