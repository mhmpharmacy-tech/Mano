package com.example
import com.example.ui.screens.checkHistoricalRecall
import com.example.ui.screens.normalizeRecallLot
import com.example.ui.screens.recallResultLabel
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File

@RunWith(RobolectricTestRunner::class)
class RecallReviewTest {
 private val key="family:alfamino-400-recall-review"
 private fun registry():JSONObject {
  val file=listOf(File("../src/data/clinical-rules/recall-review.json"),File("src/data/clinical-rules/recall-review.json")).first{it.isFile}
  return JSONObject(file.readText())
 }
 @Test fun historicalRecallChecksExactLotsAndNeverClearsSupply(){
  val data=registry()
  val n=data.getJSONArray("notices").getJSONObject(0)
  val primary=n.getJSONArray("confirmedInMultipleReports")
  assertEquals(7,primary.length())
  for(i in 0 until primary.length())assertEquals("reported_match",checkHistoricalRecall(data,key,primary.getString(i)))
  assertEquals("reported_match",checkHistoricalRecall(data,key," ۱y۵۱۵۵۰۰۱۷ "))
  assertEquals("additional_report",checkHistoricalRecall(data,key,"٢Y٥١٤٨٠٠١٧"))
  assertEquals("not_listed",checkHistoricalRecall(data,key,"1Y51550018"))
  assertEquals("unavailable",checkHistoricalRecall(data,"base:nan-ha-1","1Y51550017"))
  assertEquals("unavailable",checkHistoricalRecall(null,key,"1Y51550017"))
  for(bad in listOf("","1Y5155 0017","1Y51550017/","1Y51550017\u200f","x".repeat(65)))assertEquals("invalid",checkHistoricalRecall(data,key,bad))
  assertEquals("01A",normalizeRecallLot("01a"))
  assertTrue(recallResultLabel("not_listed").contains("مجوز عرضه"))
 }
}
