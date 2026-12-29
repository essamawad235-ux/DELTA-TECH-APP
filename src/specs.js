// يفصل نص المواصفات اللي جاي من قوائم الموردين (زي "256G،جديد،ABM،بعلبة")
// لشارات منفصلة، ويترجم رموز التجار للي الزبون العادي يفهمه.
// كل كلمة مش معروفة بتظهر زي ما هي — مفيش حاجة بتتشال من الكارت.

const TONES = { neutral: "neutral", good: "good", warn: "warn", info: "info" };

const b = (label, tone, rank, hint) => ({ label, tone: tone || TONES.neutral, rank: rank || 90, hint: hint || "" });

const storageLabel = (n) => `${n}GB`;
const ramLabel = (n) => `رام ${n}`;
const batteryTone = (pct) => (pct >= 90 ? TONES.good : pct >= 80 ? TONES.neutral : TONES.warn);

// "ABM" في قوائم الموردين = موزع آبل الرسمي في مصر (Arab Business Machine)،
// و"ABMcare" و"Tradline" نفس العائلة: بضاعة وكيل رسمي، مش استيراد شخصي.
const AGENT_HINT = "موزع آبل الرسمي في مصر";

const RULES = [
  // شاشة/ضهر متغيرين (مركّبة قبل المفردة)
  [/بطارية\s*و\s*شاشة\s*متغيرين|شاشة\s*و\s*بطارية\s*متغيرين/i, () => b("البطارية والشاشة متغيرين", TONES.warn, 40)],
  [/ضهر\s*و\s*شاشة\s*متغيرين|شاشة\s*و\s*ضهر\s*متغيرين/i, () => b("الضهر والشاشة متغيرين", TONES.warn, 40)],
  [/مغير\s*شاشة\s*انسل|شاشة\s*انسل\s*متغيرة?/i, () => b("شاشة انسل متغيرة", TONES.warn, 41)],
  [/مغير\s*شاشة|شاشة\s*متغيرة?/i, () => b("شاشة متغيرة", TONES.warn, 41)],
  [/مغير\s*ضهر\s*اصلي\s*خلع|مغير\s*ضهر|ضهر\s*متغير/i, () => b("ضهر متغير", TONES.warn, 41)],
  [/مش\s*مغير/i, () => b("مش مغير", TONES.good, 42)],

  // عيوب ظاهرة
  [/خبطة\s*في\s*الفريم|خبطة\s*في\s*الاطار/i, () => b("خبطة في الفريم", TONES.warn, 43)],
  [/بقعة\s*في\s*الشاشة/i, () => b("بقعة في الشاشة", TONES.warn, 43)],
  [/face\s*id\s*لا\s*يعمل|face\s*id\s*مش\s*شغال/i, () => b("Face ID لا يعمل", TONES.warn, 43)],
  [/خدوش/i, () => b("خدوش", TONES.warn, 43)],
  [/مفيهوش\s*عيوب/i, () => b("مفيهوش عيوب", TONES.good, 44)],

  // الضريبة
  // توكن الإدارة: «المصدر: وكيل» أو «المصدر: بدون وكيل» — بيتحدد لكل جهاز من لوحة التحكم
  [/المصدر\s*:\s*بدون\s*وكيل/i, () => b("بدون وكيل", TONES.warn, 69)],
  [/المصدر\s*:\s*وكيل/i, () => b("وكيل رسمي", TONES.good, 69)],
  [/المصدر\s*:\s*معفي|المصدر\s*:\s*معفى/i, () => b("معفي من الضريبة", TONES.good, 69)],
  [/المصدر\s*:\s*مش\s*معروفة/i, () => b("الضريبة مش معروفة", TONES.warn, 69)],
  [/الضريبة\s*لسه\s*مشتغلتش|الضريبة\s*لم\s*تعمل/i, () => b("الضريبة لسه مش متظبطة", TONES.warn, 70)],
  [/معفي\s*من\s*الضريبة|معفى\s*من\s*الضريبة|معفي|معفى/i, () => b("معفي ضريبة", TONES.good, 70)],
  [/عليه\s*ضريبة|عليها\s*ضريبة|علية\s*ضريبة/i, () => b("عليه ضريبة", TONES.neutral, 70)],
  [/فتر[هة]\s*سماح\s*شهرين|فترة\s*سماح/i, () => b("فترة سماح شهرين", TONES.info, 71)],

  // العلبة
  [/بدون\s*كرتونة|بدون\s*علبة|non\s*box|no\s*box/i, () => b("بدون علبة", TONES.neutral, 50)],
  [/بالكرتونة|بالعلبة|بعلبة|with\s*box/i, () => b("بالعلبة", TONES.good, 50)],

  // الشريحة
  [/e-?\s*sim/i, () => b("e-SIM", TONES.info, 60)],
  [/شريحتين|شريحتان|2\s*شرائح/i, () => b("شريحتين", TONES.info, 60)],
  [/شريحة|شريحه/i, () => b("شريحة", TONES.info, 60)],

  // الوكيل الرسمي
  [/abm\s*care\s*\+\s*trad\s*line|abmcare\+tradline/i, () => b("وكيل رسمي", TONES.info, 80, `${AGENT_HINT} (ABM + Tradline)`)],
  [/abm\s*care|abmcare/i, () => b("وكيل رسمي", TONES.info, 80, `${AGENT_HINT} (ABM)`)],
  [/trad\s*line|tradline/i, () => b("وكيل رسمي", TONES.info, 80, `${AGENT_HINT} (Tradline)`)],
  [/(^|[^a-z])abm([^a-z]|$)/i, () => b("وكيل رسمي", TONES.info, 80, `${AGENT_HINT} (ABM)`)],
  [/switch\s*plus|سويتش\s*بلس/i, () => b("وكيل رسمي", TONES.info, 80, `${AGENT_HINT} (Switch Plus)`)],

  // الحالة
  [/مستعمل\s*[-–]?\s*حالة\s*جيدة/i, () => b("مستعمل - حالة جيدة", TONES.neutral, 20)],
  [/حالة\s*ممتازة|زي\s*الجديد/i, () => b("حالة ممتازة", TONES.good, 20)],
  [/حالة\s*جيدة/i, () => b("حالة جيدة", TONES.neutral, 20)],
  [/حالة\s*مقبولة/i, () => b("حالة مقبولة", TONES.warn, 20)],
  [/جديد/i, () => b("جديد", TONES.good, 20)],
  [/مستعمل/i, () => b("مستعمل", TONES.neutral, 20)],

  // البطارية والدورات
  [/بطارية\s*(\d{1,3})\s*%/, (m) => b(`بطارية ${m[1]}%`, batteryTone(Number(m[1])), 30)],
  [/(\d{1,4})\s*\/\s*(\d{1,4})\s*دورة/, (m) => b(`${m[1]}/${m[2]} دورة`, TONES.neutral, 31)],
  [/(\d{1,4})\s*دورة|(\d{1,4})\s*cycles?/i, (m) => b(`${m[1] || m[2]} دورة`, TONES.neutral, 31)],

  // الذاكرة والرام
  [/(\d{1,4})\s*(?:gb|g)\s*\/\s*(\d{1,3})\s*ram/i, (m) => [b(storageLabel(m[1]), TONES.neutral, 10), b(ramLabel(m[2]), TONES.neutral, 11)]],
  [/(\d{1,3})\s*\/\s*(\d{1,4})\s*(?:gb|g)(?![a-z])/i, (m) => [b(storageLabel(m[2]), TONES.neutral, 10), b(ramLabel(m[1]), TONES.neutral, 11)]],
  [/رام\s*(\d{1,3})\s*(?:جيجا|gb|g)?/i, (m) => b(ramLabel(m[1]), TONES.neutral, 11)],
  [/(\d{1,4})\s*(?:gb|g)(?![a-z])/i, (m) => b(storageLabel(m[1]), TONES.neutral, 10)],
  [/(\d{1,4})\s*جيجا/i, (m) => b(storageLabel(m[1]), TONES.neutral, 10)],

  // مقاس الساعة
  [/(\d{2})\s*mm(?![a-z])/i, (m) => b(`${m[1]}mm`, TONES.neutral, 12)],
];

const clean = (s) =>
  String(s || "")
    .replace(/[\u200e\u200f\u202a-\u202e]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,،:;/\-–—]+|[\s.,،:;/\-–—]+$/g, "")
    .trim();

export function parseSpecs(raw) {
  const found = [];
  if (!raw) return found;

  // اللون بيتعرض كدائرة لون جنب اسم الجهاز، مش شارة
  let text = String(raw).replace(/اللون\s*:\s*[^،,]+/g, "،");

  const segments = text.split(/[،,\n]+/);
  for (const seg of segments) {
    let rest = ` ${seg} `;
    if (!clean(rest)) continue;

    let guard = 0;
    while (guard++ < 40) {
      let hit = false;
      for (const [re, build] of RULES) {
        const m = rest.match(re);
        if (!m || !m[0]) continue;
        const made = build(m);
        (Array.isArray(made) ? made : [made]).forEach((x) => x && found.push(x));
        rest = rest.replace(m[0], " ");
        hit = true;
        break;
      }
      if (!hit) break;
    }

    // اللي فاضل ومش معروف بيظهر زي ما هو
    const leftover = clean(rest);
    if (leftover && !/^[.\-–—:;]*$/.test(leftover)) found.push(b(leftover, TONES.neutral, 95));
  }

  // ترتيب بالأهم للزبون: المساحة، الحالة، البطارية، العيوب، وبعدين الباقي
  const seen = new Set();
  return found
    .filter((x) => {
      const key = `${x.label}|${x.rank}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, z) => a.rank - z.rank);
}

export const TONE_CLASS = {
  neutral: "bg-white/[0.07] text-slate-300 border-white/10",
  good: "bg-emerald-400/10 text-emerald-200 border-emerald-300/25",
  warn: "bg-amber-400/10 text-amber-200 border-amber-300/30",
  info: "bg-cyan-400/10 text-cyan-200 border-cyan-300/25",
};
