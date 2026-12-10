// =========================================================
// Лаб 11 — js/app.js: бүгдийг холбоно
//  • like товч  (createCounter, toggleInSet; render-ийн дараа focus буцаана)
//  • tab        (initTabs, filterByTab)
//  • lightbox   (initLightbox)
//  • хайлт      (debounce, showEcho — escapeHtml-тэй)
// =========================================================
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cards = $("cards");
  const searchInput = $("search");
  const summary = $("summary");
  const likeBadge = $("like-count");

  let liked = new Set();          // миний like өгсөн id-ууд (immutable: toggleInSet-ээр солигдоно)
  let activeTab = "all";
  let activeTabEl = null;
  let query = "";
  let visible = [];               // одоо харагдаж буй жагсаалт (lightbox үүнийг ашиглана)
  const likeCounter = createCounter(0);

  const lightbox = initLightbox({ dialog: $("lightbox") });

  /** Анхны өгөгдөлд «миний like»-ийг нэмсэн ШИНЭ жагсаалт. */
  const photosWithMine = () =>
    PHOTOS.map((p) => ({ ...p, liked: liked.has(p.id), likes: p.likes + (liked.has(p.id) ? 1 : 0) }));

  const currentList = () => filterByTab(searchPhotos(photosWithMine(), query), activeTab);

  const refresh = () => {
    visible = currentList();
    renderCards(visible, cards);
    likeBadge.textContent = likeCounter.value();
    summary.textContent = `Харагдаж буй ${visible.length} / ${PHOTOS.length} зураг`;
    showEcho($("echo"), query, visible.length);
  };

  /** render-ийн дараа focus-ийг буцаана. Элемент алга болсон бол (жишээ нь
   *  «Миний like» tab-д like-аа болиход карт алга болно) fallback руу. */
  const restoreFocus = (selector, fallback) => {
    (cards.querySelector(selector) ?? fallback)?.focus();
  };

  // ---------- tab ----------
  initTabs({
    tablist: $("tablist"),
    onSelect: (tabId, _index, tabEl) => {
      activeTab = tabId;
      activeTabEl = tabEl;
      cards.setAttribute("aria-labelledby", tabEl.id);
      refresh();
    }
  });

  // ---------- like ба lightbox (event delegation) ----------
  cards.addEventListener("click", (event) => {
    const likeButton = event.target.closest("[data-like-id]");
    if (likeButton) {
      const id = Number(likeButton.dataset.likeId);
      liked = toggleInSet(liked, id);
      if (liked.has(id)) likeCounter.increment();
      else likeCounter.decrement();
      refresh();
      restoreFocus(`[data-like-id="${id}"]`, activeTabEl);
      return;
    }

    const openButton = event.target.closest("[data-open-id]");
    if (openButton) {
      const id = Number(openButton.dataset.openId);
      lightbox.open(visible, visible.findIndex((p) => p.id === id), openButton);
    }
  });

  // ---------- хайлт: бичиж дуусахыг 250 мс хүлээнэ ----------
  const onSearch = debounce(() => {
    query = searchInput.value;
    refresh();
  }, 250);
  searchInput.addEventListener("input", onSearch);
})();
