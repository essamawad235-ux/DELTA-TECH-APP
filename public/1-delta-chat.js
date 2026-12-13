/* Delta Technology — website shopping assistant (no external API, no subscription).
   Part 1: config, helpers, catalogue parsing. */
(function (root) {
  'use strict';

  var CFG = {
    shop: 'DELTA TECHNOLOGY',
    whatsapp: '201111860871',
    phone2: '01121410749',
    addressAr: 'مول دايموند، الدور الأول علوي، الحصري، 6 أكتوبر',
    addressEn: 'Diamond Mall, upper first floor, El-Hosary Square, 6th of October',
    catalog: '/api/public-catalog',
    staticCatalog: 'catalog-fallback.json',
    firestore: 'https://firestore.googleapis.com/v1/projects/delta-technoloogy/databases/(default)/documents/artifacts/delta-tech-app/public/data/public_catalog/catalog_snapshot?key=AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE',
    // Optional free model endpoint (never paid). Left null on purpose: the assistant
    // answers fully without it and only uses it to read messy free text if one is set.
    modelEndpoint: (root.DELTA_CHAT && root.DELTA_CHAT.modelEndpoint) || null
  };

  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

  function toAsciiDigits(s) {
    return String(s == null ? '' : s).replace(/[٠-٩۰-۹]/g, function (d) { return AR_DIGITS[d] || d; });
  }
  function norm(s) {
    return toAsciiDigits(String(s == null ? '' : s))
      .toLowerCase()
      .replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function fmtPrice(n) { return Number(n || 0).toLocaleString('en-US'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function uniq(a) { var o = {}, r = []; a.forEach(function (x) { if (!o[x]) { o[x] = 1; r.push(x); } }); return r; }

  /* ---------- colours (same palette the site uses) ---------- */
  var COLORS = [
    { hex: '#BFA48D', ar: 'تيتانيوم صحراوي', en: 'Desert Titanium', keys: ['desert titanium', 'تيتانيوم صحراوي', 'صحراوي'] },
    { hex: '#BDB6AA', ar: 'تيتانيوم طبيعي', en: 'Natural Titanium', keys: ['natural titanium', 'تيتانيوم طبيعي'] },
    { hex: '#3F4A5C', ar: 'أزرق تيتانيوم', en: 'Blue Titanium', keys: ['blue titanium', 'ازرق تيتانيوم'] },
    { hex: '#2E3A57', ar: 'أزرق غامق', en: 'Deep Blue', keys: ['deep blue', 'ازرق غامق'] },
    { hex: '#9DB1C6', ar: 'فضي مزرق', en: 'Silver Blue', keys: ['silverblue', 'فضي مزرق'] },
    { hex: '#9269D6', ar: 'بنفسجي مزرق', en: 'Ultramarine', keys: ['ultramarine', 'بنفسجي مزرق'] },
    { hex: '#BBD6EA', ar: 'أزرق جليدي', en: 'Glacier Blue', keys: ['glacier', 'ازرق جليدي', 'جليدي'] },
    { hex: '#111827', ar: 'أسود', en: 'Black', keys: ['اسود', 'black', 'midnight', 'jet black'] },
    { hex: '#374151', ar: 'جرافيت', en: 'Graphite', keys: ['جرافيت', 'graphite'] },
    { hex: '#f8fafc', ar: 'أبيض', en: 'White', keys: ['ابيض', 'white', 'starlight'] },
    { hex: '#38bdf8', ar: 'سماوي', en: 'Sky Blue', keys: ['سماوي', 'sky blue', 'light blue'] },
    { hex: '#2563eb', ar: 'أزرق', en: 'Blue', keys: ['ازرق', 'blue', 'alpine'] },
    { hex: '#16a34a', ar: 'أخضر', en: 'Green', keys: ['اخضر', 'green'] },
    { hex: '#5A1A2B', ar: 'عنابي', en: 'Burgundy', keys: ['burgundy', 'عنابي', 'برجاندي', 'برجندي', 'wine', 'maroon', 'نبيتي'] },
    { hex: '#dc2626', ar: 'أحمر', en: 'Red', keys: ['احمر', 'red'] },
    { hex: '#7c3aed', ar: 'بنفسجي', en: 'Purple', keys: ['بنفسجي', 'ارجواني', 'purple'] },
    { hex: '#ec4899', ar: 'وردي', en: 'Pink', keys: ['وردي', 'روز', 'pink', 'rose'] },
    { hex: '#d4af37', ar: 'ذهبي', en: 'Gold', keys: ['ذهبي', 'gold'] },
    { hex: '#c0c0c0', ar: 'فضي', en: 'Silver', keys: ['فضي', 'silver'] },
    { hex: '#9aa0a6', ar: 'تيتانيوم', en: 'Titanium', keys: ['تيتانيوم', 'titanium'] },
    { hex: '#6b7280', ar: 'رمادي', en: 'Gray', keys: ['رمادي', 'gray', 'grey'] },
    { hex: '#ea580c', ar: 'برتقالي', en: 'Orange', keys: ['برتقالي', 'orange', 'cosmic orange'] },
    { hex: '#eab308', ar: 'أصفر', en: 'Yellow', keys: ['اصفر', 'yellow'] },
    { hex: '#92400e', ar: 'بني', en: 'Brown', keys: ['بني', 'brown'] },
    { hex: '#d6c9a8', ar: 'بيج', en: 'Beige', keys: ['بيج', 'beige'] },
    { hex: '#1e3a8a', ar: 'كحلي', en: 'Navy', keys: ['كحلي', 'نيلي', 'navy'] }
  ];
  function findColor(hay, lang) {
    var h = norm(hay);
    for (var i = 0; i < COLORS.length; i++) {
      for (var j = 0; j < COLORS[i].keys.length; j++) {
        var k = norm(COLORS[i].keys[j]);
        if (new RegExp('(^|[^\\p{L}])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'u').test(h)) {
          return { hex: COLORS[i].hex, label: lang === 'en' ? COLORS[i].en : COLORS[i].ar, ar: COLORS[i].ar, en: COLORS[i].en };
        }
      }
    }
    return null;
  }

  /* ---------- model parsing ---------- */
  function kw(alts) {
    var parts = alts.split('|').map(function (a) {
      return /^[\u0600-\u06FF]/.test(a) ? '(?:ال)?' + a : a;
    });
    return new RegExp('(^|[^\\p{L}])(' + parts.join('|') + ')(?![\\p{L}])', 'u');
  }
  var BRANDS = [
    { id: 'apple', ar: 'آيفون', en: 'iPhone', re: kw('iphone|i-phone|ip|apple|ايفون|ابل') },
    { id: 'samsung', ar: 'سامسونج', en: 'Samsung', re: kw('samsung|galaxy|galaxi|سامسونج|جالاكسي|جالكسي') },
    { id: 'xiaomi', ar: 'شاومي', en: 'Xiaomi', re: kw('xiaomi|redmi|poco|شاومي|ريدمي|بوكو') },
    { id: 'oppo', ar: 'أوبو', en: 'Oppo', re: kw('oppo|اوبو') },
    { id: 'vivo', ar: 'فيفو', en: 'Vivo', re: kw('vivo|فيفو') },
    { id: 'realme', ar: 'ريلمي', en: 'Realme', re: kw('realme|ريلمي') },
    { id: 'honor', ar: 'هونر', en: 'Honor', re: kw('honor|هونر') },
    { id: 'nothing', ar: 'ناثينج', en: 'Nothing', re: kw('nothing|ناثينج') },
    { id: 'huawei', ar: 'هواوي', en: 'Huawei', re: kw('huawei|هواوي') },
    { id: 'nokia', ar: 'نوكيا', en: 'Nokia', re: kw('nokia|نوكيا') },
    { id: 'infinix', ar: 'إنفينكس', en: 'Infinix', re: kw('infinix|انفينكس') },
    { id: 'tecno', ar: 'تكنو', en: 'Tecno', re: kw('tecno|تكنو') },
    { id: 'lenovo', ar: 'لينوفو', en: 'Lenovo', re: kw('lenovo|لينوفو') },
    { id: 'oneplus', ar: 'ون بلس', en: 'OnePlus', re: kw('oneplus|ون بلس') },
    { id: 'google', ar: 'جوجل', en: 'Google', re: kw('pixel|google|بيكسل') }
  ];

  function brandOf(name) {
    var n = norm(name);
    for (var i = 0; i < BRANDS.length; i++) if (BRANDS[i].re.test(n)) return BRANDS[i].id;
    if (/watch|airpods|pencil|ipad|macbook|ps[345]|playstation/.test(n)) return 'apple';
    return 'other';
  }

  // Canonical model key + label, e.g. "ip 7 p" -> iPhone 7 Plus
  function modelOf(name, type) {
    var raw = String(name || '').replace(/\s+/g, ' ').trim();
    var n = norm(raw);
    var brand = brandOf(raw);
    var m;

    if (brand === 'apple' && !/watch|airpods|pencil|ipad|case|playstation/.test(n)) {
      var gen = null, tier = 'base';
      m = n.match(/\b(?:iphone|ip)\s*(1[0-9]|[1-9]|x[sr]?)\b/);
      if (m) gen = m[1];
      if (/\bxs\b/.test(n) || /xs max/.test(n)) gen = 'xs';
      if (gen && /pro max/.test(n)) tier = 'pro_max';
      else if (gen && /\bpro\b/.test(n)) tier = 'pro';
      else if (gen && /\b(plus|p)\b/.test(n)) tier = 'plus';
      else if (gen && /\bair\b/.test(n)) tier = 'air';
      else if (gen && /\bmax\b/.test(n)) tier = 'max';
      if (gen) {
        var t = { pro_max: 'Pro Max', pro: 'Pro', plus: 'Plus', air: 'Air', max: '', base: '' }[tier] || '';
        var g = gen === 'xs' ? 'XS' : gen === 'x' ? 'X' : gen;
        var label = ('iPhone ' + g + (t ? ' ' + t : '')).trim();
        return { brand: 'apple', key: 'iphone-' + g + (tier !== 'base' ? '-' + tier : ''), label: label, gen: gen, tier: tier, family: 'iphone' };
      }
      if (/\bair\b/.test(n)) return { brand: 'apple', key: 'iphone-air', label: 'iPhone Air', gen: 'air', tier: 'air', family: 'iphone' };
    }
    if (brand === 'apple' && /ipad/.test(n)) {
      if (/air/.test(n)) return { brand: 'apple', key: 'ipad-air', label: 'iPad Air', tier: 'pro', family: 'tablet' };
      if (/mini/.test(n)) return { brand: 'apple', key: 'ipad-mini', label: 'iPad mini', tier: 'base', family: 'tablet' };
      m = n.match(/ipad\s*a?(\d{2})/); return { brand: 'apple', key: 'ipad-' + (m ? m[1] : 'base'), label: 'iPad' + (m ? ' A' + m[1] : ''), tier: 'base', family: 'tablet' };
    }
    if (brand === 'apple' && /watch/.test(n)) {
      m = n.match(/series\s*(\d{1,2})/);
      if (/ultra/.test(n)) return { brand: 'apple', key: 'watch-ultra', label: 'Apple Watch Ultra', tier: 'pro', family: 'watch' };
      if (/se/.test(n)) return { brand: 'apple', key: 'watch-se', label: 'Apple Watch SE', tier: 'base', family: 'watch' };
      return { brand: 'apple', key: 'watch-s' + (m ? m[1] : 'x'), label: 'Apple Watch Series ' + (m ? m[1] : ''), tier: 'base', family: 'watch' };
    }
    if (brand === 'samsung') {
      if (/tab/.test(n)) { m = n.match(/tab\s*a?\s*(\d{1,2})/); return { brand: 'samsung', key: 'tab-' + (m ? m[1] : 'x'), label: 'Samsung Tab ' + (m ? 'A' + m[1] : ''), tier: 'budget', family: 'tablet' }; }
      if (/fold|flip/.test(n)) { m = n.match(/(?:fold|flip)\s*(\d)/); return { brand: 'samsung', key: 'fold-' + (m ? m[1] : 'x'), label: 'Galaxy Z Fold ' + (m ? m[1] : ''), tier: 'pro_max', family: 'phone' }; }
      if (/watch/.test(n)) { m = n.match(/(\d)/); return { brand: 'samsung', key: 'watch-' + (m ? m[1] : 'x'), label: 'Galaxy Watch ' + (m ? m[1] : ''), tier: 'base', family: 'watch' }; }
      m = n.match(/\bs\s*(\d{2})\s*(ultra|fe|plus|\+)?/);
      if (m) { var tr = m[2] === 'ultra' ? 'pro_max' : m[2] === 'fe' ? 'fe' : m[2] ? 'plus' : 'base'; return { brand: 'samsung', key: 's' + m[1] + '-' + tr, label: 'Galaxy S' + m[1] + (m[2] ? ' ' + (m[2] === 'fe' ? 'FE' : m[2] === 'ultra' ? 'Ultra' : 'Plus') : ''), gen: m[1], tier: tr, family: 'phone' }; }
      m = n.match(/\ba\s*(\d{2})\b/);
      if (m) return { brand: 'samsung', key: 'a' + m[1], label: 'Galaxy A' + m[1], gen: m[1], tier: 'mid', family: 'phone' };
    }
    if (brand === 'xiaomi') {
      if (/pad/.test(n)) return { brand: 'xiaomi', key: 'redmi-pad', label: 'Redmi Pad', tier: 'mid', family: 'tablet' };
      m = n.match(/(?:note)\s*(\d{1,2})/); if (m) return { brand: 'xiaomi', key: 'redmi-note-' + m[1], label: 'Redmi Note ' + m[1], gen: m[1], tier: 'mid', family: 'phone' };
    }
    return { brand: brand, key: n.replace(/[^a-z0-9]+/g, '-'), label: raw, gen: null, tier: 'mid', family: type === 'تابلت' ? 'tablet' : type === 'ساعة' ? 'watch' : 'phone' };
  }

  /* ---------- spec flags from the shop's own listing text ---------- */
  function parseSpecs(item) {
    var s = toAsciiDigits(String(item.specs || ''));
    var n = norm(s);
    var out = { text: s, storage: null, ram: null, battery: null, cycles: null, colour: null,
      isNew: false, screenChanged: false, backChanged: false, batteryChanged: false, faceId: false,
      taxExempt: false, taxDue: false, esim: false, dualSim: false, abm: false, box: false, noBox: false, warranty: false, games: null };

    var st = s.match(/(\d{2,4})\s*(?:gb|g|جيجا|جيجابايت)\b/i);
    if (st) out.storage = parseInt(st[1], 10) >= 1024 ? 1024 : parseInt(st[1], 10);
    var ram = s.match(/(?:ram|رام)\s*(\d{1,2})|(\d{1,2})\s*(?:ram|رام)/i);
    if (ram) out.ram = parseInt(ram[1] || ram[2], 10);
    var bt = s.match(/(?:بطاري[هة]|battery)\s*(\d{2,3})\s*%?/i);
    if (bt) out.battery = parseInt(bt[1], 10);
    var cy = s.match(/(\d{2,4})\s*(?:دورة|cycle)/i);
    if (cy) out.cycles = parseInt(cy[1], 10);
    var gm = s.match(/(\d{1,3})\s*\+?\s*لعبة/); if (gm) out.games = parseInt(gm[1], 10);

    out.isNew = /\bجديد\b|\bnew\b/.test(n) && !/مستعمل|used/.test(n);
    out.screenChanged = /شاشه متغير|مغير شاشه|شاشه متغيره|screen replac|شاشه جديده/.test(n);
    out.backChanged = /ظهر متغير|ضهر متغير|مغير ضهر|back replac/.test(n);
    out.batteryChanged = /بطاري[هة] (?:و ?شاشه )?متغير|بطاري[هة] متغيره|battery replac/.test(n);
    out.faceId = /face ?id/.test(n);
    out.taxExempt = /معفي|معفي من الضريبه|معفى|exempt/.test(n);
    out.taxDue = !out.taxExempt && /عليه ضريبه|ضريبه لسه|ضريبه مش|tax due|with tax/.test(n);
    out.esim = /e-?sim/.test(n);
    out.dualSim = /شريحتين|2 ?sim|dual sim/.test(n);
    out.abm = /\babm\b|abmcare/.test(n);
    out.box = /بعلبه|بالكرتونه|with box|بعلبة/.test(n);
    out.noBox = /بدون علبه|بدون كرتونه|non box|no box/.test(n);
    out.warranty = /ضمان/.test(n);
    out.colour = findColor(s);
    return out;
  }

  /* ---------- catalogue loading ---------- */
  function fromSnapshot(json) {
    var fields = json && json.fields;
    if (!fields) return [];
    var raw = fields.specs && fields.specs.stringValue;
    if (!raw) return [];
    try { return JSON.parse(raw); } catch (e) { return []; }
  }

  function loadCatalog() {
    var urls = [CFG.catalog, CFG.firestore, CFG.staticCatalog];
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.resolve([]);
      var u = urls[i++];
      return fetch(u, { credentials: 'omit' }).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }).then(function (j) {
        var items = Array.isArray(j) ? j : Array.isArray(j.items) ? j.items : fromSnapshot(j);
        if (!items || !items.length) throw new Error('empty');
        try { Object.defineProperty(items, '__src', { value: u, enumerable: false }); } catch (e) {}
        return items;
      }).catch(function () { return next(); });
    }
    return next();
  }

  function prepare(items, lang) {
    var out = [];
    (items || []).forEach(function (it) {
      if (!it || !it.deviceName) return;
      var price = Number(it.expectedSellPrice || 0);
      if (!(price > 0)) return;                 // never quote a device we cannot price
      if (it.status && norm(it.status).indexOf('متاح') < 0 && norm(it.status).indexOf('available') < 0) return;
      var m = modelOf(it.deviceName, it.deviceType);
      var sp = parseSpecs(it);
      out.push({
        id: it.id, name: String(it.deviceName).trim(), type: it.deviceType || 'موبايل',
        price: price, model: m, specs: sp, raw: it
      });
    });
    return out;
  }

  var API = { kw: kw, CFG: CFG, norm: norm, toAsciiDigits: toAsciiDigits, fmtPrice: fmtPrice, esc: esc, uniq: uniq,
    COLORS: COLORS, BRANDS: BRANDS, findColor: findColor, brandOf: brandOf, modelOf: modelOf,
    parseSpecs: parseSpecs, loadCatalog: loadCatalog, prepare: prepare, fromSnapshot: fromSnapshot };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DeltaChatCore = API;
})(typeof window !== 'undefined' ? window : globalThis);
/* Part 2: the phone knowledge base the assistant reasons over.
   Only facts we can stand behind are stored. Anything newer than what is listed here is
   described from the shop's own listing plus generation/tier logic, never invented. */
(function (root) {
  'use strict';

  // key: [year, perf 1-5, camera 1-5, battery 1-5, 5G 0/1, tags, noteAr, noteEn]
  var KB = {
    'iphone-7-plus': [2016, 1, 1, 2, 0, 'old', 'قديم جدًا: آخر تحديث iOS 15، وتطبيقات كتير بقت بتطلب أحدث. ينفع مكالمات وواتساب بس.', 'Very old: last update was iOS 15 and many apps now need newer. Calls and WhatsApp only.'],
    'iphone-x': [2017, 2, 2, 2, 0, 'old', 'آخر تحديث iOS 16. أول آيفون بشاشة OLED وFace ID، بس البطارية صغيرة ومفيش تحديثات جديدة.', 'Last update iOS 16. First OLED/Face ID iPhone, but small battery and no new updates.'],
    'iphone-xs-max': [2018, 2, 2, 2, 0, 'old', 'شاشة OLED كبيرة وحلوة، آخر تحديث iOS 18. أقدم جهاز لسه بياخد تحديثات.', 'Big OLED screen, last update iOS 18. The oldest iPhone still getting updates.'],
    'iphone-11': [2019, 2, 2, 3, 0, 'value', 'A13 وشاشة LCD. بطارية كويسة، كاميرا مزدوجة، بس مفيش 5G وشاشة LCD مش OLED.', 'A13, LCD screen. Good battery, dual camera, but no 5G and an LCD, not OLED.'],
    'iphone-11-pro': [2019, 2, 4, 3, 0, 'camera', '٣ كاميرات + شاشة OLED 5.8 بوصة. أحسن كاميرا في جيله وصغير في الإيد.', 'Triple camera, 5.8" OLED. Best camera of its year and small in the hand.'],
    'iphone-11-pro-max': [2019, 2, 4, 4, 0, 'camera,battery', 'بطارية كبيرة وكاميرا ٣ عدسات وشاشة OLED 6.5 بوصة، بس تقيل ومفيش 5G.', 'Big battery, triple camera, 6.5" OLED, but heavy and no 5G.'],
    'iphone-12': [2020, 3, 3, 2, 1, '5g', 'أول آيفون بـ5G وشاشة OLED، بس بطاريته أضعف واحدة في السلسلة (2815 مللي).', 'First 5G iPhone with OLED, but the weakest battery of the line (2815mAh).'],
    'iphone-12-pro-max': [2020, 3, 4, 3, 1, 'camera', 'شاشة 6.7 OLED و5G و٣ كاميرات مع LiDAR. بطارية أحسن من 12 العادي.', '6.7" OLED, 5G, triple camera with LiDAR. Better battery than the plain 12.'],
    'iphone-13': [2021, 3, 3, 3, 1, 'value,camera', 'A15 و5G وشاشة OLED 6.1. بطارية محترمة وكاميرا مزدوجة ثابتة، أحسن قيمة في آيفون المستعمل.', 'A15, 5G, 6.1" OLED. Solid battery and a reliable dual camera - the best value used iPhone.'],
    'iphone-13-pro-max': [2021, 4, 4, 4, 1, 'camera,battery', 'شاشة 120Hz و٣ كاميرات مع تصوير سينمائي وبطارية طويلة. من أحسن اختيارات التصوير.', '120Hz screen, triple camera with cinematic video, long battery. One of the best camera picks.'],
    'iphone-14': [2022, 3, 3, 3, 1, 'value', 'نفس شريحة iPhone 13 تقريبًا (A15) بكاميرا وذاكرة أحسن، مش فرق كبير عن 13.', 'Roughly the same A15 chip as the 13 with a better camera and more RAM - not a big step up.'],
    'iphone-14-plus': [2022, 3, 3, 4, 1, 'battery', 'شاشة 6.7 وبطارية كبيرة جدًا مع A15. أحسن بطارية في فئته.', '6.7" screen and a very big battery on A15. Best battery in its class.'],
    'iphone-14-pro-max': [2022, 4, 5, 4, 1, 'camera,battery', 'كاميرا 48 ميجا وشاشة 120Hz وDynamic Island. تصوير ممتاز لسه بيتنافس.', '48MP camera, 120Hz, Dynamic Island. Still a top-tier camera.'],
    'iphone-15': [2023, 4, 4, 3, 1, 'camera', 'A16 وUSB-C وكاميرا 48 ميجا. تطور حقيقي عن 14 في الكاميرا والشاشة.', 'A16, USB-C, 48MP camera. A real step up from the 14 in camera and screen.'],
    'iphone-15-pro-max': [2023, 5, 5, 4, 1, 'camera,battery', 'تيتانيوم وA17 Pro وزوم 5x وكاميرا 48 ميجا. تصوير وفيديو احترافي.', 'Titanium, A17 Pro, 5x zoom, 48MP. Pro-grade photo and video.'],
    'iphone-16': [2024, 4, 4, 3, 1, 'camera', 'A18 وكاميرا 48 ميجا وزرار كاميرا. أداء قوي وسعر أقل من البرو.', 'A18, 48MP, camera button. Strong performance for less than the Pro.'],
    'iphone-16-pro': [2024, 5, 5, 4, 1, 'camera', 'A18 Pro وشاشة 120Hz وزوم 5x. تصوير وفيديو من الفئة الأولى.', 'A18 Pro, 120Hz, 5x zoom. First-class photo and video.'],
    'iphone-16-pro-max': [2024, 5, 5, 5, 1, 'camera,battery', 'أكبر شاشة 6.9 وأطول بطارية في جيله مع كاميرا برو كاملة.', 'Biggest 6.9" screen and the longest battery of its generation with the full Pro camera.'],
    'iphone-17': [2025, 5, 5, 4, 1, 'camera', 'جيل 2025: أسرع وأحسن كاميرا من 16، وشاشة بتحسينات.', '2025 generation: faster than the 16 with a better camera and screen.'],
    'iphone-17-pro': [2025, 5, 5, 4, 1, 'camera', 'جيل 2025 برو: أداء وكاميرا أعلى من 16 برو.', '2025 Pro: higher performance and camera than the 16 Pro.'],
    'iphone-17-pro-max': [2025, 5, 5, 5, 1, 'camera,battery', 'أعلى حاجة في 2025: كاميرا برو وبطارية طويلة وشاشة كبيرة.', 'Top of 2025: Pro camera, long battery, big screen.'],
    'iphone-air': [2025, 5, 4, 3, 1, 'compact,camera', 'جهاز رفيع وخفيف جدًا بشاشة كبيرة. أنحف آيفون، بس بطاريته أقل من البرو ماكس.', 'Very thin and light with a big screen. The thinnest iPhone, but less battery than a Pro Max.'],
    'iphone-18-pro-max': [2026, 5, 5, 5, 1, 'camera,battery', 'أحدث جيل 2026 برو ماكس: أعلى أداء وكاميرا وبطارية في المحل.', 'Newest 2026 Pro Max: the highest performance, camera and battery in the shop.'],

    'a17': [2025, 2, 1, 4, 1, 'battery,value', 'موبايل اقتصادي بشاشة AMOLED وبطارية 5000. كويس للاستخدام اليومي، مش للألعاب التقيلة.', 'Budget phone with an AMOLED screen and 5000mAh. Fine for daily use, not heavy gaming.'],
    'a23': [2022, 1, 1, 4, 0, 'battery,value', 'اقتصادي ببطارية 5000 وشاشة كبيرة، أداء ضعيف في الألعاب والتطبيقات التقيلة.', 'Budget phone, 5000mAh and a big screen, weak for games and heavy apps.'],
    'a50': [2019, 1, 1, 3, 0, 'old', 'قديم: آخر تحديثات أندرويد 11، شاشة AMOLED حلوة بس الأداء بقى بطيء.', 'Old: last Android update was 11. Nice AMOLED screen but slow now.'],
    'a57': [2026, 2, 2, 4, 1, 'value,battery', 'جيل 2026 من الفئة المتوسطة: شاشة AMOLED وبطارية كبيرة وأداء أحسن من A17.', '2026 mid-range: AMOLED, big battery, better performance than the A17.'],
    's23-fe': [2023, 3, 3, 3, 1, 'value,camera', 'فلاجشيب مخفف: كاميرا وشاشة AMOLED 120Hz وأداء قوي بسعر أقل من S.', 'Flagship-lite: good camera, 120Hz AMOLED and strong performance for less than an S.'],
    's25-fe': [2025, 4, 4, 4, 1, 'value,camera', 'جيل 2025 من FE: كاميرا وبطارية وأداء قريبين من S25 بسعر أقل.', '2025 FE: camera, battery and performance close to the S25 for less money.'],
    's24-ultra': [2024, 5, 5, 4, 1, 'camera,battery', 'كاميرا 200 ميجا وزوم 5x وقلم S-Pen وشاشة كبيرة. من أقوى كاميرات الأندرويد.', '200MP camera, 5x zoom, S-Pen, big screen. One of the strongest Android cameras.'],
    's25-ultra': [2025, 5, 5, 4, 1, 'camera,battery', 'جيل 2025 ألترا: أسرع وكاميرا وبطارية أحسن مع قلم S-Pen.', '2025 Ultra: faster with a better camera and battery, S-Pen included.'],
    's26-ultra': [2026, 5, 5, 5, 1, 'camera,battery', 'أحدث ألترا 2026: أعلى أداء وكاميرا في أندرويد عندنا.', 'Newest 2026 Ultra: the highest Android performance and camera we carry.'],
    'fold-8': [2026, 5, 4, 4, 1, 'bigscreen,camera', 'جهاز قابل للطي بشاشة كبيرة جوه. ينفع شغل وتقسيم شاشة، سعره عالي ووزنه تقيل.', 'Foldable with a big inner screen. Great for work and split screen, pricey and heavy.'],
    'redmi-note-10': [2021, 1, 1, 4, 1, 'battery,value', 'بطارية 5000 و5G وشاشة 90Hz. أداء متوسط، كويس كموبايل تاني أو استخدام خفيف.', '5000mAh, 5G, 90Hz screen. Average performance - good as a second phone or light use.'],
    'vivo-v60-lite': [2025, 2, 2, 4, 1, 'battery,value', 'متوسط ببطارية كبيرة وكاميرا كويسة، أداء معتدل في الألعاب.', 'Mid-range with a big battery and decent camera, moderate for gaming.'],
    'vivo-y05e': [2025, 1, 1, 3, 0, 'value', 'اقتصادي للاستخدام الأساسي: واتساب وسوشيال ومكالمات. مش للألعاب.', 'Entry level for the basics: WhatsApp, social, calls. Not for games.'],
    'honor-200': [2024, 2, 2, 4, 1, 'camera,battery', 'كاميرا 50 ميجا وبطارية 5200 وأداء قوي في الفئة المتوسطة.', '50MP camera, 5200mAh and strong mid-range performance.'],
    'honor-x9b': [2024, 1, 1, 5, 1, 'battery', 'بطارية 5800 وشاشة كبيرة ومقاومة عالية. بطارية تعيش يومين.', '5800mAh, big screen, very durable. Two-day battery.'],
    'realme-gt-master': [2021, 2, 2, 3, 1, 'value', 'شريحة 778G وشحن سريع 65 واط. أداء كويس لسعره.', '778G chip and 65W fast charge. Good performance for the price.'],
    'nothing-3a': [2025, 2, 2, 4, 1, 'value,camera', 'تصميم مختلف وشاشة AMOLED وبطارية كبيرة وأداء متوسط لأعلى.', 'Distinct design, AMOLED, big battery, above-average performance.'],
    'nokia-105': [2024, 1, 1, 5, 0, 'basic', 'موبايل عادي للمكالمات، بطارية بتعيش أيام. مفيش تطبيقات ولا كاميرا معتبرة.', 'Basic phone for calls, battery lasts days. No real apps or camera.'],

    'ipad-mini-1': [2012, 1, 1, 1, 0, 'old', 'قديم جدًا (2012): آخر نظام iOS 9 ومعظم التطبيقات مش هتشتغل عليه. للقراءة والأفلام بس.', 'Very old (2012): stuck on iOS 9, most apps will not run. Reading and video only.'],
    'ipad-mini': [2012, 1, 1, 1, 0, 'old', 'قديم جدًا (2012): آخر نظام iOS 9 ومعظم التطبيقات مش هتشتغل عليه. للقراءة والأفلام بس.', 'Very old (2012): stuck on iOS 9, most apps will not run. Reading and video only.'],
    'ipad-a16': [2025, 3, 3, 4, 0, 'tablet,value', 'آيباد 2025 بشاشة 11 بوصة وشريحة A16. كويس للمذاكرة والرسم الخفيف.', '2025 iPad, 11" screen, A16 chip. Good for study and light drawing.'],
    'ipad-air': [2025, 4, 4, 4, 0, 'tablet,bigscreen', 'آيباد إير بشريحة M3: أسرع وأخف، ينفع تصميم ومونتاج خفيف.', 'iPad Air with M3: faster and lighter, fine for design and light editing.'],
    'tab-6': [2016, 1, 1, 2, 0, 'old', 'تابلت قديم (2016): بطيء ومفيش تحديثات. للفيديوهات والقراءة بس.', 'Old tablet (2016): slow, no updates. Video and reading only.'],
    'redmi-pad': [2025, 2, 2, 4, 0, 'tablet,value', 'تابلت اقتصادي بشاشة كبيرة وبطارية كويسة للمذاكرة والفيديوهات.', 'Budget tablet, big screen, good battery for study and video.'],
    'lenovo-idea-tab-pro': [2024, 3, 3, 4, 0, 'tablet,bigscreen', 'تابلت كبير بقلم وكيبورد. ينفع مذاكرة وشغل خفيف.', 'Big tablet with pen and keyboard. Good for study and light work.'],
    'huawei-matepad-pro': [2024, 4, 4, 4, 0, 'tablet,bigscreen', 'تابلت كبير بشاشة ممتازة مع كيبورد وقلم. أقوى تابلت أندرويد عندنا.', 'Big tablet with an excellent screen, keyboard and pen. Our strongest Android tablet.'],

    'watch-s4': [2018, 1, 1, 2, 0, 'watch,old', 'ساعة قديمة: بطارية ضعيفة ومفيش تحديثات جديدة. تنفع إشعارات ورياضة بسيطة.', 'Old watch: weak battery, no new updates. Notifications and light fitness only.'],
    'watch-s6': [2020, 2, 2, 2, 0, 'watch', 'شاشة دايمًا شغالة وحساسات أكسجين. بطارية يوم واحد زي كل آبل واتش.', 'Always-on display, blood oxygen. One-day battery like every Apple Watch.'],
    'watch-s7': [2021, 2, 2, 2, 0, 'watch', 'شاشة أكبر من S6 وزجاج أقوى. بطارية يوم.', 'Bigger screen than the S6, tougher glass. One-day battery.'],
    'watch-s10': [2024, 3, 2, 2, 0, 'watch', 'أحدث آبل واتش عندنا: شاشة أكبر وأخف مع شحن أسرع.', 'Newest Apple Watch we carry: bigger, thinner, faster charging.'],
    'watch-se': [2022, 2, 2, 2, 0, 'watch,value', 'أرخص آبل واتش: كل الأساسيات بدون ECG. أحسن بداية.', 'Cheapest Apple Watch: all the basics without ECG. A good first watch.'],
    'watch-ultra': [2022, 3, 3, 5, 0, 'watch,battery', 'بطارية تعيش يومين وثلاثة أيام مع تيتانيوم ومقاومة عالية. للرياضة والغوص.', 'Two to three day battery, titanium, very tough. Built for sport and diving.'],
    'watch-7': [2024, 2, 2, 2, 0, 'watch', 'ساعة سامسونج بشاشة AMOLED وتتبع صحي كامل مع أندرويد.', 'Samsung watch, AMOLED, full health tracking, pairs with Android.'],
    'watch-gt': [2024, 2, 2, 5, 0, 'watch,battery', 'بطارية بتعيش أسبوع تقريبًا وتصميم كلاسيك. أحسن بطارية في الساعات.', 'Battery lasts about a week, classic design. The best battery life of our watches.'],
    'vivomove': [2022, 1, 1, 4, 0, 'watch', 'ساعة كلاسيكية بعقارب حقيقية وتتبع صحي. بطارية أسبوع.', 'Classic watch with real hands plus health tracking. Week-long battery.'],
    'sense': [2022, 2, 2, 4, 0, 'watch', 'ساعة فيتبت بتتبع نوم وضغط ولياقة. بطارية 6 أيام.', 'Fitbit with sleep, stress and fitness tracking. Six-day battery.'],

    'ps4-slim': [2016, 2, 0, 0, 0, 'console', 'بلايستيشن 4 سليم: مكتبة ألعاب ضخمة وأرخص من PS5. مفيش 4K.', 'PS4 Slim: huge game library, cheaper than a PS5. No 4K.'],
    'ps3': [2009, 1, 0, 0, 0, 'console', 'بلايستيشن 3: ألعاب قديمة وحصرية. بطيء ومفيش دعم جديد.', 'PS3: old and exclusive games. Slow, no new support.'],
    'airpods-pro': [2019, 0, 0, 0, 0, 'audio', 'عزل ضجيج وصوت ممتاز مع آيفون. البطارية بتضعف مع الوقت.', 'Noise cancelling, great sound with iPhone. Battery weakens with age.'],
    'airpods-max': [2020, 0, 0, 0, 0, 'audio', 'أحسن صوت في سماعات آبل مع عزل قوي، بس تقيلة وسعرها عالي.', 'Best sound of the Apple headphones with strong cancelling, but heavy and pricey.'],
    'pencil': [2019, 0, 0, 0, 0, 'accessory', 'قلم آبل الجيل التاني، بيشتغل مع آيباد إير وبرو.', 'Apple Pencil 2nd gen, works with iPad Air and Pro.']
  };

  function kbFor(model) {
    if (!model) return null;
    var k = model.key;
    if (KB[k]) return KB[k];
    // family fallbacks so nothing is ever invented
    if (model.family === 'iphone') {
      var g = parseInt(model.gen, 10);
      if (g >= 17) return [2025, 5, 5, 4, 1, 'modern', 'جيل حديث: أداء وكاميرا عاليين.', 'Recent generation: high performance and camera.'];
      if (g >= 15) return [2023, 4, 4, 3, 1, 'modern', '', ''];
      if (g >= 13) return [2021, 3, 3, 3, 1, 'value', '', ''];
    }
    return null;
  }

  function tierOf(model) {
    var t = model && model.tier;
    if (model && model.family === 'iphone') {
      var g = parseInt(model.gen, 10);
      if (t === 'pro_max' || t === 'max') return 5;
      if (t === 'pro') return 4;
      if (t === 'plus') return 3;
      if (t === 'air') return 4;
      if (g >= 16) return 3;
      return 2;
    }
    if (t === 'pro_max') return 5;
    if (t === 'pro') return 4;
    if (t === 'plus') return 3;
    if (t === 'fe') return 3;
    return 2;
  }

  var API = { KB: KB, kbFor: kbFor, tierOf: tierOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DeltaChatKB = API;
})(typeof window !== 'undefined' ? window : globalThis);
/* Part 3: understanding what the visitor said, ranking the real stock, and honest advice. */
(function (root) {
  'use strict';
  var Core = root.DeltaChatCore, KBm = root.DeltaChatKB;
  var norm = Core.norm, toAscii = Core.toAsciiDigits;

  var NEEDS = [
    { id: 'battery', re: /بطاري|بيطول|بتعيش|يعيش|شحن|بشحن|battery|charge|long ?last/ },
    { id: 'camera', re: /كامير|تصوير|صور|سيلفي|فيديو|مصور|camera|photo|video|selfie/ },
    { id: 'gaming', re: /العاب|لعب|جيمنج|جيم|game|gaming|ببجي|بابجي|فورتنايت|بلايستيشن|ps5|ps4|بلاي ستيشن/ },
    { id: 'study', re: /مذاكره|دراسه|شغل|اوفيس|ورد|مشروع|study|work|office|school|جامعه/ },
    { id: 'social', re: /سوشيال|فيس|تيك توك|تيكتوك|انستا|ميمز|ريلز|social|tiktok|reels|واتساب|whatsapp/ },
    { id: 'compact', re: /صغير|خفيف|ايد واحده|ايد واحده|small|compact|light|وزن/ },
    { id: 'bigscreen', re: /شاشه كبيره|شاشه كبيره|كبير|كبيرة|big screen|large|كبير/ },
    { id: 'kids', re: /ولادي|اطفال|لابني|لبنتي|kids|child/ },
    { id: 'gift', re: /هديه|هدية|gift|present/ },
    { id: 'daily', re: /استخدام يومي|عادي|بسيط|everyday|daily|normal use/ },
    { id: 'basic', re: /زراير|موبايل عادي|مكالمات بس|basic phone|feature phone/ },
    { id: 'value', re: /رخيص|ارخص|اقتصادي|cheap|budget|economical|قيمه/ }
  ];
  var CATS = [
    { id: 'phone', re: /موبايل|موبايلات|تليفون|تلفون|فون|phone|mobile|iphone|ايفون|galaxy|سامسونج|شاومي|اندرويد|android/ },
    { id: 'tablet', re: /تابلت|تابلته|ايباد|ipad|tablet/ },
    { id: 'watch', re: /ساعه|ساعات|smartwatch|watch/ },
    { id: 'console', re: /بلايستيشن|بلاي ستيشن|playstation|\bps[345]\b/ },
    { id: 'audio', re: /سماعات|سماعه|هيدفون|ايربودز|airpods|headphone|earbuds|headset/ }
  ];
  var TYPE_OF_CAT = { phone: 'موبايل', tablet: 'تابلت', watch: 'ساعة', console: 'بلايستيشن', audio: 'أخرى' };

  function numbersIn(t) {
    var out = [], re = /(\d{1,3}(?:[.,]\d{3})+|\d{1,6})(\s*(?:k|الف|ألف|الاف|آلاف|جنيه|ج\.م|egp|thousand))?/g, m;
    while ((m = re.exec(t))) {
      var v = parseFloat(m[1].replace(/[.,](?=\d{3})/g, ''));
      var unit = (m[2] || '').trim();
      if (/k|الف|ألف|الاف|آلاف|thousand/.test(unit)) v = v < 100 ? v * 1000 : v;
      out.push({ v: v, unit: unit, idx: m.index });
    }
    return out;
  }

  function parse(text, ctx) {
    var t = norm(text), raw = toAscii(text);
    var p = { cats: [], needs: [], budgetMax: null, budgetMin: null, brand: null, gen: null, tier: null,
      storage: null, condition: null, colour: null, dualSim: false, esim: false, warranty: false,
      wantsCheaper: false, wantsBetter: false, modelQuery: null, size: null, anyBudget: false, unclear: false };

    CATS.forEach(function (c) { if (c.re.test(t)) p.cats.push(c.id); });
    NEEDS.forEach(function (n) { if (n.re.test(t)) p.needs.push(n.id); });
    if (/ارخص|اوفر|اقل سعر|cheapest/.test(t)) p.wantsCheaper = true;
    if (/احسن من كده|اغلي|افضل|احسن حاجه|higher|better/.test(t)) p.wantsBetter = true;
    if (/شريحتين|شريحه|2 ?sim|dual/.test(t)) p.dualSim = true;
    if (/e-?sim/.test(t)) p.esim = true;
    if (/ضمان|warranty/.test(t)) { p.warranty = true; p.condition = 'new'; }
    if (/جديد|new|متبرشم|بضمان/.test(t) && !/مستعمل|used/.test(t)) p.condition = 'new';
    if (/مستعمل|used|شغال/.test(t)) p.condition = 'used';
    if (/جديد ولا مستعمل|مش فارقه|مش مهم|whatever/.test(t)) p.condition = 'any';

    // brand / model
    for (var i = 0; i < Core.BRANDS.length; i++) {
      if (Core.BRANDS[i].re.test(t)) { p.brand = Core.BRANDS[i].id; break; }
    }
    var nums = numbersIn(t);
    var moneyWords = /(الف|ألف|الاف|آلاف|جنيه|ج\.م|egp|k\b|thousand|ميزاني|معايا|حدود|تحت|اقل من|اكتر من|بين|من)/.test(t);

    if (p.brand) {
      var mm = t.match(/(?:iphone|ip|ايفون|apple|ابل|samsung|galaxy|galaxi|سامسونج|جالاكسي|xiaomi|redmi|شاومي|ريدمي|honor|هونر|vivo|فيفو|realme|ريلمي|nothing|ناثينج|nokia|نوكيا|oppo|اوبو)\s*(\d{1,2}|x[sr]?)\b/) ||
               t.match(/(?:^|[^\p{L}])(?:s|a|note|نوت|fold|flip|watch|tab)\s*(\d{1,3})\b/u);
      if (mm) {
        p.gen = mm[1];
        if (/pro max|برو ماكس/.test(t)) p.tier = 'pro_max';
        else if (/pro\b|برو/.test(t)) p.tier = 'pro';
        else if (/plus|بلس/.test(t)) p.tier = 'plus';
        else if (/air\b/.test(t)) p.tier = 'air';
        else if (/ultra|الترا/.test(t)) p.tier = 'pro_max';
        p.modelQuery = { brand: p.brand, gen: p.gen, tier: p.tier };
      }
    }
    if (/مش محدد|مش مهم|no limit|any budget|اي حاجه|اي حاجة/.test(t)) { p.anyBudget = true; p.unclear = false; }
    var st = t.match(/(64|128|256|512)\s*(?:gb|g|جيجا)?/);
    if (st) p.storage = parseInt(st[1], 10);

    // budget
    var money = nums.filter(function (n) { return n.v >= 1000 || n.unit; });
    var genNum = p.gen ? parseInt(p.gen, 10) : null;
    money = money.filter(function (n) { return !(genNum && n.v === genNum && !n.unit); });
    if (money.length >= 2 && /بين|من|ل|to|-|–/.test(t)) {
      var vals = money.map(function (n) { return n.v; }).sort(function (a, b) { return a - b; });
      p.budgetMin = vals[0]; p.budgetMax = vals[vals.length - 1];
    } else if (money.length >= 1) {
      var v = money[money.length - 1].v;
      if (/بين|من\s/.test(t) && !/ل\s*\d|to\s/.test(t)) { p.budgetMin = v; } else { p.budgetMax = v; }
    }
    if (/رخيص|ارخص حاجه|اقل من/.test(t) && !p.budgetMax) p.budgetMax = 10000;
    if (p.budgetMax && p.budgetMax < 1000) p.budgetMax = p.budgetMax * 1000;
    p.colour = Core.findColor(t);
    p.unclear = !(p.cats.length || p.brand || p.budgetMax || p.budgetMin || p.needs.length || p.modelQuery ||
      p.storage || p.condition || p.colour || p.dualSim || p.esim || p.warranty || p.wantsCheaper || p.wantsBetter || p.anyBudget);
    return p;
  }

  function merge(a, b) {
    var o = { cats: Core.uniq(a.cats.concat(b.cats)), needs: Core.uniq(a.needs.concat(b.needs)),
      budgetMax: b.budgetMax || a.budgetMax, budgetMin: b.budgetMin || a.budgetMin,
      brand: b.brand || a.brand, gen: b.gen || a.gen, tier: b.tier || a.tier, storage: b.storage || a.storage,
      condition: b.condition || a.condition, colour: b.colour || a.colour,
      dualSim: a.dualSim || b.dualSim, esim: a.esim || b.esim, warranty: a.warranty || b.warranty,
      wantsCheaper: b.wantsCheaper, wantsBetter: b.wantsBetter,
      modelQuery: b.modelQuery || a.modelQuery, anyBudget: a.anyBudget || b.anyBudget, unclear: b.unclear && a.unclear };
    return o;
  }

  function needWeights(needs) {
    var w = { batt: 0, cam: 0, perf: 0, value: 0, screen: 0, compact: 0 };
    needs.forEach(function (n) {
      if (n === 'battery') w.batt += 3;
      if (n === 'camera') w.cam += 3;
      if (n === 'gaming') { w.perf += 3; w.batt += 1; }
      if (n === 'study') { w.value += 2; w.batt += 1; w.screen += 1; }
      if (n === 'social') { w.value += 1; w.batt += 1; w.cam += 1; }
      if (n === 'compact') w.compact += 3;
      if (n === 'bigscreen') w.screen += 2;
      if (n === 'basic') w.value += 3;
      if (n === 'daily') { w.value += 1; w.batt += 1; }
      if (n === 'value') w.value += 2;
      if (n === 'kids') { w.value += 2; w.batt += 1; }
      if (n === 'gift') w.cam += 1;
    });
    return w;
  }

  function scoreItem(it, p, w) {
    var kb = KBm.kbFor(it.model) || [2020, 2, 2, 2, 0, '', '', ''];
    var tags = String(kb[5] || '').split(',');
    var tier = KBm.tierOf(it.model);
    var sp = it.specs, s = 0;
    var modernNeed = p.needs.some(function (n) { return n === 'study' || n === 'social' || n === 'camera' || n === 'gaming'; });

    // what it is good at
    s += (kb[1] || 2) * w.perf * 1.5;
    s += (kb[2] || 2) * w.cam * 1.5;
    s += (kb[3] || 2) * w.batt * 1.5;
    s += (tier / 5) * (w.cam * 2.6 + w.perf * 1.6);

    // fit to the shape of the ask
    if (w.compact) s += (/plus|max|ultra|fold|pro max/i.test(it.name) ? -7 : 6);
    if (w.screen) s += (/plus|max|ultra|fold/i.test(it.name) ? 7 : -2);
    if (w.value) s += Math.max(0, 10 - it.price / 5000);
    if (p.cats.indexOf('tablet') >= 0) s += (kb[0] >= 2024 ? 8 : kb[0] >= 2020 ? 3 : -10);

    // how good this exact unit is, from the shop's own listing
    if (sp.battery) s += Math.min(9, Math.max(-8, (sp.battery - 80) / 2.2));
    if (sp.battery && sp.battery < 75) s -= (75 - sp.battery) * 1.1;
    if (sp.isNew) s += 6;
    if (sp.screenChanged) s -= 7;
    if (sp.backChanged) s -= 3;
    if (sp.batteryChanged) s += 1.5;
    if (sp.faceId && /لا يعمل|not working/.test(norm(sp.text))) s -= 15;
    if (sp.abm) s -= 4;
    if (sp.esim && !sp.dualSim) s -= 3;
    if (p.dualSim && sp.esim && !sp.dualSim) s -= 9;
    if (sp.warranty) s += 4;
    if (sp.box) s += 1.5;
    if (sp.cycles && sp.cycles > 120) s -= 1.5;
    if (p.storage && sp.storage === p.storage) s += 5;
    if (p.storage && sp.storage && sp.storage !== p.storage) s -= 2;
    if (p.colour && sp.colour && p.colour.ar === sp.colour.ar) s += 3;
    if (p.condition === 'new' && !sp.isNew) s -= 14;
    if (p.condition === 'used' && sp.isNew) s -= 2;

    // never offer a dead-end device or a feature phone unless it was asked for
    if (tags.indexOf('old') >= 0 && modernNeed) s -= 26;
    if (tags.indexOf('old') >= 0 && !modernNeed && p.budgetMax && p.budgetMax > 6000) s -= 12;
    if (tags.indexOf('basic') >= 0 && p.needs.indexOf('basic') < 0) s -= 40;
    if (p.needs.indexOf('gaming') >= 0 && sp.storage && sp.storage < 128) s -= 9;
    if (p.cats.indexOf('phone') >= 0 && it.model.family !== 'phone' && it.model.family !== 'iphone') s -= 25;

    // budget: use the money they have, do not just pick the cheapest thing
    if (p.budgetMax) {
      var f = it.price / p.budgetMax;
      s += f <= 1 ? 9 * Math.pow(f, 1.4) : -8 - (f - 1) * 35;
    }
    if (p.budgetMin && it.price < p.budgetMin) s -= 4;
    s += Math.min(6, Math.max(0, ((kb[0] || 2020) - 2016) * 0.8));
    return s;
  }

  function rank(items, p, limit) {
    var w = needWeights(p.needs);
    var cats = p.cats.length ? p.cats : (p.modelQuery ? ['phone'] : ['phone']);
    var typeSet = cats.map(function (c) { return TYPE_OF_CAT[c]; });
    var pool = items.filter(function (it) {
      if (typeSet.indexOf(it.type) < 0) return false;
      if (cats.indexOf('audio') >= 0 && !/airpod|pods|headphone|earbud|سماع|buds|max/i.test(it.name)) return false;
      if (cats.indexOf('audio') >= 0 && /case|كفر|جراب|cover|pencil/i.test(it.name)) return false;
      if (cats.indexOf('phone') >= 0 && /case|كفر|جراب|cover|pencil/i.test(it.name)) return false;
      return true;
    });
    if (!pool.length) pool = items.slice();

    if (p.modelQuery) {
      var q = p.modelQuery;
      var exact = pool.filter(function (it) {
        return it.model.brand === q.brand && String(it.model.gen) === String(q.gen) &&
          (!q.tier || it.model.tier === q.tier);
      });
      if (exact.length > 1 && !q.tier) {
        var base = exact.filter(function (it) { return it.model.tier === 'base' || it.model.tier === 'plus'; });
        if (base.length) exact = base;
      }
      if (exact.length) pool = exact;
      else {
        var loose = pool.filter(function (it) { return it.model.brand === q.brand; });
        if (loose.length) pool = loose;
      }
    }
    if (p.brand) {
      var byBrand = pool.filter(function (it) { return it.model.brand === p.brand; });
      if (byBrand.length) pool = byBrand;
    }
    if (p.budgetMax) {
      var inBudget = pool.filter(function (it) { return it.price <= p.budgetMax; });
      if (inBudget.length < 2) {
        var stretch = pool.filter(function (it) { return it.price <= p.budgetMax * 1.25; });
        if (stretch.length) pool = stretch;
        else pool = inBudget.length ? inBudget : pool;
      } else pool = inBudget;
    }
    if (p.needs.indexOf('gaming') >= 0) {
      var strong = pool.filter(function (it) {
        var kb = KBm.kbFor(it.model); return kb && kb[1] >= 2;
      });
      if (strong.length) pool = strong;
    }
    if (p.needs.indexOf('camera') >= 0) {
      var cam = pool.filter(function (it) { var kb = KBm.kbFor(it.model); return kb && kb[2] >= 2; });
      if (cam.length) pool = cam;
    }
    var modern = p.needs.some(function (n) { return n === 'study' || n === 'social' || n === 'camera' || n === 'gaming'; });
    if ((modern || (p.budgetMax && p.budgetMax > 8000))) {
      var fresh = pool.filter(function (it) {
        var kb = KBm.kbFor(it.model);
        return !(kb && String(kb[5] || '').split(',').indexOf('old') >= 0);
      });
      if (fresh.length >= 2) pool = fresh;
    }
    var scored = pool.map(function (it) { return { it: it, s: scoreItem(it, p, w) }; });
    scored.sort(function (a, b) { return b.s - a.s; });

    // one card per model+storage: keep the best copy, remember the rest
    var seen = {}, out = [];
    scored.forEach(function (x) {
      var k = x.it.model.key + '|' + (x.it.specs.storage || '');
      if (seen[k]) { seen[k].alts.push(x.it); return; }
      seen[k] = x; x.alts = []; out.push(x);
    });
    return out.slice(0, limit || 3);
  }

  /* honest advice that does not depend on what the shop happens to stock */
  function advice(p, best, pool) {
    var notes = [], needs = p.needs, b = p.budgetMax;
    var has = function (n) { return needs.indexOf(n) >= 0; };
    if (has('gaming') && b && b <= 15000)
      notes.push('للألعاب في الرينج ده: أندرويد جديد بشريحة قوية (ريدمي نوت / بوكو) هيديك فريمات أحسن من أي آيفون مستعمل بنفس السعر، بس مش من عندنا. اللي عندنا في الرينج ده ينفع استخدام عادي مش جيمنج تقيل.');
    if (has('camera') && b && b <= 12000)
      notes.push('التصوير الجدّي بيبدأ من آيفون 11 برو / 12 برو ماكس مستعمل، أو أندرويد بكاميرا OIS. تحت 12 ألف الكاميرا هتكون مقبولة مش ممتازة.');
    if (has('battery') && p.condition === 'new' && b && b <= 20000)
      notes.push('جديد بضمان وبطارية كبيرة في الرينج ده = أندرويد متوسط من برّه المحل. عندنا المستعمل بحالة أحسن بيدي بطارية أقوى بنفس الفلوس.');
    if (has('battery') && (!b || b > 20000))
      notes.push('لو البطارية أهم حاجة: iPhone 14 Plus و13 Pro Max أطول بطارية في آيفون، وHonor X9b أطول بطارية في الأندرويد عندنا.');
    if (p.condition === 'new' && (!b || b < 20000))
      notes.push('جديد بضمان رسمي تحت 20 ألف صعب عندنا؛ الأغلب مستعمل بحالة ممتازة. لو الضمان شرط أساسي، الأفضل تشوف وكيل بره.');
    if (b && b < 4000)
      notes.push('تحت 4 آلاف الاختيارات محدودة: موبايل عادي للمكالمات، أو مستعمل قديم. أي سمارت فون جديد في الرينج ده هيكون أضعف من المستعمل اللي عندنا.');
    if (has('study') && p.cats.indexOf('tablet') >= 0 && b && b < 12000)
      notes.push('للمذاكرة، تابلت أندرويد اقتصادي جديد بره المحل هيديك شاشة أكبر بنفس السعر؛ عندنا تابلت مستعمل بسعر أقل بكتير.');
    return notes.slice(0, 2);
  }

  var API = { parse: parse, merge: merge, rank: rank, scoreItem: scoreItem, advice: advice,
    needWeights: needWeights, TYPE_OF_CAT: TYPE_OF_CAT, CATS: CATS, NEEDS: NEEDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DeltaChatBrain = API;
})(typeof window !== 'undefined' ? window : globalThis);
/* Part 4: conversation flow and the words. Arabic is Egyptian dialect; English mirrors it. */
(function (root) {
  'use strict';
  var Core = root.DeltaChatCore, Brain = root.DeltaChatBrain;

  var T = {
    ar: {
      open: 'أهلًا بيك في دلتا تكنولوجي 👋 أنا مساعد المحل. قوللي محتاج إيه وأنا أرشحلك من الأجهزة اللي عندنا فعلًا بالسعر، ولو الحاجة اللي تنفعك مش عندنا هقولك.',
      catQ: 'تحب تبدأ بإيه؟',
      cats: [['موبايل', 'موبايل'], ['تابلت', 'تابلت'], ['ساعة', 'ساعة'], ['بلايستيشن', 'بلايستيشن'], ['سماعات', 'سماعات']],
      budgetQ: 'ميزانيتك في حدود كام؟',
      budgetChips: [['تحت ٨ آلاف', 'تحت 8000'], ['٨–١٥ ألف', 'بين 8000 و15000'], ['١٥–٢٥ ألف', 'بين 15000 و25000'], ['٢٥–٤٠ ألف', 'بين 25000 و40000'], ['فوق ٤٠ ألف', 'فوق 40000'], ['مش محدد', 'مش محدد']],
      needQ: 'أهم حاجة عندك إيه؟',
      needChips: {
        phone: [['بطارية', 'بطارية'], ['كاميرا وتصوير', 'كاميرا'], ['ألعاب', 'ألعاب'], ['مذاكرة وشغل', 'مذاكرة وشغل'], ['استخدام يومي', 'استخدام يومي']],
        tablet: [['مذاكرة', 'مذاكرة'], ['فيديوهات وأفلام', 'فيديوهات'], ['رسم وتصميم', 'رسم'], ['شغل ومكتب', 'شغل']],
        watch: [['إشعارات ومكالمات', 'إشعارات'], ['رياضة وصحة', 'رياضة'], ['بطارية طويلة', 'بطارية']],
        console: [['ألعاب فردية', 'ألعاب فردية'], ['لعب مع أصحاب', 'لعب مع أصحاب'], ['لأطفال', 'أطفال']],
        audio: [['عزل ضجيج', 'عزل ضجيج'], ['صوت أحسن', 'صوت أحسن'], ['مكالمات', 'مكالمات']]
      },
      condQ: 'تفضّل جديد ولا مستعمل؟ (معظم اللي عندنا مستعمل متفحوص، والجديد قليل)',
      condChips: [['جديد بضمان', 'جديد'], ['مستعمل بحالة كويسة', 'مستعمل'], ['مش فارقة', 'مش فارقة']],
      resultsIntro: 'على حسب اللي قولته، دول أقرب اختيارات من اللي عندنا فعلًا:',
      resultsIntroModel: 'دي كل النسخ المتاحة عندنا دلوقتي:',
      afterChips: [['أرخص من كده', 'أرخص من كده'], ['حاجة أحسن', 'حاجة أحسن'], ['غيّر الاختيارات', 'من الأول'], ['كلّمنا واتساب', '__wa__']],
      why: 'ليه؟',
      alt: 'فيه نسخة تانية من نفس الموديل',
      overBudget: 'أعلى من ميزانيتك بـ',
      noMatch: 'مفيش حاجة عندنا مطابقة للوصف ده دلوقتي. أقرب حاجة:',
      noModel: 'مفيش نسخة متاحة من ده دلوقتي. أقرب حاجة عندنا:',
      unclear: 'مش متأكد إني فهمت. تحب أرشحلك موبايل، تابلت، ساعة، ولا حاجة تانية؟',
      askMore: 'تحب أضيّق الاختيارات أكتر؟ قوللي ميزانيتك أو أهم حاجة عندك.',
      waAll: 'كمّل على واتساب',
      waDevice: 'كلّمنا على واتساب',
      noInfo: 'المعلومة دي مش مؤكدة عندي، ومش هخمّن فيها. أحسن حاجة تسأل صاحب المحل على واتساب وهو بيرد بنفسه:',
      aboutShop: 'المحل: مول دايموند، الدور الأول علوي، الحصري، 6 أكتوبر. أي حاجة تانية (تقسيط، مواعيد، ضمان جهاز معين) اسأل عليها على واتساب.',
      handoff: 'تمام، خدت اللي محتاجه. اضغط تحت وافتح واتساب — الرسالة هتوصلك جاهزة وفيها اللي اخترناه.',
      disclaimer: 'الأسعار من ستوك المحل النهاردة، وبتتأكد قبل البيع.',
      changed: 'من الأول. قوللي محتاج إيه؟',
      restart: 'من الأول'
    },
    en: {
      open: "Hey, welcome to Delta Technology 👋 I'm the shop's assistant. Tell me what you need and I'll recommend from what we actually have in stock with real prices. If the honest answer is something we don't sell, I'll tell you that too.",
      catQ: 'What are you after?',
      cats: [['Phone', 'موبايل'], ['Tablet', 'تابلت'], ['Watch', 'ساعة'], ['PlayStation', 'بلايستيشن'], ['Headphones', 'سماعات']],
      budgetQ: "What's your budget?",
      budgetChips: [['Under 8k', 'تحت 8000'], ['8–15k', 'بين 8000 و15000'], ['15–25k', 'بين 15000 و25000'], ['25–40k', 'بين 25000 و40000'], ['40k+', 'فوق 40000'], ['No limit', 'مش محدد']],
      needQ: 'What matters most?',
      needChips: {
        phone: [['Battery', 'بطارية'], ['Camera', 'كاميرا'], ['Gaming', 'ألعاب'], ['Study/work', 'مذاكرة وشغل'], ['Everyday use', 'استخدام يومي']],
        tablet: [['Study', 'مذاكرة'], ['Video', 'فيديوهات'], ['Drawing', 'رسم'], ['Work', 'شغل']],
        watch: [['Notifications', 'إشعارات'], ['Sport & health', 'رياضة'], ['Long battery', 'بطارية']],
        console: [['Single player', 'ألعاب فردية'], ['With friends', 'لعب مع أصحاب'], ['For kids', 'أطفال']],
        audio: [['Noise cancelling', 'عزل ضجيج'], ['Better sound', 'صوت أحسن'], ['Calls', 'مكالمات']]
      },
      condQ: 'New or used? (most of what we carry is checked used stock; new is limited)',
      condChips: [['New with warranty', 'جديد'], ['Good used', 'مستعمل'], ["Doesn't matter", 'مش فارقة']],
      resultsIntro: 'Based on what you said, these are the closest matches from our actual stock:',
      resultsIntroModel: 'These are all the copies we have right now:',
      afterChips: [['Cheaper', 'أرخص من كده'], ['Something better', 'حاجة أحسن'], ['Start over', 'من الأول'], ['Message on WhatsApp', '__wa__']],
      why: 'Why this one',
      alt: 'another copy of the same model',
      overBudget: 'over your budget by',
      noMatch: "Nothing in our stock matches that today. Closest we have:",
      noModel: "We don't have that one available right now. Closest we have:",
      unclear: "I'm not sure I got that. Want phones, tablets, watches, or something else?",
      askMore: 'Want to narrow it down? Tell me your budget or what matters most.',
      waAll: 'Continue on WhatsApp',
      waDevice: 'Ask on WhatsApp',
      noInfo: "I don't have a confirmed answer to that, and I won't guess. Best is to ask the shop on WhatsApp - he replies himself:",
      aboutShop: 'The shop is in Diamond Mall, upper first floor, El-Hosary Square, 6th of October. For anything else (instalments, opening hours, a specific device warranty) ask on WhatsApp.',
      handoff: "Good. Tap below to open WhatsApp - the message is ready and includes what we picked.",
      disclaimer: "Prices are from today's shop stock and get confirmed before a sale.",
      changed: "Starting over. What do you need?",
      restart: 'Start over'
    }
  };

  function lang() { return state.lang; }
  var state = null;

  function fresh(l) {
    state = { lang: l || 'ar', step: 'cat', p: { cats: [], needs: [], budgetMax: null, budgetMin: null, brand: null, gen: null, tier: null, storage: null, condition: null, colour: null, dualSim: false, esim: false, warranty: false, wantsCheaper: false, wantsBetter: false, modelQuery: null, unclear: true }, last: [], items: [], askedCat: false };
    return state;
  }

  function txt(k) { return T[state.lang][k]; }

  function chips(list) {
    return { k: 'chips', options: (list || []).map(function (x) { return { label: x[0], send: x[1] }; }) };
  }

  function catOf(p) { return (p.cats && p.cats[0]) || 'phone'; }

  function waLink(message) {
    return 'https://wa.me/' + Core.CFG.whatsapp + '?text=' + encodeURIComponent(message);
  }

  function specLine(it, l) {
    var s = it.specs, parts = [];
    if (s.storage) parts.push(s.storage + (s.storage === 1024 ? 'TB' : 'GB'));
    if (s.battery) parts.push((l === 'ar' ? 'بطارية ' : 'battery ') + s.battery + '%');
    if (s.ram) parts.push(s.ram + ' RAM');
    if (s.colour) parts.push(l === 'en' ? s.colour.en : s.colour.ar);
    if (s.cycles) parts.push(s.cycles + (l === 'ar' ? ' دورة' : ' cycles'));
    if (!parts.length) parts.push(s.isNew ? (l === 'ar' ? 'جديد' : 'new') : (l === 'ar' ? 'مستعمل' : 'used'));
    return parts.join(' · ');
  }

  function flagsOf(it, l) {
    var s = it.specs, f = [];
    var ar = l === 'ar';
    if (s.screenChanged) f.push(ar ? 'الشاشة متغيرة — السعر أقل بسبب كده' : 'screen replaced - that is why the price is lower');
    if (s.backChanged) f.push(ar ? 'الظهر متغير' : 'back glass replaced');
    if (s.batteryChanged) f.push(ar ? 'البطارية متغيرة' : 'battery replaced');
    if (s.battery && s.battery < 75 && !s.batteryChanged) f.push(ar ? 'بطارية ' + s.battery + '% — هتحتاج تتغير قريب' : 'battery ' + s.battery + '% - will need replacing soon');
    if (s.faceId && /لا يعمل|not working/.test(Core.norm(s.text))) f.push(ar ? 'Face ID مش شغال' : 'Face ID not working');
    if (s.taxDue) f.push(ar ? 'عليه ضريبة (لسه مش معفي)' : 'tax still due');
    if (s.esim && !s.dualSim) f.push(ar ? 'e-SIM بس، مفيش شريحة عادية' : 'e-SIM only, no physical SIM');
    if (s.abm) f.push(ar ? 'جهاز إدارة شركات (ABM) — بيتأكد قبل الشراء' : 'ABM business-managed device - confirmed before sale');
    if (s.noBox) f.push(ar ? 'بدون علبة' : 'no box');
    return f.slice(0, 3);
  }

  function whyOf(it, prev, l) {
    var ar = l === 'ar', out = [];
    var kb = root.DeltaChatKB.kbFor(it.model);
    var p = state.p;
    if (p.needs.indexOf('battery') >= 0 && it.specs.battery) out.push(ar ? 'بطارية ' + it.specs.battery + '%' : 'battery ' + it.specs.battery + '%');
    if (p.needs.indexOf('camera') >= 0 && kb && kb[2] >= 4) out.push(ar ? 'كاميرا من الفئة الأولى' : 'top-class camera');
    else if (p.needs.indexOf('camera') >= 0 && kb && kb[2] === 3) out.push(ar ? 'كاميرا أحسن من المتوسط في الفئة' : 'better-than-average camera for the class');
    if (p.needs.indexOf('gaming') >= 0 && kb && kb[1] >= 4) out.push(ar ? 'أداء قوي للألعاب' : 'strong for gaming');
    if (it.specs.isNew) out.push(ar ? 'جديد' : 'new');
    if (it.specs.warranty) out.push(ar ? 'بضمان' : 'with warranty');
    if (prev && prev.price > it.price) out.push(ar ? 'أرخص من اللي بعده بـ ' + Core.fmtPrice(prev.price - it.price) + ' ج.م' : Core.fmtPrice(prev.price - it.price) + ' EGP cheaper than the next one');
    if (it.specs.taxExempt) out.push(ar ? 'معفي من الضريبة' : 'tax exempt');
    if (it.specs.dualSim) out.push(ar ? 'شريحتين' : 'dual SIM');
    if (!out.length && kb && kb[6]) out.push(ar ? kb[6] : (kb[7] || kb[6]));
    if (!out.length) out.push(ar ? 'أقرب حاجة لطلبك من المتاح' : 'closest match to what you asked for');
    return out.slice(0, 2);
  }

  function cards(ranked, l) {
    var p = state.p;
    return ranked.map(function (x, i) {
      var it = x.it;
      var prev = i > 0 ? ranked[i - 1].it : null;
      return {
        k: 'card', id: it.id, name: it.model.label || it.name, raw: it.name,
        price: it.price, line: specLine(it, l), why: whyOf(it, prev, l), flags: flagsOf(it, l),
        alt: x.alts && x.alts.length ? (x.alts[0].price < it.price ? x.alts[0] : null) : null,
        over: p.budgetMax && it.price > p.budgetMax ? it.price - p.budgetMax : 0,
        wa: waLink((l === 'ar' ? 'مرحباً DELTA TECHNOLOGY، جاي من الشات في الموقع. عايز أستفسر عن جهاز: ' : 'Hello DELTA TECHNOLOGY, coming from the website chat. I want to ask about: ') +
          it.model.label + (it.specs.text ? ' (' + it.specs.text + ')' : '') + (l === 'ar' ? ' بسعر ' : ' at ') + Core.fmtPrice(it.price) + (l === 'ar' ? ' ج.م' : ' EGP'))
      };
    });
  }

  function runRank() {
    var ranked = Brain.rank(state.items, state.p, 3);
    state.last = ranked;
    return ranked;
  }

  function resultsBlocks(l, introKey) {
    var ranked = runRank();
    var out = [];
    if (!ranked.length) {
      out.push({ k: 'msg', text: T[l].noMatch });
      return out;
    }
    var cheapest = ranked[0].it;
    var allOver = state.p.budgetMax && ranked.every(function (x) { return x.it.price > state.p.budgetMax; });
    if (allOver) {
      out.push({ k: 'msg', text: l === 'ar'
        ? 'مفيش حاجة مطابقة لميزانيتك. أرخص نسخة عندنا بـ ' + Core.fmtPrice(cheapest.price) + ' ج.م، أعلى بـ ' + Core.fmtPrice(cheapest.price - state.p.budgetMax) + ' ج.م:'
        : 'Nothing matches that budget. The cheapest we have is ' + Core.fmtPrice(cheapest.price) + ' EGP, ' + Core.fmtPrice(cheapest.price - state.p.budgetMax) + ' EGP over:' });
    } else {
      out.push({ k: 'msg', text: T[l][introKey || 'resultsIntro'] });
    }
    out.push({ k: 'cards', items: cards(ranked, l) });
    var notes = Brain.advice(state.p, ranked[0].it, null);
    if (notes.length) out.push({ k: 'msg', text: notes.join(' ') });
    var stale = state.stale;
    out.push({ k: 'msg', text: T[l].disclaimer + (stale ? (l === 'ar' ? ' (دي نسخة احتياطية — أكّد السعر على واتساب قبل ما تقرر)' : ' (backup copy - confirm the price on WhatsApp before deciding)') : ''), small: true });
    out.push(chips(T[l].afterChips.map(function (c) { return c[1] === '__wa__' ? [c[0], '__wa__'] : c; })));
    return out;
  }

  function nextQuestion() {
    var l = state.lang, p = state.p, out = [];
    if (!p.cats.length && !p.modelQuery && !p.budgetMax && !p.budgetMin && !p.needs.length) {
      state.step = 'cat'; state.asked = 'cat';
      out.push({ k: 'msg', text: T[l].catQ }); out.push(chips(T[l].cats));
      return out;
    }
    if (!p.cats.length) p.cats = [p.modelQuery ? 'phone' : 'phone'];
    if (p.modelQuery) { state.step = 'results'; return resultsBlocks(l, 'resultsIntroModel'); }
    if (p.budgetMax == null && p.budgetMin == null && !p.wantsCheaper && !p.anyBudget && state.asked !== 'budget') {
      state.step = 'budget'; state.asked = 'budget';
      out.push({ k: 'msg', text: T[l].budgetQ }); out.push(chips(T[l].budgetChips));
      return out;
    }
    if (!p.needs.length && state.asked !== 'need') {
      state.step = 'need'; state.asked = 'need';
      out.push({ k: 'msg', text: T[l].needQ });
      out.push(chips(T[l].needChips[catOf(p)] || T[l].needChips.phone));
      return out;
    }
    if (!p.condition && state.asked !== 'cond') {
      state.step = 'cond'; state.asked = 'cond';
      out.push({ k: 'msg', text: T[l].condQ }); out.push(chips(T[l].condChips));
      return out;
    }
    state.step = 'results';
    return resultsBlocks(l, p.modelQuery ? 'resultsIntroModel' : 'resultsIntro');
  }

  function handle(text) {
    var l = state.lang;
    var p2 = Brain.parse(text, state.p);
    var p = Brain.merge(state.p, p2);
    state.p = p;
    var t = Core.norm(text), out = [];

    if (/من الاول|من جديد|restart|start over|غير الاختيارات/.test(t)) {
      fresh(l);
      out.push({ k: 'msg', text: T[l].changed });
      out.push(chips(T[l].cats));
      return out;
    }
    if (/^__wa__$/.test(text)) return [{ k: 'wa', label: T[l].waAll, url: waLink(waSummary(l)) }];

    // shop questions the assistant has no grounded answer for
    if (/مواعيد|بتفتحوا امتي|بتقفلوا|ساعات العمل|hours|open|تقسيط|installment|توصيل|delivery|فين المحل|العنوان|address|location|بتبيعوا اكسسوار|صيانه|اصلح|repair/.test(t) && !p2.modelQuery) {
      out.push({ k: 'msg', text: T[l].noInfo });
      out.push({ k: 'wa', label: T[l].waAll, url: waLink(waSummary(l)) });
      out.push(chips(T[l].cats));
      return out;
    }

    if (p2.wantsCheaper) {
      if (p.budgetMax) p.budgetMax = Math.round(p.budgetMax * 0.75);
      else if (state.last.length) p.budgetMax = Math.round(state.last[state.last.length - 1].it.price * 0.9);
    }
    if (p2.wantsBetter && p.budgetMax) p.budgetMax = Math.round(p.budgetMax * 1.5);

    if (p2.unclear && state.step === 'results') {
      out.push({ k: 'msg', text: T[l].askMore });
      out.push(chips(T[l].afterChips.map(function (c) { return [c[0], c[1]]; })));
      return out;
    }
    if (p2.unclear && state.step !== 'cat') {
      out.push({ k: 'msg', text: T[l].unclear });
      out.push(chips(T[l].cats));
      return out;
    }
    return nextQuestion();
  }

  function waSummary(l) {
    var p = state.p, ar = l === 'ar';
    var names = state.last.slice(0, 3).map(function (x) { return x.it.model.label + ' ' + Core.fmtPrice(x.it.price); }).join(' / ');
    var bits = [];
    if (p.cats.length) bits.push((ar ? 'محتاج ' : 'looking for ') + p.cats.map(function (c) { return ar ? ({ phone: 'موبايل', tablet: 'تابلت', watch: 'ساعة', console: 'بلايستيشن', audio: 'سماعات' })[c] : c; }).join(', '));
    if (p.budgetMax) bits.push((ar ? 'ميزانية لحد ' : 'budget up to ') + Core.fmtPrice(p.budgetMax));
    if (p.needs.length) bits.push((ar ? 'الأهم: ' : 'priority: ') + p.needs.join(', '));
    if (names) bits.push((ar ? 'اللي اتكلمنا عنه: ' : 'we discussed: ') + names);
    return (ar ? 'مرحباً DELTA TECHNOLOGY، جاي من الشات في الموقع. ' : 'Hello DELTA TECHNOLOGY, coming from the website chat. ') + bits.join(' | ');
  }

  var API = { fresh: fresh, handle: handle, state: function () { return state; }, T: T, waSummary: waSummary, waLink: waLink, cards: cards };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DeltaChatFlow = API;
})(typeof window !== 'undefined' ? window : globalThis);
/* Part 5: the widget itself - styles, DOM, events, boot. */
(function (root) {
  'use strict';
  var Core = root.DeltaChatCore, Flow = root.DeltaChatFlow;
  var doc = root.document;
  if (!doc) return;

  var CSS = [
    '.dc-root{position:fixed;z-index:2147483000;inset-inline-end:16px;bottom:16px;font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,system-ui,sans-serif;direction:rtl}',
    '.dc-root[data-lang="en"]{direction:ltr}',
    '.dc-launch{display:flex;align-items:center;gap:10px;border:0;cursor:pointer;padding:12px 18px;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#f97316);color:#0b1120;font-weight:700;font-size:15px;box-shadow:0 10px 30px rgba(245,158,11,.35),0 2px 6px rgba(0,0,0,.4);transition:transform .18s ease,box-shadow .18s ease}',
    '.dc-launch:hover{transform:translateY(-2px);box-shadow:0 14px 36px rgba(245,158,11,.45)}',
    '.dc-launch svg{width:22px;height:22px;flex:none}',
    '.dc-launch .dc-dot{position:absolute;top:-3px;inset-inline-start:-3px;width:11px;height:11px;border-radius:50%;background:#22c55e;border:2px solid #0b1120}',
    '.dc-panel{position:fixed;inset-inline-end:16px;bottom:84px;width:min(390px,calc(100vw - 24px));height:min(78vh,640px);display:none;flex-direction:column;background:#0b1120;border:1px solid #1e293b;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.55);color:#e2e8f0}',
    '.dc-panel[data-open="1"]{display:flex}',
    '.dc-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:linear-gradient(135deg,rgba(245,158,11,.14),rgba(249,115,22,.06));border-bottom:1px solid #1e293b}',
    '.dc-head .dc-avatar{width:34px;height:34px;border-radius:12px;background:linear-gradient(135deg,#f59e0b,#f97316);display:grid;place-items:center;color:#0b1120;font-weight:800;font-size:15px;flex:none}',
    '.dc-title{font-weight:700;font-size:14px;line-height:1.2;color:#f8fafc}',
    '.dc-sub{font-size:11px;color:#94a3b8;line-height:1.3}',
    '.dc-head .dc-sp{flex:1}',
    '.dc-icon{background:transparent;border:1px solid #1e293b;color:#cbd5e1;border-radius:10px;width:30px;height:30px;display:grid;place-items:center;cursor:pointer;font-size:12px;font-weight:700}',
    '.dc-icon:hover{background:#111c33;color:#fff}',
    '.dc-body{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}',
    '.dc-msg{max-width:88%;padding:10px 12px;border-radius:14px;font-size:13.5px;line-height:1.75;white-space:pre-wrap;word-break:break-word}',
    '.dc-bot{background:#111c33;border:1px solid #1e293b;border-start-start-radius:4px;align-self:flex-start;color:#e2e8f0}',
    '.dc-user{background:#f59e0b;color:#0b1120;font-weight:600;border-start-end-radius:4px;align-self:flex-end}',
    '.dc-small{font-size:11.5px;color:#94a3b8;background:transparent;border:0;padding:0 4px;max-width:100%;align-self:flex-start}',
    '.dc-chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;max-width:100%}',
    '.dc-chip{border:1px solid #334155;background:#0f172a;color:#e2e8f0;border-radius:999px;padding:6px 11px;font-size:12.5px;cursor:pointer;transition:all .15s ease;font-family:inherit}',
    '.dc-chip:hover{border-color:#f59e0b;color:#fbbf24;background:#1a2437}',
    '.dc-card{border:1px solid #24324a;background:#0f172a;border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:7px;align-self:stretch}',
    '.dc-card-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
    '.dc-name{font-weight:700;font-size:14px;color:#f8fafc}',
    '.dc-price{font-weight:800;font-size:14px;color:#fbbf24;white-space:nowrap}',
    '.dc-price small{font-size:10.5px;font-weight:600;color:#94a3b8}',
    '.dc-line{font-size:11.5px;color:#94a3b8}',
    '.dc-why{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#cbd5e1}',
    '.dc-why span::before{content:"✓ ";color:#34d399;font-weight:700}',
    '.dc-flags{display:flex;flex-wrap:wrap;gap:4px}',
    '.dc-flag{font-size:10.5px;color:#fda4af;background:rgba(244,63,94,.1);border:1px solid rgba(244,63,94,.25);border-radius:6px;padding:2px 6px}',
    '.dc-wa{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#25d366;color:#04220f;font-weight:700;font-size:12.5px;border-radius:9px;padding:8px 10px;text-decoration:none}',
    '.dc-wa:hover{filter:brightness(1.08)}',
    '.dc-wa svg{width:15px;height:15px}',
    '.dc-over{font-size:11px;color:#fbbf24}',
    '.dc-foot{border-top:1px solid #1e293b;padding:9px;padding-bottom:calc(9px + env(safe-area-inset-bottom));display:flex;gap:7px;background:#0b1120}',
    '.dc-input{flex:1;background:#111c33;border:1px solid #1e293b;color:#e2e8f0;border-radius:11px;padding:9px 11px;font-size:13px;font-family:inherit;outline:none;min-width:0}',
    '.dc-input:focus{border-color:#f59e0b}',
    '.dc-send{width:38px;height:38px;border:0;border-radius:11px;background:linear-gradient(135deg,#f59e0b,#f97316);color:#0b1120;cursor:pointer;display:grid;place-items:center;flex:none}',
    '.dc-send svg{width:17px;height:17px}',
    '.dc-typing{display:flex;gap:4px;padding:11px 13px;align-self:flex-start;background:#111c33;border:1px solid #1e293b;border-radius:14px}',
    '.dc-typing i{width:6px;height:6px;border-radius:50%;background:#64748b;animation:dcb 1s infinite}',
    '.dc-typing i:nth-child(2){animation-delay:.15s}.dc-typing i:nth-child(3){animation-delay:.3s}',
    '@keyframes dcb{0%,60%,100%{opacity:.35;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}',
    '@media (prefers-reduced-motion:reduce){.dc-typing i{animation:none}.dc-launch{transition:none}}',
    '@media (max-width:480px){.dc-panel{inset-inline:8px;width:auto;bottom:78px;height:min(82vh,700px);max-height:calc(100dvh - 96px);border-radius:18px}.dc-root{inset-inline-end:12px;bottom:12px}.dc-launch{padding:11px 15px;font-size:14px}}'
  ].join('\n');

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
  var ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.5-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5 0-.2 0-.3-.1-.5 0-.2-.6-1.6-.9-2.2-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.8 3.3.7.5-.1 1.6-.6 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.2-.2-.4-.3zM12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2z"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>';

  var el = {}, items = [], loading = null, opened = false;

  function mount() {
    var style = doc.createElement('style'); style.id = 'dc-style'; style.textContent = CSS;
    doc.head.appendChild(style);
    var rootEl = doc.createElement('div');
    rootEl.className = 'dc-root'; rootEl.id = 'delta-chat';
    var pageAr = (doc.documentElement.lang || 'ar').toLowerCase().indexOf('ar') === 0;
    var saved = null; try { saved = localStorage.getItem('deltaChatLang'); } catch (e) {}
    rootEl.setAttribute('data-lang', saved || (pageAr ? 'ar' : 'en'));
    rootEl.innerHTML = [
      '<div class="dc-panel" id="dc-panel" role="dialog" aria-label="Delta Technology assistant" aria-modal="false">',
      '<div class="dc-head"><div class="dc-avatar">D</div><div><div class="dc-title" id="dc-title"></div><div class="dc-sub" id="dc-sub"></div></div><div class="dc-sp"></div>',
      '<button class="dc-icon" id="dc-lang" type="button" aria-label="Language">EN</button>',
      '<button class="dc-icon" id="dc-close" type="button" aria-label="Close">✕</button></div>',
      '<div class="dc-body" id="dc-body" aria-live="polite"></div>',
      '<div class="dc-foot"><input class="dc-input" id="dc-input" type="text" autocomplete="off" />',
      '<button class="dc-send" id="dc-send" type="button" aria-label="Send">' + ICON_SEND + '</button></div>',
      '</div>',
      '<button class="dc-launch" id="dc-launch" type="button" style="position:relative">' + ICON_CHAT + '<span id="dc-launch-txt"></span><span class="dc-dot"></span></button>'
    ].join('');
    doc.body.appendChild(rootEl);
    el.root = rootEl; el.panel = doc.getElementById('dc-panel'); el.body = doc.getElementById('dc-body');
    el.input = doc.getElementById('dc-input'); el.launch = doc.getElementById('dc-launch');
    el.launchTxt = doc.getElementById('dc-launch-txt'); el.title = doc.getElementById('dc-title'); el.sub = doc.getElementById('dc-sub');
    el.lang = doc.getElementById('dc-lang');
    el.launch.addEventListener('click', open);
    doc.getElementById('dc-close').addEventListener('click', close);
    doc.getElementById('dc-send').addEventListener('click', submit);
    el.lang.addEventListener('click', function () {
      var next = curLang() === 'ar' ? 'en' : 'ar';
      try { localStorage.setItem('deltaChatLang', next); } catch (e) {}
      restart(next);
    });
    el.input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && opened) close(); });
    el.input.addEventListener('focus', function () { setTimeout(fitViewport, 300); });
    if (root.visualViewport) {
      root.visualViewport.addEventListener('resize', fitViewport);
      root.visualViewport.addEventListener('scroll', fitViewport);
    }
    root.addEventListener('orientationchange', function () { setTimeout(fitViewport, 300); });
    paintChrome();
  }

  function fitViewport() {
    var vv = root.visualViewport;
    if (!vv || !el.panel) return;
    var shrink = Math.max(0, root.innerHeight - vv.height - vv.offsetTop);
    if (opened && shrink > 60) {
      el.panel.style.bottom = (shrink + 10) + 'px';
      el.panel.style.height = Math.max(230, vv.height - 100) + 'px';
    } else {
      el.panel.style.bottom = '';
      el.panel.style.height = '';
    }
    scrollDown();
  }

  function curLang() { return el.root.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
  function L() { return Flow.T[curLang()]; }

  function paintChrome() {
    var l = curLang();
    el.root.setAttribute('data-lang', l);
    el.launchTxt.textContent = l === 'ar' ? 'اسألني عن أي جهاز' : 'Ask about a device';
    el.title.textContent = l === 'ar' ? 'مساعد دلتا تكنولوجي' : 'Delta Technology assistant';
    el.sub.textContent = l === 'ar' ? 'بيرد من الستوك الحقيقي' : 'Answers from real stock';
    el.lang.textContent = l === 'ar' ? 'EN' : 'ع';
    el.input.placeholder = l === 'ar' ? 'اكتب اللي محتاجه…' : 'Type what you need…';
  }

  function scrollDown() { el.body.scrollTop = el.body.scrollHeight; }

  function bubble(html, cls) {
    var d = doc.createElement('div'); d.className = 'dc-msg ' + cls; d.innerHTML = html;
    el.body.appendChild(d); scrollDown(); return d;
  }

  function render(blocks) {
    blocks.forEach(function (b) {
      if (b.k === 'msg') {
        if (b.small) { var s = doc.createElement('div'); s.className = 'dc-msg dc-small'; s.textContent = b.text; el.body.appendChild(s); }
        else bubble(Core.esc(b.text), 'dc-bot');
      } else if (b.k === 'chips') {
        var wrap = doc.createElement('div'); wrap.className = 'dc-chips';
        b.options.forEach(function (o) {
          var c = doc.createElement('button'); c.type = 'button'; c.className = 'dc-chip'; c.textContent = o.label;
          c.addEventListener('click', function () { wrap.remove(); send(o.send, o.label); });
          wrap.appendChild(c);
        });
        el.body.appendChild(wrap);
      } else if (b.k === 'cards') {
        b.items.forEach(function (it) { el.body.appendChild(cardEl(it)); });
      } else if (b.k === 'wa') {
        var a = doc.createElement('a'); a.className = 'dc-wa'; a.href = b.url; a.target = '_blank'; a.rel = 'noopener';
        a.innerHTML = ICON_WA + '<span>' + Core.esc(b.label) + '</span>';
        el.body.appendChild(a);
      }
    });
    scrollDown();
  }

  function cardEl(it) {
    var l = curLang(), d = doc.createElement('div'); d.className = 'dc-card';
    var h = ['<div class="dc-card-top"><div class="dc-name">' + Core.esc(it.name) + '</div>',
      '<div class="dc-price">' + Core.fmtPrice(it.price) + ' <small>' + (l === 'ar' ? 'ج.م' : 'EGP') + '</small></div></div>',
      '<div class="dc-line">' + Core.esc(it.line) + '</div>'];
    if (it.over) h.push('<div class="dc-over">' + (l === 'ar' ? 'أعلى من ميزانيتك بـ ' : 'over budget by ') + Core.fmtPrice(it.over) + (l === 'ar' ? ' ج.م' : ' EGP') + '</div>');
    if (it.why && it.why.length) h.push('<div class="dc-why">' + it.why.map(function (w) { return '<span>' + Core.esc(w) + '</span>'; }).join('') + '</div>');
    if (it.flags && it.flags.length) h.push('<div class="dc-flags">' + it.flags.map(function (f) { return '<span class="dc-flag">' + Core.esc(f) + '</span>'; }).join('') + '</div>');
    if (it.alt) h.push('<div class="dc-line">' + (l === 'ar' ? 'فيه نسخة تانية بـ ' : 'another copy at ') + Core.fmtPrice(it.alt.price) + (l === 'ar' ? ' ج.م' : ' EGP') + '</div>');
    h.push('<a class="dc-wa" href="' + it.wa + '" target="_blank" rel="noopener">' + ICON_WA + '<span>' + (l === 'ar' ? 'كلّمنا على واتساب' : 'Ask on WhatsApp') + '</span></a>');
    d.innerHTML = h.join('');
    return d;
  }

  function typing(on) {
    var t = doc.getElementById('dc-typing');
    if (on && !t) {
      t = doc.createElement('div'); t.className = 'dc-typing'; t.id = 'dc-typing'; t.innerHTML = '<i></i><i></i><i></i>';
      el.body.appendChild(t); scrollDown();
    } else if (!on && t) t.remove();
  }

  function submit() {
    var v = el.input.value.trim(); if (!v) return; el.input.value = '';
    send(v, v);
  }

  function send(text, shown) {
    bubble(Core.esc(shown), 'dc-user');
    typing(true);
    var delay = 320 + Math.min(700, text.length * 12);
    setTimeout(function () {
      typing(false);
      try { render(Flow.handle(text)); } catch (err) {
        render([{ k: 'msg', text: curLang() === 'ar' ? 'حصلت مشكلة صغيرة عندي. جرّب تاني أو كلّمنا على واتساب.' : 'Something went wrong on my side. Try again or message us on WhatsApp.' }]);
      }
    }, delay);
  }

  function ensureCatalog() {
    if (items.length) return Promise.resolve(items);
    if (loading) return loading;
    loading = Core.loadCatalog().then(function (raw) {
      items = Core.prepare(raw, curLang());
      var st = Flow.fresh(curLang());
      st.items = items;
      st.stale = /fallback/i.test(String(raw && raw.__src || ''));
      return items;
    }).catch(function () { return []; });
    return loading;
  }

  function restart(l) {
    el.root.setAttribute('data-lang', l);
    paintChrome();
    el.body.innerHTML = '';
    var st = Flow.fresh(l);
    st.items = items;
    render([{ k: 'msg', text: L().open }, { k: 'chips', options: L().cats.map(function (c) { return { label: c[0], send: c[1] }; }) }]);
  }

  function open() {
    opened = true;
    el.panel.setAttribute('data-open', '1');
    el.launch.style.display = 'none';
    if (!el.body.childElementCount) {
      var st = Flow.fresh(curLang()); st.items = items;
      render([{ k: 'msg', text: L().open }]);
      typing(true);
      ensureCatalog().then(function () {
        typing(false);
        render([{ k: 'msg', text: L().catQ }, { k: 'chips', options: L().cats.map(function (c) { return { label: c[0], send: c[1] }; }) }]);
        if (!items.length) render([{ k: 'msg', text: curLang() === 'ar' ? 'مش قادر أجيب الستوك دلوقتي. جرّب تاني بعد شوية أو كلّمنا على واتساب.' : "I can't load the stock right now. Try again shortly or message us on WhatsApp." }]);
      });
    }
    setTimeout(function () { try { el.input.focus({ preventScroll: true }); } catch (e) {} }, 250);
  }
  function close() { opened = false; el.panel.removeAttribute('data-open'); el.launch.style.display = ''; }

  function boot() {
    if (doc.getElementById('delta-chat')) return;
    mount();
    // warm the catalogue once the page is idle so the first reply is instant
    var warm = function () { ensureCatalog(); };
    if ('requestIdleCallback' in root) root.requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
