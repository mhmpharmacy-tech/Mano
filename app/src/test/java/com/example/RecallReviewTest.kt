package com.example
import com.example.ui.screens.checkHistoricalRecall
import com.example.ui.screens.normalizeRecallLot
import com.example.ui.screens.recallResultLabel
import com.example.ui.screens.validateRecallRegistry
import org.json.JSONArray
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
  assertEquals(8,primary.length())
  for(i in 0 until primary.length())assertEquals("reported_match",checkHistoricalRecall(data,key,primary.getString(i)))
  assertEquals("reported_match",checkHistoricalRecall(data,key," ۵۱۵۵۰۰۱۷y۱ "))
  assertEquals("reported_match",checkHistoricalRecall(data,key,"٥١٤٨٠٠١٧Y٢"))
  assertEquals("not_listed",checkHistoricalRecall(data,key,"1Y51550018"))
  assertEquals("not_listed",checkHistoricalRecall(data,"base:nan-ha-1","51550017Y1"))
  for (lot in listOf("52680017A1","52690017A1")) {
   assertEquals("reported_match",checkHistoricalRecall(data,"base:nan-ha-1",lot))
   assertEquals("not_listed",checkHistoricalRecall(data,key,lot))
   assertEquals("unavailable",checkHistoricalRecall(data,"family:nan-ha-2",lot))
   assertEquals("\u2066" + lot + "\u2069",com.example.ui.components.isolateRecallLots(lot))
  }
  assertEquals("unavailable",checkHistoricalRecall(null,key,"1Y51550017"))
  for(bad in listOf("","1Y5155 0017","1Y51550017/","1Y51550017\u200f","x".repeat(65)))assertEquals("invalid",checkHistoricalRecall(data,key,bad))
  assertEquals("01A",normalizeRecallLot("01a"))
  assertTrue(recallResultLabel("not_listed").contains("مجوز عرضه"))
 }

 @Test fun malformedEvidenceNeverReturnsNotListed(){
  assertTrue(validateRecallRegistry(registry()))
  val corruptions:List<(JSONObject)->Unit> = listOf(
   {it.put("notices",JSONArray())},
   {it.getJSONArray("notices").getJSONObject(0).put("confirmedInMultipleReports",JSONArray())},
   {val n=it.getJSONArray("notices").getJSONObject(0);n.put("additionalReported",JSONArray().put(n.getJSONArray("confirmedInMultipleReports").getString(0)))},
   {val rows=it.getJSONArray("notices");rows.put(rows.getJSONObject(0))},
   {it.getJSONArray("notices").getJSONObject(0).put("sources",JSONArray().put("http://example.org").put("https://example.org"))},
   {it.getJSONArray("notices").getJSONObject(0).put("sources",JSONArray().put("https://example.org").put("https://example.org"))},
   {it.getJSONArray("notices").getJSONObject(0).put("noticeDate","2026-02-30")},
   {it.getJSONArray("notices").getJSONObject(0).put("noticeDate","2027-01-01")},
   {it.getJSONArray("notices").getJSONObject(0).put("market","US")},
   {it.getJSONArray("notices").getJSONObject(0).put("confirmedInMultipleReports",JSONArray().put(123))}
  )
  for(corrupt in corruptions){
   val data=registry();corrupt(data)
   assertFalse(validateRecallRegistry(data))
   assertEquals("unavailable",checkHistoricalRecall(data,key,"1Y51550018"))
   assertEquals("unavailable",checkHistoricalRecall(data,key,"1Y51550017"))
  }
 }
 @Test fun babySleepHistoricalRecallIsLotSpecific(){
  val data=registry()
  val product="base:arsham-baby-sleep"
  assertEquals("reported_match",checkHistoricalRecall(data,product," ۲۴۸۵۰۳ "))
  assertEquals("reported_match",checkHistoricalRecall(data,product,"٢٤٨٥٠٣"))
  assertEquals("not_listed",checkHistoricalRecall(data,product,"248504"))
  assertEquals("invalid",checkHistoricalRecall(data,product,"248 503"))
  assertEquals("not_listed",checkHistoricalRecall(data,key,"248503"))
  assertTrue(recallResultLabel("not_listed").contains("مجوز عرضه"))
 }
}
