package com.example.domain.util

val supplementReviewNutrients = listOf("iron" to "آهن المنتال (mg)", "zinc" to "زینک المنتال (mg)", "vitD" to "ویتامین D (IU)", "vitA" to "ویتامین A (µg RAE)")
data class SupplementLabelDraft(val product:String="",val labelRef:String="",val servingMl:String="",val priceToman:String="",val packMl:String="",val confirmed:Boolean=false,val amounts:Map<String,String> = emptyMap())
data class NormalizedSupplementLabel(val amounts:Map<String,Double?>,val pricePerMl:Double?)
data class SupplementReviewRow(val id:String,val label:String,val left:Double?,val right:Double?,val overlap:String)
data class SupplementReviewComparison(val rows:List<SupplementReviewRow>,val leftPricePerMl:Double?,val rightPricePerMl:Double?)
object SupplementCompareReview {
 private fun number(raw:String,zero:Boolean=false):Double?{
  val s=raw.trim().map{ch->when(ch){in '۰'..'۹'->('0'.code+ch.code-'۰'.code).toChar();in '٠'..'٩'->('0'.code+ch.code-'٠'.code).toChar();'٫'->'.';else->ch}}.joinToString("")
  if(!Regex("""\d+(?:\.\d+)?""").matches(s))return null
  return s.toDoubleOrNull()?.takeIf{it.isFinite()&&it<=9007199254740991.0&&(if(zero)it>=0 else it>0)}
 }
 private fun safe(n:Double)=n.takeIf{it.isFinite()&&it>=0&&it<=9007199254740991.0}
 fun normalize(d:SupplementLabelDraft):NormalizedSupplementLabel?{
  val ml=number(d.servingMl)?:return null
  if(!d.confirmed||d.product.isBlank()||d.labelRef.isBlank())return null
  val amounts=supplementReviewNutrients.associate{(id,_)->id to number(d.amounts[id].orEmpty(),true)?.let{safe(it/ml)}}
  val price=number(d.priceToman);val pack=number(d.packMl)
  return NormalizedSupplementLabel(amounts,if(price!=null&&pack!=null)safe(price/pack)else null)
 }
 fun compare(left:SupplementLabelDraft,right:SupplementLabelDraft):SupplementReviewComparison?{
  val a=normalize(left)?:return null;val b=normalize(right)?:return null
  return SupplementReviewComparison(supplementReviewNutrients.map{(id,label)->
   val x=a.amounts[id];val y=b.amounts[id]
   SupplementReviewRow(id,label,x,y,if(x==null||y==null)"UNKNOWN" else if(x>0&&y>0)"PRESENT" else "NOT_DETECTED")
  },a.pricePerMl,b.pricePerMl)
 }
}
