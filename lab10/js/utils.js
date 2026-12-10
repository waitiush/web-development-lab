// =========================================================
// Лаб 10 / 1-р даалгавар — js/utils.js
// 6 функц, бүгд arrow функц.
// =========================================================
"use strict";

/** n-ийг [min, max] завсарт хязгаарлана. */
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

/** Тоонуудын арифметик дундаж. Аргумент байхгүй бол 0. */
const average = (...nums) =>
  nums.length === 0 ? 0 : nums.reduce((sum, x) => sum + x, 0) / nums.length;

/** Мэндчилгээ. Нэр өгөөгүй бол «Зочин». */
const greet = (name = "Зочин") => `Сайн байна уу, ${name}!`;

/** Тоолуур үүсгэнэ. Дуудах бүрт 1-ээр нэмэгдэж, ШИНЭ утгыг буцаана.
 *  makeCounter(10)() → 11. Тоолуур бүр бусдаасаа хараат бус (closure). */
const makeCounter = (start = 0) => {
  let count = start;
  return () => ++count;
};

/** fn-ийг x дээр n удаа дараалан хэрэглэнэ: applyN(f, 3, x) = f(f(f(x))).
 *  n <= 0 бол x-ийг хэвээр буцаана. */
const applyN = (fn, n, x) =>
  Array.from({ length: Math.max(0, n) }).reduce((acc) => fn(acc), x);

/** compose(f, g)(x) = f(g(x)) — эхлээд g, дараа нь f. */
const compose = (f, g) => (x) => f(g(x));

if (typeof module !== "undefined" && module.exports) {
  module.exports = { clamp, average, greet, makeCounter, applyN, compose };
}
