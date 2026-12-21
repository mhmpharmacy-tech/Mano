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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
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
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import com.example.ui.components.ManoButton
import com.example.ui.components.ManoButtonVariant
import com.example.ui.components.ManoCarePageIntro
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoInput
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
  childAgeMonths: Int? = null,
  onOpenChildProfile: () -> Unit = {},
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
        ManoInput(
          value = query,
          onValueChange = onQueryChange,
          label = "جست‌وجو در مقالات (تب، واکسن، تغذیه، پوشک...)",
          leadingIcon = Icons.Rounded.Search,
          trailingIcon = {
            if (query.isNotEmpty()) {
              ManoIconButton(
                icon = Icons.Rounded.Close,
                contentDescription = "پاک‌کردن جست‌وجو",
                onClick = { onQueryChange("") },
                testTag = "topics_search_clear",
              )
            }
          },
          testTag = "topics_search_input",
        )
      }

      item {
        val childBand = childAgeMonths?.let { com.example.domain.util.HomePriorityEngine.ageBandFromExactMonths(it) }
        val isMatched = childBand != null && selectedAgeBand == childBand
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          FilterChip(
            selected = isMatched,
            onClick = {
              if (childBand != null) {
                onAgeSelect(if (isMatched) null else childBand)
              } else {
                onShowFeedback("برای فیلتر متناسب با سن، ابتدا سن کودک را در پرونده ثبت کنید.")
                onOpenChildProfile()
              }
            },
            label = {
              val ageSuffix = childAgeMonths?.let { " (${com.example.domain.util.PersianNormalizer.toPersianDigits(it.toString())} ماه)" }.orEmpty()
              Text("متناسب با سن کودک من$ageSuffix", fontWeight = FontWeight.Bold)
            },
            modifier = Modifier.minimumInteractiveComponentSize().testTag("topics_match_child_age_chip"),
          )
        }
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
          ManoButton(
            text = "پوست و پوشک",
            onClick = onNavigateSkin,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Spa,
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
          )
          ManoButton(
            text = "کار با دماسنج و سرنگ",
            onClick = onNavigateDevices,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.Devices,
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
          )
          ManoButton(
            text = "مکمل‌ها و بهداشت",
            onClick = onNavigate3DStudio,
            variant = ManoButtonVariant.Secondary,
            leadingIcon = Icons.Rounded.WbSunny,
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
          )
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
          ManoButton(
            text = "بازگشت",
            onClick = onBack,
            variant = ManoButtonVariant.Outlined,
            leadingIcon = Icons.AutoMirrored.Rounded.ArrowBack,
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
          )
          Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            ManoIconButton(
              icon = if (isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
              contentDescription = if (isBookmarked) "حذف نشان مقاله" else "نشان‌کردن مقاله",
              onClick = {
                onToggleBookmark()
                onShowFeedback(if (isBookmarked) "نشان مقاله برداشته شد." else "مقاله نشان شد.")
              },
              selected = isBookmarked,
              tint = tealAccent,
            )
            ManoIconButton(
              icon = Icons.Rounded.Share,
              contentDescription = "اشتراک‌گذاری مقاله",
              onClick = {
                val url = ManoDomainLinks.topicUrl(article.slug)
                val body = "${article.titleFa}\n${article.shortAnswerFa}\n$url"
                ManoLinkShareHelper.shareTextWithLink(context, article.titleFa, body)
              },
              tint = tealAccent,
            )
          }
        }
      }

      item {
        Column(
          modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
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
          androidx.compose.material3.HorizontalDivider(color = manoBorderColor().copy(alpha = 0.7f))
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
        ManoButton(
          text = article.nextStepCtaLabelFa,
          onClick = { onNextStepCta(article.nextStepRouteKey) },
          variant = ManoButtonVariant.Primary,
          fullWidth = true,
          testTag = "topic_detail_next_cta",
        )
      }

      if (relatedArticles.isNotEmpty()) {
        item {
          Text("مطالب مرتبط:", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
        }
        items(relatedArticles, key = { it.slug }) { rel ->
          Surface(
            onClick = { onOpenArticle(rel.slug) },
            color = ManoTheme.colors.elevated,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize(),
          ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
              Text(rel.titleFa, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
              Text(rel.shortAnswerFa, style = MaterialTheme.typography.bodySmall, maxLines = 2)
            }
          }
        }
      }
    }
  }
}
