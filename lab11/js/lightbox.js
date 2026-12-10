// =========================================================
// Лаб 11 / 3-р даалгавар — js/lightbox.js
// Цэвэр функцүүд: stepIndex, captionText
// DOM хэсэг: initLightbox (<dialog>, сум, Esc, focus буцаалт)
// (tabs.js-ийн wrapIndex өмнө ачаалагдсан байх ёстой)
// =========================================================
"use strict";

/** index-ээс delta алхмаар шилжинэ (захаас нь ороно). */
const stepIndex = (index, delta, length) => wrapIndex(index + delta, length);

/** Зургийн тайлбар: «Нэр — Газар, огноо (2 / 6)». */
const captionText = (photo, index, total) =>
  `${photo.title} — ${photo.place}, ${photo.date} (${index + 1} / ${total})`;

/** Lightbox-ыг <dialog> дээр холбоно.
 *  • open(list, index, opener) — модаль цонх нээнэ
 *  • ‹ › товч, ArrowLeft / ArrowRight — зураг солино
 *  • Esc — <dialog>-ийн өөрийн cancel/close механизм хаана
 *  • хаагдахад focus-ийг нээсэн товч (opener) руу буцаана */
const initLightbox = ({ dialog }) => {
  const img = dialog.querySelector("[data-lightbox-img]");
  const caption = dialog.querySelector("[data-lightbox-caption]");
  let list = [];
  let index = 0;
  let opener = null;

  const paint = () => {
    const photo = list[index];
    img.src = photo.src ?? "";
    img.alt = photo.title;
    caption.textContent = captionText(photo, index, list.length);
  };

  const step = (delta) => {
    if (list.length === 0) return;
    index = stepIndex(index, delta, list.length);
    paint();
  };

  const open = (photos, startIndex, openerEl) => {
    if (photos.length === 0) return;
    list = photos;
    index = wrapIndex(startIndex, photos.length);
    opener = openerEl ?? null;
    paint();
    dialog.showModal();
  };

  dialog.querySelector("[data-lightbox-prev]").addEventListener("click", () => step(-1));
  dialog.querySelector("[data-lightbox-next]").addEventListener("click", () => step(1));
  dialog.querySelector("[data-lightbox-close]").addEventListener("click", () => dialog.close());

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft")  { event.preventDefault(); step(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
  });

  // Арын харанхуй хэсэг (backdrop) дээр дарвал хаана
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Esc ч, товч ч, backdrop ч — бүгд "close" үйл явдлаар дамжина → focus буцаана
  dialog.addEventListener("close", () => {
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  });

  return { open, step };
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { stepIndex, captionText };
}
