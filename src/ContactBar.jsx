import React from "react";
import SHOP_INFO from "./shopInfo.mjs";
import { deviceSlug } from "./slug.mjs";

// شريط ثابت تحت الشاشة على الموبايل: واتساب بالجهاز اللي الزائر واقف عليه، اتصال، واتجاهات.
export function ContactBar({ device }) {
  const name = device ? String(device.deviceName || "").trim() : "";
  const priceNum = device ? Number(device.expectedSellPrice) || 0 : 0;
  const link = device ? `${SHOP_INFO.siteUrl}/phones/${deviceSlug(device)}` : SHOP_INFO.siteUrl;
  const text = device
    ? `مرحباً ${SHOP_INFO.name}، عايز أسأل عن ${name}${priceNum ? ` بسعر ${priceNum.toLocaleString("en-US")} ج.م` : ""}\n${link}`
    : `عايز أعرف الأجهزة المتاحة عندكم\n${SHOP_INFO.siteUrl}`;
  const wa = `https://wa.me/${SHOP_INFO.whatsapp}?text=${encodeURIComponent(text)}`;

  return (
    <div
      dir="rtl"
      className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#060a12]/95 backdrop-blur px-3 pt-2"
      style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}
    >
      <div className="grid grid-cols-3 gap-2">
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-emerald-400 to-emerald-500 text-slate-950 text-sm font-extrabold py-3"
        >
          واتساب
        </a>
        <a
          href={`tel:${SHOP_INFO.phones[0]}`}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] text-white text-sm font-bold py-3"
        >
          اتصل بينا
        </a>
        <a
          href={SHOP_INFO.mapsDirections}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] text-white text-sm font-bold py-3"
        >
          الاتجاهات
        </a>
      </div>
    </div>
  );
}

export default ContactBar;
