// Client-side SEO analysis & keyword expansion engine so Rankdesk works 100% natively
// on free static hosts (GitHub Pages, Cloudflare Pages, Netlify) with zero backend required.

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for', 'with',
  'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'once',
  'here', 'there', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
  'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
  'can', 'will', 'just', 'should', 'now', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have',
  'has', 'had', 'do', 'does', 'did', 'of', 'this', 'that', 'these', 'those', 'it', 'its', 'you',
  'your', 'yours', 'we', 'our', 'ours', 'they', 'their', 'theirs', 'he', 'him', 'his', 'she', 'her',
  'i', 'me', 'my', 'as', 'also', 'get', 'got', 'one', 'two', 'use', 'using', 'used', 'make', 'made',
  'like', 'new', 'well', 'may', 'might', 'much', 'many', 'even', 'way', 'would', 'could', 'which',
  'who', 'whom', 'what', 'while', 'still', 'need', 'want', 'know', 'see', 'take', 'come', 'go'
]);

const STOP_CLUSTER = new Set([
  'a', 'an', 'the', 'for', 'of', 'to', 'in', 'on', 'with', 'and', 'or', 'is', 'are', 'be',
  'how', 'what', 'why', 'when', 'where', 'who', 'best', 'top', 'free', 'online', 'near', 'me',
  'vs', 'your', 'my', 'do', 'does', 'can', 'will', 'by', 'from', 'at', 'as', 'it', 'in', '2026'
]);

const INTENT_RULES = {
  navigational: [/\b(login|log in|signin|sign in|dashboard|portal|official|website|support|contact|api docs|documentation|github)\b/i],
  transactional: [/\b(buy|price|pricing|cost|cheap|discount|coupon|deal|shop|order|store|hire|book|subscribe|download|free trial|near me|for sale|services?|agency|quote|signup|sign up)\b/i],
  commercial: [/\b(best|top|vs\.?|versus|compare|comparison|review|reviews|alternative|alternatives|software|tools?|platform|app|apps|generator|template|templates|worth it|pros and cons)\b/i],
  informational: [/\b(how|what|why|when|where|who|which|guide|tutorial|learn|tips|examples?|ideas?|meaning|definition|checklist|steps?|strategy|benefits|causes|fix|difference|explained|course|blog|mistakes)\b/i]
};

export function estimatePixelWidth(text = '', mode = 'title') {
  const scale = mode === 'title' ? 1 : 0.72;
  let width = 0;
  for (const ch of String(text)) {
    if ('ilIj1.,:;|!`\''.includes(ch)) width += 4.5 * scale;
    else if ('ftr()[]/\\-'.includes(ch)) width += 6.2 * scale;
    else if ('mwMW@'.includes(ch)) width += 15.2 * scale;
    else if (ch === ' ') width += 5 * scale;
    else if (ch >= 'A' && ch <= 'Z') width += 12.2 * scale;
    else width += 9.6 * scale;
  }
  return Math.round(width);
}

export function classifyIntent(keyword = '') {
  const kw = String(keyword).trim().toLowerCase();
  if (INTENT_RULES.navigational.some((re) => re.test(kw))) return 'Navigational';
  if (INTENT_RULES.transactional.some((re) => re.test(kw))) return 'Transactional';
  if (INTENT_RULES.commercial.some((re) => re.test(kw))) return 'Commercial';
  if (INTENT_RULES.informational.some((re) => re.test(kw))) return 'Informational';
  return kw.split(/\s+/).filter(Boolean).length >= 4 ? 'Informational' : 'Commercial';
}

function estimateKeywordMetrics(keyword, seed) {
  const words = keyword.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const intent = classifyIntent(keyword);
  let hash = 0;
  for (let i = 0; i < keyword.length; i++) hash = (hash * 31 + keyword.charCodeAt(i)) | 0;

  let kd = 74 - wordCount * 11;
  if (keyword.length > 32) kd -= 8;
  if (intent === 'Transactional') kd += 10;
  if (intent === 'Commercial') kd += 6;
  if (intent === 'Informational' && wordCount >= 4) kd -= 9;
  if (/\b(2026|template|checklist|example|small business|beginner|beginners|free)\b/i.test(keyword)) kd -= 7;
  kd += (Math.abs(hash) % 13) - 6;
  kd = Math.max(8, Math.min(94, Math.round(kd)));

  let valueScore = 38;
  if (intent === 'Transactional') valueScore += 42;
  else if (intent === 'Commercial') valueScore += 30;
  else if (intent === 'Informational') valueScore += 10;
  if (/\b(software|tool|tools|agency|course|pricing|b2b|saas|service|calculator|audit|template)\b/i.test(keyword)) valueScore += 14;
  valueScore = Math.max(12, Math.min(98, valueScore + (Math.abs(hash >> 3) % 9) - 4));

  const specificityBonus = wordCount >= 3 && wordCount <= 6 ? 14 : wordCount === 2 ? 4 : -2;
  const opportunity = Math.max(10, Math.min(99, Math.round((100 - kd) * 0.55 + valueScore * 0.35 + specificityBonus)));
  const relevance = seed && keyword.toLowerCase().includes(seed.toLowerCase()) ? 'High' : 'Related';

  return { keyword, wordCount, intent, estDifficulty: kd, valueScore, opportunity, relevance };
}

function clusterKeywords(items, seed) {
  const seedTokens = new Set(String(seed).toLowerCase().split(/\s+/).filter((t) => t.length >= 2));
  const freq = new Map();
  for (const item of items) {
    const unique = new Set(
      item.keyword.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/)
        .filter((t) => t.length >= 3 && !STOP_CLUSTER.has(t) && !seedTokens.has(t))
    );
    for (const tok of unique) freq.set(tok, (freq.get(tok) || 0) + 1);
  }
  const topics = Array.from(freq.entries()).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  const buckets = new Map();
  const ungrouped = [];

  for (const item of items) {
    const toks = item.keyword.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/);
    const match = topics.find((t) => toks.includes(t));
    if (match) {
      const label = match.charAt(0).toUpperCase() + match.slice(1);
      if (!buckets.has(label)) buckets.set(label, []);
      buckets.get(label).push(item);
    } else {
      ungrouped.push(item);
    }
  }

  const clusters = Array.from(buckets.entries()).map(([topic, members]) => ({
    topic,
    count: members.length,
    avgDifficulty: Math.round(members.reduce((s, m) => s + m.estDifficulty, 0) / members.length),
    avgOpportunity: Math.round(members.reduce((s, m) => s + m.opportunity, 0) / members.length),
    keywords: members.map((m) => m.keyword)
  })).sort((a, b) => b.count - a.count || b.avgOpportunity - a.avgOpportunity);

  if (ungrouped.length) {
    clusters.push({
      topic: 'Core / General',
      count: ungrouped.length,
      avgDifficulty: Math.round(ungrouped.reduce((s, m) => s + m.estDifficulty, 0) / ungrouped.length),
      avgOpportunity: Math.round(ungrouped.reduce((s, m) => s + m.opportunity, 0) / ungrouped.length),
      keywords: ungrouped.map((m) => m.keyword)
    });
  }
  return clusters;
}

export function expandKeywordsInBrowser(seed, gl = 'us', mode = 'standard') {
  const s = String(seed || '').trim().toLowerCase();
  if (!s) throw new Error('Seed keyword is required');

  const standard = [
    [s, 'Seed'],
    [`how to do ${s}`, 'Questions'],
    [`what is ${s}`, 'Questions'],
    [`why ${s} matters`, 'Questions'],
    [`best ${s} tools`, 'Commercial'],
    [`free ${s} tools`, 'Commercial'],
    [`${s} checklist`, 'Modifiers'],
    [`${s} audit checklist`, 'Modifiers'],
    [`${s} template`, 'Modifiers'],
    [`${s} audit template`, 'Modifiers'],
    [`${s} guide for beginners`, 'Questions'],
    [`${s} strategy 2026`, 'Modifiers'],
    [`${s} examples`, 'Modifiers'],
    [`${s} mistakes to avoid`, 'Questions'],
    [`${s} vs alternatives`, 'Commercial'],
    [`${s} software review`, 'Commercial'],
    [`${s} pricing`, 'Transactional'],
    [`${s} services`, 'Transactional'],
    [`${s} agency cost`, 'Transactional'],
    [`${s} course`, 'Commercial'],
    [`${s} best practices`, 'Modifiers'],
    [`${s} tools comparison`, 'Commercial']
  ];

  const deepExtra = [
    [`${s} checklist pdf`, 'Modifiers'],
    [`${s} for ecommerce`, 'Modifiers'],
    [`${s} for small business`, 'Modifiers'],
    [`${s} for saas`, 'Modifiers'],
    [`${s} workflow automation`, 'Modifiers'],
    [`${s} metrics to track`, 'Questions'],
    [`${s} roi calculator`, 'Commercial'],
    [`${s} documentation`, 'Navigational'],
    [`how long does ${s} take`, 'Questions'],
    [`is ${s} worth it`, 'Commercial']
  ];

  const rows = mode === 'deep' ? [...standard, ...deepExtra] : standard;
  const seen = new Set();
  const items = [];
  for (const [kw, group] of rows) {
    if (seen.has(kw)) continue;
    seen.add(kw);
    items.push({ ...estimateKeywordMetrics(kw, s), sourceGroup: group });
  }

  const intentBreakdown = items.reduce((acc, item) => {
    acc[item.intent] = (acc[item.intent] || 0) + 1;
    return acc;
  }, {});

  return {
    seed: s,
    gl,
    hl: 'en',
    mode,
    isLive: false,
    isClientExpanded: true,
    sources: ['Client Keyword Engine'],
    fetchedAt: new Date().toISOString(),
    total: items.length,
    intentBreakdown,
    clusters: clusterKeywords(items, s),
    keywords: items.sort((a, b) => b.opportunity - a.opportunity)
  };
}

function computeNgrams(text, topN = 18) {
  const tokens = text.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/)
    .map((t) => t.replace(/^[-']+|[-']+$/g, ''))
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t));
  const total = tokens.filter((t) => !STOPWORDS.has(t)).length || 1;
  const c1 = new Map(), c2 = new Map(), c3 = new Map();

  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i];
    if (!STOPWORDS.has(a) && a.length >= 3) c1.set(a, (c1.get(a) || 0) + 1);
    if (i + 1 < tokens.length) {
      const b = tokens[i + 1];
      if (!STOPWORDS.has(a) && !STOPWORDS.has(b)) c2.set(`${a} ${b}`, (c2.get(`${a} ${b}`) || 0) + 1);
    }
    if (i + 2 < tokens.length) {
      const b = tokens[i + 1], c = tokens[i + 2];
      if (!STOPWORDS.has(a) && !STOPWORDS.has(c)) c3.set(`${a} ${b} ${c}`, (c3.get(`${a} ${b} ${c}`) || 0) + 1);
    }
  }
  const pick = (map, min) => Array.from(map.entries())
    .filter(([, cnt]) => cnt >= min)
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .slice(0, topN)
    .map(([term, count]) => ({ term, count, density: Number(((count / total) * 100).toFixed(2)) }));

  return { unigrams: pick(c1, 1), bigrams: pick(c2, 2), trigrams: pick(c3, 2) };
}

export function analyzeHtmlInBrowser(html, rawUrl = 'https://example.com/') {
  let finalUrl = rawUrl.trim() || 'https://example.com/';
  if (!/^https?:\/\//i.test(finalUrl)) finalUrl = `https://${finalUrl}`;
  let parsedUrl;
  try { parsedUrl = new URL(finalUrl); } catch { parsedUrl = new URL('https://example.com/'); finalUrl = parsedUrl.href; }

  const parser = new DOMParser();
  const doc = parser.parseFromString(String(html || ''), 'text/html');
  const baseHost = parsedUrl.hostname.toLowerCase();

  const lang = doc.documentElement.getAttribute('lang') || '';
  const title = (doc.querySelector('title')?.textContent || '').replace(/\s+/g, ' ').trim();
  const titlePx = estimatePixelWidth(title, 'title');

  const meta = (name) => doc.querySelector(`meta[name="${name}" i]`)?.getAttribute('content')?.trim() || '';
  const propMeta = (prop) => doc.querySelector(`meta[property="${prop}" i]`)?.getAttribute('content')?.trim() || '';
  const description = meta('description');
  const descriptionPx = estimatePixelWidth(description, 'description');
  const robots = meta('robots');
  const viewport = meta('viewport');
  const canonicalRaw = doc.querySelector('link[rel="canonical" i]')?.getAttribute('href') || '';
  let canonical = '';
  if (canonicalRaw) { try { canonical = new URL(canonicalRaw, finalUrl).href; } catch { canonical = canonicalRaw; } }

  const og = {};
  doc.querySelectorAll('meta[property^="og:" i]').forEach((el) => {
    const k = el.getAttribute('property')?.toLowerCase();
    const v = el.getAttribute('content');
    if (k && v) og[k] = v;
  });
  const twitter = {};
  doc.querySelectorAll('meta[name^="twitter:" i], meta[property^="twitter:" i]').forEach((el) => {
    const k = (el.getAttribute('name') || el.getAttribute('property'))?.toLowerCase();
    const v = el.getAttribute('content');
    if (k && v) twitter[k] = v;
  });

  // Headings
  const headingCounts = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };
  const headings = [];
  let prevLevel = 0, skippedLevels = 0;
  doc.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const level = Number(tag[1]);
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    headingCounts[tag]++;
    if (prevLevel > 0 && level > prevLevel + 1) skippedLevels++;
    prevLevel = level;
    headings.push({ tag, level, text: text.slice(0, 180) });
  });

  // Visible text
  const bodyClone = doc.body ? doc.body.cloneNode(true) : null;
  if (bodyClone) {
    bodyClone.querySelectorAll('script,style,noscript,svg,template,iframe').forEach((n) => n.remove());
  }
  const visibleText = (bodyClone?.textContent || '').replace(/\s+/g, ' ').trim();
  const words = visibleText ? visibleText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingTimeMin = Math.max(1, Math.round(wordCount / 225));
  const htmlSizeBytes = new Blob([String(html || '')]).size;
  const textBytes = new Blob([visibleText]).size;
  const textToHtmlRatio = htmlSizeBytes > 0 ? Number(((textBytes / htmlSizeBytes) * 100).toFixed(1)) : 0;

  // Images
  const images = [];
  let missingAlt = 0, emptyAlt = 0, lazyLoaded = 0, missingDims = 0;
  doc.querySelectorAll('img').forEach((el) => {
    const hasAlt = el.hasAttribute('alt');
    const alt = el.getAttribute('alt') || '';
    if (!hasAlt) missingAlt++;
    else if (!alt.trim()) emptyAlt++;
    const loading = el.getAttribute('loading') || '';
    if (loading.toLowerCase() === 'lazy') lazyLoaded++;
    const hasDims = Boolean(el.getAttribute('width') && el.getAttribute('height'));
    if (!hasDims) missingDims++;
    let src = el.getAttribute('src') || '';
    try { if (src) src = new URL(src, finalUrl).href; } catch { /* keep raw */ }
    images.push({ src, alt, hasAlt, loading, hasDims });
  });

  // Links
  const internal = [], external = [];
  let nofollowCount = 0;
  doc.querySelectorAll('a[href]').forEach((el) => {
    const rawHref = el.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:')) return;
    let resolved;
    try { resolved = new URL(rawHref, finalUrl).href; } catch { return; }
    const rel = (el.getAttribute('rel') || '').toLowerCase();
    const nofollow = /\bnofollow\b/.test(rel);
    if (nofollow) nofollowCount++;
    const anchor = (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim() || (el.querySelector('img') ? '[image link]' : '[empty]');
    const entry = { href: resolved, anchor: anchor.slice(0, 120), rel, nofollow };
    const host = new URL(resolved).hostname.toLowerCase();
    if (host === baseHost || host.endsWith(`.${baseHost}`) || baseHost.endsWith(`.${host}`)) internal.push(entry);
    else external.push(entry);
  });

  // JSON-LD
  const schemas = [];
  doc.querySelectorAll('script[type="application/ld+json" i]').forEach((el) => {
    const raw = (el.textContent || '').trim();
    try {
      const parsed = JSON.parse(raw);
      const nodes = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.['@graph']) ? parsed['@graph'] : [parsed];
      const types = nodes.map((n) => (Array.isArray(n?.['@type']) ? n['@type'].join(', ') : n?.['@type'])).filter(Boolean);
      schemas.push({ valid: true, types: types.length ? types : ['Unknown'], raw: raw.slice(0, 4000) });
    } catch (err) {
      schemas.push({ valid: false, types: ['Invalid JSON-LD'], error: err.message, raw: raw.slice(0, 1200) });
    }
  });

  const checks = [];
  const add = (id, category, status, t, detail, recommendation, weight = 6) =>
    checks.push({ id, category, status, title: t, detail, recommendation, weight });

  add('https', 'Technical', parsedUrl.protocol === 'https:' ? 'pass' : 'fail', 'HTTPS URL', parsedUrl.protocol === 'https:' ? 'Using HTTPS protocol.' : 'Using insecure HTTP.', 'Always serve canonical pages over HTTPS.', 8);
  add('indexable', 'Technical', /noindex/i.test(robots) ? 'warn' : 'pass', 'Indexability', /noindex/i.test(robots) ? `Contains noindex (${robots}).` : 'No noindex meta directive detected.', 'Remove noindex if the page should rank.', 10);
  add('canonical', 'Technical', canonical ? 'pass' : 'warn', 'Canonical Tag', canonical ? `Points to ${canonical}` : 'Missing <link rel="canonical">.', 'Add a self-referencing canonical URL.', 6);
  add('viewport', 'Technical', viewport ? 'pass' : 'fail', 'Mobile Viewport', viewport ? `Configured: "${viewport}"` : 'Missing viewport meta tag.', 'Add width=device-width, initial-scale=1.', 6);
  add('lang', 'Technical', lang ? 'pass' : 'warn', 'HTML Lang Attribute', lang ? `lang="${lang}"` : 'Missing lang attribute.', 'Declare lang on <html> for search and accessibility.', 4);
  add('title', 'On-Page', !title ? 'fail' : title.length >= 30 && title.length <= 60 && titlePx <= 600 ? 'pass' : 'warn', 'Title Tag Length & Width', title ? `${title.length} chars (~${titlePx} px)` : 'Missing <title> tag.', 'Keep between 45–60 characters / under 580 px.', 12);
  add('description', 'On-Page', !description ? 'fail' : description.length >= 110 && description.length <= 165 ? 'pass' : 'warn', 'Meta Description', description ? `${description.length} chars (~${descriptionPx} px)` : 'Missing meta description.', 'Target 120–158 characters with a clear benefit.', 9);
  add('h1', 'On-Page', headingCounts.h1 === 1 ? 'pass' : headingCounts.h1 === 0 ? 'fail' : 'warn', 'Single H1 Heading', `${headingCounts.h1} H1 heading(s) found.`, 'Use exactly one descriptive H1.', 9);
  add('heading-order', 'On-Page', headings.length > 1 && skippedLevels === 0 ? 'pass' : 'warn', 'Heading Hierarchy', skippedLevels === 0 ? 'No skipped levels.' : `${skippedLevels} skipped level jump(s).`, 'Keep heading levels sequential (H1 → H2 → H3).', 5);
  add('word-count', 'Content', wordCount >= 350 ? 'pass' : wordCount >= 150 ? 'warn' : 'fail', 'Content Depth', `${wordCount.toLocaleString()} words (${textToHtmlRatio}% text ratio).`, 'Add comprehensive coverage for competitive topics.', 8);
  add('images', 'Content', images.length === 0 || missingAlt === 0 ? 'pass' : missingAlt <= 2 ? 'warn' : 'fail', 'Image Alt Text', `${images.length} images; ${missingAlt} missing alt.`, 'Add descriptive alt text to every informative image.', 6);
  add('links', 'Structure', internal.length >= 3 ? 'pass' : 'warn', 'Internal Linking', `${internal.length} internal, ${external.length} external links.`, 'Link contextually to related pages.', 5);
  add('social', 'Social & Schema', og['og:title'] && (og['og:description'] || description) ? 'pass' : 'warn', 'Open Graph Metadata', og['og:title'] ? 'og:title is configured.' : 'Missing Open Graph tags.', 'Add og:title, og:description, and og:image.', 4);
  const invalidSchemas = schemas.filter((s) => !s.valid).length;
  add('schema', 'Social & Schema', schemas.length > 0 && invalidSchemas === 0 ? 'pass' : invalidSchemas > 0 ? 'fail' : 'warn', 'Structured Data (JSON-LD)', schemas.length ? `${schemas.length} block(s), ${invalidSchemas} invalid.` : 'No JSON-LD found.', 'Add valid Article/FAQPage/Product schema.', 5);

  const totalW = checks.reduce((s, c) => s + c.weight, 0) || 1;
  const earned = checks.reduce((s, c) => s + (c.status === 'pass' ? c.weight : c.status === 'warn' ? c.weight * 0.5 : 0), 0);
  const score = Math.round((earned / totalW) * 100);

  return {
    url: finalUrl,
    finalUrl,
    origin: parsedUrl.origin,
    host: parsedUrl.hostname,
    statusCode: 200,
    responseTimeMs: 0,
    redirectChain: [],
    fetchedAt: new Date().toISOString(),
    source: 'client-html',
    score,
    summary: {
      critical: checks.filter((c) => c.status === 'fail').length,
      warnings: checks.filter((c) => c.status === 'warn').length,
      passed: checks.filter((c) => c.status === 'pass').length
    },
    meta: { title, titleLength: title.length, titlePx, description, descriptionLength: description.length, descriptionPx, canonical, robots, xRobotsTag: '', viewport, lang, og, twitter },
    content: { wordCount, readingTimeMin, htmlSizeKb: Number((htmlSizeBytes / 1024).toFixed(1)), textToHtmlRatio, ngrams: computeNgrams(visibleText) },
    headings: { counts: headingCounts, total: headings.length, skippedLevels, items: headings.slice(0, 120) },
    images: { total: images.length, missingAlt, emptyAlt, lazyLoaded, missingDims, items: images.slice(0, 80) },
    links: { internalCount: internal.length, externalCount: external.length, nofollowCount, internal: internal.slice(0, 100), external: external.slice(0, 100) },
    schemas,
    checks
  };
}

export function compareAnalyses(pageA, pageB) {
  const mapA = new Map(pageA.content.ngrams.unigrams.map((g) => [g.term, g.count]));
  const mapB = new Map(pageB.content.ngrams.unigrams.map((g) => [g.term, g.count]));
  const shared = [], onlyA = [], onlyB = [];
  for (const [term, countA] of mapA.entries()) {
    if (mapB.has(term)) shared.push({ term, countA, countB: mapB.get(term) });
    else onlyA.push({ term, countA });
  }
  for (const [term, countB] of mapB.entries()) {
    if (!mapA.has(term)) onlyB.push({ term, countB });
  }
  return {
    pageA,
    pageB,
    keywordGap: {
      shared: shared.sort((a, b) => (b.countA + b.countB) - (a.countA + a.countB)),
      onlyA: onlyA.sort((a, b) => b.countA - a.countA),
      onlyB: onlyB.sort((a, b) => b.countB - a.countB)
    }
  };
}
