package com.example
import com.example.domain.util.*
import org.junit.Assert.*
import org.junit.Test
import java.io.File
class CounselingReviewTest{
 @Test fun unknownAndNotApplicableAreDifferentAndNeverApprove(){
  val raw=listOf(File("../src/data/clinical-rules/counseling-review.json"),File("src/data/clinical-rules/counseling-review.json")).first{it.isFile}.readText()
  val registry=requireNotNull(CounselingReview.read(raw))
  assertEquals(8,registry.fields.size)
  assertNull(CounselingReview.read(raw.replace("review_only","active")))
  val d=CounselingReviewDraft("synthetic package","synthetic SKU","synthetic leaflet")
  assertNull(CounselingReview.build(registry,d,false))
  assertTrue(requireNotNull(CounselingReview.build(registry,d,true)).contains("نامعلوم: 8"))
  for(status in listOf("documented","not_applicable","unknown"))assertNull(CounselingReview.build(registry,d.copy(sections=mapOf("food" to CounselingReviewSection(status,"synthetic",""))),true))
  val w=requireNotNull(CounselingReview.build(registry,d.copy(sections=mapOf("food" to CounselingReviewSection("not_applicable","synthetic","synthetic reference"),"storage" to CounselingReviewSection("documented","synthetic","synthetic reference"))),true))
  assertTrue(w.contains("نامعلوم: 6")&&w.contains("NEEDS_CLINICAL_REVIEW")&&w.contains("عدم کاربرد گزارش‌شده؛ نیازمند تأیید"))
  assertNull(CounselingReview.build(registry,d.copy(sections=mapOf("unexpected" to CounselingReviewSection())),true))
 }
}
