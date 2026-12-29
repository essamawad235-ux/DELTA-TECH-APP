/*
 * Runs after `react-scripts build` (postbuild).
 *
 * Turns the site from an empty page that JavaScript fills in into real HTML:
 *   - the home page carries the available devices and their prices in the HTML itself
 *   - one page per device at /phones/<id>-<slug> with its own title, description,
 *     canonical, Open Graph tags and Product JSON-LD
 *   - sitemap.xml listing the home page and every device page
 *
 * Catalog source: the deployed site's /api/public-catalog snapshot, with
 * public/catalog-fallback.json as the fallback. If neither answers, the build
 * still succeeds: the home page is left as it is and the sitemap lists the home page.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
const SHOP = require('../src/shop.json');
const SITE = (process.env.SITE_URL || SHOP.siteUrl || 'https://delta-tech-app.vercel.app').replace(/\/$/, '');
const OG_IMAGE = `${SITE}/img/og-default.jpg`;

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const price = (n) => Number(n || 0).toLocaleString('en-US');
const wa = (text) => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;

const slugify = (item) => {
  const specs = String(item.specs || '');
  const storage = (specs.match(/(\d{2,4})\s*(جيجا|جيجابايت|GB|G)\b/i) || [])[1] || '';
  const base = String(item.deviceName || '')
    .toLowerCase()
    .replace(/iphone/g, 'iphone ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return `${base || 'device'}${storage ? `-${storage}gb` : ''}`;
};

const deviceUrl = (item) => `${SITE}/phones/${item.id}-${slugify(item)}`;

const storageOf = (specs) => (String(specs || '').match(/(\d{2,4})\s*(?:جيجا|جيجابايت|GB|G)\b/i) || [])[1] || '';
const batteryOf = (specs) => (String(specs || '').match(/بطارية\s*(\d{1,3})\s*%/) || [])[1] || '';
const shortSpecs = (s) =>
  String(s || '')
    .replace(/اللون\s*:\s*[^،,]+/g, '')
    .replace(/[\s،,]+$/, '')
    .trim();
const titleFor = (item) => {
  const st = storageOf(item.specs);
  const bat = batteryOf(item.specs);
  return `${item.deviceName}${st ? ` ${st}GB` : ''}${bat ? ` — بطارية ${bat}%` : ''} — ${price(item.expectedSellPrice)} ج.م | ${SHOP.name}`;
};

const conditionOf = (item) => {
  const s = String(`${item.deviceName || ''} ${item.specs || ''}`);
  if (/مستعمل|مستعملة|used/i.test(s)) return 'used';
  if (/جديد|جديدة|new|sealed/i.test(s)) return 'new';
  return '';
};

const brandOf = (name) => {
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
  if (/vivo/i.test(n)) return 'Vivo';
  return '';
};

async function loadCatalog() {
  try {
    const r = await fetch(`${SITE}/api/public-catalog`, { headers: { 'user-agent': 'delta-prerender' } });
    if (r.ok) {
      const doc = await r.json();
      const raw = doc && doc.fields && doc.fields.specs && doc.fields.specs.stringValue;
      if (raw) {
        const items = JSON.parse(raw);
        if (Array.isArray(items) && items.length) return { items, source: 'live snapshot' };
      }
    }
  } catch (e) {
    console.warn('[prerender] live catalog unavailable:', e.message);
  }
  const fb = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'catalog-fallback.json'), 'utf8'));
  return { items: Array.isArray(fb.items) ? fb.items : [], source: 'fallback file' };
}

const STATIC_CSS = `
  html{background:#060a12}
  body{margin:0;background:#060a12;color:#e2e8f0;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,system-ui,sans-serif;line-height:1.7}
  .dt-page{max-width:1000px;margin:0 auto;padding:18px 16px 56px}
  .dt-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:14px;margin-bottom:20px}
  .dt-brand{font-weight:800;letter-spacing:.12em;color:#fff;font-size:16px;text-decoration:none}
  .dt-addr{color:#94a3b8;font-size:12px}
  .dt-page h1{font-size:25px;line-height:1.35;color:#fff;margin:0 0 8px}
  .dt-page h2{font-size:19px;color:#fff;margin:28px 0 10px}
  .dt-page p{margin:0 0 10px}
  .dt-price{font-size:30px;font-weight:800;color:#fff;white-space:nowrap}
  .dt-price span{font-size:14px;color:#94a3b8;font-weight:700}
  .dt-meta{color:#94a3b8;font-size:14px}
  .dt-cta{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}
  .dt-cta a{display:inline-block;padding:11px 16px;border-radius:14px;font-weight:800;text-decoration:none;font-size:14px}
  .dt-wa{background:#10b981;color:#04121a}
  .dt-alt{background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.14)}
  .dt-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
  .dt-list a{display:block;padding:11px 13px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#e2e8f0;text-decoration:none}
  .dt-list b{color:#fff;display:block;font-size:15px}
  .dt-list span.dt-meta{display:block;margin-top:2px}
  .dt-list i{color:#67e8f9;font-style:normal;font-weight:800;display:block;margin-top:4px;white-space:nowrap}
  .dt-note{background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);color:#fde68a;padding:10px 14px;border-radius:12px;font-size:13px}
  .dt-foot{margin-top:32px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1);color:#94a3b8;font-size:13px}
  .dt-foot a{color:#67e8f9}
`;

const topBar = () => `<div class="dt-bar">
    <div><a class="dt-brand" href="${SITE}/">${esc(SHOP.name)}</a><div class="dt-addr">${esc(SHOP.address)}</div></div>
    <div><a class="dt-brand" style="font-size:13px" href="${SITE}/">كل الأجهزة</a></div>
  </div>`;

const contactRow = (text) => `<div class="dt-cta">
    <a class="dt-wa" href="${esc(wa(text))}">اسأل على واتساب</a>
    <a class="dt-alt" href="tel:${SHOP.phones[0]}">اتصل ${SHOP.phones[0]}</a>
    <a class="dt-alt" href="${esc(SHOP.mapsDirections)}" target="_blank" rel="noopener">الاتجاهات على الخريطة</a>
  </div>`;

const footer = () => `<div class="dt-foot">
    <p><strong>${esc(SHOP.name)}</strong> — ${esc(SHOP.address)}</p>
    <p>تليفون: <a href="tel:${SHOP.phones[0]}">${SHOP.phones[0]}</a> — <a href="tel:${SHOP.phones[1]}">${SHOP.phones[1]}</a></p>
    <p>المواعيد: ${esc(SHOP.hours)}</p>
    <p><a href="${esc(SHOP.mapsUrl)}" target="_blank" rel="noopener">المحل على خرائط جوجل</a></p>
  </div>`;

const listHtml = (items, skipId) => `<ul class="dt-list">${items
  .filter((i) => i.id !== skipId)
  .map(
    (i) =>
      `<li><a href="${esc(deviceUrl(i))}"><b>${esc(i.deviceName)}</b><span class="dt-meta">${esc(
        i.specs || ''
      )}</span><i>${price(i.expectedSellPrice)} ج.م</i></a></li>`
  )
  .join('')}</ul>`;

function shopJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'MobilePhoneStore',
    name: SHOP.name,
    url: SITE,
    image: OG_IMAGE,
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
}

function withHead(template, { title, description, canonical, ogType, jsonLd }) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
  html = html.replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${esc(description)}">`);
  html = html.replace(/\s*<meta\s+property="og:[^>]*>/gi, '');
  html = html.replace(/\s*<meta\s+name="twitter:[^>]*>/gi, '');
  html = html.replace(/\s*<link\s+rel="canonical"[^>]*>/gi, '');
  const head = [
    `<link rel="canonical" href="${esc(canonical)}">`,
    `<meta property="og:type" content="${ogType}">`,
    `<meta property="og:site_name" content="${esc(SHOP.name)}">`,
    `<meta property="og:locale" content="ar_EG">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:image" content="${esc(OG_IMAGE)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(OG_IMAGE)}">`,
    jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');
  return html.replace('</head>', `  ${head}\n  </head>`);
}

const withBody = (html, body) =>
  html.replace('<div id="root"></div>', `<div id="root"><style>${STATIC_CSS}</style>${body}</div>`);

function writeSitemap(items) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE}/`, priority: '1.0' },
    ...items.map((i) => ({ loc: deviceUrl(i), priority: '0.8' })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(BUILD, 'sitemap.xml'), xml);
  return urls.length;
}

async function main() {
  if (!fs.existsSync(path.join(BUILD, 'index.html'))) {
    throw new Error('build/index.html not found — run react-scripts build first');
  }
  const { items: all, source } = await loadCatalog();
  // نفس قاعدة الموقع: الجهاز اللي من غير سعر ما يتعرضش للعميل، حتى في الـ HTML اللي بيقراه جوجل
  const items = all.filter(
    (i) => i && i.id && i.deviceName && String(i.status || '') === 'متاح' && Number(i.expectedSellPrice) > 0
  );
  console.log(`[prerender] catalog: ${items.length} available devices from ${source}`);

  if (!items.length) {
    console.warn('[prerender] no devices, leaving the home page untouched; sitemap lists the home page only');
    writeSitemap([]);
    return;
  }

  const template = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');

  // Home page: the devices and their prices in the HTML, not only after JavaScript.
  const homeBody = `${topBar()}
    <main>
      <h1>موبايلات جديدة ومستعملة بسعر واضح وفحص قدامك — ${esc(SHOP.name)}</h1>
      <p class="dt-meta">${esc(SHOP.address)}. الأجهزة المتاحة دلوقتي: ${items.length} جهاز. أكّد التوفر والسعر على واتساب قبل ما تيجي، والسعر النهائي بعد الفحص في الفرع.</p>
      <p class="dt-meta">المواعيد: ${esc(SHOP.hours)}</p>
      ${contactRow('عايز أعرف الأجهزة المتاحة عندكم')}
      <h2>الأجهزة المتاحة (${items.length})</h2>
      ${listHtml(items)}
      ${footer()}
    </main>`;
  const homeHtml = withBody(
    withHead(template, {
      title: `${SHOP.name} | موبايلات جديدة ومستعملة في الحصري، 6 أكتوبر`,
      description: `الأجهزة المتاحة في ${SHOP.name}: ${items
        .slice(0, 6)
        .map((i) => `${i.deviceName} ${price(i.expectedSellPrice)} ج.م`)
        .join('، ')}. فحص قدامك في ${SHOP.address}.`,
      canonical: `${SITE}/`,
      ogType: 'website',
      jsonLd: shopJsonLd(),
    }),
    homeBody
  );
  fs.writeFileSync(path.join(BUILD, 'index.html'), homeHtml);

  // One page per device.
  let pages = 0;
  items.forEach((item) => {
    const url = deviceUrl(item);
    const cond = conditionOf(item);
    const brand = brandOf(item.deviceName);
    const title = titleFor(item);
    const description = `${item.deviceName}${storageOf(item.specs) ? ' ' + storageOf(item.specs) + 'GB' : ''}${
      shortSpecs(item.specs) ? ' — ' + shortSpecs(item.specs) : ''
    } بسعر ${price(item.expectedSellPrice)} ج.م في ${SHOP.name}، ${SHOP.address}. أكّد التوفر على واتساب، والسعر النهائي بعد الفحص في الفرع.`;

    const body = `${topBar()}
      <main>
        <p class="dt-meta"><a href="${SITE}/" style="color:#67e8f9">كل الأجهزة</a> / ${esc(item.deviceName)}</p>
        <h1>${esc(item.deviceName)}</h1>
        <p class="dt-price">${price(item.expectedSellPrice)} <span>ج.م</span></p>
        <p class="dt-meta">${esc(item.specs || '')}</p>
        <p class="dt-note">السعر النهائي بعد فحص الجهاز قدامك في الفرع. أكّد التوفر على واتساب قبل ما تيجي.</p>
        ${contactRow(
          `عايز أسأل عن ${item.deviceName}${item.specs ? ` (${item.specs})` : ''} بسعر ${price(
            item.expectedSellPrice
          )} ج.م — ${url}`
        )}
        <h2>أجهزة تانية متاحة</h2>
        ${listHtml(items, item.id)}
        ${footer()}
      </main>`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${item.deviceName}${item.specs ? ' — ' + item.specs : ''}`,
      description,
      image: [OG_IMAGE],
      ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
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

    const html = withBody(
      withHead(template, { title, description, canonical: url, ogType: 'product', jsonLd }),
      body
    );
    const dir = path.join(BUILD, 'phones', `${item.id}-${slugify(item)}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    pages += 1;
  });

  const urlCount = writeSitemap(items);
  console.log(`[prerender] home + ${pages} device pages, sitemap with ${urlCount} urls`);
}

main().catch((e) => {
  console.error('[prerender] failed:', e);
  // A failed prerender must not block a deploy: the site still works as a normal SPA.
  try {
    if (fs.existsSync(path.join(BUILD, 'index.html'))) writeSitemap([]);
  } catch (_) {}
  process.exit(0);
});
