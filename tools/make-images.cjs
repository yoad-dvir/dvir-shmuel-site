// יוצר את תמונת השיתוף (og-image) ואת האייקונים. מריצים פעם אחת: node tools/make-images.cjs
const { chromium } = require('playwright');
const path = require('path');
const cfg = require('../site.config.json');
const out = (f) => path.join(__dirname, '../src/static', f);
const mark = `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" rx="9" fill="#ffc61a"/><path d="M9 31a15 15 0 0 1 30 0z" fill="#14181f"/><path d="M4 31h40v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#14181f"/><rect x="21" y="13.5" width="6" height="17" rx="2" fill="#14181f"/><path d="M19 31V18.5M29 31V18.5" stroke="#ffc61a" stroke-width="1.6"/></svg>`;
const helmet = `<svg viewBox="0 0 400 400"><ellipse cx="200" cy="330" rx="150" ry="16" fill="#000" opacity=".35"/><path d="M70 250a130 130 0 0 1 260 0z" fill="#ffc61a"/><rect x="172" y="104" width="56" height="150" rx="14" fill="#ffd54d"/><path d="M40 250h320a14 14 0 0 1 0 28H40a14 14 0 0 1 0-28z" fill="#e0a800"/><path d="M104 244a98 98 0 0 1 46-78" stroke="#fff" stroke-opacity=".55" stroke-width="10" fill="none" stroke-linecap="round"/></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<html dir="rtl"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@500;800&family=Karantina:wght@700&display=swap"><style>
  body{margin:0;width:1200px;height:630px;background:#171b22;color:#fff;font-family:Heebo,sans-serif;display:grid;grid-template-columns:1fr 420px;align-items:center;position:relative;overflow:hidden}
  .t{padding:0 80px}.b{display:inline-block;background:#ffc61a;color:#14181f;font-weight:800;font-size:30px;padding:8px 22px}
  h1{font-family:Karantina,sans-serif;font-size:170px;line-height:.85;margin:30px 0 18px;white-space:nowrap}p{font-size:34px;white-space:nowrap;color:#ffc61a;font-weight:800;margin:0}
  .s{position:absolute;left:0;right:0;bottom:0;height:34px;background:repeating-linear-gradient(-45deg,#ffc61a 0 30px,#14181f 30px 60px)}
  .h{width:400px;margin-left:60px}</style></head><body><div class="t"><span class="b">${cfg.tagline}</span><h1>${cfg.name}</h1><p>${cfg.role}</p></div><div class="h">${helmet}</div><div class="s"></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: out('og-image.png') });
  for (const [f, s] of [['apple-touch-icon.png', 180], ['icon-512.png', 512]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;width:${s}px;height:${s}px;background:#ffc61a">${mark}</body>`);
    await p.screenshot({ path: out(f) });
  }
  await b.close();
})();
