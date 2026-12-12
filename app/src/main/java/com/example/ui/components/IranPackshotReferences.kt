package com.example.ui.components

import android.content.res.AssetManager
import android.graphics.BitmapFactory
import java.security.MessageDigest
import org.json.JSONObject

internal const val acceptedIranFolder = "20261212-accepted-iran"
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
    folder: String = iranPrivateFolder,
    load: (String) -> ByteArray
): List<JSONObject> = runCatching {
    require(folder in setOf(acceptedIranFolder, iranPrivateFolder))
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

        val bytes = load("$folder/$file")
        val actual = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
        if (actual != sha) return@mapNotNull null
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        row.takeIf {
            bounds.outWidth == width && bounds.outHeight == height && bounds.outMimeType == imageTypes[ext]
        }
    }
}.getOrDefault(emptyList())

internal fun AssetManager.iranPackshots(manifest: JSONObject, keys: Set<String>, folder: String = iranPrivateFolder): List<JSONObject> {
    val pins = open("iran-packshot-pins.json").bufferedReader().use { JSONObject(it.readText()) }
    val review = open("iran-visual-decisions.json").bufferedReader().use { JSONObject(it.readText()) }
    val rows = applyIranVisualDecisions(
        validatedIranPackshots(manifest, pins, keys, folder) { path -> open(path).use { it.readBytes() } }, review
    )
    return when (folder) {
        acceptedIranFolder -> rows.filter { it.opt("visualMatchApproved") == true }
        iranPrivateFolder -> if (list(acceptedIranFolder).orEmpty().isNotEmpty()) rows.filter { it.opt("visualMatchApproved") != true } else rows
        else -> emptyList()
    }
}

/** Apply a visual acceptance only to the same already byte-verified member. */
internal fun applyIranVisualDecisions(records: List<JSONObject>, review: JSONObject): List<JSONObject> = runCatching {
    require(review.opt("mode") == "private_visual_review_only" && review.isPrivateReference())
    require(review.opt("criteriaSource") == "docs/catalog-package-photos.md")
    require(review.opt("reviewedBy") is String && review.optString("reviewedBy").isNotBlank() &&
        review.opt("reviewedOn") is String &&
        review.optString("reviewedOn").matches(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")))
    require(review.getJSONArray("criteria").length() > 0)
    val decisions = review.uniqueEntries()
    decisions.values.forEach { row ->
        val approved = row.opt("visualMatchApproved")
        val kind = row.optString("visualKind")
        require(row.isPrivateReference() && row.opt("noteFa") is String && row.optString("noteFa").isNotBlank() &&
            !row.getString("productKey").contains("recall") &&
            digestPattern.matches(row.getString("sha256")) &&
            row.optString("sourcePage").startsWith("https://") && row.optString("sourceImage").startsWith("https://"))
        require((approved == true && kind in setOf("photographic_reference", "manufacturer_visual")) ||
            (approved == false && kind == "held"))
    }
    records.map { row ->
        require(row.isPrivateReference() && row.opt("origin") == iranReferenceOrigin)
        val decision = decisions[row.getString("productKey")]
        require(decision != null && decision.getString("sha256") == row.getString("sha256"))
        JSONObject(row.toString()).apply {
            put("visualMatchApproved", decision.getBoolean("visualMatchApproved"))
            put("visualKind", decision.getString("visualKind"))
            put("noteFa", decision.getString("noteFa"))
        }
    }
}.getOrDefault(emptyList())

internal fun iranVisualLabel(row: JSONObject): String = when {
    row.opt("visualMatchApproved") != true -> "در انتظار تطبیق"
    row.opt("visualKind") == "manufacturer_visual" -> "تطبیق بصری تأییدشده · تصویر سازنده"
    else -> "تطبیق بصری تأییدشده · عکس بسته‌بندی"
}
