// =========================================================
// Лаб 11 / 2-р даалгавар — js/tabs.js
// Цэвэр функцүүд: wrapIndex, tabIndexFromKey, filterByTab
// DOM хэсэг: initTabs (ARIA tab pattern, сумаар удирдана)
// =========================================================
"use strict";

/** Индексийг [0, length) завсарт «ороож» буцаана: -1 → length - 1, length → 0.
 *  length <= 0 бол 0. */
const wrapIndex = (index, length) =>
  length <= 0 ? 0 : ((index % length) + length) % length;

/** Товчлуураас шинэ tab-ын индексийг тооцно.
 *  ArrowRight / ArrowLeft (захаас нь ороно), Home, End.
 *  Өөр товч бол null (юу ч хийхгүй). */
const tabIndexFromKey = (key, current, length) => {
  switch (key) {
    case "ArrowRight": return wrapIndex(current + 1, length);
    case "ArrowLeft":  return wrapIndex(current - 1, length);
    case "Home":       return 0;
    case "End":        return length > 0 ? length - 1 : 0;
    default:           return null;
  }
};

/** Tab-аар шүүнэ. Зураг бүр { likes, liked } талбартай байна.
 *   "all"      — бүгд
 *   "featured" — likes >= 3
 *   "mine"     — liked === true (миний like өгсөн)
 *  Танихгүй tab → бүгд. Оролтыг өөрчлөхгүй, шинэ массив буцаана. */
const filterByTab = (photos, tab) => {
  switch (tab) {
    case "featured": return photos.filter((p) => p.likes >= 3);
    case "mine":     return photos.filter((p) => p.liked === true);
    default:         return [...photos];
  }
};

/** DOM хэсэг. tablist доторх [role="tab"] товчнуудыг удирдана:
 *  • click, ArrowLeft/Right, Home/End-ээр сонгоно (сонгогдсон tab-д л tabindex=0)
 *  • aria-selected, .active-ийг шинэчилнэ
 *  • onSelect(tabId, index) дуудна */
const initTabs = ({ tablist, onSelect }) => {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];

  const select = (index, { focus = false } = {}) => {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      tab.classList.toggle("active", active);
    });
    if (focus) tabs[index].focus();
    onSelect(tabs[index].dataset.tab, index, tabs[index]);
  };

  tablist.addEventListener("keydown", (event) => {
    const current = tabs.indexOf(event.target.closest('[role="tab"]'));
    if (current === -1) return;
    const next = tabIndexFromKey(event.key, current, tabs.length);
    if (next === null) return;
    event.preventDefault();                    // сум нь хуудас гүйлгэхээс сэргийлнэ
    select(next, { focus: true });
  });

  tabs.forEach((tab, i) => tab.addEventListener("click", () => select(i)));

  const initial = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
  select(initial === -1 ? 0 : initial);
  return { select, tabs };
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { wrapIndex, tabIndexFromKey, filterByTab };
}
