#!/usr/bin/env node
/**
 * build-portal.js — Лаб 2–12-ийг нэг сайт болгох «портал» үүсгэгч.
 *
 * Хаана: web-lab хавтасны ҮНДЭСНД (lab4.html, lab6/ … хавтсуудтай ижил түвшинд) тавина.
 * Ажиллуулах:   node build-portal.js            (нүүр хуудас үүсгэнэ)
 *               node build-portal.js --dry-run  (юу хийхийг зөвхөн харуулна, юу ч бичихгүй)
 *               node build-portal.js --back-link        (лаб хуудас бүрт «← Бүх лаб» холбоос нэмнэ)
 *               node build-portal.js --undo-back-link   (тэр холбоосыг буцааж арилгана)
 *
 * Юу хийдэг:
 *   1. Байгаа лабуудыг диск дээрээс олно (олдоогүйг нь нүүр хуудаст оруулахгүй, анхааруулна).
 *   2. Хуучин index.html (Лаб 2–3 бүртгэлийн анкет) байвал lab3.html болгон хадгална — устгахгүй.
 *   3. index.html (портал), portal.css, 404.html, .nojekyll үүсгэнэ.
 *   4. Дахин ажиллуулахад аюулгүй (idempotent).
 * Гадны сан шаардлагагүй, зөвхөн Node.js.
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const REPO = "https://github.com/waitiush/web-development-lab";
const BASE = "/web-development-lab/"; // GitHub Pages-ийн зам (зөвхөн 404.html-д)
const MARK_PORTAL = "<!-- lab-portal -->";
const BACK_START = "<!-- portal-home -->";
const BACK_END = "<!-- /portal-home -->";

const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry-run");

// ---------------------------------------------------------------------------
// Лабуудын жагсаалт
//   entry   — нээх хуудас (файл эсвэл хавтас); server:true бол Pages дээр ажиллахгүй
//   extras  — нэмэлт холбоос [нэр, зам]; олдохгүй бол алгасна
// ---------------------------------------------------------------------------
const LABS = [
  { num: "Лаб 2–3", title: "Семантик бүртгэлийн анкет", entry: "lab3.html", src: "blob/main/lab3.html",
    desc: "header/main/footer бүтэц, fieldset, 7 төрлийн input, External CSS, box model, Google Fonts, badge/tooltip (position).",
    tags: ["HTML5", "CSS", "Form"] },
  { num: "Лаб 4", title: "Flexbox ба Grid layout", entry: "lab4.html", src: "blob/main/lab4.html",
    desc: "Flexbox navbar, CSS Grid (sidebar + 3 баганатай картын grid), gap, justify-content, align-items.",
    tags: ["Flexbox", "Grid"] },
  { num: "Лаб 5", title: "Responsive хуудас", entry: "lab5.html", src: "blob/main/lab5.html",
    desc: "Mobile-first, media query (tablet, desktop), гар утасны hamburger цэс, хэвтээ скролл үүсгэхгүй.",
    tags: ["Media query", "Mobile-first"] },
  { num: "Лаб 6", title: "Зургийн цомог портал", entry: "lab6/", src: "tree/main/lab6",
    desc: "3D flip карт, @keyframes stagger, dark mode (custom property), video, track, iframe, inline SVG.",
    tags: ["Animation", "Transform", "Dark mode"] },
  { num: "Лаб 7", title: "SCSS refactor", entry: "lab7/", src: "tree/main/lab7",
    desc: "Лаб 6-г SCSS болгон дахин зохион байгуулсан: token map, mixin, function, BEM, @each utility, compressed build.",
    tags: ["Sass/SCSS", "BEM", "npm"] },
  { num: "Лаб 8", title: "Bootstrap ба Tailwind", entry: "lab8/", src: "tree/main/lab8",
    desc: "Нэг хуудсыг хоёр аргаар: Bootstrap 5 ба Tailwind CSS v4 — card grid, form validation, dark mode, брэнд өнгө, хэмжээний харьцуулалт.",
    tags: ["Bootstrap", "Tailwind"], extras: [["Bootstrap", "lab8/bootstrap/"], ["Tailwind", "lab8/tailwind/"]] },
  { num: "Лаб 9", title: "JavaScript validation", entry: "lab9/", src: "tree/main/lab9",
    desc: "Хувьсагч, төрөл, 8 алгоритм (бэлэн функцгүй), validateName/Email/Password/Message ба form-той холбох.",
    tags: ["JavaScript", "Validation"] },
  { num: "Лаб 10", title: "Функц, массив, объект, class", entry: "lab10/", src: "tree/main/lab10",
    desc: "Arrow функц, массивын арга (шинэ массив), spread/rest/destructuring, class Album (#private) ба FeaturedAlbum.",
    tags: ["ES6+", "class"], extras: [["Тест", "lab10/tests.html"]] },
  { num: "Лаб 11", title: "DOM ба Event", entry: "lab11/", src: "tree/main/lab11",
    desc: "ARIA tab (сумаар удирдах), <dialog> lightbox, like (closure, immutable Set), XSS-ээс хамгаалсан хайлт.",
    tags: ["DOM", "Event", "A11y"], extras: [["Тест", "lab11/tests.html"]] },
  { num: "Лаб 12", title: "Асинхрон JavaScript", entry: "lab12/", src: "tree/main/lab12",
    desc: "sleep, withTimeout, retry, checkOne, mapLimit — сугалааны дугаарыг жишиг серверээр зэрэг шалгаж, хугацааг онолтой харьцуулна.",
    tags: ["async/await", "AbortController"] },
  { num: "Лаб 13", title: "Node сервер", entry: "lab13/", src: "tree/main/lab13", server: true,
    desc: "Зургийн цомгийн API-г Node.js сервер дээр. Локал дээр ажиллуулна; GitHub Pages нь зөвхөн статик файл өгдөг.",
    tags: ["Node.js", "API"] },
];

// ---------------------------------------------------------------------------
// Туслахууд
// ---------------------------------------------------------------------------
const log = [];
const note = (msg) => { log.push(msg); console.log(DRY && !msg.startsWith("  ") ? "[dry-run] " + msg : msg); };
const abs = (rel) => path.join(ROOT, rel);
let virtualLab3 = false; // dry-run үед index.html→lab3.html зөөлтийг «болсон» мэт тооцно
const exists = (rel) => fs.existsSync(abs(rel)) || (virtualLab3 && rel === "lab3.html");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (rel, content) => { if (!DRY) fs.writeFileSync(abs(rel), content, "utf8"); };
const readText = (rel) => fs.readFileSync(abs(rel), "utf8");

/** entry-г HTML файл руу хөрвүүлнэ: «lab6/» → «lab6/index.html» */
const entryFile = (entry) => (entry.endsWith("/") ? entry + "index.html" : entry);

/** Лаб бүрийн үнэхээр байгаа нүүр, нэмэлт холбоосууд */
function resolveLabs() {
  const out = [];
  for (const lab of LABS) {
    if (lab.hidden) { note(`• ${lab.num}: нуугдсан (hidden) — нүүр хуудаст оруулсангүй`); continue; }
    const present = lab.server ? exists(lab.entry.replace(/\/$/, "")) : exists(entryFile(lab.entry));
    if (!present) {
      if (!lab.server) note(`  ⚠ ${lab.num}: ${entryFile(lab.entry)} олдсонгүй — нүүр хуудаст оруулсангүй`);
      continue;
    }
    out.push({ ...lab, extras: (lab.extras || []).filter(([, p]) => exists(p.endsWith("/") ? p + "index.html" : p)) });
  }
  return out;
}

/** Харагдаж буй лабуудын хүрээ: «Лаб 2–12» */
function labRange(labs) {
  const nums = labs.flatMap((l) => (l.num.match(/\d+/g) || []).map(Number));
  return nums.length ? `Лаб ${Math.min(...nums)}–${Math.max(...nums)}` : "Лаб";
}

// ---------------------------------------------------------------------------
// 1. Хуучин index.html-ийг аюулгүй хадгалах
// ---------------------------------------------------------------------------
function protectOldIndex() {
  if (!exists("index.html")) return;
  const html = readText("index.html");
  if (html.includes(MARK_PORTAL)) { note("• index.html: өмнөх портал — шинэчилнэ"); return; }
  if (/http-equiv\s*=\s*["']refresh["']/i.test(html)) { note("• index.html: redirect хуудас байсан — порталаар солино"); return; }
  if (!exists("lab3.html")) {
    if (!DRY) fs.renameSync(abs("index.html"), abs("lab3.html")); else virtualLab3 = true;
    note("• index.html (Лаб 2–3 анкет) → lab3.html болгон зөөв");
    return;
  }
  const backup = `index.backup-${new Date().toISOString().replace(/[:.]/g, "-")}.html`;
  if (!DRY) fs.renameSync(abs("index.html"), abs(backup));
  note(`• index.html-ийг ${backup} болгон нөөцөлж, порталаар солино`);
}

// ---------------------------------------------------------------------------
// 2. portal.css
// ---------------------------------------------------------------------------
const PORTAL_CSS = `/* portal.css — нүүр хуудас. build-portal.js үүсгэсэн. */
:root {
  --bg: #f3f6f4; --surface: #ffffff; --ink: #1c2b26; --muted: #55655f; --line: #c9d5cf;
  --brand: #1f6f5c; --brand-dark: #16503f; --tag-bg: #e7f1ee; --tag-ink: #16503f; --warn-bg: #fff4d6; --warn-ink: #6b4a00;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #121a17; --surface: #1b2521; --ink: #eef2ef; --muted: #a9b9b3; --line: #2e3b36;
    --brand: #3fae92; --brand-dark: #7fd9bf; --tag-bg: #23332d; --tag-ink: #a5e3d1; --warn-bg: #3a3015; --warn-ink: #f2d98b;
  }
}
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: var(--bg); color: var(--ink); line-height: 1.6; }
a { color: inherit; }
:focus-visible { outline: 3px solid #f2b705; outline-offset: 2px; }
.skip { position: absolute; left: -999px; top: 0; padding: .5rem 1rem; background: var(--brand); color: #fff; z-index: 10; }
.skip:focus { left: 0; }
.wrap { max-width: 72rem; margin: 0 auto; padding: 0 1.25rem; }
header.hero { padding: 3rem 0 1.5rem; }
h1 { margin: 0 0 .5rem; font-size: clamp(1.75rem, 4vw, 2.5rem); line-height: 1.2; color: var(--brand-dark); }
.lead { margin: 0; max-width: 60ch; color: var(--muted); font-size: 1.05rem; }
.stats { margin: 1rem 0 0; font-size: .95rem; color: var(--muted); }
.search { margin: 1.5rem 0 0; max-width: 28rem; }
.search label { display: block; font-weight: 600; margin-bottom: .25rem; }
.search input { width: 100%; font: inherit; padding: .6rem .8rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--surface); color: var(--ink); }
h2 { margin: 2.5rem 0 .25rem; font-size: 1.35rem; color: var(--brand-dark); }
.section-note { margin: 0 0 1rem; color: var(--muted); font-size: .95rem; }
.grid { list-style: none; margin: 1rem 0 0; padding: 0; display: grid; gap: 1.1rem; grid-template-columns: repeat(auto-fill, minmax(17.5rem, 1fr)); }
.card { display: flex; flex-direction: column; gap: .6rem; height: 100%; padding: 1.25rem; background: var(--surface); border: 1px solid var(--line); border-radius: .9rem; }
.card[hidden] { display: none; }
.num { margin: 0; font-size: .8rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--brand); }
.card h3 { margin: 0; font-size: 1.15rem; line-height: 1.3; }
.card p.desc { margin: 0; color: var(--muted); font-size: .95rem; flex: 1; }
.tags { display: flex; flex-wrap: wrap; gap: .35rem; margin: 0; padding: 0; list-style: none; }
.tags li { padding: .1rem .55rem; border-radius: 999px; background: var(--tag-bg); color: var(--tag-ink); font-size: .78rem; font-weight: 600; }
.warn { margin: 0; padding: .45rem .65rem; border-radius: .5rem; background: var(--warn-bg); color: var(--warn-ink); font-size: .85rem; }
.actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .25rem; }
.btn { display: inline-block; padding: .5rem .9rem; border-radius: .6rem; font-weight: 600; font-size: .92rem; text-decoration: none; border: 1px solid var(--brand); color: var(--brand-dark); background: transparent; }
.btn:hover { background: var(--tag-bg); }
.btn--primary { background: var(--brand); color: #fff; }
.btn--primary:hover { background: var(--brand-dark); }
@media (prefers-color-scheme: dark) { .btn--primary { color: #0d1412; } .btn--primary:hover { color: #0d1412; } }
.empty { margin-top: 1.5rem; color: var(--muted); }
footer { margin: 3rem 0 2rem; padding-top: 1.25rem; border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
`;

// ---------------------------------------------------------------------------
// 3. index.html (портал)
// ---------------------------------------------------------------------------
function card(lab) {
  const href = lab.server ? `${REPO}/${lab.src}` : lab.entry;
  const primary = lab.server
    ? `<a class="btn btn--primary" href="${esc(href)}">GitHub дээр харах</a>`
    : `<a class="btn btn--primary" href="${esc(href)}">Нээх</a>`;
  const secondary = [];
  for (const [name, p] of lab.extras || []) secondary.push(`<a class="btn" href="${esc(p)}">${esc(name)}</a>`);
  if (lab.readme) secondary.push(`<a class="btn" href="${esc(REPO + "/" + lab.readme)}">README</a>`);
  if (!lab.server) secondary.push(`<a class="btn" href="${esc(REPO + "/" + lab.src)}">Эх код</a>`);
  const warn = lab.server ? `\n        <p class="warn">Сервер шаардлагатай — GitHub Pages дээр ажиллахгүй. Локал дээр ажиллуулна (заавар README-д).</p>` : "";
  return `      <li class="card-item">
        <article class="card" data-search="${esc((lab.num + " " + lab.title + " " + lab.desc + " " + lab.tags.join(" ")).toLowerCase())}">
        <p class="num">${esc(lab.num)}</p>
        <h3>${esc(lab.title)}</h3>
        <p class="desc">${esc(lab.desc)}</p>
        <ul class="tags">${lab.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${warn}
        <div class="actions">${primary}${secondary.join("")}</div>
        </article>
      </li>`;
}

function buildIndex(labs) {
  const front = labs.filter((l) => !l.server);
  const back = labs.filter((l) => l.server);
  const section = (id, heading, noteText, list) => list.length === 0 ? "" : `
    <section aria-labelledby="${id}">
      <h2 id="${id}">${esc(heading)}</h2>
      <p class="section-note">${esc(noteText)}</p>
      <ul class="grid">
${list.map(card).join("\n")}
      </ul>
    </section>`;
  return `<!DOCTYPE html>
${MARK_PORTAL}
<html lang="mn">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Вэб хөгжүүлэлтийн лабораторийн ажлууд (${labRange(labs)}) — нэг сайтад нэгтгэсэн.">
  <title>Вэб хөгжүүлэлтийн лабораторийн ажлууд</title>
  <link rel="stylesheet" href="portal.css">
</head>
<body>
  <a class="skip" href="#labs">Лабын жагсаалт руу очих</a>
  <header class="hero">
    <div class="wrap">
      <h1>Вэб хөгжүүлэлтийн лабораторийн ажлууд</h1>
      <p class="lead">Нэг сайтад нэгтгэсэн лабууд (${labRange(labs)}). Лаб бүрийг нээж ажиллуулж болно, эх кодыг GitHub дээрээс харна.</p>
      <p class="stats" id="stats">${labs.length} лабын ${front.length} нь энэ сайт дээр шууд ажиллана${back.length ? `, ${back.length} нь сервертэй (GitHub дээр харна)` : ""}.</p>
      <div class="search">
        <label for="q">Лаб хайх</label>
        <input id="q" type="search" placeholder="Жишээ: flexbox, scss, async, php" autocomplete="off">
      </div>
    </div>
  </header>
  <main id="labs" class="wrap">${section("front", "Нээж үзэх лабууд", "Эдгээр нь статик хуудас тул энэ сайт дээр шууд ажиллана.", front)}${section("server", "Серверийн лабууд", "Сервер (Node, PHP) шаардлагатай тул GitHub Pages дээр ажиллахгүй. Эх код, заавар GitHub дээр.", back)}
    <p class="empty" id="empty" role="status" hidden>Тохирох лаб олдсонгүй.</p>
  </main>
  <footer class="wrap">
    <p>Эх код: <a href="${REPO}">${REPO.replace("https://", "")}</a></p>
  </footer>
  <script>
    (function () {
      var input = document.getElementById("q");
      var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
      var empty = document.getElementById("empty");
      input.addEventListener("input", function () {
        var q = input.value.trim().toLowerCase();
        var shown = 0;
        cards.forEach(function (c) {
          var match = q === "" || c.getAttribute("data-search").indexOf(q) !== -1;
          c.parentNode.hidden = !match;
          if (match) shown++;
        });
        empty.hidden = shown !== 0;
      });
    })();
  </script>
</body>
</html>
`;
}

function build404() {
  return `<!DOCTYPE html>
<html lang="mn">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Хуудас олдсонгүй</title>
  <link rel="stylesheet" href="${BASE}portal.css">
</head>
<body>
  <main class="wrap" style="padding-top:4rem">
    <h1>404 — хуудас олдсонгүй</h1>
    <p class="lead">Та хайсан хуудас байхгүй байна. Лабын жагсаалт руу буцна уу.</p>
    <p><a class="btn btn--primary" href="${BASE}">Бүх лаб</a></p>
  </main>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// 4. Лаб хуудас бүрт «← Бүх лаб» холбоос (заавал биш)
// ---------------------------------------------------------------------------
function htmlTargets(labs) {
  const files = new Set();
  for (const lab of labs) {
    if (lab.server) continue;
    files.add(entryFile(lab.entry));
    for (const [, p] of lab.extras) files.add(p.endsWith("/") ? p + "index.html" : p);
  }
  return [...files].filter(exists);
}
const backLinkRe = new RegExp(`${BACK_START}[\\s\\S]*?${BACK_END}\\r?\\n?`, "g");
function relToRoot(file) {
  const rel = path.relative(path.dirname(abs(file)), ROOT).split(path.sep).join("/");
  return rel === "" ? "./" : rel + "/";
}
function backLinkHtml(file) {
  return `${BACK_START}<a href="${relToRoot(file)}" aria-label="Бүх лабын жагсаалт руу буцах" style="position:fixed;right:12px;bottom:12px;z-index:2147483000;padding:.45rem .8rem;border-radius:999px;background:#1f6f5c;color:#fff;font:600 13px/1.2 system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)">← Бүх лаб</a>${BACK_END}`;
}
function injectBackLinks(labs, undo) {
  let changed = 0;
  for (const file of htmlTargets(labs)) {
    const html = readText(file);
    const cleaned = html.replace(backLinkRe, "");
    let next = cleaned;
    if (!undo) {
      const i = cleaned.toLowerCase().lastIndexOf("</body>");
      if (i === -1) { note(`  ⚠ ${file}: </body> олдсонгүй — алгассан`); continue; }
      const eol = cleaned.includes("\r\n") ? "\r\n" : "\n";
      next = cleaned.slice(0, i) + backLinkHtml(file) + eol + cleaned.slice(i);
    }
    if (next !== html) { write(file, next); changed++; note(`  ${undo ? "− арилгав" : "+ нэмэв"}: ${file}`); }
  }
  note(`• «← Бүх лаб» холбоос: ${changed} файл ${undo ? "цэвэрлэгдэв" : "шинэчлэгдэв"}`);
}

// ---------------------------------------------------------------------------
// 5. README (хоосон/богино бол л)
// ---------------------------------------------------------------------------
function buildReadme(labs) {
  const rows = labs.map((l) => `| ${l.num} | ${l.title} | ${l.server ? `[GitHub](${l.src})` : `[Нээх](${l.entry})`} |`);
  return `# Вэб хөгжүүлэлтийн лабораторийн ажлууд

Нэг сайтад нэгтгэсэн лабууд (${labRange(labs)}). Нүүр хуудас: https://waitiush.github.io/web-development-lab/

| Лаб | Сэдэв | Холбоос |
|---|---|---|
${rows.join("\n")}

Сервертэй лабууд (Node, PHP) нь GitHub Pages дээр ажиллахгүй; тэдгээрийн хавтас доторх README-д ажиллуулах заавар бий.

Нүүр хуудсыг шинэчлэх: \`node build-portal.js\`
`;
}

// ---------------------------------------------------------------------------
// Ажиллуулах
// ---------------------------------------------------------------------------
function main() {
  console.log(`${DRY ? "[dry-run] " : ""}Портал үүсгэж байна: ${ROOT}\n`);
  protectOldIndex();
  const labs = resolveLabs();
  if (labs.length === 0) { console.error("Лаб олдсонгүй. Энэ файлыг web-lab үндсэнд (lab4.html, lab6/ …-тай ижил газар) тавина уу."); process.exit(1); }

  write("portal.css", PORTAL_CSS);
  write("index.html", buildIndex(labs));
  write("404.html", build404());
  if (!exists(".nojekyll")) write(".nojekyll", "");
  note(`• index.html, portal.css, 404.html, .nojekyll бэлэн (${labs.length} лаб)`);

  if (!exists("README.md") || readText("README.md").length < 200) { write("README.md", buildReadme(labs)); note("• README.md шинэчлэгдэв"); }
  if (args.has("--back-link") || args.has("--undo-back-link")) injectBackLinks(labs, args.has("--undo-back-link"));

  console.log("\nНийт лаб:");
  for (const l of labs) console.log(`  ${l.num.padEnd(8)} ${l.server ? "(сервер) " : "         "}${l.entry}`);
  console.log(DRY ? "\n[dry-run] юу ч бичигдсэнгүй." : "\nДараагийн алхам: git add . → git commit → git push");
}
main();
