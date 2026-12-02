package com.example
import com.example.ui.screens.ingredientReviewFor
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File

@RunWith(RobolectricTestRunner::class)
class IngredientClinicalReviewTest {
 private fun load(name:String):JSONObject=JSONObject(listOf(File("../src/data/clinical-rules/$name"),File("src/data/clinical-rules/$name")).first{it.isFile}.readText())
 @Test fun onlyMatchingSingleIngredientOralRowsReceiveReferenceDrafts(){
  val registry=load("ingredient-clinical-review.json")
  val rows=load("unified-product-review.json").getJSONArray("items")
  val items=(0 until rows.length()).map{rows.getJSONObject(it)}
  assertEquals(17,items.count{ingredientReviewFor(registry,it)!=null})
  val p=items.first{it.getString("key")=="family:tylofen-exir"}
  val r=ingredientReviewFor(registry,p)
  assertNotNull(r);assertTrue(r!!.isNull("dose"));assertFalse(r.getBoolean("clinicalApproved"))
  val altered=JSONObject(p.toString());altered.getJSONObject("reportedIdentity").put("form","شیاف")
  assertNull(ingredientReviewFor(registry,altered))
  assertNull(ingredientReviewFor(registry,items.first{it.getString("key")=="family:stadin-g-raha-200"}))
  assertNull(ingredientReviewFor(null,p))
 }
}
