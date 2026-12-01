package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext
import org.json.JSONObject

internal data class CatalogIconSpec(val viewBox: Float, val strokeWidth: Float, val paths: List<Path>)

@Composable
internal fun rememberCatalogCategoryIcons(): Map<String, CatalogIconSpec> {
  val context = LocalContext.current
  return remember(context) {
    runCatching {
      val root = context.assets.open("category-icons.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      require(root.getInt("schemaVersion") == 1)
      val viewBox = root.getDouble("viewBox").toFloat()
      val stroke = root.getDouble("strokeWidth").toFloat()
      require(viewBox == 24f && stroke == 1.75f)
      val icons = root.getJSONObject("icons")
      icons.keys().asSequence().associateWith { id ->
        val paths = icons.getJSONArray(id)
        CatalogIconSpec(viewBox, stroke, (0 until paths.length()).map { i ->
          PathParser().parsePathString(paths.getString(i)).toPath()
        })
      }
    }.getOrDefault(emptyMap())
  }
}

/** Decorative glyph. The parent chip's text and selected semantics remain authoritative. */
@Composable
internal fun CatalogCategoryIcon(spec: CatalogIconSpec, modifier: Modifier = Modifier, tint: Color = LocalContentColor.current) {
  Canvas(modifier = modifier) {
    scale(scaleX = size.width / spec.viewBox, scaleY = size.height / spec.viewBox, pivot = Offset.Zero) {
      spec.paths.forEach { path ->
        drawPath(path, tint, style = Stroke(width = spec.strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
      }
    }
  }
}


internal data class SupplementArtworkLayer(val path: Path, val colors: List<Color>)
internal data class SupplementArtwork(val viewBox: Float, val layers: List<SupplementArtworkLayer>)

@Composable
internal fun rememberManoSupplementGlyphs(): Map<String, SupplementArtwork> {
  val context = LocalContext.current
  return remember(context) {
    runCatching {
      val root = context.assets.open("supplement-glyphs.json").bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
      require(root.getInt("schemaVersion") == 2)
      val viewBox = root.getDouble("viewBox").toFloat()
      require(viewBox == 48f)
      val icons = root.getJSONObject("icons")
      icons.keys().asSequence().associateWith { key ->
        val layers = icons.getJSONArray(key)
        SupplementArtwork(viewBox, (0 until layers.length()).map { i ->
          val layer = layers.getJSONObject(i)
          val colors = layer.getJSONArray("colors")
          require(colors.length() == 2)
          SupplementArtworkLayer(
            PathParser().parsePathString(layer.getString("d")).toPath(),
            (0..1).map { j -> Color(android.graphics.Color.parseColor(colors.getString(j))) },
          )
        })
      }
    }.getOrDefault(emptyMap())
  }
}

/** Shared filled vector artwork with matching light direction in both platforms. */
@Composable
internal fun ManoSupplementCategoryGlyph(spec: SupplementArtwork, modifier: Modifier = Modifier) {
  Canvas(modifier = modifier) {
    scale(scaleX = size.width / spec.viewBox, scaleY = size.height / spec.viewBox, pivot = Offset.Zero) {
      spec.layers.forEach { layer ->
        drawPath(layer.path, Brush.linearGradient(layer.colors, start = Offset(6f, 2f), end = Offset(40f, 44f)))
      }
    }
  }
}
