package com.example

import android.app.Application
import com.example.ui.components.AtlasCompareItem
import com.example.ui.components.familyComparisonStorage
import com.example.ui.components.ATLAS_AFTER_OPENING_UNVERIFIED_FA
import com.example.ui.components.ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA
import com.example.ui.components.AtlasInfoDomain
import com.example.ui.components.atlasTimingDisplayNoteFa
import com.example.ui.components.atlasAfterOpeningDisplayNoteFa
import com.example.ui.components.MAX_ATLAS_COMPARE_ITEMS
import com.example.ui.components.parseCatalogReferenceProfiles
import com.example.ui.components.toggleAtlasCompareSelection
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class CatalogReferenceProfilesTest {
    @Test
    fun compareStorageUsesTheFamilyPolicyAndExactEdition() {
        val records = parseCatalogReferenceProfiles(readText("src/data/clinical-rules/catalog-reference-profiles.json"))
        fun item(key: String) = AtlasCompareItem(key, key, "formula", null, records.getValue(key), "", "", "", "", "")
        val pair = listOf(item("base:biomil-plus-1"), item("base:biomil-2"))
        pair.forEach {
            assertEquals("برای شرایط اختصاصی نگهداری با داروساز مشورت کنید.", it.familyComparisonStorage())
        }
        val reviewed = item("base:razak-zinc-sulfate-5")
        assertTrue(reviewed.familyComparisonStorage().contains("زیر ۳۰ درجه"))
        assertEquals("نامشخص", reviewed.copy(key = "base:razak-zinc-sulfate-10").familyComparisonStorage())
        val other = item("base:razak-zinc-sulfate-10")
        assertEquals(other.profile!!.storageFa, other.familyComparisonStorage())
        assertEquals("نامشخص", other.copy(profile = null).familyComparisonStorage())
    }

    @Test
    fun matchingStorageEditionOnly() {
        val raw = readText("src/data/clinical-rules/catalog-reference-profiles.json")
        val records = parseCatalogReferenceProfiles(raw)
        assertEquals("فقط قوطی قدیمی سرلاک حریره بادام ۴۰۰ گرمی با همین برچسب: پودر خشک را در جای خشک و خنک نگه دارید و درِ قوطی را محکم ببندید. پس از بازکردن تا ۳۰ روز و فقط پیش از تاریخ انقضا مصرف کنید. این مهلت برای غذای آماده نیست؛ باقی‌ماندهٔ غذای آماده را دور بریزید.", records.getValue("family:cerelac-almond-puree").packageStorageFa)
        assertEquals("فقط کراتوزوم اوره ۱۵٪ فیس‌دوکس ۷۵ میلی‌لیتری با نشان 6M: مهلت مصرف پس از بازکردن ۶ ماه است.", records.getValue("pack:facedoux-keratosome-urea-15-75").packageStorageFa)
        assertEquals("فقط اسپری گره‌بازکن بیبی‌فرست آووکادو و B5، ۱۵۰ میلی‌لیتری با نشان 6M: مهلت مصرف پس از بازکردن ۶ ماه است.", records.getValue("pack:baby-first-detangling-150").packageStorageFa)
        assertEquals("فقط شربت سالبودیک کاسپین ۲ میلی‌گرم در ۵ میلی‌لیتر، بطری ۱۲۰ میلی‌لیتری: زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و یخ‌زدگی نگهداری شود.", records.getValue("family:salbudic-caspian-120").packageStorageFa)
        assertEquals("فقط شربت زینک سولفات رازک ۵ میلی‌گرم در ۵ میلی‌لیتر، بطری ۱۲۰ میلی‌لیتری: زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت کنید و درِ بطری را محکم ببندید.", records.getValue("base:razak-zinc-sulfate-5").packageStorageFa)
        assertNull(records.getValue("base:razak-zinc-sulfate-10").packageStorageFa)
    }

    @Test
    fun foreignStorageLabelsAreNotFamilyInstructions() {
        val records = parseCatalogReferenceProfiles(readText("src/data/clinical-rules/catalog-reference-profiles.json"))
        for (key in listOf("base:biomil-plus-1", "base:biomil-2", "base:biomil-soy", "family:ketof-behestan", "pack:nutricia-nutrinidrink-vanilla-400", "pack:neo-peques-probiotic-eight-vials", "pack:drasanvi-sananitos-appetite-150")) {
            assertTrue(key, com.example.ui.components.hideReferenceStorageFromFamily(records.getValue(key)))
        }
        assertFalse(com.example.ui.components.hideReferenceStorageFromFamily(records.getValue("family:minophen-minoo")))
    }

    @Test
    fun ownerPackOverlayOnlyChangesConfirmedSizes() {
        val raw = readText("src/data/clinical-rules/catalog-reference-profiles.json")
        val packs = readText("src/data/clinical-rules/catalog-owner-confirmed-packs.json")
        val baseline = parseCatalogReferenceProfiles(raw)
        val updated = parseCatalogReferenceProfiles(raw, packsRaw = packs)
        val expected = mapOf("family:truvital-ar" to "400 گرم", "base:aptamil-pepti-2" to "400 گرم",
            "family:nystatin-kimazi" to "12 میلی‌لیتر")
        assertEquals("400 گرم", baseline.getValue("family:nan-comfort").reportedPackFa)
        assertTrue(baseline.keys.containsAll(expected.keys))
        assertEquals(baseline.keys, updated.keys)
        for ((key, before) in baseline) {
            val size = expected[key]
            val after = if (key in setOf("pack:darou-afshan-pedia-ad-plus-k", "family:majan-grains-date",
                    "family:proderma-cicavest", "family:nan-comfort")) before.copy(missingFields = before.missingFields - "pack")
                else if (size == null) before else before.copy(reportedPackFa = size,
                reportedPackDisplayFa = size, missingFields = before.missingFields - "pack")
            assertEquals(key, after, updated[key])
        }
        val invalid = JSONObject(packs).put("clinicalApprovalGranted", true).toString()
        assertEquals(baseline, parseCatalogReferenceProfiles(raw, packsRaw = invalid))
    }

    @Test
    fun referenceSearchNormalizesBothInputs() {
        assertEquals("کید120", com.example.ui.screens.normalizeStorageQuery("كي‌د ۱۲۰"))
        assertEquals("کید120", com.example.ui.screens.normalizeStorageQuery("کید ١٢٠"))
    }

    @Test
    fun storageAudiencesRemainSeparate() {
        val shared = JSONObject(readText("src/data/clinical-rules/storage-guidance-shared.json"))
        val staff = JSONObject(readText("src/data/clinical-rules/storage-references-pharmacist.json"))
        assertEquals("shared", shared.getString("audience"))
        assertEquals("pharmacist", staff.getString("audience"))
        val variant = shared.getJSONObject("tuttiFruttiLabel")
        assertEquals("family:azithromycin-toliddaru", variant.getString("key"))
        assertEquals("200 mg/5 mL", variant.getString("strength"))
        assertEquals("30 میلی‌لیتر", variant.getString("pack"))
        assertTrue(variant.getString("match").contains("ترجیحاً در یخچال"))
        assertTrue(variant.getString("text").contains("پس از ۱۰ روز دور بریزید"))
        val notes = shared.getJSONObject("entries")
        val references = staff.getJSONObject("entries")
        assertEquals(75, notes.length())
        assertFalse(notes.has("family:minophen-minoo"))
        assertTrue(notes.getJSONObject("pack:vitokid-alhavi-multivitamin-30").getString("text").contains("کمتر از ۳۰ درجه"))
        assertEquals(5, notes.keys().asSequence().count { it.startsWith("family:majan-") && notes.getJSONObject(it).getString("text").contains("۲ ساعت") })
        val secondaryKeys = setOf("base:aptamil-1", "base:nan-optipro-1", "family:guigoz-2-400", "family:guigoz-3-400", "base:bebelac-1", "family:biomil-plus-2-400")
        val labelKeys = setOf("base:aptamil-2", "base:aptamil-3", "base:bebelac-2", "base:bebelac-ar", "base:bebelac-comfort", "base:bebelac-lf", "base:biomil-2", "base:biomil-plus-1", "base:biomil-soy", "base:supramil-2", "family:alfamino-400-recall-review", "family:aptamil-ha2-400", "family:bebelac-ha-400", "family:bebelac-premature-400", "family:biomil-lf-400", "family:biomil-plus-3-400", "family:pre-aptamil-400", "family:truvital-1-400", "family:truvital-2-400", "family:truvital-ar", "pack:nutricia-nutrinidrink-vanilla-400")
        val preparedKeys = setOf("family:cefixime-tehranchemie", "family:cefixigen-behestan", "family:azithromycin-toliddaru", "family:amoxicillin-tehranchemie-125", "family:coamoxiclav-shafa-125", "pack:pepsomid-omid-50")
        val manufacturerKeys = setOf("family:cetirizine-daroupakhsh", "family:stadin-g-raha-200", "family:stadin-dc-raha-200", "family:stadin-d-raha-200")
        assertEquals(74, references.length())
        assertFalse(references.has("family:ketotifen-kharazmi-60"))
        assertFalse(references.has("family:acetaminophen-emad"))
        assertFalse(references.has("family:acetaminophen-soha"))
        assertFalse(notes.has("family:coral-calcium-d-citrate-180"))
        assertEquals("foreign", references.getJSONObject("family:coral-calcium-d-citrate-180").getString("scope"))
        assertTrue(preparedKeys.all { references.getJSONObject(it).getString("text").contains("پس از آماده‌سازی فقط در یخچال") })
        assertTrue(labelKeys.all { references.getJSONObject(it).getString("text").contains("اولین بازکردن ۳ هفته") })
        assertTrue(secondaryKeys.all { references.getJSONObject(it).getString("text").contains("اولین بازکردن ۳ هفته") })
        assertTrue(references.getJSONObject("family:aptamil-fms").getString("text").contains("۲۰۰ گرمی پس از اولین بازکردن ۳ هفته"))
        assertTrue(references.getJSONObject("family:alfamino-400-recall-review").getString("text").contains("مجوز مصرف یا عرضه نیست"))
        assertTrue(notes.has("pack:facedoux-hydrasome-face-wash-200"))
        assertTrue(notes.has("pack:nini-love-hair-body-foam-150"))
        notes.keys().forEach { key ->
            assertEquals(key in labelKeys || key == "pack:pepsomid-omid-50", references.has(key))
            assertTrue(notes.getJSONObject(key).getString("scope") in setOf("general", "secondary"))
        }
        references.keys().forEach { key ->
            assertEquals(if (key in labelKeys) "pharmacist_label_reading" else if (key in secondaryKeys) "secondary_pack_review" else if (key in preparedKeys) "prepared_suspension_review" else if (key in manufacturerKeys) "local_manufacturer" else "foreign", references.getJSONObject(key).getString("scope"))
        }
    }

    @Test
    fun supplementGuidanceIsEducationalAndExactKeyOnly() {
        val raw = readText("src/data/clinical-rules/catalog-reference-profiles.json")
        val guidance = readText("src/data/clinical-rules/supplement-counseling-display.json")
        val root = JSONObject(guidance)
        assertEquals("educational_only", root.getString("scope"))
        val entries = root.getJSONObject("entries")
        val profiles = parseCatalogReferenceProfiles(raw, guidance)
        val key = "base:bsk-liposofer"
        assertEquals("iron", profiles.getValue(key).supplementCounseling?.topic)
        for (held in listOf("base:eurhovital-ferrokids", "base:eurhovital-osteo-juice",
            "family:alltone-folimax-30")) {
            assertFalse(entries.has(held))
            assertNull(profiles[held]?.supplementCounseling)
        }
        assertEquals("probiotic", profiles.getValue("pack:biofant-baby-15").supplementCounseling?.topic)
        assertEquals("calcium", profiles.getValue("pack:osteo-healthimin-200").supplementCounseling?.topic)
        assertEquals("sleep", profiles.getValue("pack:simosed-sleep-120").supplementCounseling?.topic)
        assertEquals("calcium", profiles.getValue("pack:calciren-kharazmi-200").supplementCounseling?.topic)
        assertEquals("herbal", profiles.getValue("pack:arti-cold-kids-artiman-60").supplementCounseling?.topic)
        assertNull(parseCatalogReferenceProfiles(raw, "invalid json")[key]?.supplementCounseling)
    }

    private fun readText(path: String): String =
        listOf(File("../$path"), File(path)).first { it.isFile }.readText()

    @Test
    fun all732ProductsHaveCompleteStructuredReferenceProfilesAndSafeGates() {
        val rawProfiles = readText("src/data/clinical-rules/catalog-reference-profiles.json")
        val root = JSONObject(rawProfiles)
        val profiles = parseCatalogReferenceProfiles(rawProfiles)
        val rawArr = root.getJSONArray("profiles")
        val rawByKey = (0 until rawArr.length()).map { rawArr.getJSONObject(it) }.associateBy { it.getString("key") }
        val approvedCosarStorage = setOf("pack:iramox-kosar-125", "pack:iramox-bd-kosar-200", "pack:iramox-bd-kosar-400", "family:clavicillin-kowsar")
        val approvedSprayStorage = setOf("family:rhinop-spray-09", "family:rhinop-spray-065")
        val syrupKeys = setOf("family:cetirizine-daroupakhsh", "family:stadin-g-raha-200", "family:stadin-dc-raha-200", "family:stadin-d-raha-200")
        val supplementKeys = setOf("base:alhavi-vitokid", "base:eurhovital-ad-drops", "pack:darou-afshan-pedia-ad-plus-k", "pack:vitabiotics-immunace-liquid-200", "pack:vitane-irovit-lipo-forte-30")
        val batchStorage = setOf("family:lactulose-kimazi-120", "pack:kidizol-ddp-90", "family:majan-kid-350", "family:bsk-colief-30", "family:bsk-dear-bear-d3-60", "family:bsk-kid3-15", "pack:bebewink-ad-dha-30")
        val powderStorage = setOf("base:nan-ha-1", "family:nan-ha-2", "family:pre-nan-400")
        val batchTwoStorage = setOf(
            "family:acetagrophen-drops-100",
            "family:adwikid-alhavi",
            "family:afaxim-afachemi",
            "family:amiten-amin",
            "family:amorax-dana",
            "family:amorax-dana-125",
            "family:amoxil-jaber",
            "family:cetirizine-abidi-60",
            "family:cetirizine-amin",
            "family:cetirizine-nixada",
            "family:coamoxiclav-afachemi-125",
            "family:coamoxiclav-tehranchemie-125",
            "family:dextacold-c-amin-60",
            "family:fourcold-tidi-120"
        )
        val batchThreeStorage = setOf(
            "family:ibuprofen-daroupakhsh",
            "family:ibuprofen-pharmachemi-100",
            "family:ketotifen-abidi",
            "family:ketotifen-alborz",
            "family:ondansetron-asa",
            "family:ondansetron-exir",
            "family:sasfen-pharmachemi",
            "family:tylofen-exir",
            "family:volotil-kharazmi",
            "family:zadikid-alhavi",
            "family:zimexir-exir",
            "pack:bildex-raha-250"
        )
        val batchFourStorage = setOf(
            "pack:colda-maris-plus-20",
            "pack:colda-maris-pro-20",
            "pack:joyfast-ofogh-120",
            "pack:lorextadin-kharazmi-120",
            "pack:salmex-sina-mdi-25-200",
            "pack:artiman-zingaman-120",
            "pack:bioformula-osteokid-chocolate-200",
            "pack:pelaroka-kids-120"
        )
        val approved38 = setOf(
            "family:zoviramin-amin-120",
            "pack:doobis-protein-child-chocolate-300",
            "pack:karen-enterameal-pediatrics-vanilla-400",
            "pack:gmp-prokid-capsules-10",
            "pack:pediamond-lactoferrin-orange-30",
            "pack:vivakids-kidybiome-inulin-baby-15",
            "family:acetaminophen-kharazmi-susp",
            "family:afamox-afachemi",
            "family:amoxicillin-kowsar",
            "family:bromhexine-kharazmi-60",
            "family:dicolic-gut-kharazmi",
            "family:fexofenadine-kharazmi-120",
            "family:neotadine-abidi-120",
            "family:plamid-gut-kharazmi-15",
            "family:ravizone-raha-nasal-20",
            "family:stadex-raha-200",
            "pack:children-advalgin-abidi-120",
            "base:irox-nappy-cream-10",
            "base:irox-nappy-cream-20",
            "base:irox-sweet-sleep-hair-body",
            "pack:irox-baby-moisturizer-50",
            "base:abidi-ferro-fort-children",
            "base:kharazmi-adsol",
            "base:kimiakala-lipiferr-forte",
            "family:bsk-dear-bear-multi-60",
            "family:kasra-vitargin-200",
            "family:kimazi-lipiferr-drops-30",
            "pack:bebewink-defense-strawberry-150",
            "pack:bsk-clever-kids-200-30",
            "pack:natures-plenty-kids-multi-effervescent-strawberry-20",
            "pack:pediabest-multi-iron-zinc-30",
            "pack:simorgh-simovit-multivitamin-30",
            "pack:smarty-max-attention-focus-150",
            "pack:suprabion-calcitra-200",
            "pack:vanda-hemosom-plus-150",
            "pack:vitarol-kharazmi-d3-30",
            "pack:vivakids-calcijoy-200",
            "pack:vivakids-lacinfant-baby-15"
        )
        val newStorage21 = setOf(
            "base:nan-optipro-2",
            "family:sma-pro-1-400",
            "family:actolukast-5-chew",
            "family:airokast-abidi-5-chew",
            "family:amoxicillin-farabi",
            "family:ketoconazole-behvazan-shampoo-100",
            "base:healthaid-argitall",
            "pack:behestan-l-arginine-strawberry-200",
            "pack:hihealth-app-fizz-20",
            "pack:hihealth-app-fizz-kids-20",
            "pack:babyland-lavender-shampoo-200",
            "pack:cerita-kids-anti-dandruff-200",
            "pack:firooz-baby-body-lavender-300",
            "pack:dineh-gripe-water-120",
            "pack:minoo-gripe-mixture-120",
            "family:behestan-prospan-menthol-100",
            "family:dineh-avipact-120",
            "base:vitalogic-osteo-wellchild",
            "family:hihealth-felip-fort-30",
            "pack:daymond-pediamond-dha-vitamin-d-30",
            "pack:simorgh-calmerz-orange-syrup-200"
        )
        val newStorage15 = setOf(
            "family:biomil-plus-junior-400",
            "family:amoxicillin-loghman",
            "family:amoxicillin-loghman-125",
            "family:fexofenadine-amin-120",
            "pack:dilice-4-lotion-60",
            "family:argibest-nutribest",
            "family:kidssi-appetite",
            "family:pediabest-colic-mint-30",
            "family:eczacin-atopy-control-50",
            "pack:cinere-baby-moisturizer-75",
            "family:sunsafe-kids-spf30",
            "family:bioformula-megakid-200",
            "family:buddy-baby-arginine-multi-200",
            "family:dana-omega3-plus-kids-100",
            "family:vanda-bonizom-plus-150"
        )
        val newStorage9 = setOf(
            "family:eadeh-sunactin-forte-30",
            "family:vitane-calcisure-200",
            "family:zist-wellgut-multi-kids-30",
            "pack:alltone-and-infants-30",
            "pack:ams-pedia-well-multi-30",
            "pack:bioformula-vitamin-d3-babies-15",
            "pack:eurhovital-kids-fizz-cola-20",
            "pack:gummy-galaxy-multi-60",
            "pack:kharazmi-calcium-200"
        )
        val newStorage32 = setOf(
            "family:exidel-aburaihan-cream-30",
            "family:flubaan-tehrandaru-30",
            "family:guaifenesin-ramo-60",
            "family:pedi-cough-dineh",
            "family:pediabest-cough",
            "family:pelargin-kids",
            "family:tussiyan-kids-goldaru",
            "family:firooz-zinc-10-50",
            "pack:misswake-labubu-mouthwash-pink",
            "base:firooz-baby-moisturizing-cream",
            "pack:ardene-baby-moisturizing-75",
            "pack:ardene-healing-soothing-50",
            "pack:avival-mirabel-roll-on-40",
            "base:eurhovital-baby-juice",
            "base:eurhovital-omega3-plus",
            "base:pediabest-sleep",
            "family:alltone-albone-150",
            "family:apovital-omega3-150",
            "family:magnum-immumax-200",
            "family:nova-liposomag-omega3-120",
            "family:vitamediq-tallfactor-240",
            "family:vitane-d-trol-30",
            "family:vitane-multi-iron-zinc-30",
            "family:vivakids-multivitamin-drops-30",
            "family:zist-wellgut-gum-gut-30",
            "pack:abian-liqo-multi-strawberry-250",
            "pack:abian-liqo-mune-250",
            "pack:abian-liqo-royal-jelly-250",
            "pack:ams-pediawell-d800-30",
            "pack:bioformula-zincokid-chocolate-200",
            "pack:eurho-vital-gelee-royal-plus-200",
            "pack:eurho-vital-multiplus-kids-60"
        )
        val newStorage48 = setOf(
            "family:ciplex-sina-10",
            "family:clobiotic-sina-10",
            "family:clobiotic-sina-5",
            "family:ketoftalmic-sina-5",
            "family:normonix-jaber",
            "family:pediabest-appetite",
            "family:seagull-babyfirst-shampoo-250g",
            "pack:babyland-aloe-shampoo-200",
            "pack:babyland-vitamin-e-200",
            "pack:babyland-wheat-germ-200",
            "pack:cerita-kids-fortifying-200",
            "family:colicez-vitane",
            "family:gripe-mixture-nurse-harveyse",
            "pack:dayonix-kidssi-colic-strawberry-30",
            "family:behestan-prospan-cherry-100",
            "family:respovit-vitane",
            "family:zingavish-artiman",
            "base:alhavi-neo-zinc",
            "base:dayonix-kidssi-ad",
            "base:eurhovital-osteo-juice",
            "base:eurhovital-zinc-plus",
            "base:hihealth-camvit-ad",
            "base:vitaviva-melatonight",
            "family:arian-calcipower-300",
            "family:eurhovital-calcikid-200",
            "family:kharazmi-calcicare-200",
            "family:smartymax-arginine-lysine-150",
            "family:vitabiotics-ultra-d3-30",
            "family:vitalogic-immune-wellchild-200",
            "family:vivakids-ferosis-drops-30",
            "family:zist-bbcare-15",
            "family:zist-wellgut-eczema-30",
            "pack:apovital-immu-aktiv-family-200",
            "pack:bio-basics-children-30",
            "pack:bio-sleep-melatonin-180",
            "pack:bioformula-ad3-strawberry-15",
            "pack:eurho-vital-argizink-plus-30",
            "pack:eurho-vital-b12-folic-c-30",
            "pack:eurho-vital-fokusplus-kids-60",
            "pack:eurho-vital-minajuice-200",
            "pack:eurhovital-ad3k2-30",
            "pack:hakim-multikim-120",
            "pack:magnum-zincomax-200",
            "pack:pedia-d3-30",
            "pack:simorgh-attentalin-120",
            "pack:supplex-calcium-300",
            "pack:vitaland-vitamin-c-syrup-200",
            "pack:vivatune-osticap-liquid-200"
        )
        val review421 = setOf(
            "family:afirocin-oint-15",
            "family:cloviraz-razan-120",
            "pack:colda-maris-throat-carragelose-20",
            "base:kinder-l-arginine-plus",
            "pack:kharazmi-l-arginine-peach-200",
            "pack:vitane-liquid-orange-200",
            "family:elvina-baby-hairbody-250",
            "pack:firooz-glycerin-soap-100",
            "pack:ahura-nini-syrup-120",
            "family:pelargin-drops",
            "base:abyan-liqo-zinc",
            "base:kharazmi-meldox",
            "family:eurhovital-omega3-max-200",
            "pack:fisher-kinder-multi-zinc-200",
            "pack:natures-plenty-teens-multi-30"
        )
        val review406 = setOf(
            "family:sma-pro-2-400",
            "pack:simorgh-mct-oil-120",
            "family:db-saline-spray",
            "family:fexofenadine-shayegan-120",
            "family:mometomax-nasal-20",
            "pack:barij-baby-colic-120",
            "pack:biocol-kids-gst-apple-90",
            "base:sanostol-plus-zinc",
            "base:vivakids-zinc-plus",
            "family:apovital-multivitamin-tropfen-30",
            "family:eurhovital-argi-plus-200",
            "family:meyer-kidicare-200",
            "pack:hihealth-camvit-fort-30"
        )
        val review393 = setOf(
            "base:bsk-liposofer",
            "family:bsk-adzofer-30",
            "family:bsk-klevikids-30",
            "family:liposofer-multi"
        )
        val review389 = setOf(
            "family:asmasol-arang-mdi-200",
            "family:hydrocortisone-jaber-oint-15",
            "family:momenix-jaber-nasal-15",
            "pack:barij-appetizer-elephant-120",
            "base:alborzdarou-zinc-sulfate",
            "base:meyer-mim-drops",
            "base:vivakids-ad-drops",
            "base:vivakids-ferosis-liposomal",
            "family:abian-liquo-up-250",
            "family:alhavi-zitokid-15",
            "family:vitabiotics-wellbaby-iron-30",
            "family:vitabiotics-wellkid-liposomal-iron-200",
            "pack:sanostol-immuno-orange-155",
            "pack:simosed-sleep-120"
        )
        val review375 = setOf(
            "pack:norm-life-mct-oil-250",
            "base:eurhovital-ferrokids",
            "base:eurhovital-kinder-multivitamin",
            "base:sanostol-plus-iron",
            "family:alltone-folimax-30",
            "pack:babyeast-zist-takhmir-15",
            "family:artiman-thyme-120",
            "family:vione-bubblegum-60",
            "pack:firooz-oil-aloe-200",
            "pack:saponine-sapo-zinc-200"
        )
        val review365 = setOf(
            "family:asmavit-vitabiotics",
            "family:supramil-3-400",
            "family:mebendazole-nikan-100",
            "family:adra-baby-gel-250",
            "family:misswake-labubu-50",
            "pack:misswake-labubu-mouthwash-blue"
        )
        val review359 = setOf(
            "family:trulac-wheat-milk",
            "family:phenolglycerin-kimiagar-10",
            "family:restanex-sina-nasal-20",
            "family:rinosaltin-sina",
            "family:soloride-kharazmi",
            "pack:pediamond-three-amino"
        )
        val secondary359 = setOf(
            "base:aptamil-1",
            "base:aptamil-2",
            "base:aptamil-3",
            "base:bebelac-1",
            "base:bebelac-2",
            "base:bebelac-3",
            "base:guigoz-1",
            "base:nan-optipro-1",
            "base:nan-optipro-3",
            "family:biomil-plus-2-400",
            "family:biomil-plus-3-400",
            "family:guigoz-2-400",
            "family:guigoz-3-400",
            "family:truvital-1-400",
            "pack:hihealth-orix-ors-orange-12",
            "family:biomil-lf-400",
            "family:aptakid-pronutra-3plus-400",
            "family:bebjunior-400",
            "family:cerelac-multigrain-fruit",
            "family:cerelac-rice-milk",
            "family:cerelac-wheat-apple-milk",
            "family:cerelac-wheat-banana-milk",
            "family:cerelac-wheat-date-pieces",
            "family:cerelac-wheat-honey-milk",
            "family:cerelac-wheat-milk",
            "family:majan-almond-135",
            "family:majan-wheat-135",
            "family:truvital-3-400",
            "family:acetaminophen-hakim",
            "family:mupirocin-najo-oint-15",
            "family:pimoderm-tehranchemie-cream-15",
            "family:tacril-tehranchemie-003-30",
            "family:tacril-tehranchemie-01-30",
            "family:matilda-atopic-cleanser",
            "family:matilda-gentle-shampoo",
            "pack:laminin-baby-cleanser-200",
            "pack:artiman-sega-nose-syrup-200",
            "pack:avival-pepazym-15",
            "family:bronchotidi-toliddaru",
            "family:ivoramy-kids-ahura",
            "family:seagull-babyfirst-nappy-lotion-125",
            "family:irox-kids-dental-strawberry",
            "pack:misswake-kids-snowman-50",
            "base:firooz-baby-lotion",
            "base:firooz-nappy-cream-calendula",
            "base:irox-baby-body-lotion",
            "base:seagull-kids-sunscreen-spf30",
            "family:matilda-atopic-200",
            "family:matilda-cradle-cap-50",
            "family:seagull-babyfirst-moisture-100",
            "family:seagull-babyfirst-urea-6-100",
            "pack:facedoux-keratosome-urea-10-75",
            "pack:facedoux-keratosome-urea-5-75",
            "pack:facedoux-pigmasome-face-wash-200",
            "pack:firooz-baby-powder-120",
            "pack:firooz-baby-powder-200",
            "pack:firooz-oil-lavender-200",
            "pack:firooz-oil-vitamin-e-200",
            "pack:hydroderm-cradle-cap-30",
            "pack:nini-love-kids-body-lotion-200",
            "pack:wee-care-honey-argan-200",
            "family:babyskin-kids-sun-35-50",
            "family:elvina-kids-sun-spray-150",
            "family:hydroderm-baby-sun-spray-100",
            "family:matilda-kids-roll-spf50plus",
            "base:amivital-melatonin-25",
            "base:arsham-baby-sleep",
            "base:hegmatan-ad-drops",
            "base:hihealth-zinc-sulfate-drops",
            "base:kharazmi-calcicare",
            "base:vivakids-multivitamin-liquid",
            "family:apovital-calcium-saft-150",
            "family:shayegan-quatrekids-zinc-30",
            "family:vitabiotics-ultra-omega-d-250",
            "family:vitane-kids-plus-drops-30",
            "family:vitane-vitaglobin-drops-30",
            "family:zist-wellgut-d3-15",
            "family:zist-wellgut-one-15",
            "pack:alhavi-trid3-120-white-cap",
            "pack:apovital-new-calciumsoft-200",
            "pack:baby-and-dad-royal-sleep-30",
            "pack:biocol-kids-ctr-orange-150",
            "pack:healthimin-zinc-gluconate-120",
            "pack:intrapharm-folico-15",
            "pack:shayegan-quatrekids-multivitamins-30",
            "pack:vana-bd-vitamin-e-30",
            "pack:vitabiotics-ultra-vitamin-d-30",
            "family:dentikid-barij"
        )
        val batch353 = rawByKey.filterValues { it.has("storageReview353") }
        val review353 = batch353.filterValues { it.getJSONObject("storageReview353").getString("scope") == "package_storage_only" }.keys
        val batch336 = rawByKey.filterValues { it.has("storageReview336") }
        val review336 = batch336.filterValues { it.getJSONObject("storageReview336").getString("scope") == "package_storage_only" }.keys
        val batch175 = rawByKey.filterValues { it.has("storageReview175") }
        val review175 = batch175.filterValues { it.getJSONObject("storageReview175").getString("scope") == "package_storage_only" }.keys
        val batch155 = rawByKey.filterValues { it.has("storageReview155") }
        val batch147 = rawByKey.filterValues { it.has("storageReview147") }
        val exact147 = setOf("pack:arvand-premilatic-20-tablets-60", "pack:gmp-prodigest-30", "pack:gmp-proflor-pouya-10")
        val openedPowder = mapOf("family:similac-total-comfort-1-400" to "۳ هفته", "family:similac-total-comfort-2-400" to "۳ هفته", "family:similac-neosure-400" to "۳ هفته", "family:pediasure-fsmp-400" to "۳ هفته", "base:guigoz-1" to "۳ هفته", "base:nan-optipro-3" to "۳ هفته", "base:bebelac-3" to "۴ هفته", "base:supramil-1" to "۳۰ روز", "family:biomil-ar-400" to "۳۰ روز", "family:aptamil-pdf-400" to "۴ هفته")
        val verifiedStorageAdditions = setOf("family:ketotifen-kharazmi-60", "family:acetaminophen-emad", "family:minophen-minoo", "family:acetaminophen-soha", "family:salbutamol-jaber-mdi-200", "pack:flutizox-jaber-mdi-125-120") + openedPowder.keys + setOf("family:nystat-jaber") + exact147 + setOf("pack:dana-omega3-plus-acde-60") + review175 + review336 + review353 + review359 + review365 + review375 + review389 + review393 + review406 + review421 + newStorage48 + newStorage32 + newStorage9 + newStorage15 + newStorage21 + approved38 + batchFourStorage + batchThreeStorage + batchTwoStorage + powderStorage + batchStorage + supplementKeys + approvedCosarStorage + approvedSprayStorage + syrupKeys
        val storageHolds = setOf(
            "base:vitabiotics-osteocare", "family:vitabiotics-feroglobin-plus-liquid-200",
            "family:arta-baby-synbiotic-30"
        )
        val ownerConfirmedFort = "family:bsk-kid3-fort-15"
        val confirmedIronCarton = "base:sanostol-plus-iron"
        fun hasArchiveConflict(p: JSONObject) =
            !p.isNull("identityConflictFa") && p.optString("identityConflictFa").isNotBlank()

        val upr = JSONObject(readText("src/data/clinical-rules/unified-product-review.json")).getJSONArray("items")
        val uprKeys = (0 until upr.length()).map { upr.getJSONObject(it).getString("key") }.toSet()
        val pkgRefs = JSONObject(readText("src/data/catalog-review/owner-intake-package-references.json")).getJSONArray("items")
        val intakeByKey = (0 until pkgRefs.length()).map { pkgRefs.getJSONObject(it) }.associateBy { it.getString("key") }
        // The Web-only Irox label is package identification, not part of this frozen clinical-profile batch.
        val manufacturerTextOnlyKey = "pack:irox-milk-tooth-gel-vanilla-80g-0508003"
        val manufacturerTextOnly = intakeByKey.getValue(manufacturerTextOnlyKey)
        assertEquals("manufacturer", manufacturerTextOnly.getString("evidenceType"))
        assertEquals("oral_care", manufacturerTextOnly.getString("group"))
        assertEquals("۸۰ گرم", manufacturerTextOnly.getString("pack"))
        assertTrue(manufacturerTextOnly.getString("sourceUrl").startsWith("https://iranavandfar.com/"))
        assertTrue(manufacturerTextOnly.has("photo") && manufacturerTextOnly.isNull("photo"))
        assertFalse(profiles.containsKey(manufacturerTextOnlyKey))
        val pkgKeys = intakeByKey.keys - manufacturerTextOnlyKey
        val marketIds = JSONObject(readText("src/data/catalog-review/20261221-pediatric-market-identities.json")).getJSONArray("items")
        val marketKeys = (0 until marketIds.length()).map { marketIds.getJSONObject(it).getString("key") }.toSet()
        val allExpectedKeys = uprKeys + pkgKeys + marketKeys

        val excludedArr = JSONObject(readText("src/data/clinical-rules/owner-catalog-scope-v71.json")).getJSONArray("excludedKeys")
        val excludedKeys = (0 until excludedArr.length()).map { excludedArr.getString(it) }.toSet()
        val audit = JSONObject(readText("docs/review/catalog-reference-profiles-audit-20261224.json"))
        val counts = audit.getJSONObject("counts")
        val enrichment = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224.json"))
        assertEquals(
            JSONArray(listOf("brochure", "darukade", "darooyab", "manufacturer", "mosbatesabz")).toString(),
            enrichment.getJSONArray("sourcePriorityOrder").toString()
        )
        assertEquals(134, enrichment.getInt("totalEnrichedKeys"))
        val enrichmentB2 = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224-b.json"))
        assertEquals(21, enrichmentB2.getInt("explicitRecordsApplied"))
        assertEquals(56, enrichmentB2.getInt("classStorageRecordsApplied"))
        val enrichmentB3 = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224-c.json"))
        assertEquals(559, enrichmentB3.getInt("filledExactStorageCount"))
        assertEquals(3, enrichmentB3.getInt("packSizeConflictsReReviewedCount"))
        val enrichmentB4 = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224-d.json"))
        assertEquals(93, enrichmentB4.getInt("filledDosageFormCount"))
        assertEquals(65, enrichmentB4.getInt("syncedGenericOrActiveFromCompositionCount"))
        assertEquals(20, enrichmentB4.getInt("upgradedToHighCount"))
        val enrichmentB5 = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224-e.json"))
        assertEquals(15, enrichmentB5.getInt("filledReportedPackCount"))
        assertEquals(13, enrichmentB5.getInt("filledReportedStrengthCount"))
        assertEquals(1, enrichmentB5.getInt("filledManufacturerCount"))
        assertEquals(6, enrichmentB5.getInt("conflictHoldsReReviewedCount"))
        assertEquals(6, enrichmentB5.getInt("upgradedToHighCount"))
        val enrichmentB6 = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224-f.json"))
        val b6Summary = enrichmentB6.getJSONObject("summary")
        assertEquals(711, b6Summary.getInt("activeProfilesBranchEnriched"))
        assertEquals(254, b6Summary.getInt("activeSupplementsWithNutrientFacts"))
        assertEquals(139, b6Summary.getInt("supplementsWithVerifiedNumericFacts"))
        assertEquals(115, b6Summary.getInt("supplementsNeedingLabelCheck"))
        assertEquals(644, b6Summary.getInt("totalNutrientFactRows"))
        assertEquals(386, b6Summary.getInt("verifiedReferenceRows"))
        assertEquals(258, b6Summary.getInt("needsLabelCheckRows"))
        val enrichmentB7 = JSONObject(readText("docs/review/catalog-brochure-enrichment-20261224-g.json"))
        val b7Summary = enrichmentB7.getJSONObject("summary")
        assertEquals(711, b7Summary.getInt("activeProfilesUpdated"))
        assertEquals(2, b7Summary.getInt("persianPrimaryCount"))
        assertEquals(7, b7Summary.getInt("nonPersianReferenceCount"))
        assertEquals(702, b7Summary.getInt("needsScriptCheckCount"))
        assertEquals(644, b7Summary.getInt("nutrientFactRowsDisplayFormatted"))
        val reviewQueue = JSONObject(readText("docs/review/pharmacist-review-queue-20261224.json"))
        val queueSummary = reviewQueue.getJSONObject("summaryCounts")
        assertEquals(22, queueSummary.getInt("activeConflictsCount"))
        assertEquals(390, queueSummary.getInt("missingNumericStrengthActiveCount"))
        assertEquals(11, queueSummary.getInt("missingReportedPackActiveCount"))
        assertEquals(233, queueSummary.getInt("needsFactoryVsHolderDistinctionActiveCount"))
        assertEquals(254, queueSummary.getInt("activeSupplementsTotal"))
        assertEquals(139, queueSummary.getInt("supplementsWithVerifiedNumericFacts"))
        assertEquals(115, queueSummary.getInt("supplementsNeedingLabelCheckCount"))
        assertEquals(2, queueSummary.getInt("persianPrimaryPackCount"))
        assertEquals(7, queueSummary.getInt("nonPersianReferencePackCount"))
        assertEquals(702, queueSummary.getInt("needsScriptCheckPackCount"))
        assertEquals(650, counts.getInt("brochureEnriched20261224"))
        assertEquals(144, counts.getInt("withExactStorage"))
        assertEquals(146, counts.getInt("highCompleteness"))
        assertEquals(561, counts.getInt("mediumCompleteness"))
        assertEquals(559, counts.getInt("mediumCompletenessNonConflict"))
        assertEquals(4, counts.getInt("basicReference"))
        assertEquals(559, counts.getInt("activeMissingExactStorageNonConflict"))
        assertEquals(701, counts.getInt("activeWithDosageForm"))
        assertEquals(0, counts.getInt("activeMissingDosageFormNonConflict"))
        assertEquals(707, counts.getInt("activeWithGenericOrActive"))
        assertEquals(700, counts.getInt("activeWithReportedPack"))
        assertEquals(321, counts.getInt("activeWithReportedStrength"))
        assertEquals(22, counts.getInt("activeIdentityConflicts"))
        assertEquals(3, counts.getInt("packSizeConflictsReviewed20261224"))
        assertEquals(9, counts.getInt("conflictHoldsReReviewedTotal20261224"))
        assertEquals(707, counts.getInt("activeWithActiveOrComposition"))
        assertEquals(711, counts.getInt("activeProfilesWithExtendedBranches"))
        assertEquals(254, counts.getInt("activeSupplementsWithNutrientFacts"))
        assertEquals(139, counts.getInt("supplementsWithVerifiedNumericFacts"))
        assertEquals(115, counts.getInt("supplementsNeedingLabelCheck"))
        assertEquals(2, counts.getInt("persianPrimaryPackCount"))
        assertEquals(7, counts.getInt("nonPersianReferencePackCount"))
        assertEquals(702, counts.getInt("needsScriptCheckPackCount"))

        assertEquals(548, uprKeys.size)
        assertEquals(165, pkgKeys.size)
        assertEquals(19, marketKeys.size)
        assertEquals(732, allExpectedKeys.size)
        assertEquals(732, profiles.size)
        assertEquals(allExpectedKeys, profiles.keys)

        assertEquals(711, profiles.values.count { it.catalogScope == "active" })
        assertEquals(21, profiles.values.count { it.catalogScope == "excluded" })
        assertEquals(excludedKeys, profiles.values.filter { it.catalogScope == "excluded" }.map { it.key }.toSet())
        assertTrue(profiles.values.filter { it.catalogScope == "active" }.none { it.key in excludedKeys })

        assertEquals(548, profiles.values.count { it.registryOrigin == "upr" })
        assertEquals(165, profiles.values.count { it.registryOrigin == "package_ref" })
        assertEquals(19, profiles.values.count { it.registryOrigin == "market_id" })
        assertEquals(60, profiles.values.count { it.hasBatch20261223 })
        assertEquals(58, profiles.values.count { it.hasLabelFacts })

        // Match 2026-12-24 audit counts
        assertEquals(counts.getInt("totalProfiles"), profiles.size)
        assertEquals(counts.getInt("activeProfiles"), profiles.values.count { it.catalogScope == "active" })
        assertEquals(counts.getInt("excludedProfiles"), profiles.values.count { it.catalogScope == "excluded" })
        assertEquals(counts.getInt("uprProfiles"), profiles.values.count { it.registryOrigin == "upr" })
        assertEquals(counts.getInt("packageRefProfiles"), profiles.values.count { it.registryOrigin == "package_ref" })
        assertEquals(counts.getInt("marketIdProfiles"), profiles.values.count { it.registryOrigin == "market_id" })
        assertEquals(counts.getInt("withBatch20261223"), profiles.values.count { it.hasBatch20261223 })
        assertEquals(counts.getInt("withLabelFacts"), profiles.values.count { it.hasLabelFacts })
        val archivedExactStorage = rawByKey.filterValues { it.optBoolean("storageExact", false) }.keys
        val storageReconciliation = JSONObject(readText("docs/review/catalog-storage-reconciliation-20261226.json"))
        val reconciliationRows = storageReconciliation.getJSONArray("records")
        val reviewedKeys = (0 until reconciliationRows.length()).map { index ->
            val row = reconciliationRows.getJSONObject(index)
            assertFalse(row.getBoolean("releaseApproved"))
            row.getString("key")
        }.toSet()
        assertEquals(75, reviewedKeys.size)
        assertEquals(counts.getInt("withExactStorage") - reviewedKeys.size + verifiedStorageAdditions.size, archivedExactStorage.size)
        assertEquals(archivedExactStorage.size, root.getJSONObject("counts").getInt("withExactStorage"))
        val contradictoryStorage = rawByKey.filterValues { row ->
            row.optBoolean("storageExact", false) && row.optJSONArray("missingFields")?.let { fields ->
                (0 until fields.length()).any { fields.optString(it) == "storageExact" }
            } == true
        }.keys
        assertEquals(0, contradictoryStorage.size)
        assertEquals(archivedExactStorage - storageHolds, profiles.values.filter { it.storageExact }.map { it.key }.toSet())
        val reconciled = rawByKey.filterValues { it.optString("storageReconciliation20261226") == "exact_package_source_required" }.keys
        assertEquals(reviewedKeys, reconciled)
        for (key in reconciled - verifiedStorageAdditions - "family:ketof-behestan" - "pack:prodentine-kids-icecream-70" - secondary359 - "base:alhavi-adokid" - "family:ibukim-hakim" - "family:clavonate-arad") {
            val profile = requireNotNull(profiles[key])
            assertFalse(profile.storageExact)
            assertTrue(profile.storageFa.contains("بروشور همین بسته تأیید نشده"))
            assertEquals(profile.storageFa, profile.afterOpeningNoteFa)
            assertTrue("storageExact" in profile.missingFields)
        }
        // The archived audit predates the NAN HA 1 notice. Check the live catalog and identities.
        val recallKeys = profiles.filterValues { it.recallNoticeFa != null }.keys
        assertEquals(setOf("base:arsham-baby-sleep", "base:nan-ha-1", "family:alfamino-400-recall-review"), recallKeys)
        assertEquals(root.getJSONObject("counts").getInt("withRecallNotice"), recallKeys.size)
        val notices = JSONObject(readText("src/data/clinical-rules/recall-review.json")).getJSONArray("notices")
        val registeredKeys = (0 until notices.length()).map { notices.getJSONObject(it).getString("productKey") }
        assertEquals(recallKeys, registeredKeys.toSet())
        assertEquals(recallKeys.size, registeredKeys.size)
        val formulaLotCounts = mapOf("base:nan-ha-1" to 2, "family:alfamino-400-recall-review" to 8)
        for ((key, expectedSize) in formulaLotCounts) {
            val lots = notices.getJSONObject(registeredKeys.indexOf(key)).getJSONArray("confirmedInMultipleReports")
            val codes = (0 until lots.length()).map { lots.getString(it) }
            assertEquals(expectedSize, codes.size)
            assertEquals(expectedSize, codes.toSet().size)
            val notice = requireNotNull(profiles.getValue(key).recallNoticeFa)
            val displayedCodes = Regex("[0-9]{8}[YA][0-9]").findAll(notice).map { it.value }.toList()
            assertEquals(key, codes.sorted(), displayedCodes.sorted())
        }
        assertEquals(counts.getInt("withG6pdRisk"), profiles.values.count { it.g6pdRiskFa != null })
        val archivedConflicts = rawByKey.filterValues(::hasArchiveConflict).keys
        assertEquals(counts.getInt("withIdentityConflict"), archivedConflicts.size)
        assertEquals(archivedConflicts - ownerConfirmedFort, profiles.values.filter { it.identityConflictFa != null }.map { it.key }.toSet())
        assertEquals(
            counts.getInt("withManufacturerOrHolder"),
            profiles.values.count { it.catalogScope == "active" && (it.manufacturerFa != null || it.authorizationHolderFa != null) }
        )
        assertEquals(700, counts.getInt("withManufacturerOrHolder"))
        assertEquals(11, counts.getInt("missingBothMakerAndHolderActive"))

        // Verify 2026-12-24 verified brochure/Darukade/Darooyab/manufacturer/Mosbatesabz additions & honest nulls
        assertEquals("داروسازی الحاوی", profiles["family:adwikid-alhavi"]?.manufacturerFa)
        assertEquals("داروسازی کیمیا کالای رازی", profiles["family:chymublock-kimazi-10"]?.manufacturerFa)
        assertEquals(true, profiles["family:chymublock-kimazi-10"]?.storageExact)
        assertEquals("زیست تخمیر", profiles["base:zisttakhmir-pedilact"]?.manufacturerFa)
        assertEquals(true, profiles["base:zisttakhmir-pedilact"]?.storageExact)
        assertEquals("داروسازی الحاوی", profiles["base:alhavi-vitokid"]?.manufacturerFa)
        assertEquals("داروسازی الحاوی", profiles["base:alhavi-adokid"]?.manufacturerFa)
        assertEquals("داروسازی بهداشت کار", profiles["base:biomil-soy"]?.manufacturerFa)
        assertEquals("داروسازی جابربن حیان", profiles["pack:flutizox-jaber-mdi-125-120"]?.manufacturerFa)
        assertTrue(profiles.getValue("family:minophen-minoo").storageExact)
        assertEquals("زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری کنید و از یخ‌زدگی محافظت کنید. بعد از هر مصرف در شیشه را محکم ببندید.", profiles.getValue("family:minophen-minoo").storageFa)
        assertTrue(profiles.getValue("family:acetaminophen-soha").storageExact)
        assertEquals("زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری کنید و از یخ‌زدگی محافظت کنید. قبل از مصرف خوب تکان دهید.", profiles.getValue("family:acetaminophen-soha").storageFa)
        assertTrue(profiles.getValue("family:acetaminophen-emad").storageExact)
        assertEquals("زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت کنید. پیش از هر مصرف شیشه را خوب تکان دهید و بعد از مصرف در آن را محکم ببندید.", profiles.getValue("family:acetaminophen-emad").storageFa)
        assertTrue(profiles.getValue("family:ketotifen-kharazmi-60").storageExact)
        assertEquals("زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت کنید.", profiles.getValue("family:ketotifen-kharazmi-60").storageFa)
        val flutizox125 = profiles.getValue("pack:flutizox-jaber-mdi-125-120")
        assertTrue(flutizox125.storageExact)
        assertEquals("زیر ۳۰ درجه، دور از رطوبت زیاد، سرما، یخ‌زدگی و دسترس کودکان. به مخزن تحت فشار ضربه نزنید و حتی پس از خالی شدن آن را در آتش نیندازید.", flutizox125.storageFa)
        assertEquals("داروسازی سینادارو", profiles["pack:salmex-sina-mdi-25-200"]?.manufacturerFa)
        assertEquals(true, profiles["pack:salmex-sina-mdi-25-200"]?.storageExact)
        assertEquals("وانا دارو گستر", profiles["pack:baby-and-dad-royal-sleep-30"]?.manufacturerFa)
        assertEquals(false, profiles["pack:baby-and-dad-royal-sleep-30"]?.storageExact)
        assertEquals(true, profiles["family:coamoxiclav-jaber"]?.storageExact)
        assertNull(profiles["family:lactulose-shahrdaru"]?.manufacturerFa)
        assertNull(profiles["family:lactulose-shahrdaru"]?.authorizationHolderFa)

        // Verify zero unsafe URLs and all core Darooyab/Darukade sections populated
        profiles.values.forEach { p ->
            assertTrue("classNameFa blank for ${p.key}", p.classNameFa.isNotBlank())
            assertTrue("indicationSummaryFa blank for ${p.key}", p.indicationSummaryFa.isNotBlank())
            assertTrue("administrationFa blank for ${p.key}", p.administrationFa.isNotBlank())
            assertTrue("doseReferenceFa blank for ${p.key}", p.doseReferenceFa.isNotBlank())
            assertTrue("interactionsFa blank for ${p.key}", p.interactionsFa.isNotBlank())
            assertTrue("warningsFa blank for ${p.key}", p.warningsFa.isNotBlank())
            assertTrue("storageFa blank for ${p.key}", p.storageFa.isNotBlank())
            assertTrue("irc must be in missingFields for ${p.key}", "irc" in p.missingFields)
            assertTrue("completenessScore out of range for ${p.key}", p.completenessScore in 0..100)
            p.sources.forEach { url ->
                assertTrue("URL must be https for ${p.key}: $url", url.startsWith("https://"))
                assertFalse("vertexaisearch forbidden for ${p.key}", url.contains("vertexaisearch"))
            }
        }

        // Verify 2026-12-22 verified brand/owner distinctions & conflict preservation
        val hydro = requireNotNull(profiles["family:hydroderm-kids-spf30"])
        assertEquals("داروسازی پارس حیان", hydro.manufacturerFa)
        assertTrue(hydro.reportedPackFa?.contains("50 mL") == true)

        val proderma = requireNotNull(profiles["family:proderma-cicavest"])
        assertEquals("آراشیمی پارس", proderma.manufacturerFa)
        assertEquals("100 میلی‌لیتر", proderma.reportedPackFa)
        assertEquals("فرنی آمادهٔ مصرف", profiles["family:majan-rice-135"]?.dosageFormFa)
        assertEquals("فرنی آمادهٔ مصرف", profiles["family:majan-wheat-honey-135"]?.dosageFormFa)

        val babyFirst = requireNotNull(profiles["family:seagull-babyfirst-nappy"])
        assertEquals("لابراتوار دکتر اخوی", babyFirst.manufacturerFa)
        assertTrue(babyFirst.reportedPackFa?.contains("75 mL") == true)

        val aptamil = requireNotNull(profiles["base:aptamil-1"])
        assertNull(aptamil.manufacturerFa)
        assertTrue(aptamil.authorizationHolderFa?.contains("Nutricia") == true)

        assertEquals("500 mL", profiles["family:babyline-hair-body-shampoo"]?.reportedPackFa)
        assertEquals("400 g", profiles["family:cerelac-almond-puree"]?.reportedPackFa)
        assertEquals("400 g", profiles["family:cerelac-wheat-milk"]?.reportedPackFa)
        assertEquals("۵ ساشهٔ ۵۰ گرمی", profiles["family:tru-vital-rice-milk"]?.reportedPackFa)
        for (key in listOf("family:ketozifen-behvazan-5", "family:ketson-toliddaru-5")) {
            val eye = profiles.getValue(key)
            assertFalse(eye.storageExact)
            assertTrue(atlasAfterOpeningDisplayNoteFa(eye.afterOpeningNoteFa).orEmpty().contains("۲۸ روز (۴ هفته)"))
        }
        for (key in listOf("family:lactulose-exir", "family:lactulose-shahrdaru", "family:budecort-koushan-neb-05")) {
            val note = atlasAfterOpeningDisplayNoteFa(profiles.getValue(key).afterOpeningNoteFa).orEmpty()
            assertTrue(note.contains(if (key.contains("budecort")) "پاکت فویلی" else "فقط دمای نگهداری"))
            assertFalse(note.any { it.isDigit() })
        }
        val salbutrex = profiles.getValue("family:salbutamol-jaber-mdi-200")
        assertTrue(salbutrex.storageExact)
        assertTrue(salbutrex.storageFa.contains("زیر ۳۰ درجه"))
        assertEquals("۲۰۰ گرم", profiles["pack:irox-baby-shampoo"]?.reportedPackFa)
        val conflict = requireNotNull(profiles["base:irox-sweet-sleep-shampoo"])
        assertNull(conflict.manufacturerFa)
        assertNull(conflict.authorizationHolderFa)
        assertNull(conflict.reportedPackFa)
        assertNotNull(conflict.identityConflictFa)
        assertTrue(conflict.identityConflictFa.orEmpty().contains("سر و بدن"))
        for (weight in listOf("15", "30")) {
            val tube = profiles.getValue("family:pimoderm-tehranchemie-cream-$weight")
            assertEquals("$weight گرم", tube.reportedPackFa)
            assertFalse(tube.storageExact)
            assertTrue(atlasAfterOpeningDisplayNoteFa(tube.afterOpeningNoteFa).orEmpty().contains("بازکردن تیوب ۲۱ روز"))
        }

        // Verify Batch 3 Similac pack-size conflict re-reviews retain active conflict holds
        val neoSure = requireNotNull(profiles["family:similac-neosure-400"])
        assertNotNull(neoSure.identityConflictFa)
        assertTrue(neoSure.identityConflictFa!!.contains("۳۷۰"))
        assertTrue(neoSure.identityConflictFa!!.contains("۴۰۰"))
        val tc1 = requireNotNull(profiles["family:similac-total-comfort-1-400"])
        assertNotNull(tc1.identityConflictFa)
        assertTrue(tc1.identityConflictFa!!.contains("۳۶۰"))
        val tc2 = requireNotNull(profiles["family:similac-total-comfort-2-400"])
        assertNotNull(tc2.identityConflictFa)
        assertTrue(tc2.identityConflictFa!!.contains("۳۶۰"))

        // Verify zero active non-conflict items lack exact storage rules or dosageFormFa and 22 conflicts remain active
        assertEquals(
            counts.getInt("activeMissingExactStorageNonConflict") + reviewedKeys.size - verifiedStorageAdditions.count { !hasArchiveConflict(rawByKey.getValue(it)) },
            rawByKey.values.count { it.optString("catalogScope", "active") == "active" && !it.optBoolean("storageExact", false) && !hasArchiveConflict(it) }
        )
        assertEquals(
            0,
            profiles.values.count { it.catalogScope == "active" && it.dosageFormFa.isNullOrBlank() && it.identityConflictFa == null }
        )
        assertEquals(
            "بیسکوئیت کودک",
            profiles["family:cerelac-nutribiscuit"]?.dosageFormFa
        )
        // Verify Batch 5 final pack, maker, strength, and conflict re-review notes
        assertEquals("200 میلی‌لیتر", profiles["family:matilda-atopic-cleanser"]?.reportedPackFa)
        assertEquals("50 میلی‌لیتر", profiles["family:matilda-kids-roll-spf50plus"]?.reportedPackFa)
        assertEquals("70 گرم", profiles["pack:frice-kids-gel"]?.reportedPackFa)
        assertEquals("لابراتوار دکتر اخوی", profiles["pack:frice-kids-gel"]?.manufacturerFa)
        assertEquals("400 گرم", profiles["family:nan-expertpro-lf"]?.reportedPackFa)
        assertEquals("400 گرم", profiles["family:nan-comfort"]?.reportedPackFa)
        assertEquals("400 گرم", profiles["family:cerelac-wheat-date-pieces"]?.reportedPackFa)
        assertTrue(profiles["pack:children-advalgin-abidi-120"]?.reportedStrengthFa?.contains("100 میلی‌گرم") == true)
        assertTrue(profiles["pack:hydroxyzine-alborz-120"]?.reportedStrengthFa?.contains("10 میلی‌گرم") == true)
        assertTrue(profiles["pack:kidizol-ddp-90"]?.reportedStrengthFa?.contains("2 میلی‌گرم") == true)
        assertTrue(profiles["pack:colda-maris-plus-20"]?.reportedStrengthFa?.contains("0.4 میلی‌گرم") == true)
        assertTrue(profiles["base:eurhovital-kinder-multivitamin"]?.identityConflictFa?.contains("حکیمان طب کار") == true)
        assertTrue(profiles["base:vitabiotics-osteocare"]?.identityConflictFa?.contains("مداوا") == true)
        assertTrue(profiles["base:osteo-quinone-syrup"]?.identityConflictFa?.contains("آرین سلامت سینا") == true)
        assertEquals(
            counts.getInt("mediumCompletenessNonConflict"),
            rawByKey.values.count { it.optString("catalogScope", "active") == "active" && it.optString("completenessTier") == "medium" && !hasArchiveConflict(it) }
        )
        assertEquals(
            22,
            rawByKey.values.count { it.optString("catalogScope", "active") == "active" && hasArchiveConflict(it) }
        )
        assertEquals(
            707,
            profiles.values.count {
                it.catalogScope == "active" && !it.genericOrActiveFa.isNullOrBlank()
            }
        )

        // Verify Batch 6 extended branch fields on all 711 active profiles
        val activeProfiles = profiles.values.filter { it.catalogScope == "active" }
        assertEquals(711, activeProfiles.count { !it.excipientNoteFa.isNullOrBlank() })
        assertEquals(711, activeProfiles.count { !it.timingNoteFa.isNullOrBlank() })
        assertEquals(711, activeProfiles.count { !it.redFlagsFa.isNullOrBlank() })
        assertEquals(711, activeProfiles.count { !it.afterOpeningNoteFa.isNullOrBlank() })

        // Verify all 254 active supplement-family profiles carry structured nutrientFacts
        val supGroups = setOf("supplement", "appetite_growth", "colic_support")
        val activeSupplements = activeProfiles.filter { it.group in supGroups }
        assertEquals(254, activeSupplements.size)
        assertTrue(activeSupplements.all { it.nutrientFacts.isNotEmpty() })
        val archiveNutrients = activeSupplements.associate { profile ->
            val rows = rawByKey.getValue(profile.key).getJSONArray("nutrientFacts")
            profile.key to (0 until rows.length()).map { rows.getJSONObject(it) }
        }
        assertEquals(644, archiveNutrients.values.sumOf { it.size })
        assertEquals(386, archiveNutrients.values.sumOf { rows -> rows.count { it.optString("status") == "verified_reference" } })
        assertEquals(258, archiveNutrients.values.sumOf { rows -> rows.count { it.optString("status") != "verified_reference" } })
        for (profile in activeSupplements) {
            val rawRows = archiveNutrients.getValue(profile.key)
            val expectedSize = if (profile.key == ownerConfirmedFort || profile.key == confirmedIronCarton) 1 else rawRows.size
            val expectedVerified = when (profile.key) {
                ownerConfirmedFort -> 1
                confirmedIronCarton -> 1
                "family:eurhovital-calcikid-200" -> rawRows.count { it.optString("status") == "verified_reference" && !it.optString("ingredientFa").startsWith("ویتامین D") }
                else -> rawRows.count { it.optString("status") == "verified_reference" }
            }
            assertEquals("Projected nutrient row count for ${profile.key}", expectedSize, profile.nutrientFacts.size)
            assertEquals("Projected verified nutrient count for ${profile.key}", expectedVerified, profile.nutrientFacts.count { it.isVerifiedReference })
        }

        // Spot-check verified supplement doses & honestly locked ambiguous supplements
        val dayonixAd = requireNotNull(profiles["base:dayonix-kidssi-ad"])
        assertEquals(2, dayonixAd.nutrientFacts.size)
        assertTrue(dayonixAd.nutrientFacts.any { it.ingredientFa == "ویتامین A" && it.amountText == "1500 IU" && it.isVerifiedReference })
        val bioprosyn = requireNotNull(profiles["pack:bioprosyn-liposomal-iron-30"])
        assertTrue(bioprosyn.nutrientFacts.any { it.amountText == "7 mg" && it.servingUnit == "هر 1 mL" && it.isVerifiedReference })
        val immunace = requireNotNull(profiles["pack:vitabiotics-immunace-liquid-200"])
        assertEquals(18, immunace.nutrientFacts.size)
        assertTrue(immunace.nutrientFacts.all { it.isVerifiedReference })
        val kidybiome = requireNotNull(profiles["pack:vivakids-kidybiome-inulin-baby-15"])
        assertTrue(kidybiome.nutrientFacts.any { it.amountText.contains("2.5 × 10^9 CFU") && it.isVerifiedReference })
        val lipokid = requireNotNull(profiles["pack:bioformula-lipokid-15"])
        assertTrue(lipokid.nutrientFacts.all { !it.isVerifiedReference })
        val osticapLiquid = requireNotNull(profiles["pack:vivatune-osticap-liquid-200"])
        assertTrue(osticapLiquid.nutrientFacts.all { !it.isVerifiedReference })
        // Keep numeric rows blocked for every unresolved conflict. The Sanostol carton has
        // one independently confirmed composition fact while other presentations remain gated.
        activeSupplements.filter { it.identityConflictFa != null }.forEach { conflicted ->
            val verified = conflicted.nutrientFacts.filter { it.isVerifiedReference }
            if (conflicted.key == confirmedIronCarton) {
                assertEquals("155 mL", conflicted.reportedPackFa)
                assertEquals(1, verified.size)
                assertEquals("آهن", verified.single().ingredientFa)
                assertEquals("10 mg", verified.single().amountText)
                assertEquals("5 mL", verified.single().servingUnit)
                assertNull(conflicted.reportedStrengthFa)
                assertTrue(conflicted.doseReferenceFa.contains("بدون دوز محاسبه‌پذیر"))
            } else {
                assertTrue("Conflict item ${conflicted.key} has verified row", verified.isEmpty())
            }
        }

        // Verify Batch 7 Persian-first dual-unit display & honest 3-state pack label script priority
        assertFalse("Leftover placeholder token detected", rawProfiles.contains("__PH"))
        assertEquals(2, activeProfiles.count { it.isPersianPrimaryLabel })
        assertEquals(7, activeProfiles.count { it.isNonPersianReferenceLabel })
        assertEquals(702, activeProfiles.count { it.labelScriptPriority == "needs_script_check" })
        assertTrue(activeProfiles.all { !it.labelScriptNoteFa.isNullOrBlank() })

        val guigoz = requireNotNull(profiles["base:guigoz-1"])
        assertTrue(guigoz.isPersianPrimaryLabel)
        assertEquals(0, guigoz.persianLabelSortRank)
        val supramil = requireNotNull(profiles["family:supramil-3-400"])
        assertTrue(supramil.isPersianPrimaryLabel)
        val flixotideTr = requireNotNull(profiles["family:flixotide-armad-mdi-125"])
        assertTrue(flixotideTr.isNonPersianReferenceLabel)
        assertEquals(2, flixotideTr.persianLabelSortRank)
        val iramoxExport = requireNotNull(profiles["family:amoxicillin-kowsar"])
        assertTrue(iramoxExport.isNonPersianReferenceLabel)
        assertEquals(1, dayonixAd.persianLabelSortRank)

        // Persian-first dual units preserved alongside intact raw fields
        val sanostol = requireNotNull(profiles["base:multi-sanostol"])
        assertEquals("۱۵۵ میلی‌لیتر (mL)", sanostol.reportedPackDisplayFa)
        assertEquals("۱۲۰۰ واحد بین‌المللی (IU)", sanostol.nutrientFacts.first().amountDisplayFa)
        assertEquals("هر ۵ میلی‌لیتر (5 mL)", sanostol.nutrientFacts.first().servingUnitDisplayFa)
        assertEquals("۷ میلی‌گرم (mg)", bioprosyn.nutrientFacts.first().amountDisplayFa)
        assertEquals("هر ۱ میلی‌لیتر (1 mL)", bioprosyn.nutrientFacts.first().servingUnitDisplayFa)
        assertEquals("ال‌آرژنین (L-Arginine)", profiles["pack:vita-khosh-arginine-200"]?.genericOrActiveDisplayFa)
        val ironCarton = requireNotNull(profiles[confirmedIronCarton])
        assertNull(ironCarton.reportedStrengthFa)
        assertTrue(ironCarton.reportedStrengthDisplayFa.orEmpty().contains("۱۰ میلی‌گرم در هر ۵ میلی‌لیتر"))
        assertTrue(ironCarton.reportedStrengthDisplayFa.orEmpty().contains("نه دوز مصرف"))
        assertEquals("آهن", ironCarton.nutrientFacts.single().ingredientFa)
        assertEquals("10 mg", ironCarton.nutrientFacts.single().amountText)
        assertEquals("5 mL", ironCarton.nutrientFacts.single().servingUnit)
        assertTrue(ironCarton.doseReferenceFa.contains("بدون دوز محاسبه‌پذیر"))
        assertTrue(ironCarton.storageExact)
        assertTrue(ironCarton.sources.first().contains("Multi-Sanostol-With-Iron-Syrup"))
        val fort = requireNotNull(profiles["family:bsk-kid3-fort-15"])
        assertEquals("12,000 IU/mL", fort.reportedStrengthFa)
        assertEquals("1 mL", fort.nutrientFacts.single().servingUnit)
        assertNull(fort.identityConflictFa)
        assertTrue(fort.warningsFa.contains("نه دوز مصرف"))
        assertFalse(fort.warningsFa.contains("400 IU/drop"))
        assertFalse(fort.warningsFa.contains("1200 IU/mL"))
        assertNotNull(profiles["family:bsk-kid3-15"]?.reportedStrengthFa)
        for (key in storageHolds) {
            val r = requireNotNull(profiles[key])
            assertFalse(r.storageExact)
            assertTrue(r.storageFa.contains("بروشور همین بسته تأیید نشده"))
            assertFalse(r.storageFa.contains("یخچال"))
        }
        assertTrue(requireNotNull(profiles["family:acetaminophen-daroupakhsh-rectal-325"]).storageExact)
        val calciKid = requireNotNull(profiles["family:eurhovital-calcikid-200"])
        assertNull(calciKid.reportedStrengthFa)
        assertTrue(calciKid.nutrientFacts.any { it.ingredientFa == "کلسیم" && it.isVerifiedReference })
        assertTrue(calciKid.nutrientFacts.any { it.ingredientFa == "ویتامین K2" && it.isVerifiedReference })
        val heldD = calciKid.nutrientFacts.single { it.ingredientFa.startsWith("ویتامین D") }
        assertFalse(heldD.isVerifiedReference)
        assertNull(heldD.servingUnit)
        assertTrue(heldD.amountText.contains("تأیید نشده"))
        val baby = requireNotNull(profiles["base:eurhovital-baby-juice"])
        assertTrue(baby.nutrientFacts.any { it.ingredientFa == "ویتامین A" && it.isVerifiedReference })
        assertTrue(baby.compositionItems.none { it.contains("۱۳ ویتامین") })
        assertTrue(baby.compositionItems.any { it.contains("همین جعبه") })

        // Verify raw file safety assertions and Batch 3 rule markers
        var storageQuarantinedCount = 0
        var eyeDrop28dCount = 0
        var orsStorageCount = 0
        var packConflictReviewedCount = 0
        for (i in 0 until rawArr.length()) {
            val obj = rawArr.getJSONObject(i)
            assertFalse(obj.getBoolean("clinicalApproved"))
            assertFalse(obj.getBoolean("labelVerified"))
            assertFalse(obj.getBoolean("photoApproved"))
            assertFalse(obj.getBoolean("doseCalculationEligible"))
            assertTrue(obj.isNull("irc"))
            assertTrue(obj.isNull("gtin"))
            assertEquals("unknown", obj.getString("stock"))
            val storageRule = obj.optString("storageRule20261224c", "")
            if (storageRule.isNotEmpty() && obj.getString("key") !in verifiedStorageAdditions) {
                storageQuarantinedCount++
                assertFalse(obj.getBoolean("storageExact"))
                if (obj.getString("key") == "pack:salbutamol-raha-120") {
                    val partial = profiles.getValue("pack:salbutamol-raha-120")
                    assertFalse(partial.storageExact)
                    assertTrue(partial.storageFa.contains("یخ‌زدگی"))
                    assertTrue(partial.afterOpeningNoteFa.orEmpty().contains("درپوش"))
                    assertFalse((partial.storageFa + partial.afterOpeningNoteFa.orEmpty()).any { it.isDigit() })
                } else if (obj.getString("key") == "base:pediabest-ad-drops") {
                    assertTrue(obj.getString("storageFa").contains("برچسب آرشیوی"))
                    assertTrue(obj.getString("afterOpeningNoteFa").contains("برچسب آرشیوی"))
                } else if (obj.has("storageReview147")) {
                    assertTrue(obj.getJSONObject("storageReview147").getString("scope") in setOf("foreign_label_only","general_guidance_only"))
                } else if (obj.has("storageReview155")) {
                    assertTrue(obj.getJSONObject("storageReview155").getString("scope") in setOf("device_care_only","swedish_foil_only","uk_150ml_only","eu_capsules_only"))
                } else if (obj.has("storageReview175")) {
                    assertTrue(obj.getString("key") in batch175.keys - review175)
                } else if (obj.has("storageReview178")) {
                    assertEquals("general_storage_different_volume_only", obj.getJSONObject("storageReview178").getString("scope"))
                } else if (obj.has("storageReview306")) {
                    assertTrue(obj.getJSONObject("storageReview306").getString("scope") in setOf("manufacturer_form_strength_no_volume", "general_guidance_only"))
                } else if (obj.getString("key") in batch336) {
                    assertTrue(obj.getJSONObject("storageReview336").getString("scope") in setOf("matching_label_only", "general_guidance_only", "prepared_and_opened_only"))
                } else if (obj.getString("key") == "family:acetaminophen-hakim") assertEquals("طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم: زیر ۳۰ درجه، در ظرف دربسته و دور از نور، رطوبت و دسترس کودکان نگهداری کنید. از یخ‌زدگی محافظت کنید و بعد از هر مصرف در بطری را محکم ببندید.", obj.getString("storageFa"))
                else if (obj.getString("key") in secondary359 || obj.getString("key") in batch353) assertTrue(obj.getString("storageFa").startsWith("راهنمای عمومی بر اساس منبع ثانویه")) else assertEquals("شرایط نگهداری این بسته هنوز از برچسب یا بروشور معتبرِ همین محصول تأیید نشده است." + mano306StorageSuffix(obj.getString("key")), obj.getString("storageFa"))
                assertTrue(obj.getJSONArray("missingFields").toString().contains("\"storageExact\""))
                assertNotEquals("high", obj.getString("completenessTier"))
            }
            when (storageRule) {
                "eye_drop_28d" -> {
                    eyeDrop28dCount++
                }
                "ors_packet_and_solution" -> {
                    orsStorageCount++
                }
            }
            if (obj.optBoolean("packConflictReviewed20261224", false)) {
                packConflictReviewedCount++
            }
        }
        assertEquals(counts.getInt("batchCStorageQuarantined") - verifiedStorageAdditions.count { rawByKey.getValue(it).optString("storageRule20261224c").isNotEmpty() }, storageQuarantinedCount)
        assertEquals(252, storageQuarantinedCount)
        for ((key, period) in openedPowder) {
            val formula = profiles.getValue(key)
            assertTrue(formula.storageExact)
            assertFalse("storageExact" in formula.missingFields)
            assertTrue(formula.storageFa.contains("خشک و خنک"))
            val shown = atlasAfterOpeningDisplayNoteFa(formula.afterOpeningNoteFa).orEmpty()
            assertTrue(shown.contains("$period پس از اولین بازکردن"))
            assertTrue(shown.contains("این مهلت برای شیر آماده نیست."))
        }
        val nistatJaber = profiles.getValue("family:nystat-jaber")
        assertTrue(nistatJaber.storageExact)
        assertEquals("12 mL", nistatJaber.reportedPackFa)
        assertTrue(nistatJaber.storageFa.contains("کمتر از ۳۰"))
        assertTrue(nistatJaber.administrationFa.orEmpty().contains("دو مرحله تا خط نشانه"))
        assertTrue(nistatJaber.administrationFa.orEmpty().contains("حجم نهایی است، نه مقدار آب"))
        assertTrue(nistatJaber.afterOpeningNoteFa.orEmpty().contains("۷ روز در یخچال"))
        assertEquals(19, batch147.size)
        assertEquals(exact147, batch147.filterValues { it.getBoolean("storageExact") }.keys)
        assertEquals(7, batch147.values.count { it.getJSONObject("storageReview147").getString("scope") == "foreign_label_only" })
        for ((key, raw) in batch147) {
            val entry = profiles.getValue(key)
            assertEquals(key in exact147, entry.storageExact)
            assertEquals(key !in exact147, "storageExact" in entry.missingFields)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            if (!raw.getJSONObject("storageReview147").isNull("afterOpening")) {
                assertTrue(atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa).orEmpty().startsWith("مرجع خارجی"))
            }
        }
        assertEquals(8, batch155.size)
        assertEquals(setOf("pack:dana-omega3-plus-acde-60"), batch155.filterValues { it.getBoolean("storageExact") }.keys)
        for ((key, raw) in batch155) {
            val entry = profiles.getValue(key)
            val exactPack = key == "pack:dana-omega3-plus-acde-60"
            assertEquals(exactPack, entry.storageExact)
            assertEquals(!exactPack, "storageExact" in entry.missingFields)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            if (key.startsWith("family:pulmicort-cobel-neb-")) {
                assertTrue(atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa).orEmpty().contains("ویال بازشده نیست"))
            }
        }
        assertEquals(20, batch175.size)
        assertEquals(15, review175.size)
        assertFalse("family:clavonate-arad" in review175)
        assertTrue(batch175.getValue("family:phenolglycerin-hannan-10").getJSONObject("storageReview175").isNull("afterOpening"))
        for ((key, raw) in batch175) {
            val entry = profiles.getValue(key)
            assertEquals(key in review175, entry.storageExact)
            assertEquals(key !in review175, "storageExact" in entry.missingFields)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val evidence = raw.getJSONObject("storageReview175")
            if (!evidence.isNull("afterOpening") || !evidence.isNull("afterPreparation")) {
                assertEquals(raw.getString("afterOpeningNoteFa"), atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa))
            }
        }
        val crossVolume = rawByKey.filterValues { it.has("storageReview178") }
        assertEquals(3, crossVolume.size)
        for ((key, raw) in crossVolume) {
            val entry = profiles.getValue(key)
            assertFalse(entry.storageExact)
            assertTrue("storageExact" in entry.missingFields)
            val source = rawByKey.getValue(raw.getJSONObject("storageReview178").getString("referenceKey"))
            assertNotEquals(raw.getString("reportedPackFa"), source.getString("reportedPackFa"))
            assertTrue(entry.storageFa.startsWith("راهنمای عمومی از بستهٔ "))
            assertTrue(entry.storageFa.endsWith(source.getString("storageFa")))
        }
        val general306 = rawByKey.filterValues { it.has("storageReview306") }
        assertEquals(15, general306.size)
        for ((key, raw) in general306.filterKeys { it !in openedPowder }) {
            val entry = profiles.getValue(key)
            assertFalse(entry.storageExact)
            assertTrue("storageExact" in entry.missingFields)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val makerNote = key == "family:ibukim-hakim" || key == "family:metoclopramide-hakim-15"
            assertTrue(entry.storageFa.startsWith(if (makerNote) "طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم" else "راهنمای عمومی بر اساس منبع ثانویه"))
        }
        assertEquals(40, batch336.size)
        assertEquals(30, review336.size)
        assertEquals(setOf("family:olantin-sina-5"), review336.intersect(batch353.keys))
        assertEquals(setOf("family:mupirocin-najo-oint-15","family:irox-kids-dental-strawberry","family:vitane-kids-plus-drops-30"), review336.intersect(secondary359))
        for ((key, raw) in batch336) {
            val entry = profiles.getValue(key)
            assertEquals(key in review336, entry.storageExact)
            assertEquals(key !in review336, "storageExact" in entry.missingFields)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val evidence = raw.getJSONObject("storageReview336")
            if (!evidence.isNull("afterOpening") || !evidence.isNull("afterPreparation")) {
                assertEquals(raw.getString("afterOpeningNoteFa"), atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa))
            }
        }
        assertEquals(36, batch353.size)
        assertEquals(17, review353.size)
        for ((key, raw) in batch353.filterKeys { it !in review336 && it !in openedPowder }) {
            val entry = profiles.getValue(key)
            assertEquals(key in review353, entry.storageExact)
            assertEquals(key !in review353, "storageExact" in entry.missingFields)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            if (key !in review353 && key != "base:pediabest-ad-drops") assertTrue(entry.storageFa.startsWith("راهنمای عمومی بر اساس منبع ثانویه"))
            if (!raw.getJSONObject("storageReview353").isNull("afterOpening")) {
                assertEquals(raw.getString("afterOpeningNoteFa"), atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa))
            }
        }
        assertEquals(review359, rawByKey.filterValues { it.has("review359StorageEvidence") }.keys)
        assertEquals(secondary359, rawByKey.filterValues { it.has("secondaryStorage359") }.keys)
        assertEquals(94, (review359 + secondary359).size)
        for (key in (review359 + secondary359) - review336 - openedPowder.keys) {
            val entry = profiles.getValue(key)
            assertEquals(key in review359, entry.storageExact)
            assertEquals(key in secondary359, "storageExact" in entry.missingFields)
            if (key == "family:acetaminophen-hakim") assertEquals("طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم: زیر ۳۰ درجه، در ظرف دربسته و دور از نور، رطوبت و دسترس کودکان نگهداری کنید. از یخ‌زدگی محافظت کنید و بعد از هر مصرف در بطری را محکم ببندید.", entry.storageFa)
            else assertEquals(key in secondary359, entry.storageFa.startsWith("راهنمای عمومی بر اساس منبع ثانویه"))
            assertEquals(rawByKey.getValue(key).getString("storageFa"), entry.storageFa)
        }
        assertEquals(review365, rawByKey.filterValues { it.has("review365StorageEvidence") }.keys)
        assertEquals(6, review365.size)
        for (key in review365) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
        }
        assertEquals(review375, rawByKey.filterValues { it.has("review375StorageEvidence") }.keys)
        assertEquals(10, review375.size)
        for (key in review375) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
        }
        assertEquals(review389, rawByKey.filterValues { it.has("review389StorageEvidence") }.keys)
        assertEquals(14, review389.size)
        for (key in review389) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
        }
        assertEquals(review393, rawByKey.filterValues { it.has("review393StorageEvidence") }.keys)
        assertEquals(4, review393.size)
        for (key in review393) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
        }
        assertEquals(review406, rawByKey.filterValues { it.has("review406StorageEvidence") }.keys)
        assertEquals(13, review406.size)
        for (key in review406) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
            if (key == "family:meyer-kidicare-200") {
                assertTrue(note.orEmpty().contains("یخچال قرار نگیرد"))
                assertTrue(note.orEmpty().contains("۳ ماه"))
            }
        }
        assertEquals(review421, rawByKey.filterValues { it.has("review421StorageEvidence") }.keys)
        assertEquals(15, review421.size)
        for (key in review421) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
            if (key == "family:eurhovital-omega3-max-200") {
                assertTrue(note.orEmpty().contains("یخچال"))
                assertTrue(note.orEmpty().contains("۳ ماه"))
            }
        }
        assertEquals(newStorage48, rawByKey.filterValues { it.has("scopedStorageEvidence48") }.keys)
        assertEquals(48, newStorage48.size)
        for (key in newStorage48) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
            if (key.startsWith("family:clobiotic-sina-")) {
                assertTrue(entry.storageFa.contains("۲ تا ۸"))
                assertTrue(note.orEmpty().contains("۲۱ روز"))
            }
        }
        assertTrue(requireNotNull(profiles["family:ciplex-sina-5"]).storageExact)
        assertEquals(newStorage32, rawByKey.filterValues { it.has("scopedStorageEvidence32") }.keys)
        assertEquals(32, newStorage32.size)
        for (key in newStorage32) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
            if (key == "base:eurhovital-baby-juice") {
                assertTrue(note.orEmpty().contains("یخچال"))
                assertTrue(note.orEmpty().contains("یک ماه"))
            }
        }
        assertEquals(newStorage9, rawByKey.filterValues { it.has("scopedStorageEvidence9") }.keys)
        assertEquals(9, newStorage9.size)
        for (key in newStorage9) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            val note = atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), note)
            assertEquals(key == "pack:alltone-and-infants-30", note.orEmpty().contains("۳۰ روز"))
        }
        assertEquals(newStorage15, rawByKey.filterValues { it.has("scopedStorageEvidence15") }.keys)
        assertEquals(15, newStorage15.size)
        for (key in newStorage15) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa))
            if (key.startsWith("family:amoxicillin-loghman")) assertTrue(entry.afterOpeningNoteFa.orEmpty().contains("۱۴ روز از زمان تهیه"))
        }
        val openingOnly = setOf("pack:facedoux-keratosome-urea-10-75","pack:facedoux-keratosome-urea-5-75")
        assertEquals(newStorage21 + openingOnly, rawByKey.filterValues { it.has("scopedStorageEvidence23") }.keys)
        assertEquals(21, newStorage21.size)
        for (key in newStorage21 + openingOnly) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertEquals(key in newStorage21, entry.storageExact)
            if (key in openingOnly) assertTrue(entry.afterOpeningNoteFa.orEmpty().contains("۶ ماه"))
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa))
        }
        assertEquals(approved38, rawByKey.filterValues { it.has("scopedStorageEvidence38") }.keys)
        assertEquals(38, approved38.size)
        for (key in approved38) {
            val entry = requireNotNull(profiles[key])
            val raw = rawByKey.getValue(key)
            assertTrue(entry.storageExact)
            assertEquals(raw.getString("storageFa"), entry.storageFa)
            assertEquals(raw.getString("afterOpeningNoteFa"), atlasAfterOpeningDisplayNoteFa(entry.afterOpeningNoteFa))
        }
        assertEquals(batchFourStorage, rawByKey.filterValues { it.has("batchFourStorageEvidence") }.keys)
        assertEquals(8, batchFourStorage.size)
        for (key in batchFourStorage) {
            val entry = requireNotNull(profiles[key])
            assertTrue(entry.storageExact)
            assertFalse(entry.afterOpeningNoteFa.orEmpty().contains("۷ تا ۱۴"))
            when (key) {
                "pack:colda-maris-plus-20" -> assertTrue(entry.storageFa.contains("کمتر از ۲۵"))
                "pack:colda-maris-pro-20" -> assertTrue(entry.storageFa.contains("۵ تا ۳۰"))
                "pack:salmex-sina-mdi-25-200" -> assertTrue(entry.storageFa.contains("قوطی تحت فشار"))
                else -> assertTrue(entry.storageFa.isNotBlank())
            }
        }
        assertEquals(batchThreeStorage, rawByKey.filterValues { it.has("batchThreeStorageEvidence") }.keys)
        assertEquals(12, batchThreeStorage.size)
        for (key in batchThreeStorage) {
            val entry = requireNotNull(profiles[key])
            assertTrue(entry.storageExact)
            val note = entry.afterOpeningNoteFa.orEmpty()
            assertEquals(key == "family:ondansetron-exir", entry.storageFa.contains("در یخچال نگذارید"))
            when (key) {
                "family:zadikid-alhavi" -> assertTrue(note.contains("ظرف یک ماه"))
                "family:zimexir-exir" -> assertTrue(note.contains("۱۰ روز پس از تهیه") && note.contains("یخچال"))
                "pack:bildex-raha-250" -> assertTrue(note.contains("چهار ماه"))
                else -> assertTrue(note.contains("مهلت عددی"))
            }
        }
        assertEquals(batchTwoStorage, rawByKey.filterValues { it.has("batchTwoStorageEvidence") }.keys)
        assertEquals(14, batchTwoStorage.size)
        for (key in batchTwoStorage) {
            val entry = requireNotNull(profiles[key])
            assertTrue(entry.storageExact)
            val note = entry.afterOpeningNoteFa.orEmpty()
            when (key) {
                "family:acetagrophen-drops-100" -> assertTrue(note.contains("نصب قطره‌چکان، یک ماه"))
                "family:afaxim-afachemi" -> assertTrue(note.contains("۱۴ روز در یخچال") && !note.contains("دمای اتاق"))
                "family:coamoxiclav-afachemi-125", "family:coamoxiclav-tehranchemie-125" -> assertTrue(note.contains("۷ روز در یخچال") && entry.storageFa.contains("۲۵"))
                "family:amorax-dana", "family:amorax-dana-125", "family:amoxil-jaber" -> assertTrue(note.contains("۷ روز در دمای اتاق یا ۱۴ روز در یخچال"))
                else -> assertTrue(note.contains("مهلت عددی"))
            }
        }
        assertEquals(powderStorage, rawByKey.filterValues { it.has("powderStorageEvidence") }.keys)
        for (key in powderStorage) {
            val powder = requireNotNull(profiles[key])
            assertTrue(powder.storageExact)
            assertTrue(powder.storageFa.contains("خشک و خنک"))
            assertTrue(powder.afterOpeningNoteFa.orEmpty().contains("سه هفته"))
            assertTrue(powder.afterOpeningNoteFa.orEmpty().contains("برای شیر آماده نیست"))
        }
        assertEquals(batchStorage, rawByKey.filterValues { it.has("packageStorageReview") }.keys)
        for (key in batchStorage) {
            val entry = requireNotNull(profiles[key])
            assertTrue(entry.storageExact)
            val note = entry.afterOpeningNoteFa.orEmpty()
            when (key) {
                "pack:kidizol-ddp-90" -> assertTrue(note.contains("آماده‌سازی") && note.contains("۲ تا ۸") && note.contains("یک ماه"))
                "family:majan-kid-350" -> assertTrue(note.contains("چهار هفته") && note.contains("باقی‌مانده"))
                "pack:bebewink-ad-dha-30" -> assertTrue(note.contains("یک ماه"))
                else -> assertTrue(note.contains("مهلت عددی"))
            }
        }
        assertEquals(supplementKeys, rawByKey.filterValues { it.has("supplementStorageEvidence") }.keys)
        for (key in supplementKeys) {
            val profile = requireNotNull(profiles[key])
            assertTrue(profile.storageExact)
            val note = profile.afterOpeningNoteFa.orEmpty()
            when (key) {
                "base:alhavi-vitokid" -> assertTrue(note.contains("یک ماه"))
                "base:eurhovital-ad-drops" -> assertTrue(note.contains("یخچال") && note.contains("مهلت عددی"))
                "pack:darou-afshan-pedia-ad-plus-k" -> assertTrue(note.contains("۳۰ روز"))
                "pack:vitabiotics-immunace-liquid-200" -> assertTrue(note.contains("سه ماه"))
                "pack:vitane-irovit-lipo-forte-30" -> assertTrue(note.contains("مهلت عددی"))
            }
        }
        assertEquals(syrupKeys, rawByKey.filterValues { it.has("syrupStorageEvidence") }.keys)
        for (key in syrupKeys) {
            val syrup = requireNotNull(profiles[key])
            assertTrue(syrup.storageExact)
            assertTrue(syrup.storageFa.contains("کمتر از ۳۰"))
            assertEquals(key.startsWith("family:stadin-"), syrup.storageFa.contains("یخ‌زدگی"))
            assertTrue(rawByKey.getValue(key).getJSONObject("syrupStorageEvidence").isNull("firstOpeningDays"))
        }
        assertEquals(approvedSprayStorage, rawByKey.filterValues { it.has("nasalStorageEvidence") }.keys)
        for (key in approvedSprayStorage) {
            val spray = requireNotNull(profiles[key])
            assertTrue(spray.storageExact)
            assertTrue(spray.storageFa.contains("کمتر از ۳۰"))
            assertTrue(spray.storageFa.contains("یخ‌زدگی"))
            assertTrue(rawByKey.getValue(key).getJSONObject("nasalStorageEvidence").isNull("firstOpeningDays"))
        }
        assertTrue(requireNotNull(profiles["family:rhinop-drop-065"]).storageExact)
        assertEquals(10, eyeDrop28dCount)
        assertEquals(1, orsStorageCount)
        assertEquals(3, packConflictReviewedCount)
    }

    @Test
    fun approvedCosarStorageIsExactAndScopedToReconstitution() {
        val raw = readText("src/data/clinical-rules/catalog-reference-profiles.json")
        val profiles = parseCatalogReferenceProfiles(raw)
        val rows = JSONObject(raw).getJSONArray("profiles")
        val byKey = (0 until rows.length()).map { rows.getJSONObject(it) }.associateBy { it.getString("key") }
        val clocks = mapOf(
            "pack:iramox-kosar-125" to Pair("۷", 7),
            "pack:iramox-bd-kosar-200" to Pair("۱۴", 14),
            "pack:iramox-bd-kosar-400" to Pair("۱۴", 14),
            "family:clavicillin-kowsar" to Pair("۱۰", 10)
        )
        assertEquals(clocks.keys, byKey.filterValues { it.has("storageApproval20261231") }.keys)
        for ((key, clock) in clocks) {
            val profile = requireNotNull(profiles[key])
            val row = byKey.getValue(key)
            val approval = row.getJSONObject("storageApproval20261231")
            assertEquals("exact_package_storage_only", approval.getString("approvalScope"))
            assertEquals(clock.second, approval.getInt("discardDaysAfterReconstitution"))
            assertTrue(approval.isNull("firstOpeningDays"))
            assertEquals(row.getString("reportedStrengthFa"), approval.getString("reportedStrengthFa"))
            assertEquals(row.getString("reportedPackFa"), approval.getString("reportedPackFa"))
            for (field in listOf("clinicalApproved", "doseCalculationEligible", "labelVerified", "photoApproved")) {
                assertFalse(row.getBoolean(field))
            }
            assertTrue(profile.storageExact)
            assertFalse("storageExact" in profile.missingFields)
            assertTrue(profile.storageFa.contains("زیر ۳۰ درجه"))
            assertTrue(profile.storageFa.contains("در یخچال؛ از یخ‌زدگی"))
            assertTrue(profile.storageFa.contains(clock.first + " روز از آماده‌سازی"))
            val note = atlasAfterOpeningDisplayNoteFa(profile.afterOpeningNoteFa)
            assertTrue(note?.contains("نه از نخستین بازکردن") == true)
            assertTrue(note?.contains("مدت درمان مطابق نسخهٔ پزشک") == true)
            assertFalse(note?.contains("معمولاً ۷ تا ۱۴ روز") == true)
            assertTrue(profile.sources.any { it.startsWith("https://cosarpharm.com/") })
        }
        val iramox = requireNotNull(profiles["family:amoxicillin-kowsar"])
        assertTrue(iramox.storageExact)
        assertTrue(iramox.isNonPersianReferenceLabel)
        assertTrue(iramox.afterOpeningNoteFa.orEmpty().contains("پس از تهیه: در یخچال"))
        assertTrue(iramox.afterOpeningNoteFa.orEmpty().contains("۷ روز"))
        assertTrue(requireNotNull(profiles["family:coamoxiclav-jaber"]).storageExact)
    }

    @Test
    fun onlyKnownBatchFAfterOpeningDefaultsAreNeutralizedInDisplay() {
        val rows = JSONObject(readText("src/data/clinical-rules/catalog-reference-profiles.json")).getJSONArray("profiles")
        val notes = (0 until rows.length()).mapNotNull { index ->
            rows.getJSONObject(index).let { if (it.isNull("afterOpeningNoteFa")) null else it.getString("afterOpeningNoteFa") }
        }
        val displayNotes = notes.map(::atlasAfterOpeningDisplayNoteFa)
        assertEquals(711, notes.size)
        assertEquals(328, displayNotes.count { it == ATLAS_AFTER_OPENING_UNVERIFIED_FA })
        assertEquals(383, notes.zip(displayNotes).count { (raw, display) -> raw == display })
        assertEquals(
            6,
            notes.zip(displayNotes)
                .filter { (_, display) -> display == ATLAS_AFTER_OPENING_UNVERIFIED_FA }
                .map { (raw, _) -> raw.substringAfter(": ") }
                .distinct()
                .size,
        )

        val kimazi = parseCatalogReferenceProfiles(readText("src/data/clinical-rules/catalog-reference-profiles.json")).getValue("family:nystatin-kimazi")
        val discard = atlasAfterOpeningDisplayNoteFa(kimazi.afterOpeningNoteFa).orEmpty()
        assertTrue(discard.contains("۷ روز پس از تهیه"))
        assertTrue(discard.contains("طول دورهٔ درمان نیست"))
        val exactFixture = "برچسب همین بسته: مدت پس از بازشدن برابر با مقدار درج‌شده روی جعبه است."
        assertEquals(exactFixture, atlasAfterOpeningDisplayNoteFa(exactFixture))
        assertNull(atlasAfterOpeningDisplayNoteFa(null))
    }

    @Test
    fun onlyKnownBatchFFormulaTimingDefaultIsNeutralizedInDisplay() {
        val profiles = parseCatalogReferenceProfiles(readText("src/data/clinical-rules/catalog-reference-profiles.json"))
        val notes = profiles.values.mapNotNull { it.timingNoteFa }
        val display = notes.map(::atlasTimingDisplayNoteFa)
        assertEquals(711, notes.size)
        assertEquals(28, display.count { it == ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA })
        assertEquals(683, notes.zip(display).count { (raw, rendered) -> raw == rendered })
        val exactFixture = "اطلاعات آماده‌سازی از برچسب همین بسته."
        assertEquals(exactFixture, atlasTimingDisplayNoteFa(exactFixture))
        assertNull(atlasTimingDisplayNoteFa(null))
    }

    @Test
    fun fixedInfoDomainsCoverSixStandardizedFamilies() {
        assertEquals(6, AtlasInfoDomain.entries.size)
        assertEquals(
            setOf(
                AtlasInfoDomain.ACTIVE,
                AtlasInfoDomain.STRENGTH,
                AtlasInfoDomain.USAGE,
                AtlasInfoDomain.SAFETY,
                AtlasInfoDomain.WARNINGS,
                AtlasInfoDomain.STORAGE
            ),
            AtlasInfoDomain.entries.toSet()
        )
    }

    @Test
    fun compareSelectionEnforcesFourSameCategoryItemsAndPreservesOrder() {
        assertEquals(4, MAX_ATLAS_COMPARE_ITEMS)
        val candidates = listOf("family:a", "family:b", "base:c", "base:d", "family:e")
        val groups = candidates.associateWith { "medicine" } + ("base:other" to "supplement")
        var selection = emptyList<String>()
        for (key in candidates.take(4)) {
            val (items, accepted) = toggleAtlasCompareSelection(selection, key, groups::get)
            assertTrue(accepted)
            selection = items
        }
        assertEquals(candidates.take(4), selection)
        assertEquals(selection to false, toggleAtlasCompareSelection(selection, candidates.last(), groups::get))
        val (reduced, removed) = toggleAtlasCompareSelection(selection, "family:b", groups::get)
        assertTrue(removed)
        assertEquals(listOf("family:a", "base:c", "base:d"), reduced)
        assertEquals(reduced to false, toggleAtlasCompareSelection(reduced, "base:other", groups::get))
        assertEquals(reduced to false, toggleAtlasCompareSelection(reduced, "pack:unknown", groups::get))
        assertEquals((reduced + candidates.last()) to true, toggleAtlasCompareSelection(reduced, candidates.last(), groups::get))
        assertEquals(listOf("base:other") to true, toggleAtlasCompareSelection(emptyList(), "base:other", groups::get))
    }

    @Test
    fun parserRejectsTamperedApprovalOrRedirectSources() {
        val validObj = JSONObject()
            .put("key", "family:ok")
            .put("name", "نمونه مجاز")
            .put("group", "medicine")
            .put("sourceCategory", "medicine")
            .put("classNameFa", "گروه دارویی")
            .put("indicationSummaryFa", "کاربرد")
            .put("ageGroupFa", "نامشخص")
            .put("administrationFa", "نحوه مصرف")
            .put("doseReferenceFa", "نامشخص")
            .put("interactionsFa", "تداخل")
            .put("warningsFa", "هشدار")
            .put("storageFa", "نگهداری")
            .put("clinicalApproved", false)
            .put("labelVerified", false)
            .put("photoApproved", false)
            .put("doseCalculationEligible", false)
            .put("irc", JSONObject.NULL)
            .put("excipientNoteFa", "بررسی قند و آلرژن")
            .put("timingNoteFa", "همراه غذا")
            .put("redFlagsFa", "کهیر یا تنگی نفس")
            .put("afterOpeningNoteFa", "ثبت تاریخ بازشدن")
            .put("genericOrActiveDisplayFa", "ویتامین D3")
            .put("reportedPackDisplayFa", "۳۰ میلی‌لیتر (mL)")
            .put("reportedStrengthDisplayFa", "۴۰۰ واحد بین‌المللی (IU) / ۱ میلی‌لیتر (mL)")
            .put("labelScriptPriority", "persian_primary")
            .put("labelScriptNoteFa", "برچسب فارسی ثبت‌شده")
            .put(
                "nutrientFacts",
                JSONArray().put(
                    JSONObject()
                        .put("ingredientFa", "ویتامین D3")
                        .put("amountText", "400 IU")
                        .put("amountDisplayFa", "۴۰۰ واحد بین‌المللی (IU)")
                        .put("servingUnit", "هر 1 mL")
                        .put("servingUnitDisplayFa", "هر ۱ میلی‌لیتر (1 mL)")
                        .put("status", "verified_reference")
                )
            )
            .put("sources", JSONArray().put("https://www.darooyab.ir").put("https://vertexaisearch.cloud.google.com/bad").put("http://insecure.example"))
        val badApproved = JSONObject(validObj.toString()).put("key", "family:bad1").put("clinicalApproved", true)
        val badDose = JSONObject(validObj.toString()).put("key", "family:bad2").put("doseCalculationEligible", true)
        val badIrc = JSONObject(validObj.toString()).put("key", "family:bad3").put("irc", "123456")

        val payload = JSONObject()
            .put("schemaVersion", 1)
            .put("profileModel", "darooyab_darukade_reference_v1")
            .put("clinicalApprovalGranted", false)
            .put("labelVerificationGranted", false)
            .put("profiles", JSONArray().put(validObj).put(badApproved).put(badDose).put(badIrc))

        val parsed = parseCatalogReferenceProfiles(payload.toString())
        assertEquals(setOf("family:ok"), parsed.keys)
        val okProfile = parsed.getValue("family:ok")
        assertEquals(listOf("https://www.darooyab.ir"), okProfile.sources)
        assertEquals("بررسی قند و آلرژن", okProfile.excipientNoteFa)
        assertEquals("همراه غذا", okProfile.timingNoteFa)
        assertEquals("کهیر یا تنگی نفس", okProfile.redFlagsFa)
        assertEquals("ثبت تاریخ بازشدن", okProfile.afterOpeningNoteFa)
        assertTrue(okProfile.isPersianPrimaryLabel)
        assertEquals("۳۰ میلی‌لیتر (mL)", okProfile.reportedPackDisplayFa)
        assertEquals(1, okProfile.nutrientFacts.size)
        assertEquals("400 IU", okProfile.nutrientFacts.first().amountText)
        assertEquals("۴۰۰ واحد بین‌المللی (IU)", okProfile.nutrientFacts.first().displayAmount)
        assertEquals("هر ۱ میلی‌لیتر (1 mL)", okProfile.nutrientFacts.first().displayServing)
        assertTrue(okProfile.nutrientFacts.first().isVerifiedReference)

        // Root-level approval flag must reject the entire payload
        payload.put("clinicalApprovalGranted", true)
        assertTrue(parseCatalogReferenceProfiles(payload.toString()).isEmpty())
    }

    private fun mano306StorageSuffix(key: String): String = when (key) {
        "base:freshmorning-lipoferrous",
        "base:multi-sanostol",
        "base:razak-zinc-sulfate-10",
        "base:sandrous-multivitamin-zinc",
        "family:acetaminophen-pharmachemi-rectal-125",
        "family:actolukast-4-gran",
        "family:albendazole-cipla-400",
        "family:alenda-sina-400",
        "family:asflu-dorna-75",
        "family:bb-cold-goldaru",
        "family:betamethasone-aburaihan-cream-15",
        "family:betamethasone-behsa-cream-15",
        "family:betazone-caspian-oint-15",
        "family:bromosil-daroupakhsh-60",
        "family:budecort-koushan-neb-05",
        "family:clotrimazole-hydrocortisone-tolid-15",
        "family:coral-calcium-d-citrate-180",
        "family:dermid-pouber-cream-15",
        "family:dezokid-alhavi-120",
        "family:domperidone-nona-100",
        "family:domperidone-sinapishgam-120",
        "family:guaiaphax-kharazmi-60",
        "family:guaifenesin-shahrdaru-60",
        "family:hydrocortisone-kharazmi-oint-15",
        "family:influvir-fakhr-75",
        "family:ketoconazole-daroupakhsh-lotion-20",
        "family:ketozifen-behvazan-5",
        "family:ketson-toliddaru-5",
        "family:kidofast-alhavi-120",
        "family:lactulose-exir",
        "family:lactulose-shahrdaru",
        "family:mebendazole-modava-100",
        "family:mebendazole-rouz-100",
        "family:metronidazole-alhavi",
        "family:metronidazole-emad",
        "family:metronidazole-pakdaru",
        "family:mometasone-irandarou-cream-15",
        "family:montelukast-daroupakhsh-5-chew",
        "family:montex-aburaihan-5-chew",
        "family:mucolin-toliddaru-60",
        "family:plazilin-zahravi-15",
        "family:salbudic-caspian-120",
        "family:salbutamol-emad-120",
        "family:salbutamol-kharazmi-120",
        "family:salinal-sehat",
        "family:saline-ramo-drop-065",
        "family:simorgh-ferrosomal-30",
        "family:sina-icough-kids-60",
        "family:vitane-immusense-30",
        "family:zadiron-30",
        "family:zinc-irandarou-oint-30",
        "pack:arginine-chocolate-180",
        "pack:arian-dr-kids-orange-300",
        "pack:arti-cold-kids-artiman-60",
        "pack:behestan-zinc-gluconate-orange-120",
        "pack:biofant-baby-15",
        "pack:bioformula-lipokid-15",
        "pack:calciren-kharazmi-200",
        "pack:giah-essence-kolitic-30",
        "pack:hydroxyzine-alborz-120",
        "pack:nixetrin-1-shampoo-60",
        "pack:nora-calci-plus",
        "pack:nutri-fizz-calcium-forte-500",
        "pack:optimum-vitamin-d3-30",
        "pack:osteo-healthimin-200",
        "pack:pedicold-alborz-60",
        "pack:pepsomid-omid-50",
        "pack:salbutamol-alborz-120",
        "pack:salbutamol-exir-120",
        "pack:vita-khosh-arginine-200",
        "pack:vitokid-alhavi-multivitamin-30" ->
            " در بستهٔ اصلی، دور از دید و دسترس کودک و دور از گرما و رطوبت نگه دارید. دمای مجاز و نیاز به یخچال را از برچسب یا داروساز بپرسید."
        "base:mustela-vitamin-barrier-123",
        "family:ardene-solaris-newgen-kids-100",
        "family:babyline-hair-body-shampoo",
        "family:firooz-shampoo-tropical",
        "family:firooz-soap-aloe",
        "family:my-kids-roll-spf50plus",
        "family:proderma-cicavest",
        "family:seagull-babyfirst-nappy",
        "pack:babyland-detangling-200",
        "pack:facedoux-hydrasome-face-wash-200",
        "pack:facedoux-hydrasome-micellar-water",
        "pack:facedoux-keratosome-urea-15-75",
        "pack:nini-love-hair-body-foam-150" ->
            " تاریخ بازکردن را روی بسته بنویسید. اگر روی بسته نماد قوطی باز با عدد و حرف M وجود دارد، عدد نشان‌دهندهٔ تعداد ماه‌های مجاز پس از بازکردن است. تاریخ انقضای چاپی را نیز رعایت کنید."
        "pack:rejoy-reborn-toothbrush-202" -> " پس از مصرف، مسواک را آبکشی کنید و عمودی بگذارید تا در هوا خشک شود. سر مسواک‌ها با هم تماس نداشته باشد."
        "base:bebelac-comfort",
        "family:aptamil-ha1-400",
        "family:bebelac-ha-400",
        "family:bebelac-premature-400",
        "family:pre-aptamil-400",
        "family:truvital-2-400",
        "family:truvital-ar" ->
            " قوطی پودر را در جای خشک و خنک و بیرون یخچال بگذارید. پس از هر بار استفاده درِ آن را محکم ببندید. تاریخ بازکردن را بنویسید و مهلت مصرف را از روی قوطی بخوانید."
        "family:majan-grains-date",
        "family:majan-rice-135",
        "family:majan-wheat-honey-135" ->
            " پیش از بازکردن، سالم بودن بسته را بررسی کنید. پس از بازکردن، دما و مهلت مصرف را از برچسب همین بسته بخوانید."
        "family:cerelac-almond-puree",
        "family:cerelac-wheat-fruit-milk",
        "family:kidowit-junior-vitap-500",
        "family:tru-vital-rice-milk" ->
            " دستور نگهداری پودر و غذای آماده را جداگانه روی بسته بررسی کنید. مهلت مصرف پودر را برای غذای آماده به کار نبرید."
        "family:adt-baby-vanilla" ->
            " در بستهٔ اصلی و دور از دسترس کودک نگه دارید."
        "pack:fteco-nasal-aspirator",
        "pack:fteco-pediatric-spacer" ->
            " قطعات تمیز و خشک را طبق دفترچهٔ سازنده در محل دور از گردوغبار نگه دارید."
        else -> ""
    }
}
