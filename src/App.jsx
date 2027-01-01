import LOGO from './logo.js';
import { SantaHat } from './Christmas.jsx';
import TAX_TABLE from './taxTable.json';
import Hero, { Services } from './Hero.jsx';
import { parseSpecs, TONE_CLASS } from './specs.js';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  onSnapshot,
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  setDoc,
} from 'firebase/firestore';

// ==========================================
// 1. إعدادات Firebase الحقيقية لمشروعك
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE",
  authDomain: "delta-technoloogy.firebaseapp.com",
  projectId: "delta-technoloogy",
  storageBucket: "delta-technoloogy.firebasestorage.app",
  messagingSenderId: "884629212277",
  appId: "1:884629212277:web:ab56e6c828804666947c3c",
  measurementId: "G-YBZGK84RPS"
};

const appId = "delta-tech-app";
const PUBLIC_CATALOG_FIELDS = ["deviceName", "deviceType", "specs", "expectedSellPrice", "status", "orderIndex"];
// حقول العرض العامة فقط، بدون أسعار شراء أو سيريال أو ملاحظات أو أسماء موردين
const toPublicCatalogDoc = (d, createdAt) => {
  const o = {};
  PUBLIC_CATALOG_FIELDS.forEach((k) => {
    o[k] = d[k] === undefined ? null : d[k];
  });
  o.createdAt = createdAt || d.createdAt || serverTimestamp();
  return o;
};
const ADMIN_EMAIL = "admin@delta.com";
const DEFAULT_CAPITAL = 175000;

const SHOP_INFO = {
  name: "DELTA TECHNOLOGY",
  address: "مول دايموند، الدور الأول علوي، الحصري، 6 أكتوبر",
  phones: ["01111860871", "01121410749"],
  whatsapp: "201111860871",
  hours: "يوميًا 12 ظهرًا – 12 منتصف الليل · الجمعة 2 ظهرًا – 12 منتصف الليل",
};

// ألوان الأجهزة: تظهر للزائر كدائرة ملوّنة بدل كلمة اللون في اسم الجهاز
const DEVICE_COLORS = [
  // درجات محددة باسمين (لازم تفضل فوق الألوان العامة عشان المطابقة بالترتيب)
  { hex: "#BFA48D", label: "تيتانيوم صحراوي", keys: ["desert titanium", "تيتانيوم صحراوي", "صحراوي"] },
  { hex: "#BDB6AA", label: "تيتانيوم طبيعي", keys: ["natural titanium", "تيتانيوم طبيعي"] },
  { hex: "#3F4A5C", label: "أزرق تيتانيوم", keys: ["blue titanium", "أزرق تيتانيوم"] },
  { hex: "#2E3A57", label: "أزرق غامق", keys: ["deep blue", "blueblack", "أزرق غامق"] },
  { hex: "#9DB1C6", label: "فضي مزرق", keys: ["titanium silverblue", "silverblue", "فضي مزرق"] },
  { hex: "#9269D6", label: "بنفسجي مزرق", keys: ["ultramarine", "بنفسجي مزرق"] },
  { hex: "#F07F9F", label: "مرجاني", keys: ["coral red", "coral", "مرجاني"] },
  { hex: "#BBD6EA", label: "أزرق جليدي", keys: ["glacier blue", "glacier", "أزرق جليدي", "جليدي"] },
  { hex: "#111827", label: "أسود", keys: ["أسود", "اسود", "black", "midnight", "jet black"] },
  { hex: "#374151", label: "جرافيت", keys: ["جرافيت", "graphite"] },
  { hex: "#f8fafc", label: "أبيض", keys: ["أبيض", "ابيض", "white", "starlight"] },
  { hex: "#38bdf8", label: "سماوي", keys: ["سماوي", "sierra", "pacific", "sky blue", "light blue"] },
  { hex: "#2563eb", label: "أزرق", keys: ["أزرق", "ازرق", "blue", "alpine"] },
  { hex: "#16a34a", label: "أخضر", keys: ["أخضر", "اخضر", "green"] },
  { hex: "#5A1A2B", label: "عنابي", keys: ["burgundy", "عنابي", "عنابى", "برجاندي", "برجندي", "بورجندي", "بوردو", "bordeaux", "wine", "maroon", "نبيتي"] },
  { hex: "#dc2626", label: "أحمر", keys: ["أحمر", "احمر", "red"] },
  { hex: "#7c3aed", label: "بنفسجي", keys: ["بنفسجي", "أرجواني", "ارجواني", "purple"] },
  { hex: "#ec4899", label: "وردي", keys: ["وردي", "روز", "pink", "rose"] },
  { hex: "#d4af37", label: "ذهبي", keys: ["ذهبي", "gold"] },
  { hex: "#c0c0c0", label: "فضي", keys: ["فضي", "silver"] },
  { hex: "#9aa0a6", label: "تيتانيوم", keys: ["تيتانيوم", "titanium"] },
  { hex: "#6b7280", label: "رمادي", keys: ["رمادي", "gray", "grey"] },
  { hex: "#ea580c", label: "برتقالي", keys: ["برتقالي", "orange"] },
  { hex: "#eab308", label: "أصفر", keys: ["أصفر", "اصفر", "yellow"] },
  { hex: "#92400e", label: "بني", keys: ["بني", "brown"] },
  { hex: "#d6c9a8", label: "بيج", keys: ["بيج"] },
  { hex: "#1e3a8a", label: "كحلي", keys: ["كحلي", "نيلي", "navy"] },
];
const colorKeyRegex = (k) => new RegExp(`(^|[^\\p{L}])${k.toLowerCase()}(?![\\p{L}])`, "u");
const getDeviceColor = (item) => {
  const hay = `${item.deviceName || ""} ${item.specs || ""}`.toLowerCase();
  for (const c of DEVICE_COLORS) {
    if (c.keys.some((k) => colorKeyRegex(k).test(hay))) return c;
  }
  return null;
};
const stripDeviceColor = (text) => {
  if (!text) return text;
  let out = text;
  DEVICE_COLORS.forEach((c) =>
    c.keys.forEach((k) => {
      out = out.replace(new RegExp(`(^|[^\\p{L}])${k}(?![\\p{L}])`, "giu"), "$1");
    })
  );
  return out.replace(/[\s\u060C،\-–—]+$/, "").replace(/^[\s\u060C،\-–—]+/, "").replace(/\s{2,}/g, " ").trim();
};

// ترتيب الآيفون بالموديل: الأحدث أولاً (18 Pro Max ثم 18 Pro ثم 18 ثم 17 Pro Max ...)
const iphoneSortKey = (name) => {
  if (!name) return null;
  const s = String(name).toLowerCase();
  const looksIphone = /iphone|^\s*ip\s?\d|^\s*ip\s?x|^\s*\d{2}\s*(pro|plus|mini)|^\s*x[srm]/.test(s);
  if (!looksIphone) return null;
  if (/air/.test(s)) return 169; // iPhone Air: تحت عيلة 17 مباشرة
  let gen = 0;
  let m = s.match(/(?:iphone|ip)\s?(\d{1,2})/) || s.match(/^\s*(\d{2})\b/);
  if (m) gen = parseInt(m[1], 10);
  else if (/x\s?s?\s?max|xmax/.test(s)) gen = 10.3;
  else if (/xs/.test(s)) gen = 10.2;
  else if (/xr/.test(s)) gen = 10.1;
  else if (/iphone\s?x\b|ip\s?x\b|(^|\s)x\b/.test(s)) gen = 10;
  else return null;
  let tier = 0;
  if (/pro\s*max|promax/.test(s)) tier = 3;
  else if (/pro/.test(s)) tier = 2;
  else if (/plus|\+/.test(s) || /\bp\b/.test(s)) tier = 1;
  else if (/mini/.test(s)) tier = -1;
  return gen * 10 + tier;
};

const isIphoneName = (name) => iphoneSortKey(name) !== null;

// ماركات الأندرويد المعروفة — للفلترة في صفحة العملاء
const ANDROID_BRANDS = [
  { id: "samsung", label: "سامسونج", re: /samsung|galaxy|^\s*(a|s|m|f|j)\s?\d|fold|flip/i },
  { id: "xiaomi", label: "شاومي", re: /xiaomi|redmi|poco/i },
  { id: "oppo", label: "أوبو", re: /oppo/i },
  { id: "realme", label: "ريلمي", re: /realme/i },
  { id: "honor", label: "هونر", re: /honor/i },
  { id: "huawei", label: "هواوي", re: /huawei/i },
  { id: "nothing", label: "ناثينج", re: /nothing/i },
  { id: "vivo", label: "فيفو", re: /vivo/i },
  { id: "nokia", label: "نوكيا", re: /nokia/i },
  { id: "infinix", label: "انفينكس", re: /infinix/i },
  { id: "tecno", label: "تيكنو", re: /tecno/i },
];
const detectAndroidBrand = (name) => {
  if (!name) return null;
  const s = String(name);
  for (const b of ANDROID_BRANDS) if (b.re.test(s)) return b.id;
  return null;
};


// بحث العملاء: عربي وإنجليزي وأرقام عربية، مع مرادفات الماركات والأنواع
const normalizeSearchText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[،؛؟]/g, " ")
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SEARCH_SYNONYMS = {
  "ايفون": ["iphone", "ip"],
  "اي": ["iphone", "ip"],
  "فون": ["iphone", "ip"],
  "ابل": ["apple", "iphone", "ip", "airpods", "watch"],
  "سامسونج": ["samsung", "galaxy"],
  "جالاكسي": ["galaxy", "samsung"],
  "شاومي": ["xiaomi", "redmi", "poco"],
  "ريدمي": ["redmi", "xiaomi"],
  "بوكو": ["poco", "xiaomi"],
  "اوبو": ["oppo"],
  "ريلمي": ["realme"],
  "هونر": ["honor"],
  "هواوي": ["huawei"],
  "انفينكس": ["infinix"],
  "تكنو": ["tecno"],
  "بلايستيشن": ["playstation", "ps"],
  "بلاي": ["playstation", "ps"],
  "ستيشن": ["playstation", "ps"],
  "ساعه": ["watch"],
  "سماعات": ["airpods", "buds", "headphone"],
  "سماعه": ["airpods", "buds", "headphone"],
  "تابلت": ["tab", "ipad", "tablet"],
  "ايباد": ["ipad", "tab"],
  "برو": ["pro"],
  "ماكس": ["max"],
  "بلس": ["plus"],
  "ميني": ["mini"],
  "اير": ["air"],
  "جديد": ["جديد", "متبرشم", "new", "sealed"],
  "مستعمل": ["مستعمل", "used"],
  "معفي": ["معفي", "معفى", "exempt"],
  "ضريبه": ["ضريبه", "ضريبة", "tax"],
  "بطاريه": ["بطاريه", "battery"],
};

const searchTokens = (query) => {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  // «آيفون» كلمة واحدة بعد التطبيع، و«اي فون» كلمتين؛ نوحّدهما قبل التقسيم
  const merged = normalized.replace(/(^| )اي فون(?= |$)/g, "$1ايفون");
  return merged.split(" ").filter(Boolean);
};

const matchesSearchQuery = (haystack, query) => {
  const tokens = searchTokens(query);
  if (!tokens.length) return true;
  const hay = ` ${normalizeSearchText(haystack)} `;
  const words = hay.trim().split(" ").filter(Boolean);
  return tokens.every((token) => {
    if (/^\d+$/.test(token)) {
      return words.some((w) => w === token || w === `${token}gb` || w === `${token}g` || w === `ip${token}` || w === `iphone${token}`);
    }
    const alternatives = [token, ...(SEARCH_SYNONYMS[token] || [])].map(normalizeSearchText);
    return alternatives.some((alt) => alt && hay.includes(alt));
  });
};

const deviceSearchText = (item) => {
  const name = item.deviceName || "";
  const extras = [];
  if (isIphoneName(name)) extras.push("iphone ip ايفون ابل apple");
  const brand = detectAndroidBrand(name);
  if (brand) {
    const found = ANDROID_BRANDS.find((b) => b.id === brand);
    if (found) extras.push(brand, found.label);
    if (brand === "samsung") extras.push("galaxy جالاكسي");
    if (brand === "xiaomi") extras.push("redmi poco ريدمي بوكو");
  }
  if (isHeadphonesName(name)) extras.push("سماعات سماعه airpods buds");
  const color = getDeviceColor(item);
  if (color) extras.push(color.label);
  return [name, item.specs, item.deviceType, ...extras].filter(Boolean).join(" ");
};

const deviceCondition = (item) => {
  const text = normalizeSearchText(`${item.deviceName || ""} ${item.specs || ""}`);
  return /(^| )(جديد|متبرشم|new|sealed)( |$)/.test(text) ? "new" : "used";
};

const PRICE_RANGES = [
  { id: "all", label: "كل الميزانيات", min: 0, max: Infinity },
  { id: "u10", label: "لحد 10 آلاف", min: 0, max: 10000 },
  { id: "10-20", label: "10 – 20 ألف", min: 10000, max: 20000 },
  { id: "20-40", label: "20 – 40 ألف", min: 20000, max: 40000 },
  { id: "40+", label: "أكتر من 40 ألف", min: 40000, max: Infinity },
];
const matchesPriceRange = (price, rangeId) => {
  const range = PRICE_RANGES.find((r) => r.id === rangeId) || PRICE_RANGES[0];
  const value = Number(price) || 0;
  if (range.id === "all") return true;
  return value > 0 && value >= range.min && value <= range.max;
};

const OTHER_ACCOUNTS = ["بيكا", "الهواري", "تك لاين"];
const OTHER_ACCOUNT_LABELS = {
  "بيكا": { due: "مستحق لبيكا", cost: "بتكلفة بيكا" },
  "الهواري": { due: "مستحق للهواري", cost: "بتكلفة الهواري" },
  "تك لاين": { due: "مستحق لتك لاين", cost: "بتكلفة تك لاين" },
};
const isOtherAccount = (d) => d && OTHER_ACCOUNTS.includes(d.clientOrSupplier);
const DEVICE_TYPES = ["موبايل", "تابلت", "ساعة", "سماعات", "بلايستيشن", "لابتوب", "أخرى"];

// سماعات: نوع مستقل في الإدارة، والأجهزة القديمة المتسجلة "أخرى" بتتلم عليه بالاسم
const isHeadphonesName = (name) => /airpods|earpods|buds|headphone|beats|سماع/i.test(String(name || ""));

const INVOICE_TERMS = [
  "يسري الضمان لمدة 14 يوماً من تاريخ الفاتورة على عيوب الصناعة فقط.",
  "المحل غير مسؤول عن أي ضرائب أو رسوم حكومية أو ضريبية متعلقة بالجهاز بعد البيع.",
  "الضمان لا يشمل سوء الاستخدام أو الكسر أو الخدش أو تعرض الجهاز للسوائل أو العبث به خارج المحل.",
  "يجب الاحتفاظ بالفاتورة وحالة الجهاز كما تم استلامه وقت الفحص عند أي مراجعة خلال فترة الضمان.",
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// قراءة الكتالوج العام عبر REST مباشرة (بدون قناة Firestore المتدفقة)
// الخطة المجانية تحد الاتصالات المتزامنة بـ 100 — REST لا يحجز اتصالاً
const fromFirestoreFields = (fields) => {
  const out = {};
  Object.keys(fields || {}).forEach((k) => {
    const v = fields[k];
    if (v.stringValue !== undefined) out[k] = v.stringValue;
    else if (v.integerValue !== undefined) out[k] = Number(v.integerValue);
    else if (v.doubleValue !== undefined) out[k] = v.doubleValue;
    else if (v.booleanValue !== undefined) out[k] = v.booleanValue;
    else if (v.nullValue !== undefined) out[k] = null;
    else if (v.timestampValue !== undefined)
      out[k] = { seconds: Math.floor(Date.parse(v.timestampValue) / 1000) };
    else out[k] = null;
  });
  return out;
};

// مستند واحد يحمل الكتالوج كاملاً: قراءة واحدة للزائر بدل ~90 قراءة
// (حصة الخطة المجانية 50 ألف قراءة يومياً كانت تُستنفد ظهراً في أيام الضغط)
// يعيش داخل public_catalog بحقول ضمن القائمة البيضاء السبع — لا يحتاج أي تغيير في القواعد
const SNAPSHOT_DOC_ID = "catalog_snapshot";
const fetchCatalogSnapshotREST = async () => {
  // الزائر لا يقرأ Firestore مباشرة أبداً: أولاً وسيط Vercel المخزّن، ثم ملف ثابت مرفق مع الموقع كاحتياط أخير
  const toItems = (arr) =>
    arr.map((it) => ({
      ...it,
      createdAt: { seconds: it.createdAtSeconds || 0 },
    }));
  try {
    const res = await fetch("/api/public-catalog");
    if (res.ok) {
      const data = await res.json();
      const fields = fromFirestoreFields(data.fields);
      return toItems(JSON.parse(fields.specs || "[]"));
    }
  } catch (_) {}
  const res2 = await fetch(new URL("catalog-fallback.json", document.baseURI).href);
  if (!res2.ok) throw new Error("static catalog " + res2.status);
  const data2 = await res2.json();
  const list = toItems(Array.isArray(data2.items) ? data2.items : []);
  list.fallbackDate = String(data2.updated || "").slice(0, 10) || "قديم";
  return list;
};

// أيقونات SVG مدمجة
const IconPhone = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <rect x="6" y="2" width="12" height="20" rx="2" ry="2" />
    <line x1="12" y1="18" x2="12.01" y2="18" />
  </svg>
);

const IconPlus = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const IconDatabase = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
  </svg>
);

const IconUpload = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const IconDownload = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const IconSearch = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const IconEdit = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const IconTrash = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const IconShield = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const IconLock = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const IconLogout = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

const IconClose = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconTag = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
);

const IconPrint = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const IconLink = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);

const IconWhatsApp = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.02a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.11.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.26.86 5.82 2.41a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.21-8.24 8.21zm4.53-6.14c-.25-.13-1.47-.72-1.7-.8-.23-.08-.4-.13-.56.13-.17.25-.65.8-.8.97-.15.17-.29.19-.54.06-.25-.13-.94-.35-1.79-1.11-.66-.59-1.11-1.32-1.24-1.57-.13-.25-.01-.38.11-.51.11-.11.25-.29.38-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42h-.48c-.17 0-.44.06-.67.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.55c.13.17 1.73 2.65 4.2 3.71.58.25 1.04.4 1.4.51.59.19 1.13.16 1.55.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.3z" />
  </svg>
);

const IconWarning = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.6 1.4 21h21.2L12 2.6zm0 4.5 7.1 12.4H4.9L12 7.1zm-.95 3.4v4.6h1.9v-4.6h-1.9zm0 5.8v1.9h1.9v-1.9h-1.9z" />
  </svg>
);

// كارت الجهاز: سطرين بدل خمسة، والمواصفات شارات منفصلة
const MAX_BADGES = 5;

// الوكيل الرسمي لكل ماركة في مصر: بضاعة الوكيل مسجلة وضريبتها صفر.
// (مصادر كل ماركة في تقرير الشغل.) اللي مالوش وكيل بيفضل عليه ضريبة استيراد تقريبية.
const BRAND_AGENTS = {
  apple: { name: "Tradeline / Switch Plus" },
  samsung: { name: "MTI" },
  xiaomi: { name: "الصافي جروب" },
  oppo: { name: "World Achiever" },
  realme: { name: "Access Import" },
  honor: { name: "اتصال Etisal" },
  huawei: { name: "MTI" },
  vivo: { name: "vivo مصر" },
  nokia: { name: "قنوات / راية" },
  infinix: { name: "كارلكير" },
  tecno: { name: "كارلكير" },
};
// شارة الوكيل والضريبة بتظهر على الموبايلات بس — هي اللي عليها رسوم الاستيراد
const showsTaxStatus = (item) => (item?.deviceType || "موبايل") === "موبايل";
const brandOf = (item) => {
  const name = String(item?.deviceName || "");
  if (isIphoneName(name)) return "apple";
  return detectAndroidBrand(name) || null;
};

// ضريبة الاستيراد: جدول الموديلات المنشورة الأول (src/taxTable.json — يتحدّث من غير كود)،
// ولو الموديل مش في الجدول (١٧، ١٨، الأير...) تبقى ٣٨٫٥٪ من سعر الجهاز بعلامة ≈.
// الرقم المُلزم دايمًا من تطبيق تليفوني بالـIMEI.
const TAX_RATE = Number(TAX_TABLE.rate) || 0.385;
const taxModelKey = (item) => {
  const raw = String(item?.deviceName || "")
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/ابل|ايفون|iphone|apple/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const m = raw.match(/(^|[^a-z0-9])(1[1-9])(?![0-9])/);
  if (!m) return /\bair\b/.test(raw) ? "air" : "";
  const after = raw.slice(m.index + m[0].length);
  const variant = /pro\s*max/.test(after)
    ? "pro max"
    : /\bpro\b/.test(after)
    ? "pro"
    : /\bplus\b/.test(after)
    ? "plus"
    : /\bmini\b/.test(after)
    ? "mini"
    : "";
  return variant ? `${m[2]} ${variant}` : m[2];
};
const taxAmountFor = (item) => {
  const models = TAX_TABLE.models || {};
  const key = taxModelKey(item);
  if (key && models[key]) return { amount: Number(models[key]), fromTable: true };
  const price = Number(item?.expectedSellPrice) || 0;
  if (price <= 0) return null;
  return { amount: Math.round(price * TAX_RATE), fromTable: false };
};

// حالة الضريبة لكل جهاز على حدة. اللي مكتوب في مواصفات الجهاز نفسه بيغلب قاعدة الماركة،
// لأن نفس الماركة بتبقى فيها وحدات وكيل (ضريبة صفر) ووحدات استيراد (عليها ضريبة).
// المستعمل مبيتحسبش «وكيل رسمي» من الماركة لوحده — لازم مكتوب صريح، وإلا حالته مش معروفة.
const isUsedDevice = (item) =>
  /بطارية|دورة|cycle|مستعمل|مستعمله|مستعملة/i.test(String(item?.specs || "")) &&
  !/جديد|\bnew\b/i.test(String(item?.specs || ""));
const taxStateOf = (item, hasAgent, sourceOverride) => {
  const specs = String(item?.specs || "");
  if (sourceOverride === "exempt" || sourceOverride === "agent") return "exempt";
  if (sourceOverride === "unknown") return "unknown";
  if (sourceOverride === "no-agent") return "taxed";
  if (/الضريبة\s*لسه\s*مشتغلتش|الضريبة\s*لم\s*تعمل/i.test(specs)) return "unknown";
  if (/معفي\s*من\s*الضريبة|معفى\s*من\s*الضريبة|(?:^|[،,\s])معفي(?:[،,\s]|$)|(?:^|[،,\s])معفى(?:[،,\s]|$)/i.test(specs)) return "exempt";
  if (/عليه\s*ضريبة|عليها\s*ضريبة|علية\s*ضريبة/i.test(specs)) return "taxed";
  if (hasAgent && !isUsedDevice(item)) return "exempt";
  return "unknown";
};

// توكن الإدارة جوه المواصفات: «المصدر: وكيل» / «بدون وكيل» / «معفي» / «مش معروفة» — بيتحدد لكل جهاز لوحده
const SOURCE_LABELS = {
  agent: "وكيل",
  "no-agent": "بدون وكيل",
  exempt: "معفي",
  unknown: "مش معروفة",
};
const stripSourceToken = (specs) =>
  String(specs || "")
    .replace(/(?:^|[،,])\s*المصدر\s*:\s*(?:بدون\s*وكيل|وكيل|معفي|معفى|مش\s*معروفة|مش\s*معلومة)\s*/g, "،")
    .replace(/[،,]\s*[،,]+/g, "،")
    .replace(/^[\s،,]+|[\s،,]+$/g, "")
    .trim();
const withSourceToken = (specs, source) => {
  const base = stripSourceToken(specs);
  const label = SOURCE_LABELS[source];
  if (!label) return base;
  return base ? `${base}، المصدر: ${label}` : `المصدر: ${label}`;
};
const explicitSource = (specs) => {
  const m = String(specs || "").match(/المصدر\s*:\s*(بدون\s*وكيل|وكيل|معفي|معفى|مش\s*معروفة|مش\s*معلومة)/);
  if (!m) return "";
  const v = m[1];
  if (/^بدون/.test(v)) return "no-agent";
  if (/^وكيل/.test(v)) return "agent";
  if (/^معف/.test(v)) return "exempt";
  return "unknown";
};

const DeviceCard = ({ item, isFocused }) => {
  const [open, setOpen] = useState(false);
  const displayPrice = Number(item.expectedSellPrice) || 0;
  const deviceColor = getDeviceColor(item);
  const deviceDisplayName = stripDeviceColor(item.deviceName) || item.deviceName;
  const allBadges = parseSpecs(item.specs);
  const badges = allBadges.filter((x) => (x.rank < 69 || x.rank > 71) && x.label !== "وكيل رسمي");
  const brand = brandOf(item);
  const agent = brand ? BRAND_AGENTS[brand] : null;
  const sourceOverride = explicitSource(item.specs);
  const hasAgent = sourceOverride ? sourceOverride === "agent" : Boolean(agent);
  // الضريبة: معفي = «معفي»؛ عليه ضريبة = ٣٨٫٥٪ من سعر الجهاز؛ مش معروفة = تتأكد من تليفوني
  const taxState = showsTaxStatus(item) ? taxStateOf(item, hasAgent, sourceOverride) : null;
  const tax = taxState === "taxed" ? taxAmountFor(item) : null;
  const taxAmount = tax ? tax.amount : 0;
  // البطارية بتفضل ظاهرة دايمًا: وحدتين بنفس الاسم والسعة بيفرقوا بيها
  const batteryBadge = badges.find((b) => /^بطارية/.test(b.label));
  const ordered = batteryBadge ? [batteryBadge, ...badges.filter((b) => b !== batteryBadge)] : badges;
  const shown = open ? ordered : ordered.slice(0, MAX_BADGES);
  const hidden = badges.length - shown.length;
  const waText = encodeURIComponent(
    `مرحباً ${SHOP_INFO.name}، كنت أستفسر عن جهاز: ${item.deviceName}${item.specs ? ` (${item.specs})` : ""}${displayPrice > 0 ? ` بسعر ${displayPrice.toLocaleString()} ج.م` : " وعايز أعرف السعر"}`
  );

  return (
    <div
      data-device-id={item.id}
      className={`dt-hat group relative overflow-hidden rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 transition duration-200 border bg-gradient-to-b from-white/[0.06] to-white/[0.02] flex items-stretch gap-2.5 hover:-translate-y-0.5 ${
        isFocused ? "border-cyan-300 ring-2 ring-cyan-400/30" : "border-white/10 hover:border-cyan-300/40"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3
            className="min-w-0 flex-1 text-[15px] sm:text-base font-extrabold text-white leading-tight break-words"
            style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
            title={deviceDisplayName}
          >
            {deviceDisplayName}
          </h3>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {deviceColor && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-semibold leading-4 px-1.5 py-0.5 rounded-md border border-white/15 bg-white/[0.06] text-slate-300 whitespace-nowrap"
              title={`اللون: ${deviceColor.label}`}
            >
              <span className="inline-block w-2.5 h-2.5 rounded-full border border-white/40" style={{ backgroundColor: deviceColor.hex }} />
              {deviceColor.label}
            </span>
          )}
          {shown.length === 0 && (
            <span className="text-[10px] font-semibold leading-4 px-1.5 py-0.5 rounded-md border bg-white/[0.07] text-slate-300 border-white/10">
              متوفر بالفرع
            </span>
          )}
          {shown.map((badge) => (
            <span
              key={`${badge.label}-${badge.rank}`}
              title={badge.hint || undefined}
              className={`text-[10px] font-semibold leading-4 px-1.5 py-0.5 rounded-md border whitespace-nowrap ${TONE_CLASS[badge.tone] || TONE_CLASS.neutral}`}
            >
              {badge.label}
            </span>
          ))}
          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="text-[10px] font-bold leading-4 px-1.5 py-0.5 rounded-md border border-white/15 text-slate-300 hover:text-white hover:bg-white/10"
            >
              +{hidden}
            </button>
          )}
          {open && badges.length > MAX_BADGES && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[10px] font-bold leading-4 px-1.5 py-0.5 rounded-md border border-white/15 text-slate-300 hover:text-white hover:bg-white/10"
            >
              أقل
            </button>
          )}
        </div>
        {taxState === "exempt" && agent && hasAgent && (sourceOverride === "agent" || !isUsedDevice(item)) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <span
              title="بضاعة وكيل رسمي في مصر، مسجلة وضريبتها مسددة"
              className="inline-flex items-center gap-1 text-[10px] font-bold leading-4 px-1.5 py-0.5 rounded-md border border-emerald-300/25 bg-emerald-400/10 text-emerald-200"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
              وكيل رسمي · {agent.name}
            </span>
          </div>
        )}
        {(taxState === "taxed" || taxState === "unknown") && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {taxState === "taxed" && taxAmount > 0 ? (
              <>
                <span
                  title="مبلغ تقديري: ٣٨٫٥٪ من سعر الجهاز. الرقم الملزم بيطلع من تطبيق تليفوني برقم IMEI."
                  className="inline-flex items-center gap-1 text-[10px] font-bold leading-4 px-1.5 py-0.5 rounded-md border border-white/10 bg-white/[0.07] text-slate-200 whitespace-nowrap"
                >
                  ضريبة الاستيراد {tax && tax.fromTable ? "" : "≈ "}
                  <span dir="ltr">{taxAmount.toLocaleString()}</span> ج.م
                </span>
              </>
            ) : (
              <span
                title="حالة ضريبة الاستيراد مش متأكدة عندنا. أكّدها معانا على واتساب قبل الشراء."
                className="inline-flex items-center text-[10px] font-semibold leading-4 px-1.5 py-0.5 rounded-md border border-white/10 bg-white/[0.05] text-slate-400"
              >
                الضريبة: اتأكد منّا
              </span>
            )}
          </div>
        )}
      </div>

      <div className="w-[100px] flex-shrink-0 min-w-0 flex flex-col items-stretch justify-between gap-1.5">
        <div className="text-center leading-none">
          {displayPrice > 0 ? (
            <span className="text-[15px] font-extrabold text-white whitespace-nowrap">
              {displayPrice.toLocaleString()}
              <span className="text-[10px] font-bold text-slate-400"> ج.م</span>
            </span>
          ) : (
            <span className="text-[11px] font-bold text-slate-300">تواصل للسعر</span>
          )}
        </div>
        <a
          href={`https://wa.me/${SHOP_INFO.whatsapp}?text=${waText}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold leading-tight px-1.5 py-1.5 rounded-lg transition"
        >
          <IconWhatsApp className="w-3 h-3 flex-shrink-0" />
          <span>اسأل على واتساب</span>
        </a>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [snapshotNote, setSnapshotNote] = useState("");
  const [importing, setImporting] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const fileInputRef = useRef(null);

  // قراءة معرف الجهاز من الرابط لو العميل فاتح رابط جهاز محدد (?device=...)
  const [focusedDeviceId, setFocusedDeviceId] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get("device");
      if (fromQuery) return fromQuery;
      // لينك جهاز ثابت من صفحة /phones/<id>-<slug>
      const fromPath = window.location.pathname.match(/^\/phones\/([A-Za-z0-9]+)(?:-|$)/);
      return fromPath ? fromPath[1] : "";
    } catch {
      return "";
    }
  });

  // تسجيل الدخول
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const isStaff = Boolean(user);

  // رابط غلط: منعرضش الكتالوج كأنه هو الصفحة المطلوبة
  const notFoundPath = useMemo(() => {
    try {
      const p = window.location.pathname.replace(/\/+$/, "") || "/";
      return p !== "/" && p !== "/index.html" && !/^\/phones\//.test(p);
    } catch {
      return false;
    }
  }, []);

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  // تبويب الإدارة (الأجهزة / سجل الرقابة)
  const [activeTab, setActiveTab] = useState("devices");

  // سجل الرقابة لما الكتابة فيه تفشل (صلاحيات قاعدة البيانات) نقولها للمدير بدل ما نطنّش
  const [auditBroken, setAuditBroken] = useState(false);

  // صندوق رأس المال الأصلي
  const [originalCapital, setOriginalCapital] = useState(DEFAULT_CAPITAL);
  const [isEditingCapital, setIsEditingCapital] = useState(false);
  const [capitalInput, setCapitalInput] = useState(String(DEFAULT_CAPITAL));

  // بيانات الأجهزة وسجل الرقابة
  const [devices, setDevices] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [budgetFilter, setBudgetFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("recommended");

  // نافذة «بيع» السريعة
  const [sellingItem, setSellingItem] = useState(null);
  const [quickSellPrice, setQuickSellPrice] = useState("");
  const [quickSellAccessories, setQuickSellAccessories] = useState("");
  const [quickSellNotes, setQuickSellNotes] = useState("");
  const [isSellingSaving, setIsSellingSaving] = useState(false);

  // نافذة فاتورة البيع
  const [invoiceItem, setInvoiceItem] = useState(null);

  // الفاتورة بتترندر في عنصر مستقل على body عشان الطباعة تطلع الفاتورة لوحدها
  const [printRoot, setPrintRoot] = useState(null);
  useEffect(() => {
    const el = document.createElement('div');
    el.className = 'dt-print-root';
    document.body.appendChild(el);
    setPrintRoot(el);
    return () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, []);

  // نافذة إضافة / تعديل جهاز
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    deviceName: "",
    deviceType: "موبايل",
    imei: "",
    specs: "",
    buyPrice: "",
    expectedSellPrice: "",
    sellPrice: "",
    status: "متاح",
    clientOrSupplier: "عبدو",
    accessories: "",
    notes: "",
    deviceSource: "",
  });

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setShowLoginModal(false);
      } else {
        setActiveTab("devices");
      }
      setAuthLoading(false);
    });
    return () => unsubscribeAuth();
  }, []);

  // جلب الأجهزة
  useEffect(() => {
    setDataLoading(true);
    const devicesCollectionRef = collection(
      db,
      "artifacts",
      appId,
      "public",
      "data",
      user ? "devices" : "public_catalog"
    );

    const applySnapshot = (snapshot) => {
      const list = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      list.sort(
        (a, b) =>
          (a.orderIndex ?? 999) - (b.orderIndex ?? 999) ||
          (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
      setDevices(list);
      setDataLoading(false);
      setErrorMsg("");
    };
    const handleReadError = (err) => {
      console.error("Firestore error:", err);
      setErrorMsg("pubdown");
      setDataLoading(false);
    };

    // الزوار: قراءة الكتالوج عبر REST (HTTP عادي، بلا اتصال مفتوح) + كاش 10 دقائق
    // قناة Firestore المتدفقة تُرفض عند امتلاء حد الاتصالات المجانية، بينما REST يستمر بالعمل
    if (!user) {
      let cancelled = false;
      const CACHE_KEY = "delta_public_catalog_v1";
      const readCache = () => {
        try {
          const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
          if (c && Array.isArray(c.items)) return c;
        } catch (_) {}
        return null;
      };
      const writeCache = (items) => {
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ t: Date.now(), items })
          );
        } catch (_) {}
      };
      const applyList = (list) => {
        const sorted = [...list].sort(
          (a, b) =>
            (a.orderIndex ?? 999) - (b.orderIndex ?? 999) ||
            (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
        );
        setDevices(sorted);
        setDataLoading(false);
        setErrorMsg("");
      };
      const loadOnce = async () => {
        try {
          const items = await fetchCatalogSnapshotREST();
          if (cancelled) return;
          if (items.fallbackDate) {
            setSnapshotNote(items.fallbackDate);
          } else {
            setSnapshotNote("");
            writeCache(items);
          }
          applyList(items);
        } catch (err) {
          console.error("Catalog REST error:", err);
          if (cancelled) return;
          const cached = readCache();
          if (cached) {
            applyList(cached.items);
          } else {
            handleReadError(err);
          }
        }
      };
      const cached = readCache();
      if (cached) {
        applyList(cached.items);
      }
      loadOnce();
      const refreshTimer = setInterval(loadOnce, 5 * 60 * 1000);
      return () => {
        cancelled = true;
        clearInterval(refreshTimer);
      };
    }

    // فريق العمل فقط: متابعة لحظية كما هي (اتصال أو اتصالان لا يؤثران على الحد)
    const unsubscribeData = onSnapshot(
      devicesCollectionRef,
      applySnapshot,
      handleReadError
    );

    return () => unsubscribeData();
  }, [user]);

  // نسخة عامة للزوار: الأجهزة المتاحة فقط وبحقول العرض فقط (بدون أسعار شراء أو سيريال أو أسماء موردين)
  // قراءة واحدة فقط لمستند الكتالوج المجمع (بدل متابعة ~120 مستند) لتوفير حصة القراءة اليومية
  const [publicCatalogDocs, setPublicCatalogDocs] = useState(null);
  useEffect(() => {
    if (!user) {
      setPublicCatalogDocs(null);
      return;
    }
    let cancelled = false;
    getDoc(doc(db, "artifacts", appId, "public", "data", "public_catalog", SNAPSHOT_DOC_ID))
      .then((snap) => {
        if (cancelled) return;
        const m = {};
        if (snap.exists()) m[SNAPSHOT_DOC_ID] = snap.data();
        setPublicCatalogDocs(m);
      })
      .catch((err) => {
        console.error("public_catalog snapshot read error:", err);
        // لو القراءة فشلت (حصة مستنفدة) منكتبش فوق الكتالوج
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || dataLoading || publicCatalogDocs === null) return;
    // حماية: قائمة فاضية معناها قراءة فاشلة، مش كتالوج فاضي
    if (devices.length === 0) return;
    const batch = writeBatch(db);
    let ops = 0;
    // تحديث مستند الكتالوج المجمع (قراءة واحدة للزائر بدل ~90)
    const snapItems = devices
      .filter((d) => d.status === "متاح")
      .map((d) => {
        const o = { id: d.id };
        PUBLIC_CATALOG_FIELDS.forEach((k) => {
          o[k] = d[k] === undefined ? null : d[k];
        });
        o.createdAtSeconds = d.createdAt?.seconds || 0;
        return o;
      })
      .sort(
        (a, b) =>
          (a.orderIndex ?? 999) - (b.orderIndex ?? 999) ||
          b.createdAtSeconds - a.createdAtSeconds
      );
    const snapJson = JSON.stringify(snapItems);
    const curSnap = publicCatalogDocs[SNAPSHOT_DOC_ID];
    if (curSnap?.specs !== snapJson && ops < 399) {
      batch.set(
        doc(db, "artifacts", appId, "public", "data", "public_catalog", SNAPSHOT_DOC_ID),
        {
          deviceName: SNAPSHOT_DOC_ID,
          deviceType: "system",
          specs: snapJson,
          expectedSellPrice: snapItems.length,
          status: "snapshot",
          orderIndex: -1,
          createdAt: serverTimestamp(),
        }
      );
      ops++;
    }
    if (ops > 0) {
      // نحدّث النسخة المحلية فوراً عشان ما نكتبش نفس المستند تاني
      setPublicCatalogDocs((prev) => ({ ...(prev || {}), [SNAPSHOT_DOC_ID]: { ...(prev?.[SNAPSHOT_DOC_ID] || {}), specs: snapJson } }));
      batch.commit().catch((err) => console.error("public_catalog sync error:", err));
    }
  }, [user, devices, dataLoading, publicCatalogDocs]);

  // جلب رأس المال وسجل الرقابة للمدير
  useEffect(() => {
    if (!isAdmin) return;

    const settingsDocRef = doc(db, "artifacts", appId, "public", "data", "settings", "capital");
    const unsubscribeCapital = onSnapshot(
      settingsDocRef,
      (docSnap) => {
        if (docSnap.exists() && docSnap.data().originalCapital !== undefined) {
          const val = Number(docSnap.data().originalCapital) || DEFAULT_CAPITAL;
          setOriginalCapital(val);
          setCapitalInput(String(val));
        }
      },
      () => {}
    );

    const auditRef = query(
      collection(db, "artifacts", appId, "public", "data", "audit_logs"),
      orderBy("createdAt", "desc"),
      limit(150)
    );
    const unsubscribeAudit = onSnapshot(
      auditRef,
      (snapshot) => {
        const logs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        logs.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setAuditLogs(logs);
      },
      () => {}
    );

    return () => {
      unsubscribeCapital();
      unsubscribeAudit();
    };
  }, [isAdmin]);

  // طلبات التقييم (leads): الفورم بيكتبها في Firestore من غير تسجيل دخول، والقراءة للأدمن بس
  const [leads, setLeads] = useState([]);
  const [leadsState, setLeadsState] = useState("idle");
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    setLeadsState("loading");
    const leadsRef = query(
      collection(db, "artifacts", appId, "public", "data", "leads"),
      orderBy("at", "desc"),
      limit(200)
    );
    getDocs(leadsRef)
      .then((snap) => {
        if (cancelled) return;
        setLeads(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLeadsState("ok");
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("leads read error:", err);
        setLeads([]);
        setLeadsState("denied");
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, activeTab]);

  // تسجيل حركة في سجل الرقابة
  const recordAuditLog = async (actionType, deviceName, details = "") => {
    if (!user?.email) return;
    try {
      const auditRef = collection(db, "artifacts", appId, "public", "data", "audit_logs");
      await addDoc(auditRef, {
        actorEmail: user.email,
        actionType,
        deviceName,
        details,
        createdAt: serverTimestamp(),
      });
      setAuditBroken(false);
    } catch (err) {
      console.error("Audit log error:", err);
      setAuditBroken(true);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      // تسجيل كل دخول ناجح في سجل الرقابة (الوقت + الجهاز)
      try {
        const ua = navigator.userAgent || "";
        const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "جهاز غير معروف";
        const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "متصفح";
        await addDoc(collection(db, "artifacts", appId, "public", "data", "audit_logs"), {
          actorEmail: cred.user.email,
          actionType: "تسجيل دخول",
          deviceName: `${os} - ${br}`,
          details: ua.slice(0, 200),
          createdAt: serverTimestamp(),
        });
      } catch (logErr) {
        console.error("Login audit error:", logErr);
      }
      setEmail("");
      setPassword("");
      setShowLoginModal(false);
    } catch (err) {
      console.error("Login failed:", err);
      setLoginError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // نسخ رابط مباشر للجهاز المتاح
  const handleCopyDeviceLink = async (deviceId) => {
    const url = `${window.location.origin}${window.location.pathname}?device=${encodeURIComponent(deviceId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(deviceId);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      window.prompt("انسخ رابط الجهاز:", url);
    }
  };

  // فحص السيريال / IMEI المكرر
  const duplicateImeiDevice = useMemo(() => {
    const cleanImei = formData.imei.trim().toLowerCase();
    if (!cleanImei) return null;
    return devices.find(
      (d) =>
        d.id !== editingItem?.id &&
        String(d.imei || "").trim().toLowerCase() === cleanImei
    );
  }, [formData.imei, devices, editingItem]);

  // فتح نافذة «بيع» السريعة
  const openQuickSellModal = (item) => {
    setSellingItem(item);
    setQuickSellPrice(
      Number(item.sellPrice) > 0
        ? String(item.sellPrice)
        : Number(item.expectedSellPrice) > 0
        ? String(item.expectedSellPrice)
        : ""
    );
    setQuickSellAccessories(item.accessories || "");
    setQuickSellNotes(item.notes || "");
  };

  // تأكيد البيع السريع
  const handleConfirmQuickSell = async (e) => {
    e.preventDefault();
    if (!sellingItem) return;
    const finalSell = Number(quickSellPrice);
    if (!finalSell || finalSell <= 0) {
      alert("من فضلك أدخل سعر البيع الفعلي.");
      return;
    }

    setIsSellingSaving(true);
    try {
      const docRef = doc(db, "artifacts", appId, "public", "data", "devices", sellingItem.id);
      const updatedFields = {
        sellPrice: finalSell,
        status: "مباع",
        accessories: quickSellAccessories.trim(),
        notes: quickSellNotes.trim(),
        updatedAt: serverTimestamp(),
      };
      const sellBatch = writeBatch(db);
      sellBatch.update(docRef, updatedFields);
      sellBatch.delete(doc(db, "artifacts", appId, "public", "data", "public_catalog", sellingItem.id));
      await sellBatch.commit();
      await recordAuditLog(
        "تسجيل بيع سريع",
        sellingItem.deviceName,
        `سعر البيع: ${finalSell.toLocaleString()} ج.م`
      );
      const soldSnapshot = { ...sellingItem, ...updatedFields };
      setSellingItem(null);
      if (window.confirm("تم تسجيل البيع بنجاح! هل تريد فتح فاتورة البيع الآن؟")) {
        setInvoiceItem(soldSnapshot);
      }
    } catch (err) {
      console.error("Quick sell error:", err);
      alert("حدث خطأ أثناء تسجيل البيع.");
    } finally {
      setIsSellingSaving(false);
    }
  };

  // حفظ تعديل رأس المال الأصلي
  const handleSaveCapital = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const newVal = Number(capitalInput) || 0;
    try {
      const settingsDocRef = doc(db, "artifacts", appId, "public", "data", "settings", "capital");
      await setDoc(settingsDocRef, { originalCapital: newVal, updatedAt: serverTimestamp() }, { merge: true });
      setOriginalCapital(newVal);
      setIsEditingCapital(false);
    } catch (err) {
      console.error("Error saving capital:", err);
      alert("مقدرناش نحفظ رأس المال، فالرقم القديم لسه هو المسجل. جرّب تاني.");
    }
  };


  // استيراد CSV
  const handleCSVImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
      if (lines.length < 2) {
        alert("الملف فارغ أو لا يحتوي على صفوف بيانات.");
        setImporting(false);
        return;
      }

      const batch = writeBatch(db);
      const colRef = collection(db, "artifacts", appId, "public", "data", "devices");
      let count = 0;

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        if (!cols[0]) continue;

        const newDocRef = doc(colRef);
        const csvStatus = cols[7] && ["متاح", "مباع", "صيانة"].includes(cols[7]) ? cols[7] : "متاح";
        if (csvStatus === "متاح") {
          batch.set(
            doc(db, "artifacts", appId, "public", "data", "public_catalog", newDocRef.id),
            toPublicCatalogDoc({
              deviceName: cols[0] || "جهاز غير محدد",
              deviceType: DEVICE_TYPES.includes(cols[1]) ? cols[1] : "موبايل",
              specs: cols[2] || "",
              expectedSellPrice: Number(cols[5]) || 0,
              status: "متاح",
              orderIndex: null,
            })
          );
        }
        batch.set(newDocRef, {
          deviceName: cols[0] || "جهاز غير محدد",
          deviceType: DEVICE_TYPES.includes(cols[1]) ? cols[1] : "موبايل",
          specs: cols[2] || "",
          imei: cols[3] || "",
          buyPrice: isAdmin ? Number(cols[4]) || 0 : 0,
          expectedSellPrice: Number(cols[5]) || 0,
          sellPrice: Number(cols[6]) || 0,
          status: cols[7] && ["متاح", "مباع", "صيانة"].includes(cols[7]) ? cols[7] : "متاح",
          clientOrSupplier: cols[8] || "عبدو",
          accessories: cols[9] || "",
          notes: cols[10] || "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }

      await batch.commit();
      await recordAuditLog("استيراد CSV", `${count} جهاز`, file.name);
      alert(`تم استيراد ${count} جهاز بنجاح!`);
    } catch (err) {
      console.error("CSV Import error:", err);
      alert("حدث خطأ أثناء قراءة الملف. تأكد إنه محفوظ بصيغة CSV UTF-8.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // تصدير CSV
  const handleCSVExport = () => {
    if (devices.length === 0) {
      alert("لا توجد بيانات لتصديرها حالياً.");
      return;
    }

    const headers = isAdmin
      ? ["م", "اسم الجهاز", "النوع", "سعر الشراء", "سعر البيع المتوقع", "سعر البيع", "حالة الجهاز (مواصفات)", "IMEI", "صافي ربح الجهاز", "الحالة", "ملحقات / ضمان", "ملاحظات"]
      : ["م", "اسم الجهاز", "النوع", "سعر البيع المتوقع", "سعر البيع", "حالة الجهاز (مواصفات)", "IMEI", "الحالة", "ملحقات / ضمان", "ملاحظات"];

    const escapeCSV = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = devices.map((item, idx) => {
      const buy = Number(item.buyPrice) || 0;
      const expected = Number(item.expectedSellPrice) || 0;
      const sell = Number(item.sellPrice) || 0;
      const profit = item.status === "مباع" ? sell - buy : 0;

      if (isAdmin) {
        return [
          idx + 1,
          escapeCSV(item.deviceName),
          escapeCSV(item.deviceType || "موبايل"),
          buy,
          expected || "",
          sell || "",
          escapeCSV(item.specs),
          escapeCSV(item.imei),
          profit,
          escapeCSV(item.status),
          escapeCSV(item.accessories),
          escapeCSV(item.notes),
        ].join(",");
      }

      return [
        idx + 1,
        escapeCSV(item.deviceName),
        escapeCSV(item.deviceType || "موبايل"),
        expected || "",
        sell || "",
        escapeCSV(item.specs),
        escapeCSV(item.imei),
        escapeCSV(item.status),
        escapeCSV(item.accessories),
        escapeCSV(item.notes),
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `DELTA_TECHNOLOGY_Hessabat_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // الإحصائيات المالية
  const stats = useMemo(() => {
    const ownDevices = devices.filter((d) => !isOtherAccount(d));
    const otherByAccount = {};
    OTHER_ACCOUNTS.forEach((acc) => {
      const devs = devices.filter((d) => d.clientOrSupplier === acc);
      const sold = devs.filter((d) => d.status === "مباع");
      const available = devs.filter((d) => d.status === "متاح" || d.status === "صيانة");
      otherByAccount[acc] = {
        soldCount: sold.length,
        availableCount: available.length,
        due: sold.reduce((sum, d) => sum + (Number(d.buyPrice) || 0), 0),
        profit: sold.reduce((sum, d) => sum + ((Number(d.sellPrice) || 0) - (Number(d.buyPrice) || 0)), 0),
        stockCost: available.reduce((sum, d) => sum + (Number(d.buyPrice) || 0), 0),
      };
    });
    const totalDevices = ownDevices.length;
    const availableDevices = ownDevices.filter((d) => d.status === "متاح" || d.status === "صيانة");
    const availableCount = availableDevices.length;

    const soldDevices = ownDevices.filter((d) => d.status === "مباع");
    const soldCount = soldDevices.length;

    const totalRevenue = soldDevices.reduce((sum, d) => sum + (Number(d.sellPrice) || 0), 0);
    const totalProfit = soldDevices.reduce(
      (sum, d) => sum + ((Number(d.sellPrice) || 0) - (Number(d.buyPrice) || 0)),
      0
    );

    const abdoShare = totalProfit * 0.4;
    const adminShare = totalProfit * 0.6;

    const inventoryCost = availableDevices.reduce((sum, d) => sum + (Number(d.buyPrice) || 0), 0);
    const remainingCapitalCash = originalCapital - inventoryCost;
    const totalCashInHand = remainingCapitalCash + totalProfit;

    return {
      totalDevices,
      availableCount,
      soldCount,
      totalRevenue,
      totalProfit,
      abdoShare,
      adminShare,
      inventoryCost,
      remainingCapitalCash,
      totalCashInHand,
      otherByAccount,
    };
  }, [devices, originalCapital]);

  // الأجهزة المتاحة للعملاء (مع دعم التركيز على جهاز من الرابط)
  const customerDevices = useMemo(() => {
    const list = devices.filter((item) => {
      const isAvailable = item.status === "متاح";
      const type = item.deviceType || "موبايل";
      // اللابتوب مش بيظهر في صفحة العملاء خالص (السجلات موجودة في الإدارة)
      if (type === "لابتوب") return false;
      // جهاز من غير سعر ما يتعرضش للعميل (زي الكارت اللي بياناته ناقصة)، لحد ما السعر يتكتب.
      // السجل بيفضل في الإدارة زي ما هو، ويرجع للقائمة أول ما يتسعر.
      if (!Number(item.expectedSellPrice)) return false;
      let matchesType;
      if (typeFilter === "all") matchesType = true;
      else if (typeFilter === "ايفون") matchesType = type === "موبايل" && isIphoneName(item.deviceName);
      else if (typeFilter === "اندرويد") matchesType = type === "موبايل" && !isIphoneName(item.deviceName);
      else if (typeFilter === "سماعات") matchesType = type === "سماعات" || (type === "أخرى" && isHeadphonesName(item.deviceName));
      else if (typeFilter === "أخرى") matchesType = type === "أخرى" && !isHeadphonesName(item.deviceName);
      else matchesType = type === typeFilter;
      let matchesBrand = true;
      if (typeFilter === "اندرويد" && brandFilter !== "all") {
        const b = detectAndroidBrand(item.deviceName);
        matchesBrand = brandFilter === "other" ? b === null : b === brandFilter;
      }
      const matchesSearch = matchesSearchQuery(deviceSearchText(item), searchTerm);
      const matchesCondition = conditionFilter === "all" || deviceCondition(item) === conditionFilter;
      const matchesBudget = matchesPriceRange(item.expectedSellPrice, budgetFilter);
      return isAvailable && matchesType && matchesBrand && matchesSearch && matchesCondition && matchesBudget;
    });

    // الآيفونات بالموديل (الأحدث أولاً)، وباقي الأجهزة بالسعر زي ما كان
    const sorted = [...list].sort((a, b) => {
      const ka = iphoneSortKey(a.deviceName);
      const kb = iphoneSortKey(b.deviceName);
      if (ka !== null && kb !== null && ka !== kb) return kb - ka;
      if (ka !== null && kb === null) return -1;
      if (ka === null && kb !== null) return 1;
      return (Number(b.expectedSellPrice) || 0) - (Number(a.expectedSellPrice) || 0);
    });
    if (sortOrder === "price-asc" || sortOrder === "price-desc") {
      const byPrice = [...list].sort((a, b) => {
        const pa = Number(a.expectedSellPrice) || 0;
        const pb = Number(b.expectedSellPrice) || 0;
        if (!pa && pb) return 1;
        if (pa && !pb) return -1;
        return sortOrder === "price-asc" ? pa - pb : pb - pa;
      });
      if (!focusedDeviceId) return byPrice;
      return [...byPrice].sort((a, b) => (a.id === focusedDeviceId ? -1 : b.id === focusedDeviceId ? 1 : 0));
    }
    if (!focusedDeviceId) return sorted;
    return [...sorted].sort((a, b) => (a.id === focusedDeviceId ? -1 : b.id === focusedDeviceId ? 1 : 0));
  }, [devices, searchTerm, typeFilter, brandFilter, conditionFilter, budgetFilter, sortOrder, focusedDeviceId]);

  // قسم الآيفون الجديد في مكوّن منفصل؛ نبعتله نفس البحث والفلاتر عشان يشمل كل الأقسام
  useEffect(() => {
    if (isStaff) return;
    window.dispatchEvent(new CustomEvent("delta-catalog-filters", {
      detail: { search: searchTerm, condition: conditionFilter, budget: budgetFilter, sort: sortOrder },
    }));
  }, [isStaff, searchTerm, conditionFilter, budgetFilter, sortOrder]);

  useEffect(() => {
    const clear = () => {
      setSearchTerm("");
      setTypeFilter("all");
      setBrandFilter("all");
      setConditionFilter("all");
      setBudgetFilter("all");
      setSortOrder("recommended");
    };
    window.addEventListener("delta-clear-filters", clear);
    return () => window.removeEventListener("delta-clear-filters", clear);
  }, []);

  // ماركات الأندرويد الموجودة فعلاً في الأجهزة المتاحة (لعرض فلاتر الماركات)
  const androidBrandsPresent = useMemo(() => {
    const counts = {};
    let other = 0;
    devices
      .filter((d) => (d.deviceType || "موبايل") === "موبايل" && d.status === "متاح" && !isIphoneName(d.deviceName))
      .forEach((d) => {
        const b = detectAndroidBrand(d.deviceName);
        if (b) counts[b] = (counts[b] || 0) + 1;
        else other++;
      });
    return {
      brands: ANDROID_BRANDS.filter((b) => counts[b.id]),
      hasOther: other > 0,
    };
  }, [devices]);

  const focusedDeviceNotAvailable = useMemo(() => {
    if (!focusedDeviceId || dataLoading) return false;
    const found = devices.find((d) => d.id === focusedDeviceId);
    return !found || found.status !== "متاح";
  }, [focusedDeviceId, devices, dataLoading]);

  // لينك جهاز (/phones/...) يودّي على كارت الجهاز نفسه بعد ما القائمة تحمّل
  useEffect(() => {
    if (dataLoading || !focusedDeviceId) return;
    const el = document.querySelector(`[data-device-id="${focusedDeviceId}"]`);
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center" });
  }, [dataLoading, focusedDeviceId, devices.length]);

  // الأجهزة للموظفين والإدارة
  const filteredDevices = useMemo(() => {
    return devices.filter((item) => {
      const matchesSearch =
        item.deviceName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.imei?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.specs?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.notes?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesType = typeFilter === "all" || (item.deviceType || "موبايل") === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [devices, searchTerm, statusFilter, typeFilter]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      deviceName: "",
      deviceType: "موبايل",
      imei: "",
      specs: "",
      buyPrice: "",
      expectedSellPrice: "",
      sellPrice: "",
      status: "متاح",
      clientOrSupplier: "عبدو",
      accessories: "",
      notes: "",
      deviceSource: "",
    });
    setIsFormOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      deviceName: item.deviceName || "",
      deviceType: item.deviceType || "موبايل",
      imei: item.imei || "",
      specs: item.specs || item.storage || "",
      buyPrice: item.buyPrice ?? "",
      expectedSellPrice: item.expectedSellPrice ?? "",
      sellPrice: item.sellPrice ?? "",
      status: item.status || "متاح",
      clientOrSupplier: item.clientOrSupplier || "عبدو",
      accessories: item.accessories || "",
      notes: item.notes || "",
      deviceSource: explicitSource(item.specs),
    });
    setIsFormOpen(true);
  };

  // حفظ جهاز مع إلزامية كل الحقول ما عدا الملاحظات (والملحقات اختيارية) ومنع تكرار السيريال
  const handleSaveDevice = async (e) => {
    e.preventDefault();

    if (duplicateImeiDevice) {
      alert(`تنبيه: السيريال / IMEI (${formData.imei.trim()}) مسجل بالفعل على جهاز "${duplicateImeiDevice.deviceName}".`);
      return;
    }

    if (!formData.deviceName.trim() || !formData.specs.trim() || !formData.imei.trim()) {
      alert("من فضلك املأ اسم الجهاز، المواصفات، والسيريال IMEI.");
      return;
    }

    const expectedVal = Number(formData.expectedSellPrice);
    if (!expectedVal || expectedVal <= 0) {
      alert("من فضلك أدخل سعر البيع المتوقع.");
      return;
    }

    if (!editingItem && isAdmin) {
      const buyVal = Number(formData.buyPrice);
      if (!buyVal || buyVal <= 0) {
        alert("من فضلك أدخل سعر الشراء.");
        return;
      }
    }

    const sellVal = Number(formData.sellPrice) || 0;
    const finalStatus =
      !editingItem && sellVal > 0 && formData.status === "متاح" ? "مباع" : formData.status;

    const payload = {
      deviceName: formData.deviceName.trim(),
      deviceType: formData.deviceType || "موبايل",
      imei: formData.imei.trim(),
      specs: withSourceToken(formData.specs.trim(), formData.deviceSource),
      buyPrice: isAdmin
        ? Number(formData.buyPrice) || 0
        : editingItem
        ? Number(editingItem.buyPrice) || 0
        : 0,
      expectedSellPrice: expectedVal,
      sellPrice: sellVal,
      status: finalStatus,
      clientOrSupplier: formData.clientOrSupplier || "عبدو",
      accessories: formData.accessories.trim(),
      notes: formData.notes.trim(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingItem) {
        const docRef = doc(db, "artifacts", appId, "public", "data", "devices", editingItem.id);
        const editBatch = writeBatch(db);
        editBatch.update(docRef, payload);
        const pubRef = doc(db, "artifacts", appId, "public", "data", "public_catalog", editingItem.id);
        if (payload.status === "متاح") {
          editBatch.set(
            pubRef,
            toPublicCatalogDoc({ ...payload, orderIndex: editingItem.orderIndex }, editingItem.createdAt)
          );
        } else {
          editBatch.delete(pubRef);
        }
        await editBatch.commit();
        await recordAuditLog(
          "تعديل جهاز",
          payload.deviceName,
          `الحالة: ${payload.status} | بيع متوقع: ${expectedVal.toLocaleString()} | بيع فعلي: ${sellVal.toLocaleString()}`
        );
      } else {
        const colRef = collection(db, "artifacts", appId, "public", "data", "devices");
        const newRef = doc(colRef);
        const newBatch = writeBatch(db);
        newBatch.set(newRef, {
          ...payload,
          orderIndex: devices.length + 1,
          createdAt: serverTimestamp(),
        });
        if (payload.status === "متاح") {
          newBatch.set(
            doc(db, "artifacts", appId, "public", "data", "public_catalog", newRef.id),
            toPublicCatalogDoc({ ...payload, orderIndex: devices.length + 1 })
          );
        }
        await newBatch.commit();
        await recordAuditLog(
          "إضافة جهاز جديد",
          payload.deviceName,
          `النوع: ${payload.deviceType} | سيريال: ${payload.imei}`
        );
      }
      setIsFormOpen(false);
    } catch (err) {
      console.error("Save error:", err);
      alert("حدث خطأ أثناء الحفظ. تأكد من صلاحيات الحساب.");
    }
  };

  const handleDelete = async (item) => {
    if (!isAdmin) return;
    if (!window.confirm(`هل أنت متأكد من حذف "${item.deviceName}" نهائياً؟`)) return;
    try {
      const delBatch = writeBatch(db);
      delBatch.delete(doc(db, "artifacts", appId, "public", "data", "devices", item.id));
      delBatch.delete(doc(db, "artifacts", appId, "public", "data", "public_catalog", item.id));
      await delBatch.commit();
      await recordAuditLog("حذف جهاز", item.deviceName, `سيريال: ${item.imei || "—"}`);
    } catch (err) {
      console.error("Delete error:", err);
      alert("فشل الحذف: الصلاحية متاحة لحساب الإدارة فقط.");
    }
  };

  const formatAuditDate = (ts) => {
    if (!ts?.seconds) return "الآن";
    return new Date(ts.seconds * 1000).toLocaleString("ar-EG", {
      dateStyle: "short",
      timeStyle: "short",
    });
  };

  const formatLeadDate = (iso) => {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  };

  if (authLoading) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm text-slate-400">جاري التحميل...</p>
      </div>
    );
  }

  // ==========================================
  // 1. واجهة العملاء (زوار الموقع بدون حساب)
  // ==========================================
  if (!isStaff) {
    return (
      <div dir="rtl" className="dt-xmas-page min-h-screen bg-[#060a12] text-slate-100 font-sans relative overflow-x-hidden pb-20 sm:pb-0">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.14),transparent_60%)]" />
        <header className="dt-xmas-header bg-[#060a12]/80 border-b border-white/10 sm:sticky z-30 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <img src={LOGO} alt={SHOP_INFO.name} width="40" height="40" className="w-10 h-10 rounded-xl ring-1 ring-white/15 object-cover" />
                <SantaHat className="absolute -top-3 -left-2 w-8 h-6 rotate-[-12deg] drop-shadow-[0_2px_4px_rgba(0,0,0,.45)]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold tracking-[0.12em] text-white leading-tight">{SHOP_INFO.name}</h1>
                <p className="text-[11px] text-slate-400 truncate">{SHOP_INFO.address}</p>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1 text-sm text-slate-300">
              <a href="#devices" onClick={(e) => { const t = document.getElementById("devices"); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); } }} className="px-3 py-2 rounded-lg hover:bg-white/5 hover:text-white transition">الأجهزة</a>
              <a href="#new-iphone" onClick={(e) => { const t = document.getElementById("new-iphone"); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); } }} className="px-3 py-2 rounded-lg hover:bg-white/5 hover:text-white transition">آيفون جديد</a>
              <a href="#valuation" onClick={(e) => { const t = document.getElementById("valuation"); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); } }} className="px-3 py-2 rounded-lg hover:bg-white/5 hover:text-white transition">قيّم جهازك</a>
              <a href="#services" onClick={(e) => { const t = document.getElementById("services"); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); } }} className="px-3 py-2 rounded-lg hover:bg-white/5 hover:text-white transition">خدماتنا</a>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`https://wa.me/${SHOP_INFO.whatsapp}?text=${encodeURIComponent("عايز أسأل عن آيفون معين: ")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="dt-xmas-cta bg-gradient-to-l from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl text-sm font-extrabold shadow-lg shadow-emerald-500/20 transition"
              >
                واتساب
              </a>
              <button
                onClick={() => setShowLoginModal(true)}
                aria-label="دخول الموظفين / الإدارة"
                title="دخول الموظفين / الإدارة"
                className="text-slate-600 hover:text-cyan-300 p-2 rounded-xl transition"
              >
                <IconLock className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <Hero devices={devices} />
        {notFoundPath && (
          <div className="max-w-6xl mx-auto px-4 pt-6">
            <div className="bg-amber-500/10 border border-amber-500/30 text-amber-100 rounded-2xl px-4 py-3 text-sm">
              الرابط اللي فتحته مش موجود عندنا. دي الأجهزة المتاحة دلوقتي في المحل، ولو بتدور على جهاز معين ابعتهولنا على واتساب.
            </div>
          </div>
        )}
        <main className="max-w-6xl mx-auto px-4 py-10 space-y-8">
          <div id="devices" style={{ scrollMarginTop: 90 }} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-cyan-300 to-emerald-400" />
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">الأجهزة المتاحة حالياً</h2>
              </div>
              <p className="text-sm text-slate-400 max-w-xl">
                أجهزة مفحوصة بمواصفات وأسعار واضحة. أكّد التوفر على واتساب قبل ما تيجي — {SHOP_INFO.address}
              </p>
              <p className="text-xs text-emerald-300/90 mt-1.5 font-semibold">مواعيدنا: {SHOP_INFO.hours}</p>
              {snapshotNote && (
                <p className="text-xs text-amber-200 max-w-xl mt-2">
                  دي نسخة محفوظة من القائمة بتاريخ {snapshotNote} وممكن تكون اتغيرت. أكّد التوفر والسعر على واتساب قبل ما تيجي.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs" dir="ltr">
              <a href={`tel:${SHOP_INFO.phones[0]}`} className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-3.5 py-2 rounded-xl transition">{SHOP_INFO.phones[0]}</a>
              <a href={`tel:${SHOP_INFO.phones[1]}`} className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-3.5 py-2 rounded-xl transition">{SHOP_INFO.phones[1]}</a>
            </div>
          </div>

          {focusedDeviceNotAvailable && (
            <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 px-4 py-3 rounded-xl text-sm flex flex-wrap items-center justify-between gap-2">
              <span>الجهاز المطلوب من الرابط غير متاح حالياً أو تم بيعه. تصفح باقي الأجهزة المتاحة:</span>
              <button
                onClick={() => {
                  setFocusedDeviceId("");
                  window.history.replaceState({}, "", "/");
                }}
                className="text-xs underline font-semibold text-amber-300"
              >
                عرض الكل
              </button>
            </div>
          )}

          {/* البحث وفلترة النوع للعملاء */}
          <div className="space-y-3">
            <div className="relative">
              <span className="text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2">
                <IconSearch className="w-5 h-5" />
              </span>
              <input
                type="text"
                placeholder="ابحث بالعربي أو الإنجليزي… مثال: آيفون 13 أو سامسونج"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/10 rounded-2xl pr-11 pl-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/70 focus:bg-white/[0.06] transition"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {["all", "ايفون", "اندرويد", "تابلت", "ساعة", "سماعات", "بلايستيشن", "أخرى"].map((type) => (
                <button
                  key={type}
                  onClick={() => { setTypeFilter(type); setBrandFilter("all"); }}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                    typeFilter === type
                      ? "bg-gradient-to-l from-cyan-300 to-emerald-300 border-transparent text-slate-950"
                      : "bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {type === "all" ? "كل الأنواع" : type === "ايفون" ? "آيفون" : type === "اندرويد" ? "أندرويد" : type}
                </button>
              ))}
            </div>

            {typeFilter === "اندرويد" && (androidBrandsPresent.brands.length > 0 || androidBrandsPresent.hasOther) && (
              <div className="flex flex-wrap gap-2 pr-1 border-r-2 border-cyan-400/30">
                <button
                  onClick={() => setBrandFilter("all")}
                  className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition ${
                    brandFilter === "all"
                      ? "bg-cyan-400/20 border-cyan-300/60 text-cyan-200"
                      : "bg-white/[0.03] border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  كل الأندرويد
                </button>
                {androidBrandsPresent.brands.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setBrandFilter(b.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition ${
                      brandFilter === b.id
                        ? "bg-cyan-400/20 border-cyan-300/60 text-cyan-200"
                        : "bg-white/[0.03] border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
                {androidBrandsPresent.hasOther && (
                  <button
                    onClick={() => setBrandFilter("other")}
                    className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition ${
                      brandFilter === "other"
                        ? "bg-cyan-400/20 border-cyan-300/60 text-cyan-200"
                        : "bg-white/[0.03] border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    ماركات تانية
                  </button>
                )}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="sr-only">الحالة</span>
                <select value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)} className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-400/70">
                  <option value="all">جديد ومستعمل</option>
                  <option value="used">مستعمل</option>
                  <option value="new">جديد</option>
                </select>
              </label>
              <label className="block">
                <span className="sr-only">الميزانية</span>
                <select value={budgetFilter} onChange={(e) => setBudgetFilter(e.target.value)} className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-400/70">
                  {PRICE_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="sr-only">الترتيب</span>
                <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-400/70">
                  <option value="recommended">الترتيب المقترح</option>
                  <option value="price-asc">السعر: من الأقل</option>
                  <option value="price-desc">السعر: من الأعلى</option>
                </select>
              </label>
            </div>
            {!dataLoading && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>{customerDevices.length} جهاز متاح{searchTerm.trim() ? ` مطابق لبحث «${searchTerm.trim()}»` : ""} في القائمة دي، وقسم الآيفون الجديد تحت بيتصفى بنفس البحث.</span>
                {(searchTerm || typeFilter !== "all" || conditionFilter !== "all" || budgetFilter !== "all") && (
                  <button type="button" onClick={() => window.dispatchEvent(new Event("delta-clear-filters"))} className="text-cyan-300 font-bold hover:text-cyan-200">امسح البحث والفلاتر</button>
                )}
              </div>
            )}
          </div>

          {dataLoading ? (
            <div className="space-y-3">
              <p className="sr-only">جاري تحميل الأجهزة المتاحة...</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3 animate-pulse">
                    <div className="h-4 w-2/3 rounded bg-white/10" />
                    <div className="mt-2 flex gap-1">
                      <div className="h-3.5 w-14 rounded bg-white/10" />
                      <div className="h-3.5 w-10 rounded bg-white/10" />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="h-4 w-16 rounded bg-white/10" />
                      <div className="h-6 w-24 rounded bg-white/10" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : customerDevices.length === 0 && errorMsg === "pubdown" ? (
            <div className="bg-amber-400/10 border border-amber-300/30 rounded-3xl py-10 px-4 text-center text-amber-100 text-sm space-y-4">
              <p>قائمة الأجهزة المستعملة مش بتظهر دلوقتي بسبب ضغط على الموقع، وبترجع تلقائياً قريب.</p>
              <a
                href={`https://wa.me/${SHOP_INFO.whatsapp}?text=${encodeURIComponent("عايز أعرف الأجهزة المتاحة عندكم: ")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block bg-gradient-to-l from-emerald-400 to-emerald-500 text-slate-950 font-extrabold px-6 py-3 rounded-2xl"
              >
                اسأل على واتساب عن الأجهزة المتاحة
              </a>
            </div>
          ) : customerDevices.length === 0 ? (
            <div className="bg-white/[0.03] border border-white/10 rounded-3xl py-10 px-4 text-center text-slate-400 text-sm space-y-4">
              <p>لا توجد أجهزة متاحة مطابقة للبحث والفلاتر دي حالياً. جرّب تمسح الفلاتر، أو شوف قسم الآيفون الجديد تحت، أو اسألنا وهنقولك أقرب بديل متاح.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => window.dispatchEvent(new Event("delta-clear-filters"))} className="bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold px-5 py-2.5 rounded-xl">امسح البحث والفلاتر</button>
                <a href="#new-iphone" onClick={(e) => { const t = document.getElementById("new-iphone"); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth" }); } }} className="bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/30 text-cyan-200 font-bold px-5 py-2.5 rounded-xl">شوف الآيفون الجديد</a>
                <a href={`https://wa.me/${SHOP_INFO.whatsapp}?text=${encodeURIComponent(`عايز أسأل عن جهاز: ${searchTerm.trim() || "مش لاقيه في الموقع"}`)}`} target="_blank" rel="noreferrer" className="bg-gradient-to-l from-emerald-400 to-emerald-500 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl">اسأل على واتساب</a>
              </div>
            </div>
          ) : (
            <>
            <p className="text-[11px] text-slate-500 mb-2">بضاعة الوكيل الرسمي في مصر مسجلة وضريبتها صفر. الأجهزة اللي مش من وكيل عليها ضريبة استيراد، والمبلغ المكتوب جنبها تقريبي من جداول منشورة والرقم الملزم بيطلع من تطبيق «تليفوني» برقم IMEI. أكّد معانا على واتساب قبل الشراء.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {customerDevices.map((item) => (
                <DeviceCard key={item.id} item={item} isFocused={item.id === focusedDeviceId} />
              ))}
            </div>
            </>
          )}
          <section className="rounded-3xl border border-emerald-300/20 bg-gradient-to-l from-emerald-400/10 via-cyan-400/5 to-transparent p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">مش لاقي الجهاز اللي عايزه؟</h2>
              <p className="text-sm sm:text-base text-slate-300 mt-1">ابعتلنا اسم الموديل والمساحة على واتساب ونرد عليك بالمتاح والسعر.</p>
            </div>
            <a
              href={`https://wa.me/${SHOP_INFO.whatsapp}?text=${encodeURIComponent("عايز أسأل عن آيفون معين: ")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-center bg-gradient-to-l from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 px-8 py-4 rounded-2xl text-base font-extrabold shadow-lg shadow-emerald-500/20 transition"
            >
              ابعتلنا على واتساب
            </a>
          </section>
          <Services />
        </main>

        <div data-snow-floor="1" className="dt-bottom-bar fixed bottom-0 inset-x-0 z-40 sm:hidden bg-[#060a12]/95 backdrop-blur-xl border-t border-white/10 px-3 py-2.5 grid grid-cols-3 gap-2">
          <a href={`https://wa.me/${SHOP_INFO.whatsapp}?text=${encodeURIComponent("عايز أستفسر عن جهاز متاح")}`} target="_blank" rel="noreferrer" className="text-center bg-gradient-to-l from-emerald-400 to-emerald-500 text-slate-950 font-extrabold text-sm py-3 rounded-xl">واتساب</a>
          <a href={`tel:${SHOP_INFO.phones[0]}`} className="text-center bg-white/10 border border-white/15 text-white font-bold text-sm py-3 rounded-xl">اتصال</a>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Delta Technology Diamond Mall Hosary 6th of October")}`} target="_blank" rel="noreferrer" className="text-center bg-white/10 border border-white/15 text-white font-bold text-sm py-3 rounded-xl">الاتجاهات</a>
        </div>

        {/* نافذة تسجيل الدخول */}
        {showLoginModal && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-lg font-bold text-white">تسجيل دخول الموظفين / الإدارة</h2>
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <IconClose className="w-5 h-5" />
                </button>
              </div>

              {loginError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-xs p-3 rounded-xl text-center">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">البريد الإلكتروني</label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    placeholder="admin@delta.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white text-left focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">كلمة المرور</label>
                  <input
                    type="password"
                    required
                    dir="ltr"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white text-left focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold text-sm transition"
                >
                  {isLoggingIn ? "جاري الدخول..." : "تسجيل الدخول"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // 2. واجهة الموظفين (سيلز) والإدارة
  // ==========================================
  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="bg-slate-900/90 border-b border-slate-800 sticky top-0 z-30 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-cyan-500/10 border border-cyan-500/30 p-2.5 rounded-xl text-cyan-400">
              <IconPhone className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide text-white">{SHOP_INFO.name}</h1>
              <p className="text-xs text-slate-400">حسابات الأجهزة • {SHOP_INFO.address}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border ${
                isAdmin
                  ? "bg-amber-500/10 border-amber-500/40 text-amber-300"
                  : "bg-slate-800 border-slate-700 text-slate-300"
              }`}
            >
              <IconShield className="w-4 h-4" />
              <span>{isAdmin ? "مدير النظام" : "موظف مبيعات"}</span>
            </div>

            {isAdmin && (
              <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
                <button
                  onClick={() => setActiveTab("devices")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    activeTab === "devices" ? "bg-cyan-600 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  الأجهزة
                </button>
                <button
                  onClick={() => setActiveTab("audit")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    activeTab === "audit" ? "bg-amber-600 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  سجل الرقابة ({auditLogs.length})
                </button>
                <button
                  onClick={() => setActiveTab("leads")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    activeTab === "leads" ? "bg-emerald-600 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  طلبات التقييم ({leads.length})
                </button>
              </div>
            )}

            <button
              onClick={handleCSVExport}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition"
            >
              <IconDownload className="w-4 h-4" />
              <span>تصدير CSV</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleCSVImport}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition"
            >
              <IconUpload className="w-4 h-4" />
              <span>استيراد CSV</span>
            </button>

            <button
              onClick={openAddModal}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition"
            >
              <IconPlus className="w-4 h-4" />
              <span>إضافة جهاز</span>
            </button>

            <button
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-slate-700 transition"
            >
              <IconLogout className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded-xl text-sm">
            {errorMsg}
          </div>
        )}

        {/* ملخص الحركة والمبيعات */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
            <div className="text-xs text-slate-400 mb-1.5">إجمالي المبيعات</div>
            <p className="text-2xl font-bold text-emerald-400">
              {stats.totalRevenue.toLocaleString()} ج.م
            </p>
            <p className="text-xs text-slate-500 mt-1">قيمة الأجهزة المباعة فعلياً</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
            <div className="text-xs text-slate-400 mb-1.5">عدد الأجهزة المباعة</div>
            <p className="text-2xl font-bold text-white">{stats.soldCount} جهاز</p>
            <p className="text-xs text-slate-500 mt-1">من إجمالي {stats.totalDevices} مسجل</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
            <div className="text-xs text-slate-400 mb-1.5">عدد الأجهزة الحالية بالمخزن</div>
            <p className="text-2xl font-bold text-cyan-400">{stats.availableCount} جهاز</p>
            <p className="text-xs text-slate-500 mt-1">متاح للبيع</p>
          </div>
        </div>

        {/* توزيع الأرباح + متابعة صندوق رأس المال (للمدير فقط) */}
        {isAdmin ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-amber-500/30 p-5 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h2 className="text-sm font-bold text-amber-300">توزيع صافي أرباح المحل</h2>
                <span className="text-xs text-slate-400">نسبة 40% / 60%</span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
                  <div className="text-xs text-slate-400 mb-1">إجمالي الصافي</div>
                  <div className="text-lg font-bold text-white">
                    {stats.totalProfit.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
                  </div>
                </div>

                <div className="bg-slate-950/70 border border-cyan-500/20 p-3 rounded-xl">
                  <div className="text-xs text-cyan-400 mb-1">نصيب عبدو (40%)</div>
                  <div className="text-lg font-bold text-cyan-300">
                    {stats.abdoShare.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
                  </div>
                </div>

                <div className="bg-slate-950/70 border border-emerald-500/20 p-3 rounded-xl">
                  <div className="text-xs text-emerald-400 mb-1">نصيب الإدارة (60%)</div>
                  <div className="text-lg font-bold text-emerald-300">
                    {stats.adminShare.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-purple-500/30 p-5 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h2 className="text-sm font-bold text-purple-300">متابعة صندوق رأس المال</h2>
                {!isEditingCapital ? (
                  <button
                    onClick={() => setIsEditingCapital(true)}
                    className="text-xs text-slate-400 hover:text-white underline"
                  >
                    تعديل رأس المال الأصلي
                  </button>
                ) : (
                  <form onSubmit={handleSaveCapital} className="flex items-center gap-1.5">
                    <input
                      type="number"
                      value={capitalInput}
                      onChange={(e) => setCapitalInput(e.target.value)}
                      className="w-28 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                    />
                    <button type="submit" className="bg-purple-600 text-white text-xs px-2 py-1 rounded-lg">
                      حفظ
                    </button>
                  </form>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
                  <div className="text-xs text-slate-400 mb-1">رأس المال الأصلي</div>
                  <div className="text-lg font-bold text-white">
                    {originalCapital.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
                  </div>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
                  <div className="text-xs text-amber-400 mb-1">قيمة البضاعة (شراء)</div>
                  <div className="text-lg font-bold text-amber-300">
                    {stats.inventoryCost.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
                  </div>
                </div>

                <div className="bg-slate-950/70 border border-purple-500/20 p-3 rounded-xl">
                  <div className="text-xs text-purple-300 mb-1">الكاش المتبقي</div>
                  <div className="text-lg font-bold text-purple-300">
                    {stats.remainingCapitalCash.toLocaleString()} <span className="text-xs font-normal">ج.م</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    بالأرباح: {stats.totalCashInHand.toLocaleString()} ج.م
                  </div>
                </div>
              </div>
            </div>

            {OTHER_ACCOUNTS.map((acc) => {
              const oa = stats.otherByAccount[acc] || { soldCount: 0, availableCount: 0, due: 0, profit: 0, stockCost: 0 };
              const labels = OTHER_ACCOUNT_LABELS[acc] || { due: `مستحق لـ${acc}`, cost: `بتكلفة ${acc}` };
              return (
            <div key={acc} className="bg-slate-900 border border-amber-500/30 p-5 rounded-2xl space-y-3">
              <div className="border-b border-slate-800 pb-2.5">
                <h2 className="text-sm font-bold text-amber-300">حساب {acc} (منفصل عن رأس المال والأرباح)</h2>
                <p className="text-[11px] text-slate-500 mt-1">أجهزة حساب {acc} مش داخلة في رأس المال ولا في توزيع 40/60.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
                  <div className="text-xs text-slate-400 mb-1">متاح</div>
                  <div className="text-lg font-bold text-white">{oa.availableCount} جهاز</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{labels.cost}: {oa.stockCost.toLocaleString()} ج.م</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
                  <div className="text-xs text-slate-400 mb-1">اتباع</div>
                  <div className="text-lg font-bold text-white">{oa.soldCount} جهاز</div>
                </div>
                <div className="bg-slate-950/70 border border-amber-500/20 p-3 rounded-xl">
                  <div className="text-xs text-amber-400 mb-1">{labels.due}</div>
                  <div className="text-lg font-bold text-amber-300">{oa.due.toLocaleString()} <span className="text-xs font-normal">ج.م</span></div>
                </div>
                <div className="bg-slate-950/70 border border-emerald-500/20 p-3 rounded-xl">
                  <div className="text-xs text-emerald-400 mb-1">ربح الزيادة</div>
                  <div className="text-lg font-bold text-emerald-300">{oa.profit.toLocaleString()} <span className="text-xs font-normal">ج.م</span></div>
                </div>
              </div>
            </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-slate-900/50 border border-slate-800/80 p-4 rounded-2xl flex items-center justify-center text-slate-500 text-sm gap-2">
            <IconLock className="w-4 h-4" />
            <span>بيانات رأس المال وتوزيع الأرباح محجوبة لحساب المبيعات</span>
          </div>
        )}

        {/* تبويب سجل الرقابة للمدير */}
        {isAdmin && activeTab === "audit" ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-amber-300">سجل رقابة حركات الموظفين والإدارة</h2>
              <span className="text-xs text-slate-400">آخر {auditLogs.length} حركة</span>
            </div>
            {auditBroken && (
              <div className="px-4 py-3 bg-amber-500/10 border-b border-amber-500/30 text-amber-200 text-xs leading-relaxed">
                سجل الرقابة مش بيحفظ الحركات دلوقتي: قاعدة البيانات بترفض الكتابة. الحركات اللي بتتعمل مش بتتسجل لحد ما الصلاحيات تتظبط، والقائمة الفاضية تحت مش معناها إن مفيش حركات حصلت.
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-medium">المستخدم</th>
                    <th className="py-3 px-4 font-medium">الحركة</th>
                    <th className="py-3 px-4 font-medium">الجهاز</th>
                    <th className="py-3 px-4 font-medium">التفاصيل</th>
                    <th className="py-3 px-4 font-medium">الوقت والتاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        لا توجد حركات مسجلة في سجل الرقابة حتى الآن.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-xs text-cyan-300">{log.actorEmail}</td>
                        <td className="py-3 px-4 font-semibold text-white">{log.actionType}</td>
                        <td className="py-3 px-4 text-slate-200">{log.deviceName}</td>
                        <td className="py-3 px-4 text-xs text-slate-400">{log.details || "—"}</td>
                        <td className="py-3 px-4 text-xs text-slate-400">{formatAuditDate(log.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : isAdmin && activeTab === "leads" ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-emerald-300">طلبات التقييم من الموقع</h2>
              <span className="text-xs text-slate-400">آخر {leads.length} طلب</span>
            </div>
            {leadsState === "denied" && (
              <div className="px-4 py-3 bg-amber-500/10 border-b border-amber-500/30 text-amber-200 text-xs leading-relaxed">
                الطلبات مش ظاهرة لسه: قاعدة البيانات بترفض القراءة للحساب ده. أول ما قاعدة القراءة للأدمن تتظبط، الطلبات اللي بتتسجل من فورم التقييم هتظهر هنا.
              </div>
            )}
            {leadsState === "loading" ? (
              <div className="py-12 text-center text-slate-400 text-sm">جاري تحميل الطلبات...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-medium">الوقت</th>
                      <th className="py-3 px-4 font-medium">الجهاز</th>
                      <th className="py-3 px-4 font-medium">العرض</th>
                      <th className="py-3 px-4 font-medium">الحالة</th>
                      <th className="py-3 px-4 font-medium">ملاحظات العميل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {leads.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-500">
                          مفيش طلبات تقييم متسجلة لحد الآن.
                        </td>
                      </tr>
                    ) : (
                      leads.map((l) => (
                        <tr key={l.id} className="hover:bg-slate-800/40">
                          <td className="py-3 px-4 text-xs text-slate-400">{formatLeadDate(l.at)}</td>
                          <td className="py-3 px-4 text-slate-200">
                            <span className="font-semibold text-white">{l.model} {l.storage}GB</span>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {l.tax === "exempt" ? "معفي من الضريبة" : l.tax === "taxed" ? "عليه ضريبة" : "الضريبة مش معروفة"}
                              {" · "}بطارية {l.battery}%
                              {l.backReplaced ? " · ظهر متغيّر" : ""}
                              {l.screenReplaced ? " · شاشة متغيّرة" : ""}
                              {l.noBox ? " · بدون كرتونة" : ""}
                              {l.otherDefect ? " · فيه عيب" : ""}
                              {l.blocked ? " · مكبوت" : ""}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-bold text-emerald-300">
                            {Number(l.low) > 0
                              ? `${Number(l.low).toLocaleString("en-US")} – ${Number(l.high).toLocaleString("en-US")} ج.م`
                              : "محتاج فحص"}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-300">
                            {l.status === "ok" ? "اتقيّم" : l.status === "blocked" ? "مكبوت" : "محتاج فحص"}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-400 max-w-[22rem]">{l.notes || "—"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* شريط البحث والفلترة (الحالة + النوع) */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <span className="text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2">
                    <IconSearch className="w-5 h-5" />
                  </span>
                  <input
                    type="text"
                    placeholder="ابحث باسم الجهاز، المواصفات، السيريال، أو الملاحظات..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-11 pl-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {["all", "متاح", "مباع", "صيانة"].map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition ${
                        statusFilter === status
                          ? "bg-cyan-600 border-cyan-500 text-white"
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {status === "all" ? "الكل" : status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 ml-1">النوع:</span>
                {["all", ...DEVICE_TYPES].map((type) => (
                  <button
                    key={type}
                    onClick={() => setTypeFilter(type)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                      typeFilter === type
                        ? "bg-slate-700 border-cyan-500/60 text-cyan-300"
                        : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {type === "all" ? "الكل" : type}
                  </button>
                ))}
              </div>
            </div>

            {/* جدول الأجهزة */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              {dataLoading ? (
                <div className="py-12 text-center text-slate-400 text-sm">جاري تحميل الأجهزة...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-3.5 px-3 font-medium w-12 text-center">م</th>
                        <th className="py-3.5 px-4 font-medium">الجهاز والنوع</th>
                        {isAdmin && <th className="py-3.5 px-4 font-medium">سعر الشراء</th>}
                        <th className="py-3.5 px-4 font-medium">سعر البيع المتوقع</th>
                        <th className="py-3.5 px-4 font-medium">سعر البيع</th>
                        <th className="py-3.5 px-4 font-medium">حالة الجهاز (مواصفات)</th>
                        {isAdmin && <th className="py-3.5 px-4 font-medium">صافي ربح الجهاز</th>}
                        <th className="py-3.5 px-4 font-medium">الحالة</th>
                        <th className="py-3.5 px-4 font-medium">ملاحظات</th>
                        <th className="py-3.5 px-4 font-medium text-center">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {filteredDevices.length === 0 ? (
                        <tr>
                          <td colSpan={isAdmin ? 10 : 8} className="py-12 text-center text-slate-500">
                            لا توجد أجهزة مطابقة حالياً.
                          </td>
                        </tr>
                      ) : (
                        filteredDevices.map((item, idx) => {
                          const profit = (Number(item.sellPrice) || 0) - (Number(item.buyPrice) || 0);
                          return (
                            <tr key={item.id} className="hover:bg-slate-800/40 transition">
                              <td className="py-3.5 px-3 text-center text-slate-500 font-mono text-xs">
                                {idx + 1}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-white">{item.deviceName}</span>
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                    {item.deviceType || "موبايل"}
                                  </span>
                                  {isAdmin && isOtherAccount(item) && (
                                    <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">{item.clientOrSupplier}</span>
                                  )}
                                </div>
                                {item.imei && (
                                  <div className="text-[11px] font-mono text-slate-500">IMEI: {item.imei}</div>
                                )}
                              </td>
                              {isAdmin && (
                                <td className="py-3.5 px-4 text-slate-300">
                                  {Number(item.buyPrice || 0).toLocaleString()} ج.م
                                </td>
                              )}
                              <td className="py-3.5 px-4 text-slate-400">
                                {Number(item.expectedSellPrice) > 0
                                  ? `${Number(item.expectedSellPrice).toLocaleString()} ج.م`
                                  : "—"}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-white">
                                {Number(item.sellPrice) > 0
                                  ? `${Number(item.sellPrice).toLocaleString()} ج.م`
                                  : "—"}
                              </td>
                              <td className="py-3.5 px-4 text-slate-300 text-xs">
                                {item.specs || item.storage || "—"}
                              </td>
                              {isAdmin && (
                                <td
                                  className={`py-3.5 px-4 font-semibold ${
                                    item.status === "مباع"
                                      ? profit >= 0
                                        ? "text-emerald-400"
                                        : "text-red-400"
                                      : "text-slate-500"
                                  }`}
                                >
                                  {item.status === "مباع" ? `${profit.toLocaleString()} ج.م` : "—"}
                                </td>
                              )}
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                                    item.status === "متاح"
                                      ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                                      : item.status === "مباع"
                                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                      : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-400 text-xs">
                                {item.notes || "—"}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center justify-center gap-1.5">
                                  {item.status === "متاح" && (
                                    <>
                                      <button
                                        onClick={() => openQuickSellModal(item)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                                      >
                                        <IconTag className="w-3.5 h-3.5" />
                                        <span>بيع</span>
                                      </button>
                                      <button
                                        onClick={() => handleCopyDeviceLink(item.id)}
                                        title="نسخ رابط الجهاز للعميل"
                                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs border border-slate-700 transition"
                                      >
                                        <IconLink className="w-3.5 h-3.5" />
                                        <span>{copiedId === item.id ? "تم النسخ" : "رابط"}</span>
                                      </button>
                                    </>
                                  )}

                                  {item.status === "مباع" && (
                                    <button
                                      onClick={() => setInvoiceItem(item)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition"
                                    >
                                      <IconPrint className="w-3.5 h-3.5" />
                                      <span>فاتورة</span>
                                    </button>
                                  )}

                                  <button
                                    onClick={() => openEditModal(item)}
                                    title="تعديل"
                                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                                  >
                                    <IconEdit className="w-4 h-4" />
                                  </button>

                                  {isAdmin && (
                                    <button
                                      onClick={() => handleDelete(item)}
                                      title="حذف"
                                      className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition"
                                    >
                                      <IconTrash className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* نافذة «بيع» السريعة */}
      {sellingItem && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">تسجيل بيع جهاز</h2>
                <p className="text-xs text-emerald-400">
                  {sellingItem.deviceName} • {sellingItem.deviceType || "موبايل"}
                </p>
              </div>
              <button
                onClick={() => setSellingItem(null)}
                className="text-slate-400 hover:text-white"
              >
                <IconClose className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmQuickSell} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">سعر البيع (ج.م) *</label>
                <input
                  type="number"
                  required
                  autoFocus
                  placeholder="اكتب سعر البيع"
                  value={quickSellPrice}
                  onChange={(e) => setQuickSellPrice(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-base font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">ملحقات / ضمان (للفاتورة)</label>
                <input
                  type="text"
                  placeholder="مثال: كرتونة / شاحن / ضمان 14 يوم"
                  value={quickSellAccessories}
                  onChange={(e) => setQuickSellAccessories(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">ملاحظات البيع (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثال: كاش / اسم العميل..."
                  value={quickSellNotes}
                  onChange={(e) => setQuickSellNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSellingItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSellingSaving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                >
                  {isSellingSaving ? "جاري الحفظ..." : "تأكيد البيع"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نافذة إضافة / تعديل جهاز */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editingItem ? "تعديل بيانات الجهاز" : "تسجيل جهاز جديد"}
              </h2>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <IconClose className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDevice} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">اسم الجهاز *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: 13 pro max"
                    value={formData.deviceName}
                    onChange={(e) => setFormData({ ...formData, deviceName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">نوع الجهاز *</label>
                  <select
                    required
                    value={formData.deviceType}
                    onChange={(e) => setFormData({ ...formData, deviceType: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {DEVICE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">حالة الجهاز (مواصفات) *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: 256GB بطارية 89% كسر زيرو"
                  value={formData.specs}
                  onChange={(e) => setFormData({ ...formData, specs: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {isAdmin && (
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">سعر الشراء (ج.م) *</label>
                    <input
                      type="number"
                      required
                      value={formData.buyPrice}
                      onChange={(e) => setFormData({ ...formData, buyPrice: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">سعر البيع المتوقع *</label>
                  <input
                    type="number"
                    required
                    value={formData.expectedSellPrice}
                    onChange={(e) => setFormData({ ...formData, expectedSellPrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className={isAdmin ? "" : "sm:col-span-2"}>
                  <label className="block text-xs text-slate-400 mb-1">سعر البيع الفعلي</label>
                  <input
                    type="number"
                    value={formData.sellPrice}
                    onChange={(e) => setFormData({ ...formData, sellPrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">IMEI / السيريال *</label>
                  <input
                    type="text"
                    required
                    placeholder="السيريال أو IMEI"
                    value={formData.imei}
                    onChange={(e) => setFormData({ ...formData, imei: e.target.value })}
                    className={`w-full bg-slate-950 border rounded-xl px-3 py-2 text-sm text-white font-mono ${
                      duplicateImeiDevice ? "border-red-500" : "border-slate-800"
                    }`}
                  />
                  {duplicateImeiDevice && (
                    <p className="text-[11px] text-red-400 mt-1">
                      تنبيه: هذا السيريال/IMEI مسجل بالفعل على "{duplicateImeiDevice.deviceName}"!
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">حالة البيع *</label>
                  <select
                    required
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="متاح">متاح</option>
                    <option value="مباع">مباع</option>
                    <option value="صيانة">صيانة</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">مصدر الجهاز / الضريبة (بيظهر للعميل)</label>
                <select
                  value={formData.deviceSource || ""}
                  onChange={(e) => setFormData({ ...formData, deviceSource: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value="">تلقائي حسب الماركة</option>
                  <option value="agent">وكيل رسمي (ضريبة صفر)</option>
                  <option value="exempt">معفي</option>
                  <option value="no-agent">بدون وكيل (عليه ضريبة)</option>
                  <option value="unknown">مش معروفة</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">تلقائي معناه: الماركة اللي ليها وكيل رسمي في مصر تتحسب وكيل — لكن المستعمل مايتحسبش وكيل رسمي لوحده، حالته تبقى «مش معروفة» لحد ما تتأكد من تليفوني بالـIMEI.</p>
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">حساب الجهاز (داخلي، مش بيظهر للعملاء)</label>
                  <select
                    value={OTHER_ACCOUNTS.includes(formData.clientOrSupplier) ? formData.clientOrSupplier : "عبدو"}
                    onChange={(e) => setFormData({ ...formData, clientOrSupplier: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="عبدو">المحل (رأس المال)</option>
                    <option value="بيكا">حساب بيكا (منفصل)</option>
                    <option value="الهواري">حساب الهواري (منفصل)</option>
                    <option value="تك لاين">حساب تك لاين Tech line (منفصل)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-400 mb-1">ملحقات / ضمان (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثال: كرتونة / شاحن / ضمان 14 يوم"
                  value={formData.accessories}
                  onChange={(e) => setFormData({ ...formData, accessories: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">ملاحظات (اختياري)</label>
                <input
                  type="text"
                  placeholder="أي تفاصيل إضافية..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نافذة فاتورة البيع وشروط الضمان (14 يوم وعدم المسؤولية عن الضرائب) */}
      {invoiceItem && printRoot && createPortal(
        <div className="dt-invoice-overlay fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="dt-invoice bg-white text-slate-900 rounded-2xl w-full max-w-xl p-6 md:p-8 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-wide text-slate-950">{SHOP_INFO.name}</h2>
                <p className="text-xs text-slate-600 mt-1">{SHOP_INFO.address}</p>
                <p className="text-xs text-slate-600 mt-0.5" dir="ltr">
                  {SHOP_INFO.phones.join("  •  ")}
                </p>
              </div>
              <div className="text-left">
                <span className="inline-block bg-slate-900 text-white text-xs font-bold px-3 py-1 rounded-lg">
                  فاتورة بيع
                </span>
                <p className="text-xs text-slate-500 mt-1.5">
                  التاريخ: {new Date().toLocaleDateString("ar-EG")}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">الجهاز:</span>
                <span className="font-bold text-slate-900">
                  {invoiceItem.deviceName} ({invoiceItem.deviceType || "موبايل"})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">المواصفات:</span>
                <span className="font-medium text-slate-800">{invoiceItem.specs || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">السيريال / IMEI:</span>
                <span className="font-mono text-xs text-slate-800">{invoiceItem.imei || "—"}</span>
              </div>
              {invoiceItem.accessories && (
                <div className="flex justify-between">
                  <span className="text-slate-500">الملحقات:</span>
                  <span className="font-medium text-slate-800">{invoiceItem.accessories}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base">
                <span className="font-bold text-slate-900">الإجمالي المطلوب:</span>
                <span className="font-extrabold text-slate-950">
                  {Number(invoiceItem.sellPrice || 0).toLocaleString()} ج.م
                </span>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
              <h3 className="text-xs font-bold text-slate-900">شروط الضمان وإخلاء المسؤولية:</h3>
              <ul className="list-disc pr-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                {INVOICE_TERMS.map((term, i) => (
                  <li key={i}>{term}</li>
                ))}
              </ul>
            </div>

            <div className="dt-invoice-actions flex items-center justify-between pt-2 gap-2">
              <button
                onClick={() => setInvoiceItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-semibold"
              >
                إغلاق
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                <IconPrint className="w-4 h-4" />
                <span>طباعة الفاتورة</span>
              </button>
            </div>
          </div>
        </div>,
        printRoot
      )}
    </div>
  );
    }



