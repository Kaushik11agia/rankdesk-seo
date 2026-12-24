// Clearly labeled sample datasets for instant exploration or offline use

export const SAMPLE_KEYWORDS = {
  seed: 'technical seo',
  gl: 'us',
  hl: 'en',
  mode: 'standard',
  isLive: false,
  isSample: true,
  sources: ['Sample Dataset'],
  fetchedAt: new Date().toISOString(),
  total: 18,
  intentBreakdown: {
    Informational: 9,
    Commercial: 6,
    Transactional: 2,
    Navigational: 1
  },
  clusters: [
    { topic: 'Checklist', count: 3, avgDifficulty: 36, avgOpportunity: 81, keywords: ['technical seo checklist', 'technical seo checklist for ecommerce', 'technical seo audit checklist'] },
    { topic: 'Audit', count: 4, avgDifficulty: 45, avgOpportunity: 74, keywords: ['technical seo audit', 'technical seo audit template', 'how to do a technical seo audit', 'technical seo audit services'] },
    { topic: 'Tools', count: 3, avgDifficulty: 52, avgOpportunity: 76, keywords: ['best technical seo tools', 'free technical seo tools', 'technical seo crawler tools'] },
    { topic: 'Core / General', count: 8, avgDifficulty: 41, avgOpportunity: 71, keywords: ['technical seo', 'what is technical seo', 'technical seo vs on page seo', 'technical seo guide for beginners', 'technical seo course', 'technical seo agency pricing', 'technical seo core web vitals', 'screaming frog documentation'] }
  ],
  keywords: [
    { keyword: 'technical seo checklist for ecommerce', wordCount: 5, intent: 'Informational', estDifficulty: 24, valueScore: 62, opportunity: 91, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo audit template', wordCount: 4, intent: 'Commercial', estDifficulty: 31, valueScore: 76, opportunity: 89, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo checklist', wordCount: 3, intent: 'Informational', estDifficulty: 34, valueScore: 54, opportunity: 85, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo guide for beginners', wordCount: 5, intent: 'Informational', estDifficulty: 26, valueScore: 46, opportunity: 82, relevance: 'High', sourceGroup: 'Questions' },
    { keyword: 'free technical seo tools', wordCount: 4, intent: 'Commercial', estDifficulty: 46, valueScore: 74, opportunity: 81, relevance: 'High', sourceGroup: 'Commercial' },
    { keyword: 'technical seo audit checklist', wordCount: 4, intent: 'Informational', estDifficulty: 39, valueScore: 56, opportunity: 80, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo vs on page seo', wordCount: 6, intent: 'Commercial', estDifficulty: 38, valueScore: 60, opportunity: 79, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'best technical seo tools', wordCount: 4, intent: 'Commercial', estDifficulty: 58, valueScore: 86, opportunity: 78, relevance: 'High', sourceGroup: 'Commercial' },
    { keyword: 'how to do a technical seo audit', wordCount: 7, intent: 'Informational', estDifficulty: 29, valueScore: 48, opportunity: 77, relevance: 'High', sourceGroup: 'Questions' },
    { keyword: 'technical seo crawler tools', wordCount: 4, intent: 'Commercial', estDifficulty: 51, valueScore: 79, opportunity: 75, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo core web vitals', wordCount: 5, intent: 'Informational', estDifficulty: 42, valueScore: 52, opportunity: 74, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo agency pricing', wordCount: 4, intent: 'Transactional', estDifficulty: 59, valueScore: 94, opportunity: 74, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo audit services', wordCount: 4, intent: 'Transactional', estDifficulty: 64, valueScore: 92, opportunity: 70, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'technical seo audit', wordCount: 3, intent: 'Commercial', estDifficulty: 62, valueScore: 81, opportunity: 68, relevance: 'High', sourceGroup: 'Seed' },
    { keyword: 'technical seo course', wordCount: 3, intent: 'Commercial', estDifficulty: 55, valueScore: 72, opportunity: 66, relevance: 'High', sourceGroup: 'Modifiers' },
    { keyword: 'screaming frog documentation', wordCount: 3, intent: 'Navigational', estDifficulty: 36, valueScore: 45, opportunity: 64, relevance: 'Related', sourceGroup: 'Modifiers' },
    { keyword: 'what is technical seo', wordCount: 4, intent: 'Informational', estDifficulty: 49, valueScore: 41, opportunity: 62, relevance: 'High', sourceGroup: 'Questions' },
    { keyword: 'technical seo', wordCount: 2, intent: 'Commercial', estDifficulty: 79, valueScore: 75, opportunity: 46, relevance: 'High', sourceGroup: 'Seed' }
  ]
};

export const SAMPLE_AUDIT = {
  url: 'https://rankdesk-demo.com/guides/technical-seo-checklist',
  finalUrl: 'https://rankdesk-demo.com/guides/technical-seo-checklist',
  origin: 'https://rankdesk-demo.com',
  host: 'rankdesk-demo.com',
  statusCode: 200,
  responseTimeMs: 318,
  redirectChain: [],
  fetchedAt: new Date().toISOString(),
  source: 'sample-data',
  score: 84,
  summary: { critical: 1, warnings: 2, passed: 12 },
  meta: {
    title: 'Technical SEO Checklist: 24-Point Site Audit Guide',
    titleLength: 50,
    titlePx: 452,
    description: 'Use this practical 24-point technical SEO checklist to fix crawl errors, speed up Core Web Vitals, validate schema markup, and boost organic rankings.',
    descriptionLength: 150,
    descriptionPx: 896,
    canonical: 'https://rankdesk-demo.com/guides/technical-seo-checklist',
    robots: 'index, follow',
    xRobotsTag: '',
    viewport: 'width=device-width, initial-scale=1',
    charset: 'utf-8',
    lang: 'en',
    hreflangs: [{ lang: 'en', href: 'https://rankdesk-demo.com/guides/technical-seo-checklist' }],
    og: {
      'og:title': 'Technical SEO Checklist: 24-Point Site Audit Guide',
      'og:description': 'Step-by-step crawlability, speed, and schema audit checklist.',
      'og:type': 'article'
    },
    twitter: { 'twitter:card': 'summary_large_image' }
  },
  content: {
    wordCount: 1840,
    readingTimeMin: 8,
    avgWordsPerSentence: 16.4,
    htmlSizeKb: 64.2,
    textToHtmlRatio: 19.6,
    ngrams: {
      unigrams: [
        { term: 'crawl', count: 22, density: 2.34 },
        { term: 'sitemap', count: 16, density: 1.7 },
        { term: 'canonical', count: 15, density: 1.6 },
        { term: 'vitals', count: 13, density: 1.38 },
        { term: 'indexing', count: 12, density: 1.28 },
        { term: 'schema', count: 11, density: 1.17 },
        { term: 'redirects', count: 9, density: 0.96 },
        { term: 'robots', count: 8, density: 0.85 },
        { term: 'mobile', count: 7, density: 0.74 },
        { term: 'lighthouse', count: 6, density: 0.64 }
      ],
      bigrams: [
        { term: 'core web', count: 11, density: 1.17 },
        { term: 'xml sitemap', count: 8, density: 0.85 },
        { term: 'canonical tags', count: 7, density: 0.74 },
        { term: 'structured data', count: 6, density: 0.64 },
        { term: 'crawl budget', count: 5, density: 0.53 }
      ],
      trigrams: [
        { term: 'core web vitals', count: 10, density: 1.06 },
        { term: 'xml sitemap errors', count: 3, density: 0.32 }
      ]
    }
  },
  headings: {
    counts: { h1: 1, h2: 6, h3: 8, h4: 0, h5: 0, h6: 0 },
    total: 15,
    skippedLevels: 0,
    items: [
      { tag: 'h1', level: 1, text: 'Technical SEO Checklist: 24-Point Site Audit Guide' },
      { tag: 'h2', level: 2, text: '1. Crawlability & Indexing Foundations' },
      { tag: 'h3', level: 3, text: 'Verify robots.txt directives' },
      { tag: 'h3', level: 3, text: 'Clean up your XML sitemap' },
      { tag: 'h2', level: 2, text: '2. Canonicalization & Duplicate Content' },
      { tag: 'h3', level: 3, text: 'Self-referencing canonical URLs' },
      { tag: 'h2', level: 2, text: '3. Performance & Core Web Vitals' },
      { tag: 'h3', level: 3, text: 'Optimize Largest Contentful Paint (LCP)' },
      { tag: 'h2', level: 2, text: '4. Structured Data & Rich Results' },
      { tag: 'h2', level: 2, text: '5. Internal Linking & Site Architecture' },
      { tag: 'h2', level: 2, text: '6. Ongoing Monitoring Cadence' }
    ]
  },
  images: {
    total: 6,
    missingAlt: 2,
    emptyAlt: 0,
    lazyLoaded: 4,
    missingDims: 1,
    items: [
      { src: 'https://rankdesk-demo.com/images/crawl-flow.png', alt: 'Search engine crawl and index flow diagram', hasAlt: true, loading: 'eager', hasDims: true },
      { src: 'https://rankdesk-demo.com/images/cwv-thresholds.png', alt: 'Core Web Vitals threshold chart', hasAlt: true, loading: 'lazy', hasDims: true },
      { src: 'https://rankdesk-demo.com/images/sitemap-check.png', alt: '', hasAlt: false, loading: 'lazy', hasDims: false },
      { src: 'https://rankdesk-demo.com/images/redirect-chain.png', alt: '', hasAlt: false, loading: 'lazy', hasDims: true }
    ]
  },
  links: {
    internalCount: 14,
    externalCount: 6,
    nofollowCount: 1,
    emptyAnchorCount: 0,
    internal: [
      { href: 'https://rankdesk-demo.com/guides/internal-linking', anchor: 'internal linking guide', rel: '', nofollow: false },
      { href: 'https://rankdesk-demo.com/guides/schema-markup', anchor: 'JSON-LD schema examples', rel: '', nofollow: false },
      { href: 'https://rankdesk-demo.com/tools/log-analyzer', anchor: 'server log analyzer', rel: '', nofollow: false }
    ],
    external: [
      { href: 'https://developers.google.com/search/docs', anchor: 'Google Search Central Docs', rel: 'noopener', nofollow: false },
      { href: 'https://web.dev/vitals/', anchor: 'web.dev Core Web Vitals', rel: 'noopener', nofollow: false }
    ]
  },
  schemas: [
    { valid: true, types: ['Article', 'FAQPage'], raw: '{\n  "@context": "https://schema.org",\n  "@type": "Article",\n  "headline": "Technical SEO Checklist: 24-Point Site Audit Guide"\n}' }
  ],
  techFiles: {
    robots: { url: 'https://rankdesk-demo.com/robots.txt', exists: true, status: 200, sizeBytes: 142, preview: 'User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: https://rankdesk-demo.com/sitemap.xml' },
    sitemap: { url: 'https://rankdesk-demo.com/sitemap.xml', exists: true, status: 200, sizeBytes: 4820, preview: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://rankdesk-demo.com/</loc></url>\n</urlset>' }
  },
  checks: [
    { id: 'status', category: 'Technical', status: 'pass', title: 'HTTP Status Code', detail: 'Returned HTTP 200.', recommendation: 'Page returns a healthy 2xx status.', weight: 12 },
    { id: 'title', category: 'On-Page', status: 'pass', title: 'Title Tag Length & Width', detail: '50 characters (~452 px).', recommendation: 'Great title length for desktop and mobile SERPs.', weight: 12 },
    { id: 'description', category: 'On-Page', status: 'pass', title: 'Meta Description', detail: '150 characters (~896 px).', recommendation: 'Inside the recommended snippet window.', weight: 9 },
    { id: 'h1', category: 'On-Page', status: 'pass', title: 'Single H1 Heading', detail: '1 H1 found.', recommendation: 'Clear primary heading structure.', weight: 9 },
    { id: 'images', category: 'Content', status: 'fail', title: 'Image Alt Text', detail: '6 images found; 2 missing alt attribute.', recommendation: 'Add descriptive alt text to sitemap-check.png and redirect-chain.png.', weight: 6 },
    { id: 'social', category: 'Social & Schema', status: 'warn', title: 'Open Graph Metadata', detail: 'Missing og:image tag.', recommendation: 'Add og:image (1200×630) for richer social previews.', weight: 4 },
    { id: 'schema', category: 'Social & Schema', status: 'pass', title: 'Structured Data (JSON-LD)', detail: '1 valid block(s): Article, FAQPage.', recommendation: 'JSON-LD parses cleanly.', weight: 5 },
    { id: 'speed', category: 'Performance', status: 'pass', title: 'Server Response Time', detail: 'Fetched in 318 ms (64 KB HTML).', recommendation: 'Fast initial document response.', weight: 6 }
  ]
};

export const SAMPLE_COMPARE = {
  pageA: SAMPLE_AUDIT,
  pageB: {
    ...SAMPLE_AUDIT,
    url: 'https://competitor-seo.com/technical-seo-audit',
    finalUrl: 'https://competitor-seo.com/technical-seo-audit',
    host: 'competitor-seo.com',
    score: 91,
    responseTimeMs: 245,
    meta: {
      ...SAMPLE_AUDIT.meta,
      title: 'The Complete Technical SEO Audit Guide (2026 Edition)',
      description: 'Learn how to run a high-impact technical SEO audit covering crawl budget, log files, JavaScript rendering, Core Web Vitals, and international hreflang.'
    },
    content: { ...SAMPLE_AUDIT.content, wordCount: 2920 },
    headings: { ...SAMPLE_AUDIT.headings, total: 22 },
    links: { ...SAMPLE_AUDIT.links, internalCount: 24, externalCount: 11 },
    images: { ...SAMPLE_AUDIT.images, total: 10, missingAlt: 0 }
  },
  keywordGap: {
    shared: [
      { term: 'crawl', countA: 22, countB: 31 },
      { term: 'sitemap', countA: 16, countB: 18 },
      { term: 'canonical', countA: 15, countB: 19 },
      { term: 'vitals', countA: 13, countB: 17 },
      { term: 'schema', countA: 11, countB: 15 },
      { term: 'robots', countA: 8, countB: 12 }
    ],
    onlyA: [
      { term: 'lighthouse', countA: 6 },
      { term: 'checklist', countA: 14 },
      { term: 'mobile', countA: 7 }
    ],
    onlyB: [
      { term: 'hreflang', countB: 12 },
      { term: 'logfiles', countB: 9 },
      { term: 'rendering', countB: 11 },
      { term: 'pagination', countB: 7 },
      { term: 'structured', countB: 8 },
      { term: 'hydration', countB: 5 },
      { term: 'edge', countB: 4 }
    ]
  }
};

export const SAMPLE_GSC_CSV = `Top queries,Clicks,Impressions,CTR,Position
technical seo checklist,412,18400,2.24%,6.4
core web vitals guide,289,14200,2.04%,8.1
canonical tag best practices,194,11900,1.63%,11.2
xml sitemap errors,160,9600,1.67%,13.5
how to fix crawl errors,82,8400,0.98%,15.8
robots txt disallow examples,645,12300,5.24%,3.1
json ld article schema generator,310,6900,4.49%,4.7
internal linking strategy,145,16800,0.86%,18.2
redirect chain checker,92,5200,1.77%,12.4
seo audit template free,520,7800,6.67%,2.4
meta description pixel width,278,4600,6.04%,3.8
fix lcp slow server response,58,6100,0.95%,19.1
hreflang tag generator,132,7400,1.78%,9.6
screaming frog alternatives,201,10500,1.91%,7.9
indexed though blocked by robots txt,44,4900,0.90%,14.3
orphan pages seo fix,76,3800,2.00%,6.8
mobile usability viewport error,39,4200,0.93%,22.5
structured data testing tool,118,15400,0.77%,24.1`;
