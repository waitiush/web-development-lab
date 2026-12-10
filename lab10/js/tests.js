// =========================================================
// Лаб 10 — js/tests.js
// Автомат тест. tests.html дээр нээж (эсвэл Console-д) үр дүнг харна.
// Оролтын өгөгдлийг deepFreeze хийсэн тул функц өгөгдлийг өөрчлөх гэж
// оролдвол TypeError өгч тест унана (immutability шалгалт).
// «Нэмэлт тест» гэсэн 5 шинэ тест файлын төгсгөлд байна.
// =========================================================
(() => {
  "use strict";

  const results = [];

  const show = (v) => (v !== v ? "NaN" : v === undefined ? "undefined" : JSON.stringify(v));
  const same = (a, b) => (a !== a && b !== b) || show(a) === show(b);
  const eq = (actual, expected, note = "") => {
    if (!same(actual, expected)) {
      throw new Error(`${note}хүлээсэн ${show(expected)}, гарсан ${show(actual)}`);
    }
  };
  const ok = (cond, note = "нөхцөл биелсэнгүй") => { if (!cond) throw new Error(note); };
  const throwsError = (fn, note = "Error хүлээсэн") => {
    try { fn(); } catch { return; }
    throw new Error(note);
  };
  const deepFreeze = (o) => {
    Object.values(o).forEach((v) => { if (typeof v === "object" && v !== null) deepFreeze(v); });
    return Object.freeze(o);
  };
  const test = (group, name, fn) => {
    try { fn(); results.push({ group, name, pass: true, error: "" }); }
    catch (e) { results.push({ group, name, pass: false, error: e.message }); }
  };

  const fixture = () => deepFreeze([
    { id: 1, title: "Уулын өглөө", place: "Хангай",  date: "2025-06-14", likes: 2, tags: ["уул", "өглөө"] },
    { id: 2, title: "Тунгалаг нуур", place: "Хөвсгөл", date: "2025-07-02", likes: 5, tags: ["нуур"] },
    { id: 3, title: "Нуурын эрэг",  place: "Хөвсгөл", date: "2025-08-17", likes: 1, tags: ["нуур", "эрэг"] },
    { id: 4, title: "Элсэн манхан", place: "Говь",    date: "2025-05-30", likes: 3, tags: [] }
  ]);
  const ids = (list) => list.map((p) => p.id);

  // ================= utils.js =================
  test("utils", "бүх 6 функц arrow функц (prototype байхгүй)", () => {
    [clamp, average, greet, makeCounter, applyN, compose].forEach((fn) => eq(fn.prototype, undefined, `${fn.name}: `));
  });
  test("utils", "clamp: доор / дотор / дээр", () => {
    eq(clamp(-5, 0, 10), 0); eq(clamp(5, 0, 10), 5); eq(clamp(15, 0, 10), 10);
  });
  test("utils", "clamp: хил дээр, сөрөг завсар", () => {
    eq(clamp(0, 0, 10), 0); eq(clamp(10, 0, 10), 10); eq(clamp(-7, -5, -1), -5);
  });
  test("utils", "average: 3 тоо, 1 тоо, хоосон", () => {
    eq(average(1, 2, 3), 2); eq(average(7), 7); eq(average(), 0);
  });
  test("utils", "greet: анхдагч «Зочин», нэртэй", () => {
    eq(greet(), "Сайн байна уу, Зочин!"); eq(greet("Болд"), "Сайн байна уу, Болд!"); eq(greet(undefined), "Сайн байна уу, Зочин!");
  });
  test("utils", "makeCounter: дуудах бүрт +1, start-аас эхэлнэ", () => {
    const c = makeCounter(); eq([c(), c(), c()], [1, 2, 3]);
    const d = makeCounter(10); eq(d(), 11);
  });
  test("utils", "makeCounter: тоолуурууд хараат бус", () => {
    const a = makeCounter(); const b = makeCounter(); a(); a(); eq(b(), 1);
  });
  test("utils", "applyN: n удаа хэрэглэнэ", () => {
    eq(applyN((x) => x * 2, 3, 1), 8); eq(applyN((x) => x + 1, 5, 0), 5);
  });
  test("utils", "applyN: n = 0 эсвэл сөрөг → x хэвээр", () => {
    eq(applyN((x) => x * 2, 0, 7), 7); eq(applyN((x) => x * 2, -2, 7), 7);
  });
  test("utils", "compose(f, g)(x) = f(g(x)) — дараалал чухал", () => {
    const inc = (x) => x + 1; const dbl = (x) => x * 2;
    eq(compose(inc, dbl)(5), 11); eq(compose(dbl, inc)(5), 12);
  });

  // ================= photoTools.js =================
  test("photoTools", "byPlace: шүүнэ; хоосон/«all» бол бүгд (шинэ массив)", () => {
    const p = fixture();
    eq(ids(byPlace(p, "Хөвсгөл")), [2, 3]); eq(ids(byPlace(p, "")), [1, 2, 3, 4]);
    eq(ids(byPlace(p, "all")), [1, 2, 3, 4]); ok(byPlace(p, "") !== p, "шинэ массив байх ёстой");
  });
  test("photoTools", "withTag: тагаар шүүнэ", () => {
    const p = fixture(); eq(ids(withTag(p, "нуур")), [2, 3]); eq(withTag(p, "байхгүй"), []);
  });
  test("photoTools", "searchPhotos: гарчиг, газар, таг; том/жижиг үсэг", () => {
    const p = fixture();
    eq(ids(searchPhotos(p, "УУЛ")), [1]); eq(ids(searchPhotos(p, "хөвсгөл")), [2, 3]); eq(ids(searchPhotos(p, "эрэг")), [3]);
  });
  test("photoTools", "sortByLikes: буурах дараалал, оролт өөрчлөгдөхгүй", () => {
    const p = fixture(); eq(ids(sortByLikes(p)), [2, 4, 1, 3]); eq(ids(p), [1, 2, 3, 4]);
  });
  test("photoTools", "sortByDate: desc (анхдагч) ба asc", () => {
    const p = fixture(); eq(ids(sortByDate(p)), [3, 2, 1, 4]); eq(ids(sortByDate(p, "asc")), [4, 1, 2, 3]);
  });
  test("photoTools", "topLiked: анхдагч 3, n хэтэрвэл бүгд, 0 → хоосон", () => {
    const p = fixture(); eq(ids(topLiked(p)), [2, 4, 1]); eq(ids(topLiked(p, 99)), [2, 4, 1, 3]); eq(topLiked(p, 0), []);
  });
  test("photoTools", "uniquePlaces: давхцалгүй, анх гарсан дарааллаар", () => {
    eq(uniquePlaces(fixture()), ["Хангай", "Хөвсгөл", "Говь"]);
  });
  test("photoTools", "uniqueTags: давхцалгүй", () => {
    eq(uniqueTags(fixture()), ["уул", "өглөө", "нуур", "эрэг"]);
  });
  test("photoTools", "бүх функц оролтоо өөрчлөөгүй (frozen), шинэ массив буцаана", () => {
    const p = fixture();
    [byPlace(p, "Говь"), withTag(p, "уул"), searchPhotos(p, "а"), sortByLikes(p), sortByDate(p), topLiked(p), uniquePlaces(p), uniqueTags(p)]
      .forEach((out) => ok(Array.isArray(out) && out !== p, "шинэ массив буцаах ёстой"));
  });

  // ================= objectTools.js =================
  test("objectTools", "likePhoto: +1, анхных өөрчлөгдөхгүй", () => {
    const [a] = fixture(); const b = likePhoto(a); eq(b.likes, 3); eq(a.likes, 2); ok(a !== b);
  });
  test("objectTools", "addTag: нэмнэ, давхцвал нэмэхгүй", () => {
    const [a] = fixture(); eq(addTag(a, "шинэ").tags, ["уул", "өглөө", "шинэ"]); eq(addTag(a, "уул").tags, ["уул", "өглөө"]);
  });
  test("objectTools", "removeTag: хасна", () => {
    const [a] = fixture(); eq(removeTag(a, "уул").tags, ["өглөө"]); eq(removeTag(a, "байхгүй").tags, ["уул", "өглөө"]);
  });
  test("objectTools", "updatePhoto: шинэчилнэ, id өөрчлөгдөхгүй", () => {
    const [a] = fixture(); const b = updatePhoto(a, { title: "Шинэ", id: 99 });
    eq(b.title, "Шинэ"); eq(b.id, 1); eq(a.title, "Уулын өглөө");
  });
  test("objectTools", "pick: өгсөн түлхүүрүүд (байхгүйг алгасна)", () => {
    const [a] = fixture(); eq(pick(a, "id", "title", "байхгүй"), { id: 1, title: "Уулын өглөө" });
  });
  test("objectTools", "omit: өгсөн түлхүүрүүдийг хасна", () => {
    const [a] = fixture(); eq(Object.keys(omit(a, "tags", "date", "likes")), ["id", "title", "place"]);
  });
  test("objectTools", "summarize: destructuring + анхдагч утга", () => {
    const [a] = fixture();
    eq(summarize(a), { title: "Уулын өглөө", place: "Хангай", likes: 2, tagCount: 2 });
    eq(summarize({ title: "X", place: "Y" }), { title: "X", place: "Y", likes: 0, tagCount: 0 });
  });
  test("objectTools", "mergeDefaults: photo давуу, дутууг нөхнө", () => {
    eq(mergeDefaults({ a: 1 }, { a: 9, b: 2 }), { a: 1, b: 2 });
  });
  test("objectTools", "groupByPlace: Object.groupBy-аар бүлэглэнэ", () => {
    const g = groupByPlace(fixture());
    eq(Object.keys(g), ["Хангай", "Хөвсгөл", "Говь"]); eq(ids(g["Хөвсгөл"]), [2, 3]);
  });

  // ================= Album =================
  const sample = () => [
    { id: 1, title: "A", likes: 0, tags: ["x"] },
    { id: 5, title: "B", likes: 2, tags: [] }
  ];
  test("Album", "size getter", () => { eq(new Album(sample()).size, 2); eq(new Album().size, 0); });
  test("Album", "photos getter — ГҮН хуулбар (оролт, гаралтыг өөрчилсөн ч албом хэвээр)", () => {
    const input = sample(); const album = new Album(input);
    input[0].tags.push("hack");
    const out = album.photos; out[0].tags.push("hack2"); out.pop();
    eq(album.size, 2); eq(album.find(1).tags, ["x"]);
  });
  test("Album", "find: олдвол хуулбар, олдохгүй бол undefined", () => {
    const album = new Album(sample()); const p = album.find(5); p.title = "ӨӨРЧИЛСӨН";
    eq(album.find(5).title, "B"); eq(album.find(99), undefined);
  });
  test("Album", "#photos private — гаднаас хандах боломжгүй", () => {
    const album = new Album(sample());
    eq(Object.keys(album), []); eq(album.photos_, undefined);
    throwsError(() => { album.photos = []; }, "getter-д оноох боломжгүй байх ёстой");
    throwsError(() => { album.size = 100; }, "size-д оноох боломжгүй байх ёстой");
  });
  test("Album", "add: id байхгүй бол max + 1, likes = 0, tags = []", () => {
    const album = new Album(sample()); const p = album.add({ title: "Шинэ" });
    eq(p.id, 6); eq(p.likes, 0); eq(p.tags, []); eq(album.size, 3);
  });
  test("Album", "add: хоосон албомд id = 1", () => { eq(new Album().add({ title: "A" }).id, 1); });
  test("Album", "add: өгсөн id-г хадгална; давхардсан id → Error", () => {
    const album = new Album(sample()); eq(album.add({ id: 20, title: "C" }).id, 20);
    throwsError(() => album.add({ id: 20, title: "D" }), "давхардсан id-д Error хүлээсэн");
  });
  test("Album", "add: оролтын объектыг өөрчлөхгүй, дараа нь өөрчилсөн ч нөлөөлөхгүй", () => {
    const album = new Album(); const input = deepFreeze({ title: "T", tags: ["a"] });
    const p = album.add(input); eq(input, { title: "T", tags: ["a"] }); p.tags.push("z"); eq(album.find(p.id).tags, ["a"]);
  });
  test("Album", "remove: true / false", () => {
    const album = new Album(sample()); eq(album.remove(1), true); eq(album.remove(1), false); eq(album.size, 1);
  });
  test("Album", "like: нэмнэ, шинэ тоог буцаана", () => {
    const album = new Album(sample()); eq(album.like(5), 3); eq(album.find(5).likes, 3); eq(album.find(1).likes, 0);
  });
  test("Album", "toJSON / JSON.stringify", () => {
    const album = new Album(sample()); eq(album.toJSON().photos.length, 2); eq(JSON.parse(JSON.stringify(album)).photos[1].id, 5);
  });
  test("Album", "static from: JSON мөр, объект, массив", () => {
    const album = new Album(sample());
    eq(Album.from(JSON.stringify(album)).photos, album.photos);
    eq(Album.from({ photos: sample() }).size, 2); eq(Album.from(sample()).size, 2); eq(Album.from("{}").size, 0);
    ok(Album.from(sample()) instanceof Album);
  });

  // ================= FeaturedAlbum =================
  test("FeaturedAlbum", "Album-ийн дэд класс (extends / super)", () => {
    const f = new FeaturedAlbum(sample()); ok(f instanceof Album && f instanceof FeaturedAlbum); eq(f.size, 2);
  });
  test("FeaturedAlbum", "анхны өгөгдөлд likes >= 3 бол онцлох", () => {
    const f = new FeaturedAlbum([{ id: 1, title: "A", likes: 3, tags: [] }, { id: 2, title: "B", likes: 2, tags: [] }]);
    eq(f.featured.map((p) => p.id), [1]);
  });
  test("FeaturedAlbum", "like 3-т хүрмэгц автоматаар онцлоно (2 like хүртэл онцлохгүй)", () => {
    const f = new FeaturedAlbum(sample());            // id 1: likes 0
    f.like(1); f.like(1); eq(f.isFeatured(1), false);
    f.like(1); eq(f.isFeatured(1), true); eq(f.featured.length, 1);
    eq(new FeaturedAlbum(sample()).like(5) >= 3, true);   // id 5: 2 → 3 болж онцлогдоно
  });
  test("FeaturedAlbum", "remove онцлохоос мөн хасна; add (likes >= 3) онцлоно", () => {
    const f = new FeaturedAlbum([{ id: 1, title: "A", likes: 4, tags: [] }]);
    f.remove(1); eq(f.featured, []); f.add({ title: "B", likes: 5 }); eq(f.featured.length, 1);
  });
  test("FeaturedAlbum", "feature / unfeature (гараар)", () => {
    const f = new FeaturedAlbum(sample());
    eq(f.feature(1), true); eq(f.isFeatured(1), true); eq(f.feature(99), false); eq(f.unfeature(1), true); eq(f.isFeatured(1), false);
  });
  test("FeaturedAlbum", "toJSON ба static from — онцлохыг сэргээнэ", () => {
    const f = new FeaturedAlbum(sample()); f.feature(1);
    const g = FeaturedAlbum.from(JSON.stringify(f));
    ok(g instanceof FeaturedAlbum); eq(g.featured.map((p) => p.id), [1]);
  });

  // ================= validateDate =================
  const today = new Date(2026, 5, 15);   // 2026-06-15
  test("validateDate", "зөв огноо", () => { eq(validateDate("2025-06-14", today).valid, true); eq(validateDate("2026-06-15", today).valid, true); });
  test("validateDate", "хоосон, буруу хэлбэр, байхгүй огноо", () => {
    eq(validateDate("", today).valid, false); eq(validateDate("14/06/2025", today).valid, false);
    eq(validateDate("2025-02-30", today).valid, false); eq(validateDate("2025-13-01", today).valid, false);
  });
  test("validateDate", "ирээдүйн болон 1900-аас өмнөх огноо", () => {
    eq(validateDate("2026-06-16", today).valid, false); eq(validateDate("1899-12-31", today).valid, false);
  });
  test("validators", "validateName-ийн label параметр: мессеж дэх нэр солигдоно", () => {
    eq(validateName("", "Газрын нэр").message, "Газрын нэр оруулна уу.");
  });

  // ================= Нэмэлт тест (өөрийн 5 шинэ тест) =================
  test("Нэмэлт", "1) хоосон массив — photoTools-ийн бүх функц хоосон массив буцаана", () => {
    const e = deepFreeze([]);
    [byPlace(e, "x"), withTag(e, "x"), searchPhotos(e, "x"), sortByLikes(e), sortByDate(e), topLiked(e), uniquePlaces(e), uniqueTags(e)]
      .forEach((out) => eq(out, []));
  });
  test("Нэмэлт", "2) давхардсан like — нэг зурагт дахин дахин like өгвөл бүрийг тооцно", () => {
    const album = new Album([{ id: 1, title: "A", likes: 0, tags: [] }]);
    album.like(1); album.like(1); album.like(1);
    eq(album.find(1).likes, 3); eq(album.size, 1);
  });
  test("Нэмэлт", "3) зөвхөн зай бүхий хайлт — бүгдийг буцаана, оролт өөрчлөгдөхгүй", () => {
    const p = fixture(); eq(ids(searchPhotos(p, "   ")), [1, 2, 3, 4]); eq(ids(searchPhotos(p, "\t\n")), [1, 2, 3, 4]);
  });
  test("Нэмэлт", "4) байхгүй id-д like / remove — юу ч өөрчлөхгүй", () => {
    const album = new Album(sample()); eq(album.like(999), undefined); eq(album.remove(999), false);
    eq(album.size, 2); eq(album.photos, new Album(sample()).photos);
  });
  test("Нэмэлт", "5) хайлт том/жижиг үсэг ялгахгүй, хоосон үр дүнд хоосон массив", () => {
    const p = fixture(); eq(ids(searchPhotos(p, "ЭЛСЭН")), [4]); eq(searchPhotos(p, "огт_байхгүй_үг"), []);
  });

  // ================= Үр дүн =================
  const failed = results.filter((r) => !r.pass);
  const title = `Лаб 10 — тест: ${results.length - failed.length} / ${results.length} амжилттай`;
  if (typeof console !== "undefined") {
    console.log(title);
    if (failed.length) console.table(failed.map((r) => ({ бүлэг: r.group, тест: r.name, алдаа: r.error })));
  }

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
  if (typeof module !== "undefined" && module.exports) module.exports = { results };
})();
