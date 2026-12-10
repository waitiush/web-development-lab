// =========================================================
// Лаб 10 — js/render.js: makeCard, renderCards
// ТАНАЙ БЭЛЭН (багшийн өгсөн) makeCard / renderCards байвал энэ файлыг
// түүгээр солино. app.js-д өөрчлөлт хэрэггүй — зөвхөн
// renderCards(list, container) ба photo.featured (boolean) хэрэглэнэ.
//
// Аюулгүй байдал: хэрэглэгчийн оруулсан текстийг innerHTML-д БИШ,
// textContent-ээр оруулдаг (XSS-ээс сэргийлэх).
// =========================================================
"use strict";

const PLACEHOLDER_SRC =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
    '<rect width="400" height="300" fill="#dfe8e4"/>' +
    '<circle cx="150" cy="105" r="22" fill="#9db8ad"/>' +
    '<path d="M90 230l75-85 55 60 40-40 50 65z" fill="#9db8ad"/></svg>'
  );

const el = (tag, className = "", text = "") => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const makeCard = (photo) => {
  const col = el("div", "col");
  const card = el("article", "card h-100 shadow-sm");
  card.dataset.photoId = photo.id;

  const img = el("img", "card-img-top gallery-img");
  img.src = photo.src ?? PLACEHOLDER_SRC;
  img.alt = photo.title;
  img.width = 400;
  img.height = 300;
  img.loading = "lazy";

  const body = el("div", "card-body d-flex flex-column gap-2");

  const titleRow = el("div", "d-flex justify-content-between align-items-start gap-2");
  titleRow.append(el("h3", "card-title h5 mb-0", photo.title));
  if (photo.featured) titleRow.append(el("span", "badge text-bg-warning", "★ Онцлох"));

  const meta = el("p", "card-text text-body-secondary small mb-0", `${photo.place} · ${photo.date}`);

  const tags = el("div", "d-flex flex-wrap gap-1");
  (photo.tags ?? []).forEach((tag) => tags.append(el("span", "badge text-bg-light border", `#${tag}`)));

  const like = el("button", "btn btn-brand btn-sm mt-auto align-self-start", `♥ ${photo.likes}`);
  like.type = "button";
  like.dataset.likeId = photo.id;
  like.setAttribute("aria-label", `${photo.title} — like өгөх (одоо ${photo.likes})`);

  body.append(titleRow, meta, tags, like);
  card.append(img, body);
  col.append(card);
  return col;
};

const renderCards = (list, container) => {
  if (list.length === 0) {
    container.replaceChildren(el("div", "col-12 text-center text-body-secondary py-4", "Тохирох зураг олдсонгүй."));
    return;
  }
  container.replaceChildren(...list.map(makeCard));
};
