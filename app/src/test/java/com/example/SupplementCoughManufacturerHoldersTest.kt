package com.example

import android.app.Application
import com.example.ui.screens.validatedNativeProductRows
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class SupplementCoughManufacturerHoldersTest {
    private fun read(path: String): JSONObject =
        JSONObject(listOf(File("../$path"), File(path)).first { it.isFile }.readText())

    @Test
    fun supplementAndCoughBatchMatchesLedgerAndPreservesSafetyGates() {
        val dir = "src/data/clinical-rules/"
        val rows = validatedNativeProductRows(
            read(dir + "unified-product-review.json"),
            read(dir + "iran-product-evidence.json"),
            read(dir + "family-care-intake.json")
        )
        val ledger = read("docs/review/supplement-cough-manufacturer-holders-20261221.json")
        val counts = ledger.getJSONObject("counts")
        val records = ledger.getJSONArray("records")
        val held = ledger.getJSONArray("heldRecords")

        assertEquals(550, counts.getInt("totalCatalogItems"))
        assertEquals(21, counts.getInt("totalCough"))
        assertEquals(20, counts.getInt("coughNewlyPopulated"))
        assertEquals(1, counts.getInt("coughRemainingNull"))
        assertEquals(138, counts.getInt("totalSupplements"))
        assertEquals(63, counts.getInt("supplementsNewlyPopulated"))
        assertEquals(63, counts.getInt("supplementsRemainingNull"))
        assertEquals(83, records.length())
        assertEquals(64, held.length())
        assertEquals(15, counts.getInt("holderOnlyUpdated"))
        assertEquals(32, counts.getInt("distinctManufacturerAndHolderNew"))
        assertEquals(216, counts.getInt("missingManufacturerAfter"))

        val byKey = rows.associateBy { it.getString("key") }

        for (i in 0 until records.length()) {
            val rec = records.getJSONObject(i)
            val key = rec.getString("productKey")
            val row = requireNotNull(byKey[key]) { "Missing product $key" }
            val rid = row.getJSONObject("reportedIdentity")
            assertEquals(rec.getString("reportedManufacturer"), rid.getString("manufacturer"))
            assertEquals(rec.getString("reportedAuthorizationHolder"), rid.getString("authorizationHolder"))
            assertFalse("clinicalApproved must stay false for $key", row.getBoolean("clinicalApproved"))
            assertFalse("labelVerified must stay false for $key", row.getBoolean("labelVerified"))
            assertFalse("photoApproved must stay false for $key", row.getBoolean("photoApproved"))
            assertEquals("unknown", row.getString("stock"))
            assertTrue("irc must stay null for $key", row.isNull("irc"))
            assertFalse(rec.getBoolean("currentLicenseVerified"))
            assertFalse(rec.getBoolean("physicalLabelVerified"))
            assertFalse(rec.getBoolean("doseCalculationEligible"))
        }

        // Verify distinct contract/imported samples
        val prospan = byKey.getValue("family:behestan-prospan-cherry-100").getJSONObject("reportedIdentity")
        assertEquals("Engelhard Arzneimittel", prospan.getString("manufacturer"))
        assertEquals("بهستان بهداشت", prospan.getString("authorizationHolder"))

        val pediabestCough = byKey.getValue("family:pediabest-cough").getJSONObject("reportedIdentity")
        assertEquals("الحاوی", pediabestCough.getString("manufacturer"))
        assertEquals("کیان سلامت پایدار", pediabestCough.getString("authorizationHolder"))

        val coral = byKey.getValue("family:coral-calcium-d-citrate-180").getJSONObject("reportedIdentity")
        assertEquals("Coral LLC", coral.getString("manufacturer"))
        assertEquals("گروه دارویی یاسین", coral.getString("authorizationHolder"))

        val eurhoBase = byKey.getValue("base:eurhovital-zinc-plus").getJSONObject("reportedIdentity")
        assertEquals("هگمتان داروی غرب", eurhoBase.getString("manufacturer"))
        assertEquals("حکیمان طب کار", eurhoBase.getString("authorizationHolder"))

        val kidicare = byKey.getValue("family:meyer-kidicare-200").getJSONObject("reportedIdentity")
        assertEquals("بهامین فرابر پارس", kidicare.getString("manufacturer"))
        assertEquals("ویتا آریا", kidicare.getString("authorizationHolder"))

        val biogaia = byKey.getValue("base:biogaia-drops").getJSONObject("reportedIdentity")
        assertEquals("BioGaia AB", biogaia.getString("manufacturer"))
        assertEquals("BioGaia AB", biogaia.getString("authorizationHolder"))

        val sanostol = byKey.getValue("base:sanostol-plus-iron").getJSONObject("reportedIdentity")
        assertEquals("داروسازی روژین", sanostol.getString("manufacturer"))
        assertEquals("شرکت روژین فارمد", sanostol.getString("authorizationHolder"))

        // Check the historical holds; Asmavit has since gained exact carton evidence in #1147.
        for (i in 0 until held.length()) {
            val h = held.getJSONObject(i)
            val key = h.getString("productKey")
            val row = requireNotNull(byKey[key]) { "Missing held product $key" }
            val rid = row.optJSONObject("reportedIdentity")
            if (key == "family:asmavit-vitabiotics") {
                assertNotNull(rid)
                assertEquals("داروسازی بهامین فرابر پارس", rid!!.getString("manufacturer"))
                assertEquals("ویتا آریا", rid.getString("authorizationHolder"))
                assertTrue(row.isNull("irc"))
            } else {
                assertTrue("Held product $key must keep manufacturer null", rid == null || rid.isNull("manufacturer"))
            }
            assertFalse(row.getBoolean("clinicalApproved"))
            assertFalse(row.getBoolean("labelVerified"))
            assertFalse(row.getBoolean("photoApproved"))
            if (h.getString("holdCategory") == "multi_plant_holder_only") {
                assertNotNull(rid)
                assertEquals(h.getString("reportedAuthorizationHolder"), rid!!.getString("authorizationHolder"))
            }
        }

        // Verify global counts
        assertEquals(215, rows.count { it.optJSONObject("reportedIdentity")?.isNull("manufacturer") != false })
        assertEquals(21, rows.count { it.getString("group") == "cough" && it.optJSONObject("reportedIdentity")?.isNull("manufacturer") == false })
        assertEquals(75, rows.count { it.getString("group") == "supplement" && it.optJSONObject("reportedIdentity")?.isNull("manufacturer") == false })
    }
}
