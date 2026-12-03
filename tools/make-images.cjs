// יוצר את תמונת השיתוף (og-image) ואת האייקונים. מריצים פעם אחת: node tools/make-images.cjs
const { chromium } = require('playwright');
const path = require('path');
const cfg = require('../site.config.json');
const out = (f) => path.join(__dirname, '../src/static', f);
const mark = `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" rx="13" fill="#ffc533"/><path d="M9 31a15 15 0 0 1 30 0z" fill="#0e1b2e"/><path d="M4 31h40v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#0e1b2e"/><rect x="21" y="13.5" width="6" height="17" rx="2" fill="#0e1b2e"/><path d="M19 31V18.5M29 31V18.5" stroke="#ffc533" stroke-width="1.6"/></svg>`;
const helmet = `<svg viewBox="0 0 400 400"><ellipse cx="200" cy="330" rx="150" ry="16" fill="#000" opacity=".35"/><path d="M70 250a130 130 0 0 1 260 0z" fill="#ffc61a"/><rect x="172" y="104" width="56" height="150" rx="14" fill="#ffd54d"/><path d="M40 250h320a14 14 0 0 1 0 28H40a14 14 0 0 1 0-28z" fill="#e0a800"/><path d="M104 244a98 98 0 0 1 46-78" stroke="#fff" stroke-opacity=".55" stroke-width="10" fill="none" stroke-linecap="round"/></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<html dir="rtl"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@600;800&family=Assistant:wght@600&display=swap"><style>
  body{margin:0;width:1200px;height:630px;background:linear-gradient(160deg,#0e1b2e,#1c3152);color:#fff;font-family:Rubik,sans-serif;display:grid;grid-template-columns:1fr 420px;align-items:center;position:relative;overflow:hidden}
  .t{padding:0 80px}.b{display:inline-block;background:rgba(255,197,51,.16);color:#ffc533;border:2px solid rgba(255,197,51,.4);border-radius:99px;font-weight:600;font-size:30px;padding:8px 28px}
  h1{font-family:Rubik,sans-serif;font-weight:800;font-size:124px;line-height:1;letter-spacing:-3px;margin:30px 0 18px;white-space:nowrap}p{font-size:36px;white-space:nowrap;color:#ffc533;font-weight:600;margin:0}
  .s{position:absolute;left:-120px;bottom:-160px;width:420px;height:420px;border-radius:50%;background:rgba(255,197,51,.12)}
  .h{width:400px;margin-left:60px}</style></head><body><div class="t"><span class="b">${cfg.tagline}</span><h1>${cfg.name}</h1><p>${cfg.role}</p></div><div class="h">${helmet}</div><div class="s"></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: out('og-image.png') });
  for (const [f, s] of [['apple-touch-icon.png', 180], ['icon-512.png', 512]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;width:${s}px;height:${s}px;background:#ffc533">${mark}</body>`);
    await p.screenshot({ path: out(f) });
  }
  await b.close();
})();
