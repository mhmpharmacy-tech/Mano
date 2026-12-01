package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Devices
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.domain.model.AgeBand
import com.example.domain.model.Article
import com.example.domain.model.MascotPose
import com.example.domain.model.TopicCategory
import com.example.domain.util.ManoDomainLinks
import com.example.ui.components.AgeSelectorRow
import com.example.ui.components.AlertSeverity
import com.example.ui.components.ArticleCard
import com.example.ui.components.ClinicalBulletList
import com.example.ui.components.ClinicalNote
import com.example.ui.components.EmptyState
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.SectionCard
import com.example.ui.components.SeverityAlert
import com.example.ui.components.SourceBadge
import com.example.ui.theme.DarkPrimary
import com.example.ui.theme.DeepTeal
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.manoBorderColor
import com.example.ui.theme.manoCardSurface
import com.example.ui.theme.manoSemanticAccent
import com.example.ui.util.ManoLinkShareHelper

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TopicsScreen(
  query: String,
  selectedCategory: TopicCategory?,
  selectedAgeBand: AgeBand?,
  articles: List<Article>,
  bookmarkedSlugs: Set<String>,
  onQueryChange: (String) -> Unit,
  onCategorySelect: (TopicCategory?) -> Unit,
  onAgeSelect: (AgeBand?) -> Unit,
  onToggleBookmark: (String) -> Unit,
  onOpenArticle: (String) -> Unit,
  onNavigateSkin: () -> Unit,
  onNavigateDevices: () -> Unit,
  onNavigate3DStudio: () -> Unit,
  onShowFeedback: (String) -> Unit = {},
) {
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).imePadding().testTag("topics_list"),
      contentPadding = PaddingValues(horizontal = ManoTheme.spacing.screenHorizontal, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      item {
        ManoCarePageIntro(
          titleFa = "دانشنامه مستند سلامت کودک",
          descriptionFa = "مطالب آموزشی بررسی‌شده با ارجاع علمی؛ مناسب مرور مراقبت در خانه و علائم هشدار.",
          icon = Icons.AutoMirrored.Rounded.MenuBook,
          accent = tealAccent,
        )
      }

      item {
        OutlinedTextField(
          value = query,
          onValueChange = onQueryChange,
          label = { Text("جست‌وجو در مقالات (تب، واکسن، تغذیه، پوشک...)") },
          leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
          trailingIcon = {
            if (query.isNotEmpty()) {
              IconButton(
                onClick = { onQueryChange("") },
                modifier = Modifier.minimumInteractiveComponentSize(),
              ) {
                Icon(Icons.Rounded.Close, contentDescription = "پاک‌کردن جست‌وجو")
              }
            }
          },
          singleLine = true,
          shape = RoundedCornerShape(16.dp),
          modifier = Modifier.fillMaxWidth().testTag("topics_search_input"),
        )
      }

      item {
        AgeSelectorRow(selectedAgeBand = selectedAgeBand, onSelect = onAgeSelect)
      }

      item {
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          item {
            FilterChip(
              selected = selectedCategory == null,
              onClick = { onCategorySelect(null) },
              label = { Text("همه موضوعات") },
              modifier = Modifier.minimumInteractiveComponentSize().testTag("topic_cat_all"),
            )
          }
          items(TopicCategory.entries, key = { it.id }) { cat ->
            FilterChip(
              selected = selectedCategory == cat,
              onClick = { onCategorySelect(if (selectedCategory == cat) null else cat) },
              label = { Text(cat.labelFa) },
              modifier = Modifier.minimumInteractiveComponentSize().testTag("topic_cat_${cat.id}"),
            )
          }
        }
      }

      if (articles.isEmpty()) {
        item {
          EmptyState(
            title = "مقاله‌ای با این فیلتر یافت نشد",
            subtitle = "فیلتر موضوع یا سن را بازنشانی کنید تا همه راهنماها نمایش داده شوند.",
            pose = MascotPose.WAIT,
            actionLabel = "نمایش همه مقالات",
            onAction = {
              onQueryChange("")
              onCategorySelect(null)
              onAgeSelect(null)
            },
          )
        }
      } else {
        items(articles, key = { it.slug }) { article ->
          ArticleCard(
            article = article,
            isBookmarked = article.slug in bookmarkedSlugs,
            onToggleBookmark = {
              onToggleBookmark(article.slug)
              onShowFeedback(
                if (article.slug in bookmarkedSlugs) "از نشان‌شده‌ها حذف شد."
                else "به مقالات نشان‌شده اضافه شد.",
              )
            },
            onOpen = { onOpenArticle(article.slug) },
            modifier = Modifier.testTag("article_card_${article.slug}"),
          )
        }
      }

      item {
        FlowRow(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          OutlinedButton(onClick = onNavigateSkin, modifier = Modifier.minimumInteractiveComponentSize()) {
            Icon(Icons.Rounded.Spa, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text("پوست و پوشک")
          }
          OutlinedButton(onClick = onNavigateDevices, modifier = Modifier.minimumInteractiveComponentSize()) {
            Icon(Icons.Rounded.Devices, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text("کار با دماسنج و سرنگ")
          }
          OutlinedButton(onClick = onNavigate3DStudio, modifier = Modifier.minimumInteractiveComponentSize()) {
            Icon(Icons.Rounded.WbSunny, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text("مکمل‌ها و بهداشت")
          }
        }
      }
    }
  }
}

@Composable
fun TopicDetailScreen(
  article: Article?,
  relatedArticles: List<Article>,
  isBookmarked: Boolean,
  onToggleBookmark: () -> Unit,
  onBack: () -> Unit,
  onNextStepCta: (String) -> Unit,
  onOpenArticle: (String) -> Unit,
  onShowFeedback: (String) -> Unit = {},
) {
  BackHandler { onBack() }

  if (article == null) {
    Box(modifier = Modifier.fillMaxSize().padding(16.dp), contentAlignment = Alignment.Center) {
      EmptyState(
        title = "مقاله موردنظر یافت نشد",
        subtitle = "به فهرست دانشنامه برگردید.",
        actionLabel = "بازگشت",
        onAction = onBack,
      )
    }
    return
  }

  val context = LocalContext.current
  val tealAccent = manoSemanticAccent(DeepTeal, DarkPrimary)

  Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    LazyColumn(
      modifier = Modifier.fillMaxSize().widthIn(max = 840.dp).testTag("topic_detail_list"),
      contentPadding = PaddingValues(horizontal = ManoTheme.spacing.screenHorizontal, vertical = 10.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      item {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          TextButton(onClick = onBack, modifier = Modifier.minimumInteractiveComponentSize()) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "بازگشت", modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(4.dp))
            Text("بازگشت")
          }
          Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            IconButton(
              onClick = {
                onToggleBookmark()
                onShowFeedback(if (isBookmarked) "نشان مقاله برداشته شد." else "مقاله نشان شد.")
              },
              modifier = Modifier.minimumInteractiveComponentSize(),
            ) {
              Icon(
                imageVector = if (isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                contentDescription = if (isBookmarked) "حذف نشان مقاله" else "نشان‌کردن مقاله",
                tint = tealAccent,
              )
            }
            IconButton(
              onClick = {
                val url = ManoDomainLinks.topicUrl(article.slug)
                val body = "${article.titleFa}\n${article.shortAnswerFa}\n$url"
                ManoLinkShareHelper.shareTextWithLink(context, article.titleFa, body)
              },
              modifier = Modifier.minimumInteractiveComponentSize(),
            ) {
              Icon(Icons.Rounded.Share, contentDescription = "اشتراک‌گذاری مقاله", tint = tealAccent)
            }
          }
        }
      }

      item {
        SectionCard {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Text(
              text = article.category.labelFa,
              style = MaterialTheme.typography.labelLarge,
              color = tealAccent,
            )
            SourceBadge(reviewStatus = article.review.status)
          }
          Text(
            text = article.titleFa,
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
          )
          Text(
            text = article.shortAnswerFa,
            style = MaterialTheme.typography.bodyMedium,
          )
          if (article.ageRelevanceFa.isNotBlank()) {
            Text(
              text = "نکته سنی: ${article.ageRelevanceFa}",
              style = MaterialTheme.typography.labelMedium,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
      }

      if (article.redFlagsFa.isNotEmpty()) {
        item {
          SeverityAlert(
            severity = if (article.isHighRisk) AlertSeverity.DANGER else AlertSeverity.CAUTION,
            title = "علائم هشدار و زمان مراجعه فوری به پزشک",
            body = article.redFlagsFa.joinToString("\n• ", prefix = "• "),
            showCautionMascot = article.isHighRisk,
          )
        }
      }

      if (article.selfCarePointsFa.isNotEmpty()) {
        item {
          SectionCard {
            Text("اقدامات مراقبتی ایمن در منزل", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            ClinicalBulletList(items = article.selfCarePointsFa, bulletColor = tealAccent)
          }
        }
      }

      if (article.caregiverMistakesFa.isNotEmpty()) {
        item {
          ClinicalNote(
            title = "اشتباهات رایج که باید پرهیز شود",
            items = article.caregiverMistakesFa,
            sources = article.sources,
            reviewStatus = article.review.status,
          )
        }
      } else if (article.sources.isNotEmpty()) {
        item {
          ClinicalNote(
            title = "منابع علمی و وضعیت بررسی",
            items = listOf(article.review.notes.ifBlank { "محتوای آموزشی استاندارد مانوکید" }),
            sources = article.sources,
            reviewStatus = article.review.status,
          )
        }
      }

      item {
        Button(
          onClick = { onNextStepCta(article.nextStepRouteKey) },
          modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize().testTag("topic_detail_next_cta"),
        ) {
          Text(article.nextStepCtaLabelFa)
        }
      }

      if (relatedArticles.isNotEmpty()) {
        item {
          Text("مطالب مرتبط:", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
        }
        items(relatedArticles, key = { it.slug }) { rel ->
          Surface(
            onClick = { onOpenArticle(rel.slug) },
            color = manoCardSurface(),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, manoBorderColor()),
            modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize(),
          ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
              Text(rel.titleFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
              Text(rel.shortAnswerFa, style = MaterialTheme.typography.bodySmall, maxLines = 2)
            }
          }
        }
      }
    }
  }
}
