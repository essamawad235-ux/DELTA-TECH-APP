// بيانات المحل — مصدر واحد للواجهة ولتوليد صفحات الموقع قبل الرندر (scripts/prerender.js).
// أي رقم أو عنوان هنا بيظهر في الموقع وفي الـ structured data، فالتعديل هنا بس.
const SHOP_INFO = {
  name: "DELTA TECHNOLOGY",
  nameAr: "دلتا تكنولوجي",
  address: "مول دايموند، الدور الأول علوي، الحصري، 6 أكتوبر",
  street: "ميدان الحصري، مول دايموند",
  city: "6 أكتوبر",
  region: "الجيزة",
  country: "EG",
  postalCode: "3232030",
  phones: ["01111860871", "01121410749"],
  whatsapp: "201111860871",
  // مواعيد العمل: لسه مستنية تأكيد عصام. القيمة null = البلوك مش بيظهر خالص، مش بنخمّن.
  hours: null,
  hoursNote: null,
  geo: { lat: 29.9756184, lng: 30.9449228 },
  // رابط خرائط جوجل لمول دايموند (place_id حقيقي) — الاتجاهات بتفتح على المول مش على دبوس نص العنوان
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Diamond+Mall&query_place_id=ChIJ0YpjTfhWWBQRC5rMZc5rKbc",
  mapsDirections: "https://www.google.com/maps/dir/?api=1&destination=29.9756184,30.9449228&destination_place_id=ChIJ0YpjTfhWWBQRC5rMZc5rKbc",
  instagram: "https://www.instagram.com/delta_tech_st0re_",
  siteUrl: "https://delta-tech-app.vercel.app",
};

export default SHOP_INFO;
