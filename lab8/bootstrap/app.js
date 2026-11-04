// =========================================================
// Лаб 8 — Bootstrap хуудасны JS
// 1) Dark mode товч (data-bs-theme)   2) Form validation
// =========================================================
(function () {
  "use strict";

  /* ---------- 1) Dark mode ---------- */
  var root = document.documentElement;
  var btn = document.getElementById("theme-toggle");
  var label = document.getElementById("theme-label");
  var KEY = "lab8-bs-theme";

  function sync() {
    var dark = root.getAttribute("data-bs-theme") === "dark";
    btn.setAttribute("aria-pressed", String(dark));
    label.textContent = dark ? "Гэрэлтэй" : "Харанхуй";
  }

  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-bs-theme", next);
    localStorage.setItem(KEY, next);
    sync();
  });
  sync();

  /* ---------- 2) Form validation ---------- */
  var form = document.getElementById("contact-form");
  var success = document.getElementById("form-success");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    success.classList.add("d-none");

    if (!form.checkValidity()) {
      e.stopPropagation();
      form.classList.add("was-validated");
      return;
    }

    form.reset();
    form.classList.remove("was-validated");
    success.classList.remove("d-none");
  });
})();
