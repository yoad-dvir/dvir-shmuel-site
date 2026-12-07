// מחולל האתר. מריצים: npm run build
// קורא את site.config.json ואת התוכן שב-src/content ומייצר אתר סטטי מלא בתיקייה dist.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';
import { createHash } from 'node:crypto';
import { services, sectors, steps, faq, checklist, about, serviceSeo, tracks } from './src/content/site.mjs';
import { articles as baseArticles } from './src/content/articles.mjs';
import { moreArticles } from './src/content/articles2.mjs';
import { sectorPages } from './src/content/sectors.mjs';
import { articles3 } from './src/content/articles3.mjs';
const articles = [...baseArticles, ...moreArticles, ...articles3];
// נושאי הבלוג, מרוכזים לשש קבוצות כדי שהסינון יהיה שימושי
const CATEGORY = {
  'חובות מעסיק': ['safety-officer-requirement', 'safety-management-plan', 'safety-committee', 'employee-safety-training', 'first-aid-at-work', 'contractor-workers-safety', 'young-workers'],
  'ניהול סיכונים': ['risk-assessment-guide', 'work-accident-what-to-do', 'fire-safety-evacuation', 'emergency-preparedness'],
  'עבודות מסוכנות': ['work-at-height', 'ladder-safety', 'confined-space', 'electrical-safety'],
  'ציוד ומתקנים': ['periodic-inspections', 'forklift-safety', 'personal-protective-equipment', 'warehouse-safety'],
  'בריאות וסביבת עבודה': ['noise-at-work', 'heat-stress-at-work', 'monitoring-and-medical-exams', 'safety-data-sheets', 'office-ergonomics'],
  'אכיפה ואחריות': ['labor-inspector-visit', 'manager-liability'],
};
for (const a of articles) { const hit = Object.entries(CATEGORY).find(([, slugs]) => slugs.includes(a.slug)); if (hit) a.category = hit[0]; }

const ROOT = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));
const SITE = cfg.siteUrl.replace(/\/+$/, '');
const BRAND = `${cfg.name} · ייעוץ בטיחות`;
const TODAY = new Date().toISOString().slice(0, 10);

// מדיניות אבטחת תוכן: האתר טוען קוד, עיצוב וגופנים רק מעצמו
// מזהה שמתחיל ב-GTM הוא תג Google מהסוג החדש: הוא נטען דרך gtm.js, וההגדרות שלו מנוהלות אצל Google
const GA_IS_GTM = /^GTM-/.test(cfg.googleAnalyticsId || '');
const GA_SRC = cfg.googleAnalyticsId ? `https://www.googletagmanager.com/${GA_IS_GTM ? 'gtm.js' : 'gtag/js'}?id=${encodeURIComponent(cfg.googleAnalyticsId)}` : '';
const GA_INLINE = cfg.googleAnalyticsId ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());${GA_IS_GTM ? '' : `gtag('config','${cfg.googleAnalyticsId}');`}` : '';
const formOrigin = cfg.formEndpoint ? ' ' + new URL(cfg.formEndpoint).origin : '';
const CSP = [
  "default-src 'self'",
  `script-src 'self'${GA_INLINE ? ` https://www.googletagmanager.com 'sha256-${createHash('sha256').update(GA_INLINE).digest('base64')}'` : ''}`,
  "style-src 'self'",
  "img-src 'self' data:" + (GA_INLINE ? ' https://www.google-analytics.com https://www.googletagmanager.com' : ''),
  "font-src 'self'",
  `connect-src 'self'${formOrigin}${GA_INLINE ? ' https://*.google-analytics.com https://*.googletagmanager.com' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self'${formOrigin}`,
].join('; ');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const heDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/* ---------- אייקונים ---------- */
const ICONS = {
  helmet: 'M4 16a8 8 0 0 1 16 0M2 16h20v3H2zM10 8.4V5h4v3.4',
  survey: 'M8 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-2M9 3h6v3H9zM9 13l2 2 4-4',
  plan: 'M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M9 13h6M9 17h6',
  training: 'M3 4h18v11H3zM12 15v3M8 21l4-3 4 3M8 8h8M8 11h5',
  building: 'M5 21V5l9-2v18M3 21h18M14 8h5v13M8 8h2M8 12h2M8 16h2M16.5 12h.5M16.5 16h.5',
  ladder: 'M8 3v18M16 3v18M8 7h8M8 11h8M8 15h8M8 19h8',
  folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM8 13h8',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  flame: 'M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3zM9 12l2 2 4-4',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.2a3.5 3.5 0 0 1 0 6.6M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  alert: 'M12 3 2 20h20L12 3zM12 10v4M12 17v.5',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  hook: 'M12 2v5M12 7a2 2 0 0 1 2 2v1M16 14a4 4 0 1 1-8 0h3',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  whatsapp: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zM9 8.5c0 3 2.5 6 6 6.5l1-1.5-2-1-1 .8c-1-.5-1.8-1.3-2.3-2.3l.8-1-1-2z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  arrow: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  a11y: 'M12 3a1.6 1.6 0 1 0 0 3.2A1.6 1.6 0 0 0 12 3zM5 8.5l7 1.2 7-1.2M12 9.7V14M12 14l-3 7M12 14l3 7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3z',
};
const icon = (name, cls = '') =>
  `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${ICONS[name] || ICONS.shield}"/></svg>`;

const MARK = `<svg class="brand__mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect width="48" height="48" rx="13" fill="#ffc533"/><path d="M9 31a15 15 0 0 1 30 0z" fill="#0e1b2e"/><path d="M4 31h40v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#0e1b2e"/><rect x="21" y="13.5" width="6" height="17" rx="2" fill="#0e1b2e"/><path d="M19 31V18.5M29 31V18.5" stroke="#ffc533" stroke-width="1.6"/><path d="M15 31a9 9 0 0 1 4-7.5" stroke="#ffc533" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="13" fill="#ffc533"/><path d="M9 31a15 15 0 0 1 30 0z" fill="#0e1b2e"/><path d="M4 31h40v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#0e1b2e"/><rect x="21" y="13.5" width="6" height="17" rx="2" fill="#0e1b2e"/><path d="M19 31V18.5M29 31V18.5" stroke="#ffc533" stroke-width="1.6"/></svg>`;
const HELMET_ART = `<svg viewBox="0 0 400 400" role="img" aria-label="קסדת בטיחות צהובה"><ellipse cx="200" cy="330" rx="150" ry="16" fill="#000" opacity=".35"/><path d="M70 250a130 130 0 0 1 260 0z" fill="#ffc61a"/><path d="M175 122h50v50h-50z" fill="#e0a800"/><rect x="172" y="104" width="56" height="150" rx="14" fill="#ffd54d"/><path d="M40 250h320a14 14 0 0 1 0 28H40a14 14 0 0 1 0-28z" fill="#e0a800"/><path d="M104 244a98 98 0 0 1 46-78" stroke="#fff" stroke-opacity=".55" stroke-width="10" fill="none" stroke-linecap="round"/></svg>`;

/* איור שער למאמר */
const COVER_NAMES = existsSync(join(ROOT, 'src/static/covers')) ? readdirSync(join(ROOT, 'src/static/covers')).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : [];
const cover = (L, name, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${L('assets/covers/' + (COVER_NAMES.includes(name) ? name : 'helmet') + '.webp')}" width="1200" height="600" alt="" loading="lazy" decoding="async">`;

/* ---------- קישורים ---------- */
function linker(pagePath, preview) {
  const depth = pagePath.split('/').length - 1;
  const up = '../'.repeat(depth);
  return (target) => {
    // target: '', 'services.html', 'blog/', 'blog/slug.html', 'assets/x', '#id'
    if (target.startsWith('#')) return target;
    const [path, hash] = target.split('#');
    let out;
    if (path === '') out = preview ? `${up}index.html` : up || './';
    else if (path.endsWith('/')) out = preview ? `${up}${path}index.html` : `${up}${path}`;
    else out = `${up}${path}`;
    return hash ? `${out}#${hash}` : out;
  };
}
const canonical = (pagePath) => {
  if (pagePath === 'index.html') return `${SITE}/`;
  if (pagePath.endsWith('/index.html')) return `${SITE}/${pagePath.slice(0, -'index.html'.length)}`;
  return `${SITE}/${pagePath}`;
};

const waText = encodeURIComponent(`שלום ${cfg.name}, הגעתי דרך האתר ואשמח לתאם שיחת ייעוץ בנושא בטיחות.`);
const WA = `https://wa.me/${cfg.phoneIntl}?text=${waText}`;
const TEL = `tel:+${cfg.phoneIntl}`;

const NAV = [
  ['', 'ראשי'],
  ['services.html', 'שירותים'],
  ['about.html', 'אודות'],
  ['blog/', 'בלוג'],
  ['contact.html', 'צור קשר'],
];

/* ---------- שלד הדף ---------- */
function layout(p, preview) {
  const L = linker(p.path, preview);
  const url = canonical(p.path);
  const ogImage = `${SITE}/assets/og-image.png`;
  const title = p.title;
  const head = `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="${p.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0e1b2e">
<meta name="format-detection" content="telephone=no">
<meta name="author" content="${esc(cfg.name)}">${p.article ? `\n<meta property="article:published_time" content="${p.article.published}">\n<meta property="article:modified_time" content="${p.article.modified}">\n<meta property="article:section" content="${esc(p.article.section)}">` : ''}
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">\n` : ''}<meta property="og:locale" content="he_IL">
<meta property="og:type" content="${p.ogType || 'website'}">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:title" content="${esc(p.ogTitle || title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(cfg.name)}, ${esc(cfg.role)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.ogTitle || title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${ogImage}">
<link rel="icon" href="${L('favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${L('assets/apple-touch-icon.png')}">
<link rel="manifest" href="${L('site.webmanifest')}">
<link rel="alternate" type="application/rss+xml" title="${esc(BRAND)} · בלוג" href="${L('feed.xml')}">
<link rel="preload" href="${L('assets/fonts/rubik-hebrew.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${L('assets/fonts/assistant-hebrew.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${L('assets/styles.css')}?v=${V.css}">
${(p.jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
${cfg.googleAnalyticsId ? `<script async src="${esc(GA_SRC)}"></script>\n<script>${GA_INLINE}</script>` : ''}`;

  const navHtml = NAV.map(([t, label]) => `<a href="${L(t)}"${p.current === t ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const header = `<div class="progress" aria-hidden="true"></div>
<a class="skip-link" href="#main">דילוג לתוכן הראשי</a>
<header class="site-header">
  <div class="wrap site-header__row">
    <a class="brand" href="${L('')}" aria-label="${esc(cfg.name)}, ${esc(cfg.role)}. לדף הבית">${MARK}<span class="brand__text"><span class="brand__name">${esc(cfg.name)}</span><span class="brand__role">ייעוץ בטיחות בעבודה</span></span></a>
    <nav class="nav" id="site-nav" aria-label="ניווט ראשי">${navHtml}</nav>
    <div class="header-cta"><a class="btn btn--primary btn--small" href="${TEL}" aria-label="התקשרו: ${esc(cfg.phone)}">${icon('phone')}<span class="btn__label ltr">${esc(cfg.phone)}</span></a></div>
    <button class="nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false" aria-label="תפריט">${icon('menu', 'icon-menu')}${icon('close', 'icon-close')}</button>
  </div>
</header>`;

  const footer = `<footer class="site-footer">
  <div class="tape tape--thin" aria-hidden="true"></div>
  <div class="wrap site-footer__grid">
    <div>
      <a class="brand" href="${L('')}">${MARK}<span class="brand__text"><span class="brand__name">${esc(cfg.name)}</span><span class="brand__role">ייעוץ בטיחות בעבודה</span></span></a>
      <p>${esc(cfg.tagline)}. ליווי בטיחות מקצה לקצה למפעלים, לפרויקטי תשתית ולעסקים, ב${esc(cfg.area)}.</p>
    </div>
    <div>
      <h2>שירותים</h2>
      <ul>${services.slice(0, 6).map((s) => `<li><a href="${L('services/' + s.id + '.html')}">${esc(s.title)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>תחומים</h2>
      <ul>${sectorPages.map((s) => `<li><a href="${L('sectors/' + s.id + '.html')}">${esc(s.name)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>באתר</h2>
      <ul>
        <li><a href="${L('about.html')}">אודות ${esc(cfg.name)}</a></li>
        <li><a href="${L('blog/')}">בלוג בטיחות בעבודה</a></li>
        <li><a href="${p.path === 'index.html' ? '#faq' : L('') + '#faq'}">שאלות נפוצות</a></li>
        <li><a href="${L('contact.html')}">צור קשר</a></li>
        <li><a href="${L('accessibility.html')}">הצהרת נגישות</a></li>
        <li><a href="${L('privacy.html')}">מדיניות פרטיות</a></li>
      </ul>
    </div>
    <div>
      <h2>יצירת קשר</h2>
      <ul>
        <li><a href="${TEL}"><span class="ltr">${esc(cfg.phone)}</span></a></li>
        <li><a href="mailto:${esc(cfg.email)}"><span class="ltr">${esc(cfg.email)}</span></a></li>
        <li><a href="${WA}" target="_blank" rel="noopener">וואטסאפ</a></li>
${cfg.hours ? `        <li>${esc(cfg.hours)}</li>` : ''}
      </ul>
    </div>
  </div>
  <div class="wrap site-footer__legal">
    <span>© ${new Date().getFullYear()} ${esc(cfg.name)}. כל הזכויות שמורות.</span>
    <span>המידע באתר כללי ואינו תחליף לייעוץ בטיחות או לייעוץ משפטי פרטני. התמונות להמחשה בלבד.</span>
  </div>
</footer>
<a class="fab fab--wa" href="${WA}" target="_blank" rel="noopener" aria-label="שליחת הודעה בוואטסאפ">${icon('whatsapp')}</a>
<button class="fab fab--a11y" id="a11y-toggle" type="button" aria-controls="a11y-panel" aria-expanded="false" aria-label="תפריט נגישות">${icon('a11y')}</button>
<div class="a11y-panel" id="a11y-panel" role="group" aria-label="התאמות נגישות" hidden>
  <h2>התאמות נגישות</h2>
  <button type="button" id="a11y-font" data-a11y="font" aria-pressed="false">הגדלת טקסט</button>
  <button type="button" id="a11y-contrast" data-a11y="contrast" aria-pressed="false">ניגודיות גבוהה</button>
  <button type="button" id="a11y-still" data-a11y="still" aria-pressed="false">עצירת אנימציות</button>
  <button type="button" id="a11y-links" data-a11y="links" aria-pressed="false">הדגשת קישורים</button>
  <button type="button" id="a11y-reset" data-a11y="reset">איפוס ההתאמות</button>
  <a href="${L('accessibility.html')}">הצהרת הנגישות המלאה</a>
</div>`;

  const scripts = `<script src="${L('assets/main.js')}?v=${V.main}" defer></script>`;
  const body = `${header}\n<main id="main">\n${p.body(L)}\n</main>\n${footer}\n${scripts}`;

  if (preview && p.path === 'index.html') {
    // גרסת תצוגה מקדימה: בלי שלד המסמך, השלד מתווסף בזמן הפרסום
    return `<title>${esc(BRAND)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="assets/styles.css">
<script>document.documentElement.lang='he';document.documentElement.dir='rtl';</script>
<div lang="he" dir="rtl">
${body}
</div>
`;
  }
  return `<!doctype html>\n<html lang="he" dir="rtl">\n<head>\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
}

/* ---------- רכיבים משותפים ---------- */
const crumbs = (L, items) => `<nav class="crumbs" aria-label="מיקומך באתר"><ol>${items.map(([t, label], i) => (i === items.length - 1 ? `<li aria-current="page">${esc(label)}</li>` : `<li><a href="${L(t)}">${esc(label)}</a></li>`)).join('')}</ol></nav>`;
const crumbsLd = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([path, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: canonical(path) })),
});
const pageHead = (L, items, h1, lead, extra = '') => `<div class="page-head on-dark"><div class="wrap page-head__in">${crumbs(L, items)}<h1>${h1}</h1>${lead ? `<p>${lead}</p>` : ''}${extra}</div></div><div class="tape" aria-hidden="true"></div>`;

const postCard = (L, a, i, tag = 'h3') => `<li class="post" data-cat="${esc(a.category)}">
  <a class="post__cover" href="${L('blog/' + a.slug + '.html')}" tabindex="-1" aria-hidden="true">${cover(L, a.icon)}</a>
  <div class="post__body">
    <div class="post__meta"><span class="chip">${esc(a.category)}</span><span>${a.readMin} דקות קריאה</span></div>
    <${tag}><a href="${L('blog/' + a.slug + '.html')}">${esc(a.title)}</a></${tag}>
    <p>${esc(a.description)}</p>
  </div>
</li>`;

const ctaBand = (L, h = 'רוצים לדעת איפה אתם עומדים?', t = 'שיחת היכרות קצרה, בלי התחייבות. נבין מה נדרש מכם בחוק ומה כדאי לעשות קודם.') => `<section class="cta-band" aria-label="יצירת קשר">
  <div class="wrap cta-band__row">
    <div><h2>${h}</h2><p>${t}</p></div>
    <div class="cta-band__actions">
      <a class="btn btn--ink" href="${L('contact.html')}">לתיאום שיחת ייעוץ</a>
      <a class="btn btn--line" href="${TEL}">${icon('phone')}<span class="ltr">${esc(cfg.phone)}</span></a>
    </div>
  </div>
</section>`;

// תמונות אווירה (להמחשה) לצד כותרות המקטעים
const PHOTOS = {
  site: 'יועץ בטיחות בקסדה לבנה ואפוד כחול משוחח עם עובד בשטח',
  plant: 'יועץ בטיחות בקסדה לבנה ומשקפי מגן מצביע על לוח בקרה ומסביר לעובד במפעל',
  briefing: 'יועץ בטיחות בקסדה לבנה מעביר הדרכה לעובדים מחייכים בקסדות צהובות ואפודים זוהרים',
  meeting: 'יועץ בטיחות יושב עם שני מנהלים מול תוכניות, קסדה לבנה וכוס קפה על השולחן',
};
const PHOTO_TAGS = { site: ['helmet', 'סיורי בטיחות בשטח'], plant: ['survey', 'סקר סיכונים בשטח'], briefing: ['training', 'הדרכות לעובדים'], meeting: ['users', 'ליווי שוטף להנהלה'] };
const photo = (L, name, cls = '') => `<figure class="photo${cls ? ' ' + cls : ''}">${cls ? '' : `<figcaption class="photo__tag">${icon(PHOTO_TAGS[name][0])}${PHOTO_TAGS[name][1]}</figcaption>`}<img src="${L('assets/photos/' + name + '-960.webp')}" srcset="${L('assets/photos/' + name + '-560.webp')} 560w, ${L('assets/photos/' + name + '-960.webp')} 960w" sizes="(max-width: 54rem) 92vw, 30rem" width="960" height="960" alt="${esc(PHOTOS[name])}" loading="lazy" decoding="async"></figure>`;
const split = (L, head, name, flip = false) => `<div class="split${flip ? ' split--flip' : ''}">${head}${photo(L, name)}</div>`;

const tracksBlock = (L) => `<ul class="tracks">${tracks.map((t) => `<li class="track track--${t.id}"><span class="track__label">${icon(t.icon)}${esc(t.label)}</span><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p><ul class="ticks">${t.points.map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul><a class="btn ${t.id === 'long' ? 'btn--primary' : 'btn--ink'}" href="${L('contact.html')}">${esc(t.cta)}</a></li>`).join('')}</ul>`;

const contactList = () => `<ul class="contact__list">
  <li>${icon('phone')}<span class="grow"><span class="k">טלפון</span><a class="v ltr" href="${TEL}">${esc(cfg.phone)}</a></span><button class="copy" type="button" data-copy="${esc(cfg.phone)}">העתקה</button></li>
  <li>${icon('whatsapp')}<span class="grow"><span class="k">וואטסאפ</span><a class="v" href="${WA}" target="_blank" rel="noopener">שליחת הודעה</a></span></li>
  <li>${icon('mail')}<span class="grow"><span class="k">דואר אלקטרוני</span><a class="v ltr" href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></span><button class="copy" type="button" data-copy="${esc(cfg.email)}">העתקה</button></li>
  <li>${icon('pin')}<span class="grow"><span class="k">אזור שירות</span><span class="v">${esc(cfg.area)}</span></span></li>
${cfg.hours ? `  <li>${icon('clock')}<span class="grow"><span class="k">שעות פעילות</span><span class="v">${esc(cfg.hours)}</span></span></li>` : ''}
</ul>`;

const contactForm = (hTag = 'h3') => `<form class="form" id="contact-form" novalidate data-wa="${esc(cfg.phoneIntl)}" data-email="${esc(cfg.email)}" data-owner="${esc(cfg.name)}" data-endpoint="${esc(cfg.formEndpoint || '')}"${cfg.formEndpoint ? ` action="${esc(cfg.formEndpoint)}" method="post"` : ''}>
  <${hTag}>השאירו פרטים ונחזור אליכם</${hTag}>
  <div class="form__grid">
    <div class="field"><label for="cf-name">שם מלא <span class="req" aria-hidden="true">*</span></label><input id="cf-name" name="name" type="text" autocomplete="name" required aria-describedby="cf-name-err"><span class="err" id="cf-name-err" role="alert"></span></div>
    <div class="field"><label for="cf-phone">טלפון <span class="req" aria-hidden="true">*</span></label><input id="cf-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required aria-describedby="cf-phone-err"><span class="err" id="cf-phone-err" role="alert"></span></div>
    <div class="field"><label for="cf-email">דואר אלקטרוני</label><input id="cf-email" name="email" type="email" autocomplete="email" dir="ltr" aria-describedby="cf-email-err"><span class="err" id="cf-email-err" role="alert"></span></div>
    <div class="field"><label for="cf-company">שם החברה או העסק</label><input id="cf-company" name="company" type="text" autocomplete="organization"></div>
    <div class="field field--full"><label for="cf-topic">במה אפשר לעזור?</label><select id="cf-topic" name="topic"><option value="">בחרו נושא</option>${services.map((s) => `<option>${esc(s.title)}</option>`).join('')}<option>נושא אחר</option></select></div>
    <div class="field field--full"><label for="cf-message">כמה מילים על המקום ועל הצורך</label><textarea id="cf-message" name="message" rows="4"></textarea></div>
  </div>
  <div class="form__actions">
    <button class="btn btn--primary" type="submit" data-send="form" hidden>שליחת הפנייה</button>
    <a class="btn btn--wa" data-send="whatsapp" href="${WA}" target="_blank" rel="noopener">${icon('whatsapp')}שליחה בוואטסאפ</a>
    <a class="btn btn--line" data-send="email" href="mailto:${esc(cfg.email)}">${icon('mail')}שליחה במייל</a>
  </div>
  <p class="form__status" id="form-status" role="status" hidden></p>
  <p class="form__note">הפרטים משמשים לחזרה אליכם בלבד. לפרטים נוספים ראו את מדיניות הפרטיות.</p>
</form>`;

const HAS_PORTRAIT = existsSync(join(ROOT, 'src/static/photos/dvir-640.webp'));
const businessCard = (L) => `<div class="bcard-wrap">
  ${HAS_PORTRAIT ? `<figure class="portrait"><img src="${L('assets/photos/dvir-640.webp')}" srcset="${L('assets/photos/dvir-320.webp')} 320w, ${L('assets/photos/dvir-640.webp')} 640w" sizes="15rem" width="640" height="640" alt="${esc(cfg.name)}, ${esc(cfg.role)}" loading="lazy" decoding="async"></figure>` : ''}
  <button class="bcard" type="button" aria-pressed="false" aria-label="כרטיס הביקור של ${esc(cfg.name)}. לחיצה הופכת את הכרטיס ומציגה פרטי קשר">
    <span class="bcard__inner">
      <span class="bcard__face bcard__front">
        <svg class="bcard__logo" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="13" fill="#ffc533"/><path d="M9 31a15 15 0 0 1 30 0z" fill="#0e1b2e"/><path d="M4 31h40v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#0e1b2e"/><rect x="21" y="13.5" width="6" height="17" rx="2" fill="#0e1b2e"/><path d="M19 31V18.5M29 31V18.5" stroke="#ffc533" stroke-width="1.6"/></svg>
        <span><span class="bcard__name">${esc(cfg.name)}</span><span class="bcard__role">${esc(cfg.tagline)}</span></span>
      </span>
      <span class="bcard__face bcard__back">
        <span>${icon('phone')}<bdi>${esc(cfg.phone)}</bdi></span>
        <span>${icon('mail')}<bdi>${esc(cfg.email)}</bdi></span>
        <span>${icon('pin')}${esc(cfg.area)}</span>
        <span>${icon('helmet')}${esc(cfg.role)}</span>
      </span>
    </span>
  </button>
  <p class="bcard-hint">לחצו על הכרטיס כדי להפוך אותו</p>
</div>`;

/* ---------- נתוני סכמה ---------- */
const personLd = { '@type': 'Person', '@id': `${SITE}/#person`, image: `${SITE}/assets/photos/dvir-640.webp`, name: cfg.name, alternateName: cfg.nameEn, jobTitle: cfg.role, url: `${SITE}/about.html`, worksFor: { '@id': `${SITE}/#business` } };
const sameAs = Object.values(cfg.social || {}).filter(Boolean);
const businessLd = {
  '@type': 'ProfessionalService', '@id': `${SITE}/#business`, name: BRAND, url: `${SITE}/`,
  description: `${cfg.name}, ${cfg.tagline}. ממונה בטיחות במיקור חוץ, סקרי סיכונים, תכנית לניהול הבטיחות והדרכות עובדים.`,
  telephone: `+${cfg.phoneIntl}`, email: cfg.email, image: `${SITE}/assets/og-image.png`, logo: `${SITE}/assets/icon-512.png`,
  areaServed: { '@type': 'Country', name: 'ישראל' }, address: { '@type': 'PostalAddress', addressCountry: 'IL' },
  founder: { '@id': `${SITE}/#person` }, knowsLanguage: ['he'],
  ...(sameAs.length ? { sameAs } : {}),
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'שירותי ייעוץ בטיחות', itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.short, url: `${SITE}/services/${s.id}.html` } })) },
};
const websiteLd = { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: BRAND, inLanguage: 'he-IL', publisher: { '@id': `${SITE}/#business` } };
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) };

/* ---------- דפים ---------- */
const pages = [];

// דף הבית
pages.push({
  path: 'index.html', current: '', hero3d: true,
  title: `${cfg.name} | יועץ בטיחות וממונה בטיחות בעבודה`,
  description: `${cfg.name}, ${cfg.tagline}: ממונה בטיחות במיקור חוץ, סקרי סיכונים, תכנית לניהול הבטיחות והדרכות עובדים. ליווי מקצה לקצה ב${cfg.area}.`,
  jsonld: [{ '@context': 'https://schema.org', '@graph': [websiteLd, businessLd, personLd] }, faqLd],
  body: (L) => `<section class="hero on-dark" data-hero>
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="badge">${icon('shield')}${esc(cfg.tagline)}</p>
      <h1><span class="hero__name">${esc(cfg.name)}</span><span class="hero__role">${esc(cfg.role)}</span></h1>
      <p class="hero__lead">ליווי בטיחות מקצה לקצה למפעלים, לפרויקטי תשתית ולעסקים: סקרי סיכונים, תכנית לניהול הבטיחות, הדרכות עובדים וממונה בטיחות במיקור חוץ. <strong>כדי שכל עובד יחזור הביתה בשלום.</strong></p>
      <div class="hero__actions">
        <a class="btn btn--primary" href="#contact">לתיאום שיחת ייעוץ</a>
        <a class="btn btn--ghost" href="${WA}" target="_blank" rel="noopener">${icon('whatsapp')}וואטסאפ</a>
      </div>
    </div>
    <div class="hero__stage">
      <canvas class="hero__canvas" data-hero-canvas data-hero-src="${L('assets/hero3d.js')}?v=${V.hero}" tabindex="0" role="img" aria-label="הדמיה תלת־ממדית של קסדת בטיחות צהובה מוקפת סרט אזהרה, קונוס, שלט אזהרה ומגן. אפשר לסובב בגרירה או במקשי החצים"></canvas>
      <div class="hero__fallback" aria-hidden="true">${HELMET_ART}</div>
      <p class="hero__hint" aria-hidden="true">גררו את הקסדה כדי לסובב אותה</p>
      <span class="float float--a" aria-hidden="true">${icon('survey')}סקר סיכונים</span>
      <span class="float float--b" aria-hidden="true">${icon('training')}הדרכות עובדים</span>
      <span class="float float--c" aria-hidden="true">${icon('shield')}ליווי שוטף</span>
    </div>
  </div>
</section>
<div class="tape" aria-hidden="true"></div>
<div class="sectors on-dark"><div class="wrap"><ul aria-label="תחומי פעילות">${sectorPages.map((s) => `<li><a href="${L('sectors/' + s.id + '.html')}">${esc(s.name)}</a></li>`).join('')}</ul></div></div>

<section class="section" id="services" aria-labelledby="services-h">
  <div class="wrap">
    ${split(L, `<div class="section__head"><p class="eyebrow">שירותי בטיחות בעבודה</p><h2 id="services-h">שירותי בטיחות <span class="hl">שמותאמים</span> למקום העבודה שלכם</h2><p>מהסיור הראשון בשטח ועד תיק בטיחות מסודר שמוכן לביקורת של מפקח עבודה.</p></div>`, 'plant', false)}
    <ul class="tags">${services.map((s) => `<li class="tag"><a class="tag__body" href="${L('services/' + s.id + '.html')}">${icon(s.icon, 'tag__icon')}<h3>${esc(s.title)}</h3><p>${esc(s.short)}</p><span class="tag__more">לפרטים ${icon('arrow')}</span></a></li>`).join('')}</ul>
  </div>
</section>

<section class="section section--paper" id="tracks" aria-labelledby="tracks-h">
  <div class="wrap">
    ${split(L, `<div class="section__head"><p class="eyebrow">מסלולי ליווי</p><h2 id="tracks-h">ליווי <span class="hl">קצר מועד</span> או <span class="hl">ארוך טווח</span></h2><p>יש מקומות שצריכים מענה לפרויקט אחד, ויש שרוצים שגרה קבועה. בוחרים את מה שמתאים לכם, ואפשר לעבור ממסלול למסלול.</p></div>`, 'meeting', true)}
    ${tracksBlock(L)}
  </div>
</section>

<section class="section" id="process" aria-labelledby="process-h">
  <div class="wrap">
    ${split(L, `<div class="section__head"><p class="eyebrow">איך עובדים</p><h2 id="process-h">חמישה שלבים, מהסיור הראשון ועד <span class="hl">שגרת בטיחות</span></h2></div>`, 'site', false)}
    <ol class="steps">${steps.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
  </div>
</section>

<section class="section section--dark on-dark" id="check" aria-labelledby="check-h">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">בדיקה עצמית</p><h2 id="check-h">דקה אחת: האם <span class="hl">הבסיס</span> אצלכם מכוסה?</h2><p>סמנו את מה שכבר קיים במקום העבודה שלכם.</p></div>
    <div class="check" data-check>
      <div>
        <ul class="check__list">${checklist.map((c, i) => `<li><label class="check__item" for="chk-${i}"><input type="checkbox" id="chk-${i}"><span>${esc(c)}</span></label></li>`).join('')}</ul>
        <p class="check__note">הרשימה כללית ואינה מחליפה בדיקה מקצועית. החובות המדויקות תלויות בענף, במספר העובדים ובסוג הסיכונים.</p>
      </div>
      <div class="check__result" aria-live="polite">
        <div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="ring__bg" cx="60" cy="60" r="52"/><circle class="ring__fg" cx="60" cy="60" r="52" pathLength="100" data-check-ring/></svg><span class="check__score" data-check-score>0/${checklist.length}</span></div>
        <h3 data-check-title>יש פערים שכדאי לסגור</h3>
        <p data-check-text>הסעיפים שלא סומנו עלולים להיות חשיפה בטיחותית ומשפטית. אפשר להתחיל מסיור במקום ומיפוי מסודר.</p>
        <a class="btn btn--ink" href="#contact">לתיאום בדיקה מסודרת</a>
      </div>
    </div>
  </div>
</section>

<section class="section" id="about" aria-labelledby="about-h">
  <div class="wrap about">
    <div class="about__text">
      <p class="eyebrow">אודות</p>
      <h2 class="h2" id="about-h">${esc(about.heading)}</h2>
      <p class="lead">${esc(about.lead)}</p>
      <p>${esc(about.paragraphs[0])}</p>
      <ul class="ticks">${about.points.map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>
      <p><a class="btn btn--line" href="${L('about.html')}">עוד על דביר ועל שיטת העבודה</a></p>
    </div>
    ${businessCard(L)}
  </div>
</section>

<section class="section section--paper" id="blog" aria-labelledby="blog-h">
  <div class="wrap">
    ${split(L, `<div class="section__head"><p class="eyebrow">בלוג בטיחות בעבודה</p><h2 id="blog-h"><span class="hl">מדריכים מעשיים</span> למעסיקים ולמנהלים</h2><p>מה החוק דורש, מה עושים בפועל, ומה בודקים לפני שמפקח עבודה מגיע.</p></div>`, 'briefing', true)}
    <ul class="posts">${articles.slice(0, 3).map((a, i) => postCard(L, a, i)).join('')}</ul>
    <div class="section__foot"><a class="btn btn--ink" href="${L('blog/')}">לכל ${articles.length} המאמרים בבלוג</a></div>
  </div>
</section>

<section class="section" id="faq" aria-labelledby="faq-h">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">שאלות נפוצות</p><h2 id="faq-h">שאלות שמעסיקים שואלים <span class="hl">לפני שמתחילים</span></h2></div>
    <div class="faq">${faq.map((f) => `<details><summary>${esc(f.q)}</summary><div class="faq__a">${f.a}</div></details>`).join('')}</div>
  </div>
</section>

<section class="section section--dark on-dark" id="contact" aria-labelledby="contact-h">
  <div class="wrap contact">
    <div class="contact__info">
      <div class="section__head section__head--flush"><p class="eyebrow">צור קשר</p><h2 id="contact-h">מדברים עם <span class="hl">${esc(cfg.name)}</span></h2><p>ספרו בקצרה על מקום העבודה ונחזור אליכם לתיאום שיחת היכרות.</p></div>
      ${contactList()}
    </div>
    ${contactForm()}
  </div>
</section>`,
});

// שירותים
pages.push({
  path: 'services.html', current: 'services.html',
  title: `שירותי ייעוץ בטיחות וממונה בטיחות | ${cfg.name}`,
  description: `כל שירותי הבטיחות במקום אחד: ממונה בטיחות חיצוני, סקר סיכונים, תכנית לניהול הבטיחות, הדרכות, עבודה בגובה וחקירת תאונות.`,
  jsonld: [crumbsLd([['index.html', 'ראשי'], ['services.html', 'שירותים']]), { '@context': 'https://schema.org', '@graph': [businessLd, personLd] }],
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['services.html', 'שירותים']], 'שירותי ייעוץ בטיחות בעבודה', 'ליווי מלא או שירות נקודתי, לפי מה שמקום העבודה שלכם צריך. כל שירות מתחיל בהבנה של השטח ושל האנשים שעובדים בו.')}
<section class="section section--paper">
  <div class="wrap">
    ${services.map((s) => `<article class="service" id="${s.id}">
      ${icon(s.icon, 'service__icon')}
      <div class="service__body">
        <h2><a href="${L('services/' + s.id + '.html')}">${esc(s.title)}</a></h2>
        ${s.long.map((x) => `<p>${x}</p>`).join('')}
        <h3>מה מקבלים</h3>
        <ul class="ticks">${s.gets.map((g) => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul>
        <p class="service__links"><a href="${L('services/' + s.id + '.html')}">לעמוד השירות המלא</a><a href="${L('contact.html')}">לתיאום שיחה בנושא</a>${s.article ? `<a href="${L('blog/' + s.article + '.html')}">למדריך המלא בבלוג</a>` : ''}</p>
      </div>
    </article>`).join('')}
  </div>
</section>
<section class="section" aria-labelledby="sectors-h">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">תחומי פעילות</p><h2 id="sectors-h">ליווי שמותאם לתחום שלכם</h2><p>לכל תחום סיכונים ודרישות חוק משלו. בחרו את התחום שלכם כדי לראות מה חל עליכם.</p></div>
    <ul class="tags">${sectorPages.map((o) => `<li class="tag"><a class="tag__body" href="${L('sectors/' + o.id + '.html')}">${icon(o.icon, 'tag__icon')}<h3>${esc(o.name)}</h3><p>${esc(o.lead.split('. ')[0])}.</p><span class="tag__more">לעמוד התחום ${icon('arrow')}</span></a></li>`).join('')}</ul>
  </div>
</section>
<section class="section section--paper" aria-labelledby="tracks-h">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">מסלולי ליווי</p><h2 id="tracks-h">ליווי <span class="hl">קצר מועד</span> או <span class="hl">ארוך טווח</span></h2><p>כל שירות אפשר לקבל כפרויקט נקודתי או כחלק מליווי שוטף.</p></div>
    ${tracksBlock(L)}
  </div>
</section>
${ctaBand(L)}`,
});

const SERVICE_PHOTO = { 'risk-survey': 'plant', training: 'briefing', 'safety-officer': 'meeting' };

// שירותים: עמוד נפרד לכל שירות
services.forEach((s, idx) => {
  const seo = serviceSeo[s.id];
  const path = `services/${s.id}.html`;
  const art = s.article ? articles.find((a) => a.slug === s.article) : null;
  const others = [1, 2, 3].map((k) => services[(idx + k) % services.length]);
  const trail = [['index.html', 'ראשי'], ['services.html', 'שירותים'], [path, s.title]];
  pages.push({
    path, current: 'services.html',
    title: `${seo.seoTitle} | ${cfg.name}`,
    ogTitle: seo.h1,
    description: seo.seoDesc,
    jsonld: [crumbsLd(trail), {
      '@context': 'https://schema.org', '@type': 'Service', name: seo.h1, serviceType: s.title, description: seo.seoDesc, url: canonical(path),
      areaServed: { '@type': 'Country', name: 'ישראל' },
      provider: { '@type': 'ProfessionalService', '@id': `${SITE}/#business`, name: BRAND, url: `${SITE}/`, telephone: `+${cfg.phoneIntl}` },
    }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: seo.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    body: (L) => `${pageHead(L, [['', 'ראשי'], ['services.html', 'שירותים'], [path, s.title]], esc(seo.h1), esc(s.short))}
<section class="section section--paper">
  <div class="wrap article">
    <div class="prose">
      ${SERVICE_PHOTO[s.id] ? photo(L, SERVICE_PHOTO[s.id], 'photo--wide') : ''}
      ${s.long.map((x) => `<p>${x}</p>`).join('')}
      <h2>מה מקבלים</h2>
      <ul class="ticks">${s.gets.map((g) => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul>
      <h2>למי זה מתאים</h2>
      <p>${esc(seo.who)}</p>
      <h2>איך זה עובד</h2>
      <ol>${steps.map((st) => `<li><strong>${esc(st.title)}.</strong> ${esc(st.text)}</li>`).join('')}</ol>
      <h2>שאלות נפוצות</h2>
      <div class="faq">${seo.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div class="faq__a"><p>${esc(a)}</p></div></details>`).join('')}</div>
      ${art ? `<p class="service__links"><a href="${L('blog/' + art.slug + '.html')}">למדריך המלא בבלוג: ${esc(art.title)}</a></p>` : ''}
    </div>
    <aside class="aside" aria-label="יצירת קשר">
      <div class="aside__card on-dark"><h2>רוצים לשמוע עוד?</h2><p>שיחת היכרות קצרה עם ${esc(cfg.name)}, בלי התחייבות.</p><a class="btn btn--primary" href="${L('contact.html')}">לתיאום שיחת ייעוץ</a><a class="btn btn--ghost" href="${TEL}">${icon('phone')}<span class="ltr">${esc(cfg.phone)}</span></a><a class="btn btn--ghost" href="${WA}" target="_blank" rel="noopener">${icon('whatsapp')}וואטסאפ</a></div>
    </aside>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">שירותים נוספים</p><h2>עוד שירותי בטיחות</h2></div>
    <ul class="tags">${others.map((o) => `<li class="tag"><a class="tag__body" href="${L('services/' + o.id + '.html')}">${icon(o.icon, 'tag__icon')}<h3>${esc(o.title)}</h3><p>${esc(o.short)}</p><span class="tag__more">לפרטים ${icon('arrow')}</span></a></li>`).join('')}</ul>
  </div>
</section>
${ctaBand(L)}`,
  });
});

// תחומי פעילות: עמוד לכל תחום
sectorPages.forEach((sec, idx) => {
  const path = `sectors/${sec.id}.html`;
  const svc = sec.services.map((id) => services.find((s) => s.id === id)).filter(Boolean);
  const arts = sec.articles.map((slug) => articles.find((a) => a.slug === slug)).filter(Boolean);
  const artOf = (slug) => articles.find((a) => a.slug === slug);
  const trail = [['index.html', 'ראשי'], ['services.html', 'שירותים'], [path, sec.name]];
  pages.push({
    path, current: 'services.html',
    title: `${sec.seoTitle} | ${cfg.name}`,
    ogTitle: sec.h1,
    description: sec.seoDesc,
    jsonld: [crumbsLd(trail), {
      '@context': 'https://schema.org', '@type': 'Service', name: sec.h1, serviceType: 'ייעוץ בטיחות בעבודה', description: sec.seoDesc, url: canonical(path),
      areaServed: { '@type': 'Country', name: 'ישראל' }, audience: { '@type': 'BusinessAudience', name: sec.name },
      provider: { '@type': 'ProfessionalService', '@id': `${SITE}/#business`, name: BRAND, url: `${SITE}/`, telephone: `+${cfg.phoneIntl}` },
    }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: sec.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    body: (L) => `${pageHead(L, [['', 'ראשי'], ['services.html', 'שירותים'], [path, sec.name]], esc(sec.h1), esc(sec.lead))}
<section class="section section--paper">
  <div class="wrap article">
    <div class="prose">
      ${sec.photo ? photo(L, sec.photo, 'photo--wide') : ''}
      <h2>הסיכונים האופייניים</h2>
      <ul class="ticks ticks--risk">${sec.risks.map((x) => `<li>${icon('alert')}<span>${esc(x)}</span></li>`).join('')}</ul>
      <h2>מה החוק דורש</h2>
      <ul class="duties">${sec.duties.map(([text, slug]) => `<li><span>${esc(text)}</span>${artOf(slug) ? `<a href="${L('blog/' + slug + '.html')}">למדריך המלא ${icon('arrow')}</a>` : ''}</li>`).join('')}</ul>
      <h2>איך הליווי נראה</h2>
      <p>אפשר לבחור בליווי קצר מועד, לפרויקט או לצורך מוגדר, או בליווי ארוך טווח עם ביקורים קבועים לאורך השנה. בשני המקרים מתחילים בסיור במקום ובמיפוי של מה שקיים מול מה שנדרש.</p>
      <ol>${steps.map((st) => `<li><strong>${esc(st.title)}.</strong> ${esc(st.text)}</li>`).join('')}</ol>
      <h2>שאלות נפוצות</h2>
      <div class="faq">${sec.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div class="faq__a"><p>${esc(a)}</p></div></details>`).join('')}</div>
    </div>
    <aside class="aside" aria-label="יצירת קשר">
      <div class="aside__card on-dark"><h2>רוצים לשמוע עוד?</h2><p>שיחת היכרות קצרה עם ${esc(cfg.name)}, בלי התחייבות.</p><a class="btn btn--primary" href="${L('contact.html')}">לתיאום שיחת ייעוץ</a><a class="btn btn--ghost" href="${TEL}">${icon('phone')}<span class="ltr">${esc(cfg.phone)}</span></a><a class="btn btn--ghost" href="${WA}" target="_blank" rel="noopener">${icon('whatsapp')}וואטסאפ</a></div>
      <nav class="aside__toc" aria-label="תחומים נוספים"><h2>תחומים נוספים</h2><ol>${sectorPages.filter((o) => o.id !== sec.id).map((o) => `<li><a href="${L('sectors/' + o.id + '.html')}">${esc(o.name)}</a></li>`).join('')}</ol></nav>
    </aside>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">שירותים מתאימים</p><h2>השירותים שהכי רלוונטיים לתחום</h2></div>
    <ul class="tags">${svc.map((o) => `<li class="tag"><a class="tag__body" href="${L('services/' + o.id + '.html')}">${icon(o.icon, 'tag__icon')}<h3>${esc(o.title)}</h3><p>${esc(o.short)}</p><span class="tag__more">לפרטים ${icon('arrow')}</span></a></li>`).join('')}</ul>
  </div>
</section>
<section class="section section--paper">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">מהבלוג</p><h2>מדריכים שכדאי לקרוא</h2></div>
    <ul class="posts">${arts.map((a, i) => postCard(L, a, i)).join('')}</ul>
  </div>
</section>
${ctaBand(L)}`,
  });
});

// אודות
pages.push({
  path: 'about.html', current: 'about.html',
  title: `אודות ${cfg.name} | ${cfg.tagline}`,
  description: `הכירו את ${cfg.name}, יועץ בטיחות וממונה בטיחות בעבודה: גישה מעשית, נוכחות בשטח וליווי אישי של מעסיקים ומנהלים ב${cfg.area}.`,
  ogType: 'profile',
  jsonld: [crumbsLd([['index.html', 'ראשי'], ['about.html', 'אודות']]), { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { ...personLd, '@context': undefined } }],
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['about.html', 'אודות']], `אודות ${esc(cfg.name)}`, esc(cfg.tagline) + '. ' + esc(about.lead))}
<section class="section">
  <div class="wrap about">
    <div class="about__text">
      <h2 class="h2">${esc(about.heading)}</h2>
      ${about.paragraphs.map((x) => `<p>${esc(x)}</p>`).join('')}
      <ul class="ticks">${about.points.map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>
    </div>
    ${businessCard(L)}
  </div>
</section>
<section class="section section--paper">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">שיטת העבודה</p><h2>איך נראה ליווי בטיחות בפועל</h2></div>
    <ol class="steps">${steps.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">עקרונות</p><h2>${esc(about.valuesHeading)}</h2></div>
    <ul class="tags">${about.values.map((v) => `<li class="tag"><div class="tag__body">${icon(v.icon, 'tag__icon')}<h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></div></li>`).join('')}</ul>
  </div>
</section>
${ctaBand(L)}`,
});

// בלוג: דף ראשי
pages.push({
  path: 'blog/index.html', current: 'blog/',
  title: `בלוג בטיחות בעבודה: מדריכים למעסיקים | ${cfg.name}`,
  description: `מדריכים מעשיים בעברית על בטיחות בעבודה: ממונה בטיחות, סקר סיכונים, עבודה בגובה, הדרכות עובדים, ציוד מגן, תאונות עבודה ועוד.`,
  jsonld: [crumbsLd([['index.html', 'ראשי'], ['blog/index.html', 'בלוג']]), {
    '@context': 'https://schema.org', '@type': 'Blog', '@id': `${SITE}/blog/#blog`, url: `${SITE}/blog/`, name: `בלוג בטיחות בעבודה · ${cfg.name}`, inLanguage: 'he-IL', publisher: { '@id': `${SITE}/#business` },
    blogPost: articles.map((a) => ({ '@type': 'BlogPosting', headline: a.title, url: `${SITE}/blog/${a.slug}.html`, datePublished: a.date })),
  }],
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['blog/', 'בלוג']], 'בלוג בטיחות בעבודה', 'מדריכים מעשיים למעסיקים, למנהלים ולאחראי בטיחות: מה החוק דורש, מה עושים בפועל, ומאיפה מתחילים.')}
<section class="section">
  <div class="wrap">
    <div class="blogbar" data-blog-filter>
      <div class="blogbar__search"><label class="sr-only" for="blog-q">חיפוש במאמרים</label>${icon('search')}<input id="blog-q" type="search" placeholder="חיפוש במאמרים, למשל: מלגזה, רעש, הדרכה" autocomplete="off"></div>
      <div class="blogbar__cats" role="group" aria-label="סינון לפי נושא"><button type="button" class="pill is-on" data-cat="" aria-pressed="true">הכול</button>${[...new Set(articles.map((a) => a.category))].map((c) => `<button type="button" class="pill" data-cat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>
    </div>
    <p class="blogbar__count" data-blog-count aria-live="polite"></p>
    <ul class="posts" data-blog-list>${articles.map((a, i) => postCard(L, a, i, 'h2')).join('')}</ul>
    <p class="blogbar__empty" data-blog-empty hidden>לא נמצאו מאמרים שמתאימים לחיפוש. נסו מילה אחרת או בחרו "הכול".</p>
  </div>
</section>
${ctaBand(L, 'יש שאלה שלא מצאתם עליה תשובה?', 'שלחו אותה. אם היא מעניינת עוד מעסיקים, היא תהפוך למאמר הבא.')}`,
});

// בלוג: מאמרים
articles.forEach((a, idx) => {
  const toc = [];
  let n = 0;
  const bodyHtml = a.body.replace(/<h2>(.*?)<\/h2>/g, (_, t) => { n += 1; toc.push([`s${n}`, strip(t)]); return `<h2 id="s${n}">${t}</h2>`; });
  const related = [1, 2, 3].map((k) => articles[(idx + k) % articles.length]);
  const path = `blog/${a.slug}.html`;
  pages.push({
    path, current: 'blog/', ogType: 'article', article: { published: a.date, modified: a.updated || a.date, section: a.category },
    title: `${a.seoTitle || a.title} | ${cfg.name}`,
    ogTitle: a.title,
    description: a.description,
    jsonld: [crumbsLd([['index.html', 'ראשי'], ['blog/index.html', 'בלוג'], [path, a.title]]), {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, description: a.description,
      datePublished: a.date, dateModified: a.updated || a.date, inLanguage: 'he-IL', articleSection: a.category,
      mainEntityOfPage: canonical(path), image: `${SITE}/assets/covers/${COVER_NAMES.includes(a.icon) ? a.icon : 'helmet'}.webp`,
      author: { '@type': 'Person', name: cfg.name, url: `${SITE}/about.html` },
      publisher: { '@type': 'Organization', name: BRAND, logo: { '@type': 'ImageObject', url: `${SITE}/assets/icon-512.png` } },
    }],
    body: (L) => `${pageHead(L, [['', 'ראשי'], ['blog/', 'בלוג'], [path, a.title]], esc(a.title), esc(a.description), `<div class="post__meta"><span class="chip">${esc(a.category)}</span><span class="byline">${HAS_PORTRAIT ? `<img class="avatar" src="${L('assets/photos/dvir-320.webp')}" width="40" height="40" alt="">` : ''}מאת ${esc(cfg.name)}</span><span>עודכן: <time datetime="${a.updated || a.date}">${heDate(a.updated || a.date)}</time></span><span>${a.readMin} דקות קריאה</span></div>`)}
<section class="section section--paper">
  <div class="wrap article">
    <article class="prose">
      ${cover(L, a.icon, 'article__cover')}
      <div class="tldr"><h2>בקצרה</h2><ul>${a.tldr.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      ${bodyHtml}
      <div class="share"><span>מצאתם את המאמר שימושי?</span><a class="btn btn--wa btn--small" href="https://wa.me/?text=${encodeURIComponent(a.title + ' ' + canonical(path))}" target="_blank" rel="noopener">${icon('whatsapp')}שיתוף בוואטסאפ</a><button class="btn btn--line btn--small" type="button" data-copy="${canonical(path)}">העתקת קישור</button></div>
      <p class="disclaimer">המאמר נועד לתת מידע כללי בלבד ואינו מהווה ייעוץ בטיחות או ייעוץ משפטי. החקיקה מתעדכנת מעת לעת, ולכן לפני קבלת החלטות יש לבדוק את הנוסח המעודכן של החוק והתקנות ולהתייעץ עם איש מקצוע שמכיר את מקום העבודה.</p>
    </article>
    <aside class="aside" aria-label="מידע נוסף">
      <nav class="aside__toc" aria-label="תוכן העניינים"><h2>במאמר הזה</h2><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>
      <div class="aside__card on-dark"><h2>צריכים עזרה ביישום?</h2><p>${esc(cfg.name)} מלווה מעסיקים בדיוק בנושאים האלה, מהמיפוי הראשון ועד שגרה מסודרת.</p><a class="btn btn--primary" href="${L('contact.html')}">לתיאום שיחת ייעוץ</a><a class="btn btn--ghost" href="${WA}" target="_blank" rel="noopener">${icon('whatsapp')}וואטסאפ</a></div>
    </aside>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">להמשך קריאה</p><h2>מאמרים נוספים בבלוג</h2></div>
    <ul class="posts">${related.map((r, i) => postCard(L, r, idx + i + 1)).join('')}</ul>
  </div>
</section>
${ctaBand(L)}`,
  });
});

// צור קשר
pages.push({
  path: 'contact.html', current: 'contact.html',
  title: `צור קשר | ${cfg.name}, יועץ בטיחות`,
  description: `יצירת קשר עם ${cfg.name}, יועץ בטיחות וממונה בטיחות בעבודה: טלפון ${cfg.phone}, וואטסאפ, מייל או טופס פנייה. שירות ב${cfg.area}.`,
  jsonld: [crumbsLd([['index.html', 'ראשי'], ['contact.html', 'צור קשר']]), { '@context': 'https://schema.org', '@type': 'ContactPage', url: `${SITE}/contact.html`, mainEntity: businessLd }],
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['contact.html', 'צור קשר']], `צור קשר עם ${esc(cfg.name)}`, 'ספרו בקצרה על מקום העבודה ועל מה שמטריד אתכם. נחזור אליכם לתיאום שיחת היכרות, בלי התחייבות.')}
<section class="section section--dark on-dark">
  <div class="wrap contact">
    <div class="contact__info">
      ${contactList()}
      <p><a class="btn btn--ghost" href="${L('assets/dvir-shmuel.vcf')}" download>${icon('users')}שמירת איש קשר בטלפון</a></p>
    </div>
    ${contactForm('h2')}
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section__head"><p class="eyebrow">לפני שמתקשרים</p><h2>שאלות נפוצות</h2></div>
    <div class="faq">${faq.slice(0, 4).map((f) => `<details><summary>${esc(f.q)}</summary><div class="faq__a">${f.a}</div></details>`).join('')}</div>
  </div>
</section>`,
});

// הצהרת נגישות
pages.push({
  path: 'accessibility.html',
  title: `הצהרת נגישות | ${cfg.name}`,
  description: `הצהרת הנגישות של אתר ${cfg.name}: ההתאמות שבוצעו באתר, מגבלות ידועות ופרטי קשר לפניות בנושא נגישות.`,
  jsonld: [crumbsLd([['index.html', 'ראשי'], ['accessibility.html', 'הצהרת נגישות']])],
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['accessibility.html', 'הצהרת נגישות']], 'הצהרת נגישות', 'חשוב לנו שכל אדם יוכל להשתמש באתר בנוחות, גם אנשים עם מוגבלות.')}
<section class="section section--paper"><div class="wrap"><div class="prose legal">
  <h2>מה נעשה באתר</h2>
  <p>האתר נבנה במטרה לעמוד בהנחיות התקן הישראלי ת"י 5568 להנגשת תכנים באינטרנט, המבוסס על הנחיות WCAG 2.0 ברמה AA.</p>
  <ul>
    <li>מבנה סמנטי עם כותרות מסודרות, אזורי ניווט ותיאורים חלופיים לאיורים.</li>
    <li>ניווט מלא במקלדת, כולל קישור "דילוג לתוכן הראשי" וסימון ברור של המיקוד.</li>
    <li>ניגודיות צבעים גבוהה, וגודל טקסט שמתאים את עצמו למסך ולהגדרות הדפדפן.</li>
    <li>תפריט נגישות בכל דף: הגדלת טקסט, ניגודיות גבוהה, הדגשת קישורים ועצירת אנימציות.</li>
    <li>האתר מכבד את הגדרת "הפחתת תנועה" של מערכת ההפעלה, וההדמיה התלת־ממדית נעצרת בהתאם.</li>
    <li>טופס יצירת הקשר כולל תוויות ברורות והודעות שגיאה בטקסט.</li>
  </ul>
  <h2>מגבלות ידועות</h2>
  <p>ההדמיה התלת־ממדית בדף הבית היא קישוטית, ויש לה תיאור חלופי בטקסט. ייתכן שבדפדפנים ישנים מאוד היא לא תוצג, ובמקרה כזה יופיע איור רגיל במקומה.</p>
  <h2>נתקלתם בבעיה?</h2>
  <p>אם משהו באתר לא נגיש עבורכם, נשמח לשמוע ולתקן. אפשר לפנות בטלפון <a class="ltr" href="${TEL}">${esc(cfg.phone)}</a> או במייל <a class="ltr" href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>.</p>
  <p>הצהרה זו עודכנה לאחרונה בתאריך <time datetime="${TODAY}">${heDate(TODAY)}</time>.</p>
</div></div></section>`,
});

// מדיניות פרטיות
pages.push({
  path: 'privacy.html',
  title: `מדיניות פרטיות | ${cfg.name}`,
  description: `מדיניות הפרטיות של אתר ${cfg.name}: איזה מידע נאסף דרך האתר, למה הוא משמש ואיך אפשר לבקש לעיין בו או למחוק אותו.`,
  jsonld: [crumbsLd([['index.html', 'ראשי'], ['privacy.html', 'מדיניות פרטיות']])],
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['privacy.html', 'מדיניות פרטיות']], 'מדיניות פרטיות', 'בקצרה: האתר אוסף רק את מה שאתם בוחרים לשלוח, ומשתמש בו רק כדי לחזור אליכם.')}
<section class="section section--paper"><div class="wrap"><div class="prose legal">
  <h2>איזה מידע נאסף</h2>
  <p>כשאתם פונים דרך טופס יצירת הקשר, בוואטסאפ, במייל או בטלפון, נמסרים הפרטים שבחרתם לשתף: שם, טלפון, כתובת מייל, שם החברה ותוכן הפנייה. אין חובה חוקית למסור את הפרטים, אבל בלעדיהם לא נוכל לחזור אליכם.</p>
  <h2>למה המידע משמש</h2>
  <p>הפרטים משמשים לחזרה אליכם, למתן הצעת מחיר ולמתן השירות. המידע אינו נמכר ואינו מועבר לצדדים שלישיים, למעט ספקי שירות שמשמשים לתפעול הפנייה עצמה, כמו שירות הדואר האלקטרוני או וואטסאפ.</p>
  <h2>עוגיות וכלים חיצוניים</h2>
  <p>האתר שומר בדפדפן שלכם את העדפות הנגישות שבחרתם, כדי שלא תצטרכו להגדיר אותן מחדש. הגופנים מאוחסנים באתר עצמו, והאתר אינו טוען תוכן מאתרים אחרים.${cfg.googleAnalyticsId ? ' האתר משתמש ב-Google Analytics למדידת שימוש באופן מצטבר.' : ''}</p>
  <h2>הזכויות שלכם</h2>
  <p>בהתאם לחוק הגנת הפרטיות, התשמ"א-1981, אתם רשאים לבקש לעיין במידע שנשמר עליכם, לתקן אותו או למחוק אותו. לפניות: <a class="ltr" href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>.</p>
  <p>מדיניות זו עודכנה לאחרונה בתאריך <time datetime="${TODAY}">${heDate(TODAY)}</time>.</p>
</div></div></section>`,
});

// 404
pages.push({
  path: '404.html', noindex: true, absolute: true,
  title: `הדף לא נמצא | ${cfg.name}`,
  description: 'הדף שחיפשתם לא נמצא.',
  body: (L) => `${pageHead(L, [['', 'ראשי'], ['404.html', 'הדף לא נמצא']], 'הדף הזה לא נמצא', 'ייתכן שהכתובת השתנתה או שהוקלדה עם שגיאה.')}
<section class="section"><div class="wrap"><div class="section__foot section__foot--flush"><a class="btn btn--ink" href="${L('')}">חזרה לדף הבית</a><a class="btn btn--line" href="${L('blog/')}">לבלוג</a><a class="btn btn--line" href="${L('contact.html')}">צור קשר</a></div></div></section>`,
});

/* ---------- כתיבה לדיסק ---------- */
async function emit(outDir, preview) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'assets'), { recursive: true });
  mkdirSync(join(outDir, 'blog'), { recursive: true });
  mkdirSync(join(outDir, 'services'), { recursive: true });
  mkdirSync(join(outDir, 'sectors'), { recursive: true });

  for (const p of pages) {
    let html = layout(p, preview);
    // דף 404 מוגש מכל נתיב, לכן הקישורים בו מוחלטים
    if (p.absolute && !preview) html = html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/)([^"]*)"/g, (m, attr, v) => `${attr}="/${v.replace(/^\.\//, '')}"`);
    writeFileSync(join(outDir, p.path), html);
  }

  writeFileSync(join(outDir, 'assets/styles.css'), ASSETS.css);
  writeFileSync(join(outDir, 'assets/main.js'), ASSETS.main);
  writeFileSync(join(outDir, 'assets/hero3d.js'), ASSETS.hero);
  if (existsSync(join(ROOT, 'src/static'))) cpSync(join(ROOT, 'src/static'), join(outDir, 'assets'), { recursive: true });

  writeFileSync(join(outDir, 'favicon.svg'), FAVICON);
  writeFileSync(join(outDir, 'assets/dvir-shmuel.vcf'), ['BEGIN:VCARD', 'VERSION:3.0', `N;CHARSET=UTF-8:${cfg.name.split(' ').reverse().join(';')};;;`, `FN;CHARSET=UTF-8:${cfg.name}`, `TITLE;CHARSET=UTF-8:${cfg.role}`, `ORG;CHARSET=UTF-8:${BRAND}`, `TEL;TYPE=CELL:+${cfg.phoneIntl}`, `EMAIL:${cfg.email}`, `URL:${SITE}/`, 'END:VCARD', ''].join('\r\n'));
  if (preview) return;

  const indexable = pages.filter((p) => !p.noindex);
  writeFileSync(join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((p) => `  <url><loc>${canonical(p.path)}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  writeFileSync(join(outDir, 'site.webmanifest'), JSON.stringify({ name: BRAND, short_name: cfg.name, lang: 'he', dir: 'rtl', start_url: '/', display: 'browser', background_color: '#0e1b2e', theme_color: '#0e1b2e', icons: [{ src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 2));
  writeFileSync(join(outDir, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(BRAND)} · בלוג בטיחות בעבודה</title><link>${SITE}/blog/</link><description>מדריכים מעשיים על בטיחות בעבודה</description><language>he</language>\n${articles.map((a) => `<item><title>${esc(a.title)}</title><link>${SITE}/blog/${a.slug}.html</link><guid>${SITE}/blog/${a.slug}.html</guid><pubDate>${new Date(a.date + 'T08:00:00Z').toUTCString()}</pubDate><description>${esc(a.description)}</description></item>`).join('\n')}\n</channel></rss>\n`);
  // קובצי הגדרות לשירותי אירוח נפוצים (Netlify, Cloudflare Pages)
  writeFileSync(join(outDir, '_headers'), `/assets/*\n  Cache-Control: public, max-age=604800\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
  // GitHub Pages: בלי עיבוד Jekyll, וקובץ CNAME עם הדומיין (נוצר רק אחרי שהוגדר דומיין אמיתי)
  writeFileSync(join(outDir, '.nojekyll'), '');
  // כתובות של דפים שהוסרו מפנות לדף הקרוב ביותר, כדי שקישור ישן לא יוביל לשגיאה
  const MOVED = { 'services/construction.html': 'services.html', 'blog/construction-site-safety.html': 'blog/', 'blog/ladders-and-scaffolds.html': 'blog/ladder-safety.html' };
  for (const [from, to] of Object.entries(MOVED)) {
    const target = `${SITE}/${to}`;
    writeFileSync(join(outDir, from), `<!doctype html>\n<html lang="he" dir="rtl">\n<head>\n<meta charset="utf-8">\n<title>הדף עבר</title>\n<meta name="robots" content="noindex">\n<link rel="canonical" href="${target}">\n<meta http-equiv="refresh" content="0; url=${target}">\n</head>\n<body><p><a href="${target}">הדף עבר לכתובת חדשה</a></p></body>\n</html>\n`);
  }
  const host = new URL(SITE).hostname;
  if (!host.endsWith('example.co.il')) writeFileSync(join(outDir, 'CNAME'), host + '\n');
}

// קובצי העיצוב והקוד נבנים פעם אחת, וכל דף מפנה אליהם עם מזהה גרסה.
// כך דפדפן שמחזיק עותק ישן של קובץ לעולם לא ישלב אותו עם דף חדש.
const bundle = async (opts) => (await esbuild({ ...opts, write: false, logLevel: 'warning' })).outputFiles[0].text;
const ASSETS = {
  css: readFileSync(join(ROOT, 'src/fonts.css'), 'utf8') + readFileSync(join(ROOT, 'src/styles.css'), 'utf8'),
  main: await bundle({ entryPoints: [join(ROOT, 'src/main.js')], minify: true, target: 'es2017', define: { __SITE_HOST__: JSON.stringify(new URL(cfg.siteUrl).hostname.replace(/^www\./, '')) } }),
  hero: await bundle({ entryPoints: [join(ROOT, 'src/hero3d.js')], bundle: true, minify: true, format: 'iife', target: 'es2019' }),
};
const ver = (t) => createHash('sha1').update(t).digest('hex').slice(0, 10);
const V = { css: ver(ASSETS.css), main: ver(ASSETS.main), hero: ver(ASSETS.hero) };

await emit(join(ROOT, 'dist'), false);
await emit(join(ROOT, 'preview'), true);
console.log(`נבנו ${pages.length} דפים (${articles.length} מאמרים) עבור ${SITE}`);
