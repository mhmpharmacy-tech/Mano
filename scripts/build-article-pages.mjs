import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function publicOrigin(value = 'https://manokid.com') {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
    throw Error('MANO_PUBLIC_ORIGIN must be an HTTPS origin');
  return url.origin;
}
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const list = items => '<ul>' + items.map(item => '<li>' + escape(item) + '</li>').join('') + '</ul>';
const validSlug = slug => typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
export function publishedArticles(articles) {
  const published = articles.filter(article => article.reviewStatus === 'VERIFIED');
  const seen = new Set();
  for (const article of published) {
    if (!validSlug(article.slug) || seen.has(article.slug)) throw Error('Invalid or duplicate published article slug');
    seen.add(article.slug);
  }
  return published;
}
function page(title, description, canonical, body) {
  return `<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(canonical)}">
<style>body{font-family:Tahoma,Arial,sans-serif;line-height:2;color:#193432;background:#faf8f2;margin:0}main{max-width:760px;margin:auto;padding:24px}article,nav{background:white;border:1px solid #e5dfd1;border-radius:16px;padding:20px;margin:16px 0}a{color:#14645c}h1,h2{line-height:1.6}li{margin:4px 0}.warning{border-right:4px solid #b85b24;padding:8px 16px}</style>
</head><body><main>${body}</main></body></html>`;
}
export function renderArticle(article, sources, origin) {
  const url = origin + '/magazine/' + article.slug + '/';
  const refs = article.sourceIds.map(id => sources.find(source => source.id === id)).filter(Boolean);
  const links = refs.map(source => {
    let href;
    try { const parsed = new URL(source.url); if (parsed.protocol === 'https:') href = parsed.href; } catch { /* no public URL */ }
    return '<li>' + (href ? '<a rel="noopener" href="' + escape(href) + '">' + escape(source.titleFa) + '</a>' : escape(source.titleFa)) + ' · ' + escape(source.organization) + '</li>';
  }).join('');
  const sections = article.sections.map(section => '<section><h2>' + escape(section.headingFa) + '</h2><p>' + escape(section.bodyFa) + '</p>' +
    (section.bulletsFa?.length ? list(section.bulletsFa) : '') +
    (section.warningBoxFa ? '<p class="warning">' + escape(section.warningBoxFa) + '</p>' : '') + '</section>').join('');
  const illustration = ['inhaler', 'spacer', 'nasal-drops', 'nasal-spray', 'diaper'].includes(article.illustrationGuideId)
    ? '<figure><img style="width:100%;max-width:480px;display:block;margin:auto" src="/assets/education/' + article.illustrationGuideId + '.svg" alt="نقشه شماتیک چهار مرحله به ترتیب از راست به چپ">' +
      '<figcaption>تصاویر شماتیک‌اند. مراحل از بالا و راست به چپ خوانده می‌شوند. دستور همان وسیله را نیز بررسی کنید.</figcaption></figure>'
    : '';
  return page(article.titleFa + ' | مجله مانو کید', article.subtitleFa.slice(0, 160), url,
    '<nav><a href="/">خانه مانو</a> · <a href="/magazine/">مجله مانو کید</a></nav><article><p>' + escape(article.categoryFa) + '</p><h1>' + escape(article.titleFa) +
    '</h1><p>' + escape(article.subtitleFa) + '</p><p>' + escape(article.ageRelevanceFa) + '</p>' + illustration + '<h2>نکات مهم</h2>' + list(article.keyTakeawaysFa) +
    sections + '<h2>خطاهای رایج</h2>' + list(article.caregiverMistakesFa) + '<h2>نشانه‌های هشدار</h2>' + list(article.redFlagsBoxFa) +
    '<h2>منابع</h2><ul>' + links + '</ul><p>' + escape(article.lastReviewedFa) + '</p></article>');
}
export async function buildArticlePages({ articles, sources, outputDir, origin }) {
  origin = publicOrigin(origin);
  const published = publishedArticles(articles);
  const directory = path.join(outputDir, 'magazine');
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  for (const article of published) {
    const dir = path.join(directory, article.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), renderArticle(article, sources, origin));
  }
  const index = page('مجله مانو کید', 'راهنماهای سلامت کودک برای والدین', origin + '/magazine/',
    '<nav><a href="/">خانه مانو</a></nav><h1>مجله مانو کید</h1><ul>' + published.map(article =>
      '<li><a href="/magazine/' + article.slug + '/">' + escape(article.titleFa) + '</a></li>').join('') + '</ul>');
  await writeFile(path.join(directory, 'index.html'), index);
  const urls = ['/magazine/', ...published.map(article => '/magazine/' + article.slug + '/')];
  await writeFile(path.join(outputDir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map(url => '<url><loc>' + escape(origin + url) + '</loc></url>').join('') + '</urlset>');
  return published.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ARTICLES_CATALOG } = await import('../src/data/articles.ts');
  const { ALL_SOURCES } = await import('../src/data/sources.ts');
  const outputDir = process.env.MANO_CARE_BUILD_OUT_DIR ?? 'dist';
  if (!['dist', 'dist-care-review'].includes(outputDir)) throw Error('Invalid build output directory');
  // Private review deployments must not expose a public magazine or sitemap.
  if (process.env.MANO_CARE_LIARA_REVIEW !== 'true' && outputDir === 'dist') {
    const count = await buildArticlePages({ articles: ARTICLES_CATALOG, sources: ALL_SOURCES, outputDir,
      origin: process.env.MANO_PUBLIC_ORIGIN });
    console.log('Generated public magazine pages:', count);
  }
}
