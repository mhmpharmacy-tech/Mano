package com.example.ui.components

import android.content.res.AssetManager
import android.graphics.BitmapFactory
import java.security.MessageDigest
import org.json.JSONObject

internal const val iranPrivateFolder = "20261212-iranprivate"
internal const val iranReferenceOrigin = "iran_package_reference"
private const val iranReferenceMode = "private_iran_reference_review_only"
private val closedFlags = listOf(
    "photoApproved", "clinicalApproved", "labelVerified", "runtimeImported", "productionDisplayAllowed"
)
private val productKeyPattern = Regex("(?:base|family):[a-z0-9-]+")
private val digestPattern = Regex("[a-f0-9]{64}")
private val imageTypes = mapOf(
    "png" to "image/png", "jpg" to "image/jpeg", "jpeg" to "image/jpeg", "webp" to "image/webp"
)

private fun JSONObject.isPrivateReference() =
    !has("representativeFor") && closedFlags.all { opt(it) == false }

private fun JSONObject.uniqueEntries(): Map<String, JSONObject> {
    require(opt("schemaVersion") == 1)
    val entries = getJSONArray("entries")
    val hashes = mutableSetOf<String>()
    return buildMap {
        for (index in 0 until entries.length()) {
            val row = entries.getJSONObject(index)
            val key = row.opt("productKey") as String
            require(put(key, row) == null && hashes.add(row.opt("sha256") as String))
        }
    }
}

/** The checked-in pins are independent from the optional private archive. Only read matching assets. */
internal fun validatedIranPackshots(
    manifest: JSONObject,
    pins: JSONObject,
    memberKeys: Set<String>,
    load: (String) -> ByteArray
): List<JSONObject> = runCatching {
    require(manifest.opt("mode") == iranReferenceMode && manifest.isPrivateReference())
    val byKey = pins.uniqueEntries()
    manifest.uniqueEntries().mapNotNull { (key, row) ->
        val pin = byKey[key] ?: return@mapNotNull null
        if (key !in memberKeys || !productKeyPattern.matches(key) || "recall" in key ||
            row.opt("origin") != iranReferenceOrigin || !row.isPrivateReference() ||
            pin.has("representativeFor")
        ) return@mapNotNull null

        val width = pin.opt("width") as? Int ?: return@mapNotNull null
        val height = pin.opt("height") as? Int ?: return@mapNotNull null
        val sha = pin.getString("sha256")
        val file = pin.getString("file")
        val ext = file.substringAfterLast('.')
        if (width !in 250..4096 || height !in 250..4096 || !digestPattern.matches(sha) ||
            ext !in imageTypes || file != "$sha.$ext" || row.opt("file") != file ||
            row.opt("sha256") != sha || row.opt("width") != width || row.opt("height") != height
        ) return@mapNotNull null

        val bytes = load("$iranPrivateFolder/$file")
        val actual = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
        if (actual != sha) return@mapNotNull null
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        row.takeIf {
            bounds.outWidth == width && bounds.outHeight == height && bounds.outMimeType == imageTypes[ext]
        }
    }
}.getOrDefault(emptyList())

internal fun AssetManager.iranPackshots(manifest: JSONObject, keys: Set<String>): List<JSONObject> {
    val pins = open("iran-packshot-pins.json").bufferedReader().use { JSONObject(it.readText()) }
    return validatedIranPackshots(manifest, pins, keys) { path -> open(path).use { it.readBytes() } }
}
