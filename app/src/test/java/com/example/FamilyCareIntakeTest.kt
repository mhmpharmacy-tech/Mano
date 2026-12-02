package com.example
import com.example.ui.screens.comparePrintedLabRange
import org.junit.Assert.*
import org.junit.Test
class FamilyCareIntakeTest {
 @Test fun comparisonRequiresExactPrintedRangeAndConfirmation(){
 assertEquals("within",comparePrintedLabRange("۱۲٫۵","۱۰","۱۵","mg/dL",true))
 assertEquals("below",comparePrintedLabRange("9","10","15","mg/dL",true))
 assertEquals("above",comparePrintedLabRange("16","10","15","mg/dL",true))
 assertEquals("above",comparePrintedLabRange("۹۰۰۷۱۹۹۲۵۴۷۴۰۹۹۳","0","9007199254740992","U/L",true,"U/L"))
 assertEquals("within",comparePrintedLabRange("-0.20","-0.2","1","U/L",true,"U/L"))
 assertNull(comparePrintedLabRange("5","1","8","mg/L",true,"mg/dL"))
 assertNull(comparePrintedLabRange("1","3","2","g",true))
 assertNull(comparePrintedLabRange("1e2","1","3","g",true))
 assertNull(comparePrintedLabRange("1","2","3","",true))
 assertNull(comparePrintedLabRange("1","2","3","g",false))
 }
}
