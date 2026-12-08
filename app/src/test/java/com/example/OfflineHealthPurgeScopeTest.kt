package com.example

import androidx.datastore.preferences.core.mutablePreferencesOf
import androidx.datastore.preferences.core.stringPreferencesKey
import com.example.data.clearScopedOfflineHealthData
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class OfflineHealthPurgeScopeTest {
  @Test
  fun removesEveryHealthScopeButKeepsUnrelatedSettings() {
    val erased = listOf(
      "growth_history_local", "growth_history_familyA",
      "scoped_profile_familyA", "scoped_profile_familyB",
      "scoped_consultations_familyA", "scoped_doses_familyB",
      "scoped_profile_guest", "scoped_doses_guest"
    ).map { stringPreferencesKey(it) }
    val retained = listOf("theme_mode", "clinical_sign_offs", "bookmarked_slugs").map { stringPreferencesKey(it) }
    val prefs = mutablePreferencesOf()
    (erased + retained).forEach { prefs[it] = "synthetic" }

    clearScopedOfflineHealthData(prefs)

    erased.forEach { assertNull(it.name, prefs[it]) }
    retained.forEach { assertEquals(it.name, "synthetic", prefs[it]) }
    assertEquals(retained.size, prefs.asMap().size)
  }
}
