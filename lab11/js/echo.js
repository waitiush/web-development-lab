// =========================================================
// Лаб 11 / 4-р даалгавар — js/echo.js
// Хайлтын үгийг хуудсанд «цуурайтуулж» харуулна: «нуур» гэж хайлаа — 2 үр дүн
//
// XSS НҮХ (анхны хувилбар, ЗАСАГДСАН):
//     echo.innerHTML = `«${query}» гэж хайлаа`;
//   Хэрэглэгчийн бичсэн текст шууд HTML болж тайлагдана. Хайлтад
//     <img src=x onerror="...">
//   гэж бичвэл браузер зургийг ачаалж чадахгүй, onerror дотор байгаа JS
//   ажиллана (cookie хулгайлах, хуудсыг өөрчлөх гэх мэт).
//
// ЗАСВАР: хэрэглэгчийн өгөгдлийг HTML-д оруулахаас өмнө escapeHtml-ээр
//   <, >, &, ", ' тэмдэгтийг аюулгүй хэлбэр рүү хөрвүүлнэ. (Тод үсэг
//   хэрэггүй бол textContent хамгийн энгийн, аюулгүй арга.)
// =========================================================
"use strict";

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** HTML-д аюултай 5 тэмдэгтийг escape хийнэ. null/undefined → "", тоо → мөр.
 *  HTML текст болон хашилттай attribute-д аюулгүй. */
const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);

/** fn-ийг сүүлийн дуудлагаас wait мс өнгөрсний дараа ГАНЦ удаа ажиллуулна.
 *  Үргэлжлүүлэн дуудвал хугацаа шинээр эхэлнэ. .cancel() — хүлээгдэж буйг болиулна. */
const debounce = (fn, wait = 250) => {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
};

/** Цуурайн HTML мөр. query-г ЗААВАЛ escape хийнэ. Хоосон хайлтад "". */
const echoHtml = (query, count) => {
  const q = String(query ?? "").trim();
  return q === "" ? "" : `«<strong>${escapeHtml(q)}</strong>» гэж хайлаа — ${count} үр дүн`;
};

const showEcho = (container, query, count) => {
  container.innerHTML = echoHtml(query, count);
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { escapeHtml, debounce, echoHtml };
}
