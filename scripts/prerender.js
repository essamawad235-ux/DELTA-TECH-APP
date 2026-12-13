/*
 * بيشتغل بعد `react-scripts build` (postbuild).
 * بيحوّل الموقع من صفحة فاضية بيبنيها الجافاسكريبت لصفحات HTML حقيقية:
 *   - الصفحة الرئيسية فيها قائمة الأجهزة والأسعار في الـ HTML نفسه
 *   - صفحة مستقلة لكل جهاز على /phones/<slug> بعنوان ووصف وcanonical وJSON-LD
 *   - sitemap.xml و robots.txt
 * المصدر: /api/public-catalog على الموقع الشغال، ولو فشل بيستخدم public/catalog-fallback.json
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
const SITE = (process.env.SITE_URL || 'https://delta-tech-app.vercel.app').replace(/\/$/, '');

const SHOP = require('../src/shop.json');

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const price = (n) => Number(n || 0).toLocaleString('en-US');

function deviceSlug(item) {
  const specs = String(item.specs || '');
  const storage = (specs.match(/(\d{2,4})\s*(جيجا|جيجابايت|GB|G\b)/i) || [])[1] || '';
  let base = String(item.deviceName || '')
    .toLowerCase()
    .replace(/iphone/i, 'iphone ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base) base = 'device';
  const suffix = storage ? `-${storage}gb` : '';
  return ((base + suffix).replace(/-+/g, '-').slice(0, 70).replace(/-+$/, '')) || 'device';
}

function buildSlugMap(items) {
  const used = {};
  const map = {};
  items.forEach((item) => {
    const base = deviceSlug(item);
    used[base] = (used[base] || 0) + 1;
    map[item.id] = used[base] === 1 ? base : `${base}-${used[base]}`;
  });
  return map;
}

function brandOf(name) {
  const n = String(name || '');
  if (/iphone|ipad|airpods|apple watch|macbook|apple/i.test(n)) return 'Apple';
  if (/samsung|galaxy/i.test(n)) return 'Samsung';
  if (/redmi|xiaomi|poco/i.test(n)) return 'Xiaomi';
  if (/oppo/i.test(n)) return 'Oppo';
  if (/realme/i.test(n)) return 'Realme';
  if (/infinix/i.test(n)) return 'Infinix';
  if (/tecno/i.test(n)) return 'Tecno';
  if (/honor/i.test(n)) return 'Honor';
  if (/huawei/i.test(n)) return 'Huawei';
  if (/nokia/i.test(n)) return 'Nokia';
  if (/pixel/i.test(n)) return 'Google';
  if (/oneplus/i.test(n)) return 'OnePlus';
  if (/vivo/i.test(n)) return 'Vivo';
  return '';
}

function conditionOf(specs) {
  const s = String(specs || '');
  if (/مستعمل|مستعملة|used/i.test(s)) return 'used';
  if (/جديد|جديدة|new/i.test(s)) return 'new';
  return '';
}

function batteryOf(specs) {
  const m = String(specs || '').match(/بطارية\s*(\d{1,3})\s*%/);
  return m ? Number(m[1]) : null;
}

function waLink(text) {
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
}

async function loadCatalog() {
  try {
    const r = await fetch(`${SITE}/api/public-catalog`, { headers: { 'user-agent': 'delta-prerender' } });
    if (r.ok) {
      const doc = await r.json();
      const raw = doc && doc.fields && doc.fields.specs && doc.fields.specs.stringValue;
      if (raw) {
        const items = JSON.parse(raw);
        if (Array.isArray(items) && items.length) return items;
      }
    }
  } catch (e) {
    console.warn('[prerender] live catalog unavailable:', e.message);
  }
  const fb = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'catalog-fallback.json'), 'utf8'));
  return Array.isArray(fb.items) ? fb.items : [];
}

const BASE_CSS = `
  body{margin:0;background:#060a12;color:#e2e8f0;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,system-ui,sans-serif;line-height:1.7}
  .dt-wrap{max-width:1000px;margin:0 auto;padding:20px 16px 56px}
  .dt-top{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:14px;margin-bottom:22px}
  .dt-brand{font-weight:800;letter-spacing:.12em;color:#fff;font-size:17px}
  .dt-addr{color:#94a3b8;font-size:12px}
  h1{font-size:26px;line-height:1.35;color:#fff;margin:0 0 10px}
  h2{font-size:20px;color:#fff;margin:30px 0 10px}
  p{margin:0 0 10px}
  .dt-price{font-size:30px;font-weight:800;color:#fff}
  .dt-price span{font-size:14px;color:#94a3b8;font-weight:700}
  .dt-meta{color:#94a3b8;font-size:14px}
  .dt-cta{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
  .dt-cta a{display:inline-block;padding:12px 18px;border-radius:14px;font-weight:800;text-decoration:none;font-size:15px}
  .dt-wa{background:linear-gradient(90deg,#34d399,#10b981);color:#04121a}
  .dt-call{background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.14)}
  .dt-dir{background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.14)}
  .dt-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
  .dt-list a{display:block;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#e2e8f0;text-decoration:none}
  .dt-list b{color:#fff;display:block;font-size:15px}
  .dt-list i{color:#67e8f9;font-style:normal;font-weight:800}
  .dt-note{background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);color:#fde68a;padding:10px 14px;border-radius:12px;font-size:13px}
  .dt-foot{margin-top:34px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1);color:#94a3b8;font-size:13px}
  .dt-foot a{color:#67e8f9}
`;

function pageHtml(template, { title, description, canonical, ogImage, ogType, jsonLd, body }) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
  html = html.replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${esc(description)}">`);
  html = html.replace(/\s*<meta\s+property="og:[^>]*>/gi, '');
  html = html.replace(/\s*<meta\s+name="twitter:[^>]*>/gi, '');
  html = html.replace(/\s*<link\s+rel="canonical"[^>]*>/gi, '');
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
  const head = [
    `<link rel="canonical" href="${esc(canonical)}">`,
    `<meta property="og:type" content="${ogType}">`,
    `<meta property="og:site_name" content="${esc(SHOP.name)}">`,
    `<meta property="og:locale" content="ar_EG">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:image" content="${esc(ogImage)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(SHOP.name + ' — موبايلات جديدة ومستعملة')}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(ogImage)}">`,
    jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');
  html = html.replace('</head>', `  ${head}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root"><style>${BASE_CSS}</style>${body}</div>`);
  return html;
}

function shopJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'MobilePhoneStore',
    name: SHOP.name,
    image: `${SITE}/img/og-default.jpg`,
    url: SITE,
    telephone: '+20' + SHOP.phones[0].replace(/^0/, ''),
    address: {
      '@type': 'PostalAddress',
      streetAddress: SHOP.address,
      addressLocality: SHOP.city,
      addressRegion: SHOP.region,
      postalCode: SHOP.postalCode,
      addressCountry: SHOP.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: SHOP.geo.lat, longitude: SHOP.geo.lng },
    sameAs: [SHOP.instagram],
    priceRange: 'EGP',
  };
  if (SHOP.openingHours) data.openingHoursSpecification = SHOP.openingHours;
  return data;
}

function topBar() {
  return `<div class="dt-top"><div><div class="dt-brand">${esc(SHOP.name)}</div><div class="dt-addr">${esc(SHOP.address)}</div></div>
    <div><a class="dt-brand" style="font-size:14px" href="${SITE}/">كل الأجهزة</a></div></div>`;
}

function contactRow(waText) {
  return `<div class="dt-cta">
    <a class="dt-wa" href="${esc(waLink(waText))}">اسأل على واتساب</a>
    <a class="dt-call" href="tel:${SHOP.phones[0]}">اتصل ${SHOP.phones[0]}</a>
    <a class="dt-dir" href="${esc(SHOP.mapsDirections)}" target="_blank" rel="noopener">الاتجاهات على الخريطة</a>
  </div>`;
}

function footer() {
  const hours = SHOP.hours ? `<p>مواعيد العمل: ${esc(SHOP.hours)}</p>` : '';
  return `<div class="dt-foot"><p><strong>${esc(SHOP.name)}</strong> — ${esc(SHOP.address)}</p>
    <p>تليفون: <a href="tel:${SHOP.phones[0]}">${SHOP.phones[0]}</a> — <a href="tel:${SHOP.phones[1]}">${SHOP.phones[1]}</a></p>
    ${hours}
    <p><a href="${esc(SHOP.mapsUrl)}" target="_blank" rel="noopener">مكان المحل على خرائط جوجل</a></p></div>`;
}

function cleanSpecs(s) {
  return String(s || '')
    .replace(/^[\s—\-،,]+/, '')
    .trim();
}

function listHtml(items, slugs, skipId) {
  return `<ul class="dt-list">${items
    .filter((i) => i.id !== skipId)
    .map(
      (i) =>
        `<li><a href="${SITE}/phones/${slugs[i.id]}"><b>${esc(i.deviceName)}</b><span class="dt-meta">${esc(
          i.specs || ''
        )}</span><i>${price(i.expectedSellPrice)} ج.م</i></a></li>`
    )
    .join('')}</ul>`;
}

async function main() {
  if (!fs.existsSync(path.join(BUILD, 'index.html'))) {
    throw new Error('build/index.html not found — run react-scripts build first');
  }
  const all = await loadCatalog();
  const items = all.filter((i) => i && i.deviceName && String(i.status || '') === 'متاح');
  const slugs = buildSlugMap(items);
  const ogDefault = `${SITE}/img/og-default.jpg`;
  // القالب الأصلي بتاع CRA — بنقراه مرة واحدة قبل ما نكتب فوق index.html
  const template = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');

  // ---------- الصفحة الرئيسية ----------
  const homeBody = `${topBar()}
    <main>
      <h1>موبايلات جديدة ومستعملة بسعر واضح وفحص قدامك — ${esc(SHOP.name)}</h1>
      <p class="dt-meta">${esc(SHOP.address)}. الأجهزة المتاحة دلوقتي: ${items.length} جهاز. أكّد التوفر والسعر على واتساب قبل ما تيجي، والسعر النهائي بعد الفحص في الفرع.</p>
      ${SHOP.hours ? `<p class="dt-meta"><strong style="color:#6ee7b7">مواعيد العمل:</strong> ${esc(SHOP.hours)}</p>` : ''}
      ${contactRow('عايز أعرف الأجهزة المتاحة عندكم')}
      <h2>الأجهزة المتاحة (${items.length})</h2>
      ${listHtml(items, slugs)}
      <h2>خدماتنا</h2>
      <p>بيع وشراء موبايلات جديدة ومستعملة، سكرينات وسكنز بالليزر، إكسسوارات، وصيانة موبايلات داخل الفرع.</p>
      <p class="dt-note">التقييم على الموقع مبدئي. السعر النهائي بعد فحص الجهاز في الفرع.</p>
      ${footer()}
    </main>`;

  const homeHtml = pageHtml(template, {
    title: `DELTA TECHNOLOGY | موبايلات جديدة ومستعملة في الحصري، 6 أكتوبر (${items.length} جهاز متاح)`,
    description: `قائمة الأجهزة المتاحة في ${SHOP.name} بأسعارها: ${items
      .slice(0, 6)
      .map((i) => `${i.deviceName} ${price(i.expectedSellPrice)} ج.م`)
      .join('، ')}. فحص قدامك في ${SHOP.address}.`,
    canonical: `${SITE}/`,
    ogImage: ogDefault,
    ogType: 'website',
    jsonLd: shopJsonLd(),
    body: homeBody,
  });
  fs.writeFileSync(path.join(BUILD, 'index.html'), homeHtml);

  // ---------- صفحة لكل جهاز ----------
  let pages = 0;
  items.forEach((item) => {
    const slug = slugs[item.id];
    const brand = brandOf(item.deviceName);
    const cond = conditionOf(item.specs);
    const battery = batteryOf(item.specs);
    const url = `${SITE}/phones/${slug}`;
    const title = `${item.deviceName}${battery ? ` بطارية ${battery}%` : ''} بسعر ${price(
      item.expectedSellPrice
    )} ج.م | ${SHOP.name}`;
    const description = `${item.deviceName} — ${item.specs || ''} بسعر ${price(
      item.expectedSellPrice
    )} ج.م في ${SHOP.name}، ${SHOP.address}. أكّد التوفر على واتساب والسعر النهائي بعد الفحص.`;

    const body = `${topBar()}
      <main>
        <p class="dt-meta"><a href="${SITE}/" style="color:#67e8f9">الأجهزة</a> / ${esc(item.deviceName)}</p>
        <h1>${esc(item.deviceName)}${cond === 'new' ? ' جديد' : cond === 'used' ? ' مستعمل' : ''}</h1>
        <p class="dt-price">${price(item.expectedSellPrice)} <span>ج.م</span></p>
        <p class="dt-meta">${esc(item.specs || '')}</p>
        ${battery ? `<p class="dt-meta">حالة البطارية: ${battery}%</p>` : ''}
        <p class="dt-note">السعر النهائي بعد فحص الجهاز قدامك في الفرع. أكّد التوفر على واتساب قبل ما تيجي.</p>
        ${contactRow(`عايز أسأل عن ${item.deviceName}${item.specs ? ` (${item.specs})` : ''} بسعر ${price(
          item.expectedSellPrice
        )} ج.م — ${url}`)}
        <h2>أجهزة تانية متاحة</h2>
        ${listHtml(items, slugs, item.id)}
        ${footer()}
      </main>`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${item.deviceName}${item.specs ? ' — ' + item.specs : ''}`,
      description: description,
      image: [ogDefault],
      ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
      itemCondition:
        cond === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
      offers: {
        '@type': 'Offer',
        url,
        price: Number(item.expectedSellPrice) || 0,
        priceCurrency: 'EGP',
        availability: 'https://schema.org/InStock',
        itemCondition:
          cond === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
        seller: { '@type': 'MobilePhoneStore', name: SHOP.name, telephone: '+20' + SHOP.phones[0].replace(/^0/, '') },
      },
    };

    const html = pageHtml(template, {
      title,
      description,
      canonical: url,
      ogImage: ogDefault,
      ogType: 'product',
      jsonLd,
      body,
    });
    const dir = path.join(BUILD, 'phones', slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    pages += 1;
  });

  // ---------- صفحة 404 ----------
  const notFoundBody = `${topBar()}
    <main>
      <h1>الصفحة اللي بتدور عليها مش موجودة</h1>
      <p class="dt-meta">يمكن الجهاز اتباع أو الرابط قديم. دي الأجهزة المتاحة دلوقتي في ${esc(SHOP.name)}.</p>
      ${contactRow('عايز أعرف الأجهزة المتاحة عندكم')}
      <h2>الأجهزة المتاحة (${items.length})</h2>
      ${listHtml(items, slugs)}
      ${footer()}
    </main>`;
  const notFoundHtml = pageHtml(template, {
    title: `الصفحة مش موجودة | ${SHOP.name}`,
    description: `الصفحة اللي بتدور عليها مش موجودة. شوف الأجهزة المتاحة في ${SHOP.name}، ${SHOP.address}.`,
    canonical: `${SITE}/`,
    ogImage: ogDefault,
    ogType: 'website',
    jsonLd: null,
    body: notFoundBody,
  }).replace(/<meta name="robots" content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex,follow">');
  fs.writeFileSync(path.join(BUILD, '404.html'), notFoundHtml);

  // ---------- sitemap ----------
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE}/`, priority: '1.0' },
    ...items.map((i) => ({ loc: `${SITE}/phones/${slugs[i.id]}`, priority: '0.8' })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(BUILD, 'sitemap.xml'), sitemap);

  console.log(`[prerender] home + ${pages} device pages + 404, sitemap with ${urls.length} urls`);
}

main().catch((e) => {
  console.error('[prerender] failed:', e);
  process.exit(1);
});
