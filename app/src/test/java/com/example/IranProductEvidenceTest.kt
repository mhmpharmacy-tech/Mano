package com.example
import com.example.domain.util.IranProductEvidence
import org.junit.Assert.*
import org.junit.Test
import java.io.File

class IranProductEvidenceTest{
 @Test fun draftLedgerAndTampering(){
  val file=listOf(File("../src/data/clinical-rules/iran-product-evidence.json"),File("src/data/clinical-rules/iran-product-evidence.json")).first{it.isFile}
  val raw=file.readText()
  val d=requireNotNull(IranProductEvidence.read(raw))
  assertEquals(97,d.products.size)
  assertEquals(93,d.products.count{it.status=="pending"})
  assertEquals(4,IranProductEvidence.filter(d,"","RESEARCHED").size)
  assertEquals(1,IranProductEvidence.filter(d,"irox-nappy-cream-20","conflict").size)
  assertNull(IranProductEvidence.read(raw.replace("review_only","published")))
  assertNull(IranProductEvidence.read(raw.replace("not_cleared","cleared")))
  assertNull(IranProductEvidence.read(raw.replace("unknown","available")))
 }
}
