// =========================================================
// Лаб 11 — js/search.js: хайлт (Лаб 10-ын searchPhotos)
// Гарчиг, газар, тагаас том/жижиг үсэг ялгахгүй хайна.
// Хоосон эсвэл зөвхөн зайтай хайлт → бүгдийг (хуулбар) буцаана.
// =========================================================
"use strict";

const searchPhotos = (photos, query) => {
  const q = String(query ?? "").trim().toLowerCase();
  if (q === "") return [...photos];
  return photos.filter((p) =>
    [p.title, p.place, ...(p.tags ?? [])].some((text) => text.toLowerCase().includes(q))
  );
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { searchPhotos };
}
