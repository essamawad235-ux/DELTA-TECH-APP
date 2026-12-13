// رابط ثابت لكل جهاز: /phones/iphone-13-128gb
// نفس الدالة مستخدمة في الواجهة وفي scripts/prerender.js — لازم تفضل متطابقة.
export function deviceSlug(item) {
  const specs = String((item && item.specs) || "");
  const storage = (specs.match(/(\d{2,4})\s*(جيجا|جيجابايت|GB|G\b)/i) || [])[1] || "";
  let base = String((item && item.deviceName) || "")
    .toLowerCase()
    .replace(/iphone/i, "iphone ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!base) base = "device";
  const suffix = storage ? `-${storage}gb` : "";
  const slug = (base + suffix).replace(/-+/g, "-").slice(0, 70).replace(/-+$/, "");
  return slug || "device";
}

// بيضمن إن كل جهاز ليه رابط مختلف لو الموديل والمساحة اتكرروا
export function buildSlugMap(items) {
  const used = {};
  const map = {};
  (items || []).forEach((item) => {
    const base = deviceSlug(item);
    used[base] = (used[base] || 0) + 1;
    map[item.id] = used[base] === 1 ? base : `${base}-${used[base]}`;
  });
  return map;
}
