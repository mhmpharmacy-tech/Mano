package com.example

import com.example.ui.screens.validatedNativeProductRows
import com.example.ui.screens.nativeMedicineFormulationGroups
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
class UnifiedNativeCatalogValidationTest {
 private fun read(name:String):JSONObject {
  val file=listOf(File("../src/data/clinical-rules/$name.json"),File("src/data/clinical-rules/$name.json")).first{it.isFile}
  return JSONObject(file.readText())
 }
 @Test fun groupedMedicineOverviewDoesNotPromoteUnverifiedBrands(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val groups=nativeMedicineFormulationGroups(rows)
  assertEquals(rows.count{it.optString("group")=="medicine"},groups.sumOf{it.members.size})
  assertTrue(groups.all{it.verifiedBrands.isEmpty()})
  val cet=groups.first{it.members.any{p->p.optString("key")=="family:cetirizine-amin"}}
  assertEquals(4,cet.members.size)
  assertEquals(2,nativeMedicineFormulationGroups(cet.members,setOf("family:cetirizine-amin")).size)
 }
 @Test fun cetirizineManufacturersRemainReportedOnly(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val expected=mapOf("family:cetirizine-amin" to "داروسازی امین","family:cetirizine-daroupakhsh" to "کارخانجات دارو پخش","family:cetirizine-nixada" to "نیک سامان دارو","family:cetirizine-abidi-60" to "داروسازی دکتر عبیدی")
  for((key,manufacturer) in expected){val p=rows.single{it.getString("key")==key};val i=p.getJSONObject("reportedIdentity");assertEquals(manufacturer,i.getString("manufacturer"));assertEquals(manufacturer,i.getString("authorizationHolder"));assertEquals("1 mg/mL",i.getString("strength"));assertEquals("60 میلی‌لیتر",i.getString("pack"));assertFalse(p.getBoolean("clinicalApproved"));assertFalse(p.getBoolean("labelVerified"));assertFalse(p.getBoolean("photoApproved"));assertEquals("unknown",p.getString("stock"))}
 }
 @Test fun preparationStorageWarningAppliesToAllExactScopedForms(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val doc=listOf(File("../docs/review/oral-preparation-coverage-20261205.json"),File("docs/review/oral-preparation-coverage-20261205.json")).first{it.isFile}
  val scope=JSONObject(doc.readText()).getJSONArray("items")
  val expected=(0 until scope.length()).map{scope.getJSONObject(it).getString("productKey")}.sorted()
  val actual=rows.filter{com.example.ui.screens.nativeRequiresPreparationStorageReview(it)}.map{it.getString("key")}.sorted()
  assertEquals(scope.length(),actual.size);assertEquals(expected,actual)
  val registry=read("catalog-storage-brand-review")
  for(i in 0 until scope.length()){val r=scope.getJSONObject(i);if(r.getString("evidenceStatus")=="NO_EXACT_STORAGE_RECORD")assertNull(com.example.ui.screens.nativeStorageEvidence(r.getString("productKey"),registry))}
 }
 @Test fun rejectsCatalogTamperingAndMissingSources(){
  val base=read("iran-product-evidence")
  val family=read("family-care-intake")
  val data=read("unified-product-review")
  val expected=base.getJSONArray("products").length()+family.getJSONArray("products").length()
  assertEquals(expected,validatedNativeProductRows(data,base,family).size)
  assertTrue(validatedNativeProductRows(data,null,family).isEmpty())
  assertTrue(validatedNativeProductRows(data,base,null).isEmpty())
  val corruptions:List<(JSONObject)->Unit> = listOf(
   {it.getJSONObject("sourceRevisions").put("family","wrong")},
   {val rows=it.getJSONArray("items");val formula=(0 until rows.length()).map{n->rows.getJSONObject(n)}.first{p->p.optString("origin")=="base"&&p.optString("group")=="formula"};formula.put("group","supplement")},
   {it.getJSONArray("items").getJSONObject(0).put("clinicalApproved",true)},
   {it.getJSONArray("items").getJSONObject(0).put("labelVerified","false")},
   {it.getJSONArray("items").getJSONObject(0).put("name",JSONObject.NULL)},
   {val rows=it.getJSONArray("items");rows.put(1,rows.getJSONObject(0))},
   {it.getJSONArray("items").getJSONObject(0).put("irc","fabricated")},
   {it.getJSONArray("items").getJSONObject(0).getJSONArray("sources").put("https://example.invalid")},
   {it.getJSONArray("items").getJSONObject(0).put("photoReference","unrelated")},
   {val rows=it.getJSONArray("items"); val drug=(0 until rows.length()).map(rows::getJSONObject).first{p->p.optString("group")=="medicine"}
    drug.getJSONObject("reportedIdentity").put("strength","wrong unit")}
  )
  for(corrupt in corruptions){
   val bad=JSONObject(data.toString());corrupt(bad)
   assertTrue(validatedNativeProductRows(bad,base,family).isEmpty())
  }
 }
 @Test fun sharedRepresentativeAndStorageStayExact(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val registry=read("catalog-storage-brand-review")
  val p=rows.first{it.optString("key")=="family:tylofen-exir"}
  val group=com.example.ui.screens.nativeReportedBrandGroup(p,rows,registry)
  assertEquals(7,group.size)
  assertTrue(group.none{it.optString("key")=="family:minophen-minoo"})
  for(row in group)assertEquals(group.map{it.optString("key")},com.example.ui.screens.nativeReportedBrandGroup(row,rows,registry).map{it.optString("key")})
  assertNotNull(com.example.ui.screens.nativeStorageEvidence("base:zisttakhmir-pedilact",registry))
  assertNull(com.example.ui.screens.nativeStorageEvidence("family:clavicillin-kowsar",registry))
 }
 @Test fun antipyreticRepresentativesNeverCrossStrengthOrRoute(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val registry=read("catalog-storage-brand-review")
  val groups=listOf(listOf("family:adwikid-alhavi","family:ibukim-hakim","family:ibuprofen-kharazmi","family:ibuprofen-daroupakhsh","family:ibuprofen-pharmachemi-100"),listOf("family:ibuprofen-kharazmi-40","family:ibuprofen-daroupakhsh-40","family:bropain-amin-40"))
  for(keys in groups)for(key in keys){val p=rows.single{it.getString("key")==key};assertEquals(keys,com.example.ui.screens.nativeReportedBrandGroup(p,rows,registry).map{it.getString("key")});assertFalse(p.getBoolean("clinicalApproved"));assertFalse(p.getBoolean("labelVerified"));assertFalse(p.getBoolean("photoApproved"))}
  for(key in listOf("family:acetagrophen-drops-100","family:acetaminophen-pharmachemi-rectal-125","family:acetaminophen-pharmachemi-rectal-325","family:acetaminophen-daroupakhsh-rectal-325")){val p=rows.single{it.getString("key")==key};assertTrue(com.example.ui.screens.nativeReportedBrandGroup(p,rows,registry).isEmpty())}
 }
 @Test fun conflictingMemberBlocksEvenStaleRepresentativeGroup(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val registry=read("catalog-storage-brand-review")
  val a="family:acetaminophen-pharmachemi-rectal-325"
  val b="family:acetaminophen-daroupakhsh-rectal-325"
  registry.getJSONArray("brandGroups").put(JSONObject().put("representativeKey",a).put("keys",org.json.JSONArray(listOf(a,b))))
  for(key in listOf(a,b))assertTrue(com.example.ui.screens.nativeReportedBrandGroup(rows.single{it.getString("key")==key},rows,registry).isEmpty())
 }
 @Test fun missingOrMalformedIdentityRegistryCannotEnableSharedRepresentatives(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val registry=read("catalog-storage-brand-review")
  val p=rows.first{it.optString("key")=="family:tylofen-exir"}
  assertTrue(com.example.ui.screens.nativeIdentityRegistryReady(registry,rows))
  val missing=JSONObject(registry.toString()).apply{remove("identityConflicts")}
  val empty=JSONObject(registry.toString()).put("identityConflicts",org.json.JSONArray())
  val duplicate=JSONObject(registry.toString()).apply{val a=getJSONArray("identityConflicts");a.put(a.getJSONObject(0))}
  val tampered=JSONObject(registry.toString()).apply{getJSONArray("identityConflicts").getJSONObject(0).put("clinicalApproved",true)}
  for(bad in listOf(null,missing,empty,duplicate,tampered)){
   assertFalse(com.example.ui.screens.nativeIdentityRegistryReady(bad,rows))
   assertTrue(com.example.ui.screens.nativeReportedBrandGroup(p,rows,bad).isEmpty())
  }
 }
 @Test fun nonMedicineBrandsRetainIndependentIdentity(){
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val registry=read("catalog-storage-brand-review")
  val nonMedicines=rows.filter{it.optString("group")!="medicine"}
  assertTrue(nonMedicines.any{it.optString("group")=="supplement"})
  for(row in nonMedicines)assertTrue(com.example.ui.screens.nativeReportedBrandGroup(row,rows,registry).isEmpty())
 }
 @Test fun compactCardsKeepStrengthsSeparateAndSourceEvidenceExplicit(){
  val scope=read("owner-catalog-scope-v71")
  val rows=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val visible=com.example.ui.screens.ownerScopedNativeCatalogRows(rows,scope)
  assertEquals(rows.size - scope.getJSONArray("excludedKeys").length(),visible.size)
  assertFalse(visible.any{it.optString("key")=="family:acetaminophen-daroupakhsh-rectal-325"})
  assertFalse(visible.any{it.optString("key")=="family:salbutamol-daroupakhsh-120"})
  assertFalse(visible.any{it.optString("key")=="family:famotidine-shayegan"})
  assertFalse(visible.any{it.optString("key")=="base:nan-al110"})
  assertTrue(visible.any{it.optString("key")=="family:nan-expertpro-lf"})
  assertTrue(rows.any{it.optString("key")=="base:nan-al110"})
  assertFalse(visible.any{it.optString("key")=="family:tobradex-reza-5"})
  val cards=com.example.ui.screens.nativeCompactMedicineCards(visible,emptySet(),scope)
  val card=cards.first{it.strengths.any{g->g.members.any{p->p.optString("key")=="family:mahbaflu-30"}}}
  assertTrue(card.strengths.any{it.strength=="30 mg"})
  assertTrue(card.strengths.any{it.strength=="75 mg"})
  assertTrue(card.additionalStrengths.any{it.optString("strength")=="45 mg"})
  val drops=cards.single{it.strengths.any{g->g.members.any{p->p.optString("key")=="family:simethicone-amin"}}}
  assertEquals("دایمتیکون (قطره خوراکی)",drops.title)
  assertEquals(549,rows.size)
 }
 @Test fun compactCatalogRetainsEveryVisibleRecordInAllCategories(){
  val scope=read("owner-catalog-scope-v71")
  val source=validatedNativeProductRows(read("unified-product-review"),read("iran-product-evidence"),read("family-care-intake"))
  val rows=com.example.ui.screens.ownerScopedNativeCatalogRows(source,scope)
  val registry=read("catalog-storage-brand-review")
  val conflicts=registry.getJSONArray("identityConflicts")
  val keys=(0 until conflicts.length()).map{conflicts.getJSONObject(it).getString("key")}.toSet()
  for(group in listOf("all")+rows.map{it.optString("group")}.distinct()){
   val filtered=rows.filter{group=="all"||it.optString("group")==group}
   val entries=com.example.ui.screens.nativeCompactCatalogEntries(filtered,keys,scope)
   val actual=entries.flatMap{e->e.card?.strengths?.flatMap{it.members}?:e.members}
   assertEquals(filtered.map{it.getString("key")}.sorted(),actual.map{it.getString("key")}.sorted())
   assertEquals(filtered.count{it.optString("group")!="medicine"},entries.flatMap{it.members}.count{it.optString("group")!="medicine"})
  }
  val pair=rows.filter{it.optString("key") in setOf("base:kharazmi-calcicare","family:kharazmi-calcicare-200")}
  assertEquals(2,pair.size)
  val compact=com.example.ui.screens.nativeCompactCatalogEntries(pair,keys,scope).single()
  assertEquals("family:kharazmi-calcicare-200",compact.product?.optString("key"));assertEquals(2,compact.members.size)
  assertTrue(compact.members.all{it.opt("clinicalApproved")==false&&it.opt("photoApproved")==false&&it.opt("labelVerified")==false})
  assertEquals(2,com.example.ui.screens.nativeCompactCatalogEntries(pair,keys+setOf("base:kharazmi-calcicare"),scope).size)
  assertEquals(2,com.example.ui.screens.nativeCompactCatalogEntries(pair.map{if(it.optString("origin")=="base")org.json.JSONObject(it.toString()).put("pack","150 mL") else it},keys,scope).size)
  assertTrue(com.example.ui.screens.nativeCompactCatalogEntries(rows,keys,scope).size<rows.size)
  assertEquals(549,source.size)
 }
}
