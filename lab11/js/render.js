// =========================================================
// Лаб 11 — js/render.js: makeCard, renderCards
// Хэрэглэгчийн өгөгдлийг innerHTML-д БИШ, textContent-ээр оруулна (XSS-ээс сэргийлнэ).
// Зураг, like хоёр тус тусдаа ТОВЧ — гараар (Tab, Enter/Space) бүрэн ажиллана.
// =========================================================
"use strict";

const el = (tag, className = "", text = "") => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const makeCard = (photo) => {
  const col = el("div", "col");
  const card = el("article", "card h-100 shadow-sm");

  // Зургийг товч дотор — томруулж (lightbox) нээх
  const open = el("button", "gallery-open");
  open.type = "button";
  open.dataset.openId = photo.id;
  open.setAttribute("aria-label", `${photo.title} — томруулж харах`);
  const img = el("img", "card-img-top gallery-img");
  img.src = photo.src;
  img.alt = "";                       // товчны aria-label нэрийг өгсөн тул давхар уншихгүй
  img.width = 400;
  img.height = 300;
  img.loading = "lazy";
  open.append(img);

  const body = el("div", "card-body d-flex flex-column gap-2");
  const titleRow = el("div", "d-flex justify-content-between align-items-start gap-2");
  titleRow.append(el("h3", "card-title h5 mb-0", photo.title));
  if (photo.likes >= 3) titleRow.append(el("span", "badge text-bg-warning", "★ Онцлох"));

  const meta = el("p", "card-text text-body-secondary small mb-0", `${photo.place} · ${photo.date}`);

  const like = el(
    "button",
    `btn btn-sm mt-auto align-self-start ${photo.liked ? "btn-brand" : "btn-outline-brand"}`,
    `♥ ${photo.likes}`
  );
  like.type = "button";
  like.dataset.likeId = photo.id;
  like.setAttribute("aria-pressed", String(photo.liked));
  like.setAttribute("aria-label", `${photo.title}: like (${photo.likes})`);

  body.append(titleRow, meta, like);
  card.append(open, body);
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
