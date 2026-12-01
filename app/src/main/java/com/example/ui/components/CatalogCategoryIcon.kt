package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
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

/** Layered supplement artwork. Keep its silhouette fill identical to the web renderer. */
@Composable
internal fun ManoSupplementCategoryGlyph(spec: CatalogIconSpec, modifier: Modifier = Modifier, tint: Color = LocalContentColor.current) {
  Canvas(modifier = modifier) {
    scale(scaleX = size.width / spec.viewBox, scaleY = size.height / spec.viewBox, pivot = Offset.Zero) {
      spec.paths.firstOrNull()?.let { drawPath(it, tint.copy(alpha = 0.14f)) }
      spec.paths.getOrNull(1)?.let { drawPath(it, tint.copy(alpha = 0.27f)) }
      (spec.paths.take(1) + spec.paths.drop(2)).forEach { path ->
        drawPath(path, tint, style = Stroke(width = spec.strokeWidth * 0.77f, cap = StrokeCap.Round, join = StrokeJoin.Round))
      }
    }
  }
}
