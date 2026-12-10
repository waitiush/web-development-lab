// =========================================================
// Лаб 10 / 4-р даалгавар — js/app.js
// Энд бичсэн зүйлс: currentList(), like товчны listener, шүүлтүүрийн listener.
// makeCard / renderCards (render.js) — бэлэн, өөрчлөөгүй.
// =========================================================
(() => {
  "use strict";

  const cards = document.getElementById("cards");
  const searchInput = document.getElementById("search");
  const placeSelect = document.getElementById("place-filter");
  const sortSelect = document.getElementById("sort");
  const summary = document.getElementById("summary");

  const album = new FeaturedAlbum(INITIAL_PHOTOS);

  /** Шүүлтүүрийн одоогийн төлөвөөр (хайлт, газар, эрэмбэ) харуулах жагсаалтыг гаргана.
   *  Албомын өгөгдлийг өөрчлөхгүй; зураг бүрт featured тэмдэг нэмсэн ШИНЭ жагсаалт буцаана. */
  const currentList = () => {
    const filtered = searchPhotos(byPlace(album.photos, placeSelect.value), searchInput.value);
    const sorted =
      sortSelect.value === "likes" ? sortByLikes(filtered)
      : sortSelect.value === "date" ? sortByDate(filtered, "desc")
      : filtered;
    return sorted.map((photo) => ({ ...photo, featured: album.isFeatured(photo.id) }));
  };

  const fillPlaces = () => {
    const keep = placeSelect.value;
    const places = uniquePlaces(album.photos);
    placeSelect.replaceChildren(new Option("Бүх газар", ""), ...places.map((p) => new Option(p, p)));
    placeSelect.value = places.includes(keep) ? keep : "";
  };

  const refresh = () => {
    const list = currentList();
    renderCards(list, cards);
    const likes = album.photos.map((p) => p.likes);
    summary.textContent =
      `Нийт ${album.size} зураг · харагдаж буй ${list.length} · ` +
      `онцлох ${album.featured.length} · дундаж like ${average(...likes).toFixed(1)}`;
  };

  // ---------- like товчны listener (event delegation) ----------
  cards.addEventListener("click", (event) => {
    const button = event.target.closest("[data-like-id]");
    if (!button) return;
    const id = Number(button.dataset.likeId);
    album.like(id);
    refresh();
    cards.querySelector(`[data-like-id="${id}"]`)?.focus();   // товч дахин зурагдсан тул focus-ийг сэргээнэ
  });

  // ---------- шүүлтүүрийн listener ----------
  searchInput.addEventListener("input", refresh);
  placeSelect.addEventListener("change", refresh);
  sortSelect.addEventListener("change", refresh);

  // ---------- эхлүүлэх ----------
  document.getElementById("greeting").textContent = greet();
  initAddForm({
    album,
    onAdded: () => { fillPlaces(); refresh(); }
  });
  fillPlaces();
  refresh();
})();
