package com.example

import android.app.Application
import com.example.domain.util.ManoDeepLinkParser
import com.example.ui.navigation.AskPharmacistRoute
import com.example.ui.navigation.CareCardsRoute
import com.example.ui.navigation.MyChildRoute
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class ManoCareDeepLinkTest {
  private fun route(uri: String) = ManoDeepLinkParser.resolve(uri, emptySet(), emptySet(), emptySet())?.route

  @Test fun careCardsAliasesOpenCareScreenOnOwnedDomains() {
    for (host in listOf("manokid.ir", "www.manokid.ir", "manokid.com", "www.manokid.com")) {
      assertEquals(CareCardsRoute, route("https://$host/care-cards"))
      assertEquals(CareCardsRoute, route("https://$host/care-card"))
    }
  }

  @Test fun childAndPharmacistRoutesRemainAvailable() {
    assertEquals(MyChildRoute, route("https://manokid.ir/my-child"))
    assertEquals(AskPharmacistRoute(), route("https://manokid.ir/pharmacist"))
    assertEquals(AskPharmacistRoute(), route("https://manokid.ir/ask-pharmacist"))
  }

  @Test fun unrelatedHostCannotOpenCareScreen() {
    assertNull(route("https://example.invalid/care-cards"))
  }
}
