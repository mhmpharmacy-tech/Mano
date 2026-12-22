package com.example

import com.example.ui.components.PrivateCareDestination
import com.example.ui.components.privateCareUrl
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PrivateCareUrlTest {
  @Test fun allDestinationsUseFixedPathsWithoutCredentials() {
    for (destination in PrivateCareDestination.entries) {
      assertEquals("https://care.manokid.ir/?autostart=1#/${destination.path}", privateCareUrl("https://care.manokid.ir", destination))
    }
  }
  @Test fun rejectUnexpectedOrigins() {
    for (origin in listOf("", "http://care.manokid.ir", "https://manokid.ir", "https://care.manokid.ir.evil.invalid", "https://user@care.manokid.ir", "https://care.manokid.ir/path", "https://care.manokid.ir?token=abc", "https://care.manokid.ir:0", "https://care.manokid.ir:99999")) {
      assertNull(origin, privateCareUrl(origin, PrivateCareDestination.PROFILE))
    }
  }
  @Test fun syntheticHostDoesNotUseLiveDomain() {
    assertEquals("https://care-review.invalid/?autostart=1#/care-cards", privateCareUrl("https://care-review.invalid", PrivateCareDestination.CARDS))
  }
    @Test fun atlasContextOnlyUsesPublicKeyOnDesk() {
        val origin = "https://care-review.invalid"
        assertEquals("$origin/?autostart=1#/ask-pharmacist?topic=atlas%3Abase%3Akharazmi-adsol", privateCareUrl(origin, PrivateCareDestination.DESK, "base:kharazmi-adsol"))
        assertEquals("$origin/?autostart=1#/care-cards", privateCareUrl(origin, PrivateCareDestination.CARDS, "base:kharazmi-adsol"))
        assertEquals("$origin/?autostart=1#/ask-pharmacist", privateCareUrl(origin, PrivateCareDestination.DESK, "base:x&patient=private"))
    }
}
