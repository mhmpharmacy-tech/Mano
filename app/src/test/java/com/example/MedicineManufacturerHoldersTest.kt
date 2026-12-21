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
class MedicineManufacturerHoldersTest {
    private fun read(path: String): JSONObject =
        JSONObject(listOf(File("../$path"), File(path)).first { it.isFile }.readText())

    @Test
    fun verifiedManufacturerAndHolderBatchMatchesLedgerAndPreservesSafetyGates() {
        val dir = "src/data/clinical-rules/"
        val rows = validatedNativeProductRows(
            read(dir + "unified-product-review.json"),
            read(dir + "iran-product-evidence.json"),
            read(dir + "family-care-intake.json")
        )
        val ledger = read("docs/review/medicine-manufacturer-holders-20261221.json")
        val counts = ledger.getJSONObject("counts")
        val records = ledger.getJSONArray("records")
        val held = ledger.getJSONArray("heldRecords")

        assertEquals(252, counts.getInt("totalMedicines"))
        assertEquals(153, records.length())
        assertEquals(232, counts.getInt("medicinesPopulatedAfter"))
        assertEquals(20, held.length())
        assertEquals(13, counts.getInt("distinctManufacturerAndHolderNew"))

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

        // Verify distinct imported/contract samples
        val ketof = byKey.getValue("family:ketof-behestan").getJSONObject("reportedIdentity")
        assertEquals("HEXAL", ketof.getString("manufacturer"))
        assertEquals("بهستان دارو", ketof.getString("authorizationHolder"))

        val fexo = byKey.getValue("family:fexofenadine-shayegan-120").getJSONObject("reportedIdentity")
        assertEquals("فارماشیمی", fexo.getString("manufacturer"))
        assertEquals("دارو افشان شایگان", fexo.getString("authorizationHolder"))

        val combiprasal = byKey.getValue("family:combiprasal-pars-neb-2p5").getJSONObject("reportedIdentity")
        assertEquals("Laboratorio Aldo-Unión", combiprasal.getString("manufacturer"))
        assertEquals("پارس بهروزان جم", combiprasal.getString("authorizationHolder"))

        val dermid = byKey.getValue("family:dermid-pouber-cream-15").getJSONObject("reportedIdentity")
        assertEquals("Ego Pharmaceuticals", dermid.getString("manufacturer"))
        assertEquals("پوبر", dermid.getString("authorizationHolder"))

        // Verify all 20 held medicines keep manufacturer null
        for (i in 0 until held.length()) {
            val key = held.getJSONObject(i).getString("productKey")
            val row = requireNotNull(byKey[key]) { "Missing held product $key" }
            val rid = row.getJSONObject("reportedIdentity")
            assertTrue("Held medicine $key must keep manufacturer null", rid.isNull("manufacturer"))
            assertFalse(row.getBoolean("clinicalApproved"))
            assertFalse(row.getBoolean("labelVerified"))
        }
        assertTrue(byKey.getValue("family:nystatin-kimazi").getJSONObject("reportedIdentity").isNull("pack"))

        // Verify global medicine counts match ledger
        val meds = rows.filter { it.getString("group") == "medicine" }
        assertEquals(252, meds.size)
        assertEquals(232, meds.count { !it.getJSONObject("reportedIdentity").isNull("manufacturer") })
        assertEquals(216, rows.count { it.optJSONObject("reportedIdentity")?.isNull("manufacturer") != false })
    }
}
