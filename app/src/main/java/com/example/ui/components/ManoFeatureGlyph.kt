package com.example.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext
import org.json.JSONObject

/** All build variants use exactly the same geometry as the web feature list. */
@Composable
internal fun rememberManoFeatureGlyphs(): Map<String, CatalogIconSpec> = rememberManoGlyphAsset("feature-glyphs.json")

@Composable
internal fun rememberManoSupplementGlyphs(): Map<String, CatalogIconSpec> = rememberManoGlyphAsset("supplement-glyphs.json")

@Composable
private fun rememberManoGlyphAsset(assetName: String): Map<String, CatalogIconSpec> {
  val context = LocalContext.current
  return remember(context, assetName) {
    runCatching {
      val root = context.assets.open(assetName).bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      require(root.getInt("schemaVersion") == 1)
      val viewBox = root.getDouble("viewBox").toFloat()
      val stroke = root.getDouble("strokeWidth").toFloat()
      require(viewBox == 24f && stroke == 1.75f)
      val icons = root.getJSONObject("icons")
      icons.keys().asSequence().associateWith { key ->
        val paths = icons.getJSONArray(key)
        CatalogIconSpec(viewBox, stroke, (0 until paths.length()).map { i ->
          PathParser().parsePathString(paths.getString(i)).toPath()
        })
      }
    }.getOrDefault(emptyMap())
  }
}
