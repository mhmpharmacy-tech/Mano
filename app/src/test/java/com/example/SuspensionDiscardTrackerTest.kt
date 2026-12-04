package com.example

import android.app.Application
import com.example.ui.components.JalaliDate
import com.example.ui.components.SuspensionBottleStatus
import com.example.ui.components.SuspensionDiscardTrackerEngine
import com.example.ui.components.SuspensionStorageMode
import java.util.Calendar
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class SuspensionDiscardTrackerTest {

  private fun localNoonMs(year: Int, month1Based: Int, day: Int): Long {
    return Calendar.getInstance().apply {
      clear()
      set(year, month1Based - 1, day, 12, 0, 0)
    }.timeInMillis
  }

  @Test
  fun gregorianToJalali_convertsKnownDatesDeterministically() {
    val nowruz1405 = SuspensionDiscardTrackerEngine.gregorianToJalali(2026, 3, 21)
    assertEquals(JalaliDate(1405, 1, 1), nowruz1405)
    assertEquals("۱۴۰۵/۰۱/۰۱", SuspensionDiscardTrackerEngine.formatJalaliNumericFa(nowruz1405))
    assertEquals("۱ فروردین ۱۴۰۵", SuspensionDiscardTrackerEngine.formatJalaliLongFa(nowruz1405))

    val azar13 = SuspensionDiscardTrackerEngine.gregorianToJalali(2026, 12, 4)
    assertEquals(JalaliDate(1405, 9, 13), azar13)
    assertEquals("۱۴۰۵/۰۹/۱۳", SuspensionDiscardTrackerEngine.formatJalaliNumericFa(azar13))
    assertEquals("۱۳ آذر ۱۴۰۵", SuspensionDiscardTrackerEngine.formatJalaliLongFa(azar13))
  }

  @Test
  fun createBottle_requiresIranianLeafletConfirmationAndValidBounds() {
    val mixedAt = localNoonMs(2026, 12, 1)

    assertNull(
      SuspensionDiscardTrackerEngine.createBottle(
        drugNameFa = "آموکسی‌سیلین",
        mixedAtEpochMs = mixedAt,
        shelfLifeDays = 7,
        storageMode = SuspensionStorageMode.FRIDGE,
        leafletConfirmed = false,
        checklistCompleted = true,
      ),
    )

    assertNull(
      SuspensionDiscardTrackerEngine.createBottle(
        drugNameFa = "آموکسی‌سیلین",
        mixedAtEpochMs = mixedAt,
        shelfLifeDays = 0,
        storageMode = SuspensionStorageMode.FRIDGE,
        leafletConfirmed = true,
        checklistCompleted = true,
      ),
    )

    assertNull(
      SuspensionDiscardTrackerEngine.createBottle(
        drugNameFa = "آموکسی‌سیلین",
        mixedAtEpochMs = mixedAt,
        shelfLifeDays = 35,
        storageMode = SuspensionStorageMode.FRIDGE,
        leafletConfirmed = true,
        checklistCompleted = true,
      ),
    )

    val valid = SuspensionDiscardTrackerEngine.createBottle(
      drugNameFa = "  کوآموکسی‌کلاو ۳۱۲  ",
      mixedAtEpochMs = mixedAt,
      shelfLifeDays = 7,
      storageMode = SuspensionStorageMode.FRIDGE,
      leafletConfirmed = true,
      checklistCompleted = true,
      id = "bottle-1",
    )
    assertNotNull(valid)
    assertEquals("کوآموکسی‌کلاو ۳۱۲", valid?.drugNameFa)
  }

  @Test
  fun evaluate_tracksActiveExpiringAndExpiredStatesAndRoundTripsJson() {
    val mixedAt = localNoonMs(2026, 12, 1)
    val bottle = requireNotNull(
      SuspensionDiscardTrackerEngine.createBottle(
        drugNameFa = "کوآموکسی‌کلاو ۳۱۲",
        mixedAtEpochMs = mixedAt,
        shelfLifeDays = 7,
        storageMode = SuspensionStorageMode.FRIDGE,
        leafletConfirmed = true,
        checklistCompleted = true,
        id = "bottle-1",
      ),
    )

    val activeEval = SuspensionDiscardTrackerEngine.evaluate(bottle, localNoonMs(2026, 12, 3))
    assertEquals(SuspensionBottleStatus.ACTIVE, activeEval.status)
    assertEquals(5, activeEval.remainingDays)
    assertEquals("۱۰ آذر ۱۴۰۵", activeEval.mixedJalaliFa)
    assertEquals("۱۷ آذر ۱۴۰۵", activeEval.discardJalaliFa)

    val soonEval = SuspensionDiscardTrackerEngine.evaluate(bottle, localNoonMs(2026, 12, 7))
    assertEquals(SuspensionBottleStatus.EXPIRING_SOON, soonEval.status)
    assertEquals(1, soonEval.remainingDays)

    val todayEval = SuspensionDiscardTrackerEngine.evaluate(bottle, localNoonMs(2026, 12, 8))
    assertEquals(SuspensionBottleStatus.EXPIRING_TODAY, todayEval.status)
    assertEquals(0, todayEval.remainingDays)

    val expiredEval = SuspensionDiscardTrackerEngine.evaluate(bottle, localNoonMs(2026, 12, 10))
    assertEquals(SuspensionBottleStatus.EXPIRED, expiredEval.status)
    assertEquals(-2, expiredEval.remainingDays)
    assertTrue(expiredEval.guidanceFa.contains("دور بریزید"))

    // Serialization + SharedPreferences round-trip check
    val json = SuspensionDiscardTrackerEngine.serializeBottles(listOf(bottle))
    val restored = SuspensionDiscardTrackerEngine.deserializeBottles(json)
    assertEquals(1, restored.size)
    assertEquals(bottle.id, restored[0].id)
    assertEquals(bottle.drugNameFa, restored[0].drugNameFa)
    assertEquals(bottle.shelfLifeDays, restored[0].shelfLifeDays)
    assertEquals(bottle.storageMode, restored[0].storageMode)

    val context = RuntimeEnvironment.getApplication()
    SuspensionDiscardTrackerEngine.saveToPreferences(context, listOf(bottle))
    val loadedFromPrefs = SuspensionDiscardTrackerEngine.loadFromPreferences(context)
    assertEquals(1, loadedFromPrefs.size)
    assertEquals(bottle.id, loadedFromPrefs[0].id)
  }

  @Test
  fun checklist_neverHardcodesGenericFillToLineInstruction() {
    SuspensionDiscardTrackerEngine.RECONSTITUTION_CHECKLIST_FA.forEach { step ->
      assertFalse(step.contains("تا خط نشانه"))
    }
  }
}
