// =========================================================
// Лаб 11 — js/tests.js: цэвэр функцүүдийн автомат тест
// tests.html дээр нээж үр дүнг харна. debounce-ийн async тест орсон.
// =========================================================
(() => {
  "use strict";

  const queue = [];
  const results = [];

  const show = (v) => (v !== v ? "NaN" : v === undefined ? "undefined" : v instanceof Set ? `Set${JSON.stringify([...v])}` : JSON.stringify(v));
  const same = (a, b) => (a !== a && b !== b) || show(a) === show(b);
  const eq = (actual, expected, note = "") => {
    if (!same(actual, expected)) throw new Error(`${note}хүлээсэн ${show(expected)}, гарсан ${show(actual)}`);
  };
  const ok = (cond, note = "нөхцөл биелсэнгүй") => { if (!cond) throw new Error(note); };
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const deepFreeze = (o) => {
    Object.values(o).forEach((v) => { if (typeof v === "object" && v !== null) deepFreeze(v); });
    return Object.freeze(o);
  };
  const test = (group, name, fn) => queue.push({ group, name, fn });

  // ================= 1. createCounter, toggleInSet =================
  test("createCounter", "start анхдагч 0; increment / decrement шинэ утгыг буцаана", () => {
    const c = createCounter(); eq(c.value(), 0); eq(c.increment(), 1); eq(c.increment(), 2); eq(c.decrement(), 1); eq(c.value(), 1);
  });
  test("createCounter", "start өгвөл тэндээс эхэлнэ; reset start руу буцаана", () => {
    const c = createCounter(10); c.increment(); c.increment(); eq(c.value(), 12); eq(c.reset(), 10); eq(c.value(), 10);
  });
  test("createCounter", "тоолуурууд хараат бус", () => {
    const a = createCounter(); const b = createCounter(); a.increment(); a.increment(); eq(b.value(), 0);
  });
  test("createCounter", "closure: count гаднаас харагдахгүй, өөрчлөгдөхгүй", () => {
    const c = createCounter(5);
    eq(Object.keys(c).sort(), ["decrement", "increment", "reset", "value"]);   // count гэсэн түлхүүр байхгүй
    eq(c.count, undefined); c.count = 999;                                     // гаднаас оноовч
    eq(c.value(), 5);                                                         // жинхэнэ count өөрчлөгдөхгүй
  });
  test("createCounter", "сөрөг рүү буурч болно", () => { const c = createCounter(); c.decrement(); eq(c.value(), -1); });

  test("toggleInSet", "байхгүй бол нэмнэ", () => { eq(toggleInSet(new Set([1, 2]), 3), new Set([1, 2, 3])); });
  test("toggleInSet", "байвал хасна", () => { eq(toggleInSet(new Set([1, 2, 3]), 2), new Set([1, 3])); });
  test("toggleInSet", "оролтын Set өөрчлөгдөхгүй, ШИНЭ Set буцаана", () => {
    const s = new Set([1, 2]); const t = toggleInSet(s, 3);
    ok(t !== s, "шинэ Set байх ёстой"); eq([...s], [1, 2]); eq([...t], [1, 2, 3]);
    const u = toggleInSet(s, 1); eq([...s], [1, 2]); eq([...u], [2]);
  });
  test("toggleInSet", "хоёр дахин toggle хийвэл анхных шиг болно; хоосон Set", () => {
    const s = new Set([7]); eq(toggleInSet(toggleInSet(s, 9), 9), s); eq(toggleInSet(new Set(), 1), new Set([1]));
  });

  // ================= 2. tab =================
  test("wrapIndex", "хүрээн дотор, дээр, доор", () => {
    eq(wrapIndex(0, 3), 0); eq(wrapIndex(2, 3), 2); eq(wrapIndex(3, 3), 0); eq(wrapIndex(4, 3), 1);
    eq(wrapIndex(-1, 3), 2); eq(wrapIndex(-3, 3), 0); eq(wrapIndex(-4, 3), 2);
  });
  test("wrapIndex", "length = 1, length <= 0", () => {
    eq(wrapIndex(5, 1), 0); eq(wrapIndex(-5, 1), 0); eq(wrapIndex(3, 0), 0); eq(wrapIndex(3, -2), 0);
  });
  test("tabIndexFromKey", "ArrowRight / ArrowLeft — захаас нь ороно", () => {
    eq(tabIndexFromKey("ArrowRight", 0, 3), 1); eq(tabIndexFromKey("ArrowRight", 2, 3), 0);
    eq(tabIndexFromKey("ArrowLeft", 1, 3), 0); eq(tabIndexFromKey("ArrowLeft", 0, 3), 2);
  });
  test("tabIndexFromKey", "Home / End", () => {
    eq(tabIndexFromKey("Home", 2, 3), 0); eq(tabIndexFromKey("End", 0, 3), 2); eq(tabIndexFromKey("End", 0, 0), 0);
  });
  test("tabIndexFromKey", "бусад товч → null", () => {
    ["a", "Enter", " ", "Tab", "ArrowUp", "ArrowDown", "Escape"].forEach((k) => eq(tabIndexFromKey(k, 1, 3), null, `${k}: `));
  });
  test("tabIndexFromKey", "нэг tab-тай үед өөрөө өөр рүүгээ", () => { eq(tabIndexFromKey("ArrowRight", 0, 1), 0); eq(tabIndexFromKey("ArrowLeft", 0, 1), 0); });

  const fx = () => deepFreeze([
    { id: 1, likes: 2, liked: false }, { id: 2, likes: 5, liked: true },
    { id: 3, likes: 3, liked: false }, { id: 4, likes: 0, liked: true }
  ]);
  const ids = (l) => l.map((p) => p.id);
  test("filterByTab", "all — бүгд (шинэ массив)", () => { const p = fx(); eq(ids(filterByTab(p, "all")), [1, 2, 3, 4]); ok(filterByTab(p, "all") !== p); });
  test("filterByTab", "featured — likes >= 3", () => { eq(ids(filterByTab(fx(), "featured")), [2, 3]); });
  test("filterByTab", "mine — liked === true", () => { eq(ids(filterByTab(fx(), "mine")), [2, 4]); });
  test("filterByTab", "танихгүй tab → бүгд; хоосон массив → хоосон", () => {
    eq(ids(filterByTab(fx(), "???")), [1, 2, 3, 4]); eq(filterByTab([], "mine"), []); eq(filterByTab([], "featured"), []);
  });

  // ================= 3. lightbox =================
  test("stepIndex", "урагш, хойш, захаас нь ороно", () => {
    eq(stepIndex(0, 1, 6), 1); eq(stepIndex(5, 1, 6), 0); eq(stepIndex(0, -1, 6), 5); eq(stepIndex(3, -1, 6), 2);
  });
  test("stepIndex", "их алхам, нэг зурагтай, хоосон", () => {
    eq(stepIndex(1, 7, 6), 2); eq(stepIndex(0, 1, 1), 0); eq(stepIndex(0, -1, 1), 0); eq(stepIndex(0, 1, 0), 0);
  });
  test("captionText", "«Нэр — Газар, огноо (i / n)»", () => {
    const p = { title: "Уулын өглөө", place: "Хангай", date: "2025-06-14" };
    eq(captionText(p, 0, 6), "Уулын өглөө — Хангай, 2025-06-14 (1 / 6)");
    eq(captionText(p, 5, 6), "Уулын өглөө — Хангай, 2025-06-14 (6 / 6)");
  });

  // ================= 4. escapeHtml, debounce, echo =================
  test("escapeHtml", "5 аюултай тэмдэгт", () => {
    eq(escapeHtml("&"), "&amp;"); eq(escapeHtml("<"), "&lt;"); eq(escapeHtml(">"), "&gt;");
    eq(escapeHtml('"'), "&quot;"); eq(escapeHtml("'"), "&#39;");
  });
  test("escapeHtml", "XSS payload: <img onerror> / <script> элемент болохоо болино", () => {
    const a = escapeHtml('<img src=x onerror="alert(1)">'); ok(!a.includes("<") && !a.includes(">"), a);
    eq(a, "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    const b = escapeHtml("<script>alert('xss')</script>"); ok(!b.includes("<script"), b);
  });
  test("escapeHtml", "& нэг л удаа escape хийгдэнэ (дараалал зөв)", () => {
    eq(escapeHtml("a & b < c"), "a &amp; b &lt; c"); eq(escapeHtml("&lt;"), "&amp;lt;");
  });
  test("escapeHtml", "аюулгүй текст, монгол үсэг хэвээр; null / undefined / тоо", () => {
    eq(escapeHtml("Хөвсгөл нуур 2025"), "Хөвсгөл нуур 2025"); eq(escapeHtml(null), ""); eq(escapeHtml(undefined), ""); eq(escapeHtml(42), "42");
  });
  test("echoHtml", "хэрэглэгчийн текст escape хийгдсэн; хоосон хайлт → хоосон", () => {
    const h = echoHtml('<img src=x onerror="alert(1)">', 0);
    ok(!h.includes("<img"), h); ok(h.includes("<strong>") && h.includes("&lt;img"), h);
    eq(echoHtml("", 3), ""); eq(echoHtml("   ", 3), "");
    eq(echoHtml("нуур", 2), "«<strong>нуур</strong>» гэж хайлаа — 2 үр дүн");
  });
  test("debounce", "хурдан 3 дуудлага → сүүлийнх нь ганц удаа ажиллана", async () => {
    const calls = []; const f = debounce((x) => calls.push(x), 30);
    f(1); f(2); f(3); eq(calls, [], "шууд ажиллах ёсгүй: "); await wait(80); eq(calls, [3]);
  });
  test("debounce", "хугацаа өнгөрсний дараах дуудлага тусдаа ажиллана", async () => {
    const calls = []; const f = debounce((x) => calls.push(x), 20);
    f("a"); await wait(60); f("b"); await wait(60); eq(calls, ["a", "b"]);
  });
  test("debounce", "хүлээлтийн хугацаа шинээр эхэлнэ (завсарт дуудвал хойшилно)", async () => {
    const calls = []; const f = debounce(() => calls.push(1), 50);
    f(); await wait(30); f(); await wait(30); eq(calls.length, 0, "хоёр дахь дуудлагаар хойшилсон байх ёстой: "); await wait(60); eq(calls.length, 1);
  });
  test("debounce", "cancel() — хүлээгдэж буйг болиулна; олон аргумент дамжуулна", async () => {
    const calls = []; const f = debounce((...a) => calls.push(a), 20);
    f(1); f.cancel(); await wait(50); eq(calls, []);
    f(1, 2, 3); await wait(50); eq(calls, [[1, 2, 3]]);
  });

  // ================= search =================
  const photos = deepFreeze([
    { id: 1, title: "Тунгалаг нуур", place: "Хөвсгөл", tags: ["нуур"] },
    { id: 2, title: "Элсэн манхан", place: "Говь", tags: ["элс"] }
  ]);
  test("searchPhotos", "том/жижиг үсэг ялгахгүй; хоосон, зөвхөн зай → бүгд", () => {
    eq(ids(searchPhotos(photos, "НУУР")), [1]); eq(ids(searchPhotos(photos, "   ")), [1, 2]); eq(ids(searchPhotos(photos, "")), [1, 2]);
    eq(searchPhotos(photos, "байхгүй"), []);
  });
  test("searchPhotos", "хайлтад HTML бичвэл зүгээр текст гэж үзнэ (олдохгүй)", () => {
    eq(searchPhotos(photos, "<img src=x onerror=alert(1)>"), []);
  });

  // ================= Ажиллуулах =================
  const run = async () => {
    for (const t of queue) {
      try { await t.fn(); results.push({ ...t, pass: true, error: "" }); }
      catch (e) { results.push({ ...t, pass: false, error: e.message }); }
    }
    const failed = results.filter((r) => !r.pass);
    const title = `Лаб 11 — тест: ${results.length - failed.length} / ${results.length} амжилттай`;
    console.log(title);
    if (failed.length) console.table(failed.map((r) => ({ бүлэг: r.group, тест: r.name, алдаа: r.error })));

    if (typeof document !== "undefined") {
      const box = document.getElementById("results");
      if (box) {
        const h = document.createElement("h2");
        h.textContent = title;
        h.className = failed.length ? "fail" : "pass";
        const ul = document.createElement("ul");
        results.forEach((r) => {
          const li = document.createElement("li");
          li.className = r.pass ? "pass" : "fail";
          li.textContent = `${r.pass ? "✔" : "✘"} [${r.group}] ${r.name}${r.pass ? "" : " — " + r.error}`;
          ul.append(li);
        });
        box.replaceChildren(h, ul);
      }
    }
    return results;
  };

  const done = run();
  if (typeof module !== "undefined" && module.exports) module.exports = { done };
  if (typeof globalThis !== "undefined") globalThis.__lab11Done = done;
})();
