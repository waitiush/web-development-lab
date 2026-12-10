// =========================================================
// Лаб 10 / 3-р даалгавар — js/objectTools.js
// 8 функц (+ нэмэлт groupByPlace). spread, destructuring, rest ашиглана.
// Оролтын объект, массивыг ӨӨРЧЛӨХГҮЙ — үргэлж шинэ объект буцаана.
// =========================================================
"use strict";

/** like нэмсэн ШИНЭ зураг (+1). */
const likePhoto = (photo) => ({ ...photo, likes: (photo.likes ?? 0) + 1 });

/** Таг нэмнэ (давхцвал нэмэхгүй). Шинэ зураг, шинэ tags массив. */
const addTag = (photo, tag) => {
  const tags = photo.tags ?? [];
  return { ...photo, tags: tags.includes(tag) ? [...tags] : [...tags, tag] };
};

/** Таг хасна. */
const removeTag = (photo, tag) => ({
  ...photo,
  tags: (photo.tags ?? []).filter((t) => t !== tag)
});

/** Зургийн талбаруудыг шинэчилнэ. id-г өөрчлөхийг зөвшөөрөхгүй (rest-ээр хасна). */
const updatePhoto = (photo, changes) => {
  const { id, ...safeChanges } = changes;   // destructuring + rest
  return { ...photo, ...safeChanges };
};

/** Зөвхөн өгсөн түлхүүрүүдийг үлдээнэ: pick(obj, "a", "b"). */
const pick = (obj, ...keys) =>                // rest параметр
  Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]));

/** Өгсөн түлхүүрүүдийг хасна: omit(obj, "a", "b"). */
const omit = (obj, ...keys) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

/** Зургийн товч мэдээлэл — destructuring-ийн анхдагч утгатай. */
const summarize = ({ title, place, likes = 0, tags = [] }) => ({
  title,
  place,
  likes,
  tagCount: tags.length
});

/** Дутуу талбарыг анхдагч утгаар нөхнө. photo-ийн утга defaults-ээс давуу. */
const mergeDefaults = (photo, defaults) => ({ ...defaults, ...photo });

/** Нэмэлт: газраар бүлэглэнэ — Object.groupBy (Baseline 2024).
 *  Хуучин хөтөчид зориулсан fallback-тай (reduce). */
const groupByPlace = (photos) =>
  typeof Object.groupBy === "function"
    ? Object.groupBy(photos, ({ place }) => place)
    : photos.reduce(
        (groups, photo) => ({ ...groups, [photo.place]: [...(groups[photo.place] ?? []), photo] }),
        {}
      );

if (typeof module !== "undefined" && module.exports) {
  module.exports = { likePhoto, addTag, removeTag, updatePhoto, pick, omit, summarize, mergeDefaults, groupByPlace };
}
