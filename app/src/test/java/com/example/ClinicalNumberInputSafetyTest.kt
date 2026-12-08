package com.example

import com.example.domain.util.ClinicalNumberInput
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ClinicalNumberInputSafetyTest {
  @Test
  fun rejectsAmbiguousClinicalNumbers() {
    for (raw in listOf("1 8", "۱ ۸", "١ ٨", "1\t8", "1\n8", "1\u00a08", "1\u202f8", "1\u200b8", "1 .5", "- 2", "1, 5", "1e2", "Infinity", "NaN", "", "   ")) {
      assertNull(raw, ClinicalNumberInput.decimal(raw))
      assertNull(raw, ClinicalNumberInput.durationHours(raw))
    }
  }

  @Test
  fun retainsValidLocalizedNumbers() {
    for (raw in listOf("12.5", "۱۲٫۵", "١٢٫٥", "12,5", "۱۲،۵", " ۱۲٫۵ ")) {
      assertEquals(raw, 12.5, ClinicalNumberInput.decimal(raw)!!, 0.0)
    }
    for (raw in listOf("18", "۱۸", "١٨", " ۱۸ ")) {
      assertEquals(raw, 18, ClinicalNumberInput.durationHours(raw))
    }
    assertEquals(2, ClinicalNumberInput.durationHours("2.7"))
    assertNull(ClinicalNumberInput.durationHours("2147483648"))
  }
}
