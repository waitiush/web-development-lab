// =========================================================
// Лаб 10 / 2-р даалгавар — js/photoTools.js
// 8 функц. for / while ХЭРЭГЛЭХГҮЙ — зөвхөн массивын method.
// Оролтын массивыг ӨӨРЧЛӨХГҮЙ, үргэлж ШИНЭ массив буцаана.
//
// Зургийн хэлбэр: { id, title, place, date: "ЖЖЖЖ-СС-ӨӨ", likes, tags: [...], src }
// =========================================================
"use strict";
// utils.js-ийн clamp хэрэглэнэ (utils.js өмнө ачаалагдсан байх ёстой)

/** Газраар шүүнэ. place хоосон эсвэл "all" бол бүгдийг (хуулбар) буцаана. */
const byPlace = (photos, place) =>
  !place || place === "all" ? [...photos] : photos.filter((p) => p.place === place);

/** Тагтай зургуудыг шүүнэ. */
const withTag = (photos, tag) => photos.filter((p) => (p.tags ?? []).includes(tag));

/** Гарчиг, газар, тагаас том/жижиг үсэг ялгахгүй хайна.
 *  Хоосон эсвэл зөвхөн зайтай хайлт → бүгдийг (хуулбар) буцаана. */
const searchPhotos = (photos, query) => {
  const q = String(query ?? "").trim().toLowerCase();
  if (q === "") return [...photos];
  return photos.filter((p) =>
    [p.title, p.place, ...(p.tags ?? [])].some((text) => text.toLowerCase().includes(q))
  );
};

/** like-аар буурахаар эрэмбэлнэ (тэнцүү бол анхны дараалал хадгалагдана). */
const sortByLikes = (photos) => photos.toSorted((a, b) => b.likes - a.likes);

/** Огноогоор эрэмбэлнэ. order: "desc" (шинэ нь түрүүлж, анхдагч) эсвэл "asc". */
const sortByDate = (photos, order = "desc") =>
  photos.toSorted((a, b) =>
    order === "asc" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)
  );

/** like хамгийн олон n зураг (анхдагч 3). */
const topLiked = (photos, n = 3) => sortByLikes(photos).slice(0, clamp(n, 0, photos.length));

/** Давхцалгүй газруудын жагсаалт (анх гарсан дарааллаар). */
const uniquePlaces = (photos) => [...new Set(photos.map((p) => p.place))];

/** Давхцалгүй тагуудын жагсаалт. */
const uniqueTags = (photos) => [...new Set(photos.flatMap((p) => p.tags ?? []))];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { byPlace, withTag, searchPhotos, sortByLikes, sortByDate, topLiked, uniquePlaces, uniqueTags };
}
