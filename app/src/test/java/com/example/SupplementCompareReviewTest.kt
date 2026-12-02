package com.example
import com.example.domain.util.SupplementCompareReview
import com.example.domain.util.SupplementLabelDraft
import org.junit.Assert.*
import org.junit.Test
class SupplementCompareReviewTest{
 @Test fun normalizedComparisonRequiresLabelAndPreservesUnknown(){
  val a=SupplementLabelDraft("synthetic A","synthetic label A","۵","۱۰۰۰۰۰","100",true,mapOf("iron" to "۵","zinc" to "0","vitD" to "۴۰۰","vitA" to ""))
  val b=SupplementLabelDraft(product="synthetic B",labelRef="synthetic label B",servingMl="1",confirmed=true,amounts=mapOf("iron" to "2","vitD" to "80","vitA" to "0"))
  val d=requireNotNull(SupplementCompareReview.compare(a,b))
  assertEquals(1.0,d.rows[0].left!!,0.00001)
  assertEquals(2.0,d.rows[0].right!!,0.00001)
  assertEquals("PRESENT",d.rows[0].overlap)
  assertEquals("UNKNOWN",d.rows[1].overlap)
  assertNull(d.rows[1].right)
  assertEquals("UNKNOWN",d.rows[3].overlap)
  assertEquals(1000.0,d.leftPricePerMl!!,0.00001)
  assertNull(d.rightPricePerMl)
  listOf(a.copy(confirmed=false),a.copy(labelRef=""),a.copy(servingMl="0"),a.copy(servingMl="1e2")).forEach{assertNull(SupplementCompareReview.normalize(it))}
 }
}
