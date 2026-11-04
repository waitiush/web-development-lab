// =========================================================
// Лаб 8 — Tailwind хуудасны JS
// 1) Dark mode товч (data-theme)  2) Mobile цэс  3) Form validation
// =========================================================
(function () {
  "use strict";

  /* ---------- 1) Dark mode ---------- */
  var root = document.documentElement;
  var btn = document.getElementById("theme-toggle");
  var label = document.getElementById("theme-label");
  var KEY = "lab8-tw-theme";

  function sync() {
    var dark = root.getAttribute("data-theme") === "dark";
    btn.setAttribute("aria-pressed", String(dark));
    label.textContent = dark ? "Гэрэлтэй" : "Харанхуй";
  }

  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem(KEY, next);
    sync();
  });
  sync();

  /* ---------- 2) Mobile цэс ---------- */
  var menuBtn = document.getElementById("menu-btn");
  var menu = document.getElementById("menu");

  menuBtn.addEventListener("click", function () {
    var open = menu.classList.toggle("hidden") === false;
    menu.classList.toggle("flex", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  });

  /* ---------- 3) Form validation ---------- */
  var form = document.getElementById("contact-form");
  var success = document.getElementById("form-success");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    success.hidden = true;
    form.setAttribute("data-validated", "");

    if (!form.checkValidity()) return;

    form.reset();
    form.removeAttribute("data-validated");
    success.hidden = false;
  });
})();
