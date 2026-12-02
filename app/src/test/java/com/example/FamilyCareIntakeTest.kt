package com.example
import com.example.ui.screens.comparePrintedLabRange
import org.junit.Assert.*
import org.junit.Test
class FamilyCareIntakeTest {
 @Test fun comparisonRequiresExactPrintedRangeAndConfirmation(){
 assertEquals("within",comparePrintedLabRange("۱۲٫۵","۱۰","۱۵","mg/dL",true))
 assertEquals("below",comparePrintedLabRange("9","10","15","mg/dL",true))
 assertEquals("above",comparePrintedLabRange("16","10","15","mg/dL",true))
 assertNull(comparePrintedLabRange("1","3","2","g",true))
 assertNull(comparePrintedLabRange("1e2","1","3","g",true))
 assertNull(comparePrintedLabRange("1","2","3","",true))
 assertNull(comparePrintedLabRange("1","2","3","g",false))
 }
}
