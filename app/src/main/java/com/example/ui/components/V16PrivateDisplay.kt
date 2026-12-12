package com.example.ui.components

import android.content.res.AssetManager
import android.graphics.BitmapFactory
import java.security.MessageDigest
import org.json.JSONObject

internal const val v16DisplayFolder = "20261212-v16display"
private const val manifestPin = "b1d85f3648e446e3ec65d5668871b9030eb96b333551a642094d88cfeeb92af1"
private val flags = listOf("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed")
private fun digest(bytes: ByteArray) = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
private fun JSONObject.rows(field:String): List<JSONObject> = getJSONArray(field).let { a -> (0 until a.length()).map { a.getJSONObject(it) } }
internal fun v16DisplayLabel(row:JSONObject):String = if(row.optString("origin")=="v16_owner_approved_illustration") "بازسازی تصویری تأییدشده؛ عکس واقعی نیست" else "مرجع تصویری منتخب؛ اصالت بسته و برچسب تأیید نشده"

internal fun AssetManager.v16Display(keys:Set<String>):List<JSONObject> = runCatching {
    fun json(path:String) = open(path).bufferedReader().use { JSONObject(it.readText()) }
    val raw=open("$v16DisplayFolder/manifest.json").use { it.readBytes() }
    require(digest(raw)==manifestPin)
    val m=JSONObject(raw.toString(Charsets.UTF_8))
    require(m.optInt("schemaVersion")==1 && m.optString("mode")=="v16_private_display_only" && flags.all { m.opt(it)==false })
    val rows=m.rows("entries")
    require(rows.size==278 && rows.map { it.getString("productKey") }.toSet().size==278 && rows.map { it.getString("sha256") }.toSet().size==278)
    val scope=json("owner-catalog-scope-v71.json").getJSONArray("excludedKeys").let { a -> (0 until a.length()).map { a.getString(it) }.toSet() }
    val conflict=json("catalog-storage-brand-review.json").rows("identityConflicts").filter { it.optString("status")=="unresolved" }.map { it.getString("key") }.toSet()
    val blocked=json("photo-exclusions.json").rows("blocked").map { it.getString("sha256") }.toSet()
    val allowed=json("unified-product-review.json").rows("items").filter { it.optString("sourceStatus")!="conflict" }.map { it.getString("key") }.toSet()
    rows.filter { r ->
        val key=r.getString("productKey"); val sha=r.getString("sha256");val file=r.getString("file")
        val w=r.getInt("width");val h=r.getInt("height")
        if(key !in keys || key !in allowed || key in scope || key in conflict || key.contains("recall") || sha in blocked ||
            !flags.all { r.opt(it)==false } || r.has("representativeFor") ||
            r.optString("origin") !in setOf("v16_selected_private_reference","v16_owner_approved_illustration") ||
            !sha.matches(Regex("[a-f0-9]{64}")) || file !in setOf("$sha.jpg","$sha.png","$sha.webp") || w !in 250..4096 || h !in 250..4096) false
        else {
            val bytes=open("$v16DisplayFolder/$file").use { it.readBytes() }
            val bounds=BitmapFactory.Options().apply { inJustDecodeBounds=true }
            BitmapFactory.decodeByteArray(bytes,0,bytes.size,bounds)
            digest(bytes)==sha && bounds.outWidth==w && bounds.outHeight==h
        }
    }
}.getOrDefault(emptyList())
