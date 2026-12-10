// =========================================================
// Лаб 12 — tests/run-tests.js
// Ажиллуулах:  node tests/run-tests.js      (эсвэл: npm test)
// 45 тест: Даалгавар 1 (12) + 2 (12) + 3 (16) + 4 (5). Гадны сан хэрэггүй.
// =========================================================
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const { sleep, withTimeout, retry, TimeoutError } = require(path.join(root, "asyncTools.js"));
const { checkOne, mapLimit, checkMany } = require(path.join(root, "check.js"));
const Page = require(path.join(root, "page.js"));

// ---------- жижиг тест ажиллуулагч ----------
const groups = [];
let current;
const group = (name, expected) => { current = { name, expected, tests: [] }; groups.push(current); };
const test = (name, fn) => current.tests.push({ name, fn });

// ---------- туслахууд ----------
const tick = () => new Promise((resolve) => setImmediate(resolve));
const elapsed = async (fn) => { const t0 = Date.now(); const value = await fn(); return [value, Date.now() - t0]; };
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

/** api хуурамч: handler(number, signal, callNo) → Promise. calls — дуудагдсан дугаарууд. */
const stubApi = (handler) => {
  const calls = [];
  return { calls, checkTicket: (n, opts) => { calls.push(n); return handler(n, opts && opts.signal, calls.length); } };
};
const winsOn7 = (n) => Promise.resolve({ win: n.endsWith("7"), prize: n.endsWith("7") ? "10,000₮" : null });
const serverError = (code, message) => Object.assign(new Error(message), { code });

/** Нэгэн зэрэг ажиллаж буй тоог хэмжинэ. */
const probe = () => {
  let active = 0, max = 0;
  return {
    get max() { return max; },
    run: async (ms) => { active++; max = Math.max(max, active); try { await sleep(ms); } finally { active--; } }
  };
};

// =========================================================
// Даалгавар 1 — sleep, withTimeout, retry (12 тест)
// =========================================================
group("Даалгавар 1 — sleep, withTimeout, retry", 12);

test("sleep: ms-ийн дараа undefined-ээр биелнэ", async () => {
  const [value, ms] = await elapsed(() => sleep(40));
  assert.equal(value, undefined);
  assert.ok(ms >= 35 && ms < 300, `хугацаа ${ms} мс`);
});
test("sleep(0): шууд биелнэ", async () => {
  const [, ms] = await elapsed(() => sleep(0));
  assert.ok(ms < 100);
});
test("sleep: дундаас нь цуцалбал AbortError-оор татгалзана", async () => {
  const c = new AbortController();
  const p = sleep(1000, { signal: c.signal });
  setTimeout(() => c.abort(), 20);
  const [, ms] = await elapsed(() => assert.rejects(p, { name: "AbortError" }));
  assert.ok(ms < 500, "1000 мс хүлээлгүй тасарсан байх ёстой");
});
test("sleep: аль хэдийн цуцлагдсан signal → шууд AbortError", async () => {
  const c = new AbortController(); c.abort();
  const [, ms] = await elapsed(() => assert.rejects(sleep(1000, { signal: c.signal }), { name: "AbortError" }));
  assert.ok(ms < 100);
});

test("withTimeout: хугацаандаа биелвэл утгыг нь буцаана", async () => {
  assert.equal(await withTimeout(sleep(10).then(() => 42), 500), 42);
});
test("withTimeout: хугацаа хэтэрвэл TimeoutError", async () => {
  const [, ms] = await elapsed(() =>
    assert.rejects(withTimeout(sleep(400), 30), (e) => e instanceof TimeoutError && e.name === "TimeoutError")
  );
  assert.ok(ms < 300, `хугацаа ${ms} мс`);
});
test("withTimeout: promise өөрөө татгалзвал тэр алдааг (TimeoutError биш) дамжуулна", async () => {
  await assert.rejects(withTimeout(Promise.reject(new Error("boom")), 200), { message: "boom" });
});
test("withTimeout: функц хэлбэр — хугацаа хэтэрвэл signal-ыг abort хийнэ, амжилттай үед хийхгүй", async () => {
  let slowSignal;
  await assert.rejects(
    withTimeout((s) => { slowSignal = s; return sleep(400, { signal: s }); }, 30),
    { name: "TimeoutError" }
  );
  assert.equal(slowSignal.aborted, true);

  let fastSignal;
  assert.equal(await withTimeout((s) => { fastSignal = s; return Promise.resolve("ok"); }, 200), "ok");
  assert.equal(fastSignal.aborted, false);
});

test("retry: эхний оролдлогоор амжилттай бол нэг л удаа дуудна", async () => {
  let calls = 0;
  assert.equal(await retry(async () => { calls++; return "ok"; }, { retries: 3, delay: 1 }), "ok");
  assert.equal(calls, 1);
});
test("retry: алдаа гарвал дахин оролдоно; хүлээлт нь exponential backoff (20 + 40 мс)", async () => {
  let calls = 0;
  const [value, ms] = await elapsed(() =>
    retry(async () => { calls++; if (calls < 3) throw new Error(`fail-${calls}`); return "ok"; },
          { retries: 3, delay: 20, factor: 2 })
  );
  assert.equal(value, "ok");
  assert.equal(calls, 3);
  assert.ok(ms >= 55, `backoff-ийн нийлбэр ≥ 60 мс байх ёстой, гарсан ${ms}`);
});
test("retry: retries дуусахад сүүлийн алдааг шидэнэ (нийт retries + 1 дуудлага)", async () => {
  let calls = 0;
  await assert.rejects(
    retry(async () => { calls++; throw new Error(`fail-${calls}`); }, { retries: 2, delay: 1 }),
    { message: "fail-3" }
  );
  assert.equal(calls, 3);
});
test("retry: shouldRetry false бол шууд зогсоно; AbortError-ийг дахин оролдохгүй", async () => {
  let a = 0;
  await assert.rejects(
    retry(async () => { a++; throw Object.assign(new Error("bad"), { code: "INVALID" }); },
          { retries: 5, delay: 1, shouldRetry: (e) => e.code !== "INVALID" }),
    { code: "INVALID" }
  );
  assert.equal(a, 1);

  let b = 0;
  await assert.rejects(
    retry(async () => { b++; const e = new Error("abort"); e.name = "AbortError"; throw e; }, { retries: 5, delay: 1 }),
    { name: "AbortError" }
  );
  assert.equal(b, 1);
});

// =========================================================
// Даалгавар 2 — checkOne (12 тест)
// =========================================================
group("Даалгавар 2 — checkOne", 12);

test("ok: api-ийн хариуг status ok, win, prize, attempts-тай буцаана", async () => {
  const api = stubApi(() => Promise.resolve({ win: true, prize: "10,000₮" }));
  assert.deepEqual(await checkOne("123457", { api }),
    { number: "123457", status: "ok", win: true, prize: "10,000₮", attempts: 1 });
});
test("invalid: 6 оронтой тоо биш мөр → api дуудахгүй", async () => {
  const api = stubApi(winsOn7);
  for (const bad of ["12ab56", "12345", "1234567", "", "   ", "12 3456"]) {
    assert.equal((await checkOne(bad, { api })).status, "invalid", `"${bad}"`);
  }
  assert.equal(api.calls.length, 0);
});
test("invalid: мөр биш оролт (null, undefined, тоо, объект) → шидэхгүй, invalid", async () => {
  const api = stubApi(winsOn7);
  for (const bad of [null, undefined, 123456, {}, ["123456"]]) {
    assert.equal((await checkOne(bad, { api })).status, "invalid");
  }
  assert.equal(api.calls.length, 0);
});
test("зай тайрна: ' 123456 ' → api-д '123456' өгнө", async () => {
  const api = stubApi(winsOn7);
  const r = await checkOne("  123456  ", { api });
  assert.deepEqual(api.calls, ["123456"]);
  assert.equal(r.number, "123456");
  assert.equal(r.status, "ok");
});
test("invalid: сервер code INVALID гэж татгалзвал invalid (дахин оролдохгүй)", async () => {
  const api = stubApi(() => Promise.reject(serverError("INVALID", "Дугаар буруу")));
  const r = await checkOne("123456", { api, retries: 3, retryDelay: 1 });
  assert.equal(r.status, "invalid");
  assert.equal(api.calls.length, 1);
});
test("timeout: сервер хариу өгөхгүй бол status timeout", async () => {
  const api = stubApi(() => new Promise(() => {}));
  const r = await checkOne("123456", { api, timeoutMs: 20, retries: 0 });
  assert.equal(r.status, "timeout");
  assert.equal(r.attempts, 1);
});
test("error: бусад алдаа → status error, мессеж хадгална", async () => {
  const api = stubApi(() => Promise.reject(new Error("Сервер унав")));
  const r = await checkOne("123456", { api, retries: 0 });
  assert.equal(r.status, "error");
  assert.equal(r.message, "Сервер унав");
});
test("хэзээ ч шидэхгүй: синхрон throw, Error биш утга, api байхгүй", async () => {
  const a = await checkOne("123456", { api: { checkTicket() { throw new Error("sync"); } }, retries: 0 });
  assert.deepEqual([a.status, a.message], ["error", "sync"]);
  const b = await checkOne("123456", { api: stubApi(() => Promise.reject("boom")), retries: 0 });
  assert.deepEqual([b.status, b.message], ["error", "boom"]);
  assert.equal((await checkOne("123456", { retries: 0 })).status, "error");     // api байхгүй
  assert.equal((await checkOne("123456")).status, "error");                      // options байхгүй
});
test("retry: түр алдаа гарвал дахин оролдож амжилттай болно (attempts = 2)", async () => {
  const api = stubApi((n, s, call) => call === 1 ? Promise.reject(new Error("түр")) : winsOn7(n));
  const r = await checkOne("123457", { api, retries: 2, retryDelay: 1 });
  assert.equal(r.status, "ok");
  assert.equal(r.win, true);
  assert.equal(r.attempts, 2);
});
test("retry дууссаны дараа error: attempts = retries + 1", async () => {
  const api = stubApi(() => Promise.reject(new Error("үргэлж унана")));
  const r = await checkOne("123456", { api, retries: 2, retryDelay: 1 });
  assert.equal(r.status, "error");
  assert.equal(r.attempts, 3);
  assert.equal(api.calls.length, 3);
});
test("aborted: эхлэхээс өмнө цуцлагдсан signal → api дуудахгүй", async () => {
  const c = new AbortController(); c.abort();
  const api = stubApi(winsOn7);
  const r = await checkOne("123456", { api, signal: c.signal });
  assert.equal(r.status, "aborted");
  assert.equal(api.calls.length, 0);
});
test("aborted: хүсэлт явж байхад цуцалбал aborted (timeout, error биш), дахин оролдохгүй", async () => {
  const c = new AbortController();
  const api = stubApi((n, signal) => sleep(1000, { signal }));
  setTimeout(() => c.abort(), 20);
  const [r, ms] = await elapsed(() => checkOne("123456", { api, signal: c.signal, timeoutMs: 5000, retries: 3, retryDelay: 1 }));
  assert.equal(r.status, "aborted");
  assert.equal(api.calls.length, 1);
  assert.ok(ms < 500, `хугацаа ${ms} мс`);
});

// =========================================================
// Даалгавар 3 — mapLimit, checkMany (16 тест)
// =========================================================
group("Даалгавар 3 — mapLimit, checkMany", 16);

test("mapLimit: хоосон массив → [] (fn дуудахгүй)", async () => {
  let calls = 0;
  assert.deepEqual(await mapLimit([], 3, async () => { calls++; }), []);
  assert.equal(calls, 0);
});
test("mapLimit: үр дүн оролтын дарааллаар (хожим эхэлсэн нь түрүүлж дууссан ч)", async () => {
  const delays = [60, 10, 30, 5];
  assert.deepEqual(await mapLimit(delays, 4, async (ms, i) => { await sleep(ms); return i; }), [0, 1, 2, 3]);
});
test("mapLimit: нэгэн зэрэг limit-ээс хэтрэхгүй (limit 2, 6 ажил → яг 2)", async () => {
  const p = probe();
  await mapLimit([1, 2, 3, 4, 5, 6], 2, () => p.run(15));
  assert.equal(p.max, 2);
});
test("mapLimit: limit = 1 бол дараалан — нэг нэгээр, оролтын дарааллаар эхэлнэ", async () => {
  const p = probe(); const started = [];
  await mapLimit(["a", "b", "c"], 1, async (x) => { started.push(x); await p.run(5); });
  assert.equal(p.max, 1);
  assert.deepEqual(started, ["a", "b", "c"]);
});
test("mapLimit: limit нь ажлын тооноос их бол бүгд зэрэг эхэлнэ", async () => {
  const p = probe();
  await mapLimit([1, 2, 3], 10, () => p.run(15));
  assert.equal(p.max, 3);
});
test("mapLimit: fn-д (item, index) дамжина", async () => {
  const seen = [];
  await mapLimit(["x", "y"], 2, async (item, index) => { seen.push([item, index]); });
  assert.deepEqual(seen.sort(), [["x", 0], ["y", 1]]);
});
test("mapLimit: fn шидвэл эхний алдаагаар татгалзаж, шинэ ажил эхлүүлэхээ болино", async () => {
  let calls = 0;
  await assert.rejects(
    mapLimit([0, 1, 2, 3, 4], 1, async (x) => { calls++; if (x === 1) throw new Error("муу"); return x; }),
    { message: "муу" }
  );
  assert.equal(calls, 2);
});
test("mapLimit: буруу limit (0, -1, 1.5, NaN, '3', undefined, Infinity) → RangeError", async () => {
  for (const bad of [0, -1, 1.5, NaN, "3", undefined, Infinity]) {
    await assert.rejects(mapLimit([1], bad, async (x) => x), { name: "RangeError" }, String(bad));
  }
});
test("mapLimit: Promise биш (синхрон) утга буцаадаг fn-тэй ажиллана", async () => {
  assert.deepEqual(await mapLimit([1, 2, 3], 2, (x) => x * 10), [10, 20, 30]);
});
test("mapLimit: нэг ажил дуусмагц чөлөөлөгдсөн «слот»-д дараагийнх нь шууд эхэлнэ", async () => {
  const gates = [deferred(), deferred(), deferred(), deferred()];
  const started = [];
  const run = mapLimit([0, 1, 2, 3], 2, async (i) => { started.push(i); await gates[i].promise; return i; });
  await tick();           assert.deepEqual(started, [0, 1]);
  gates[1].resolve();
  await tick();           assert.deepEqual(started, [0, 1, 2], "1 дууссан → 2 эхэлсэн");
  gates[0].resolve();
  await tick();           assert.deepEqual(started, [0, 1, 2, 3], "0 дууссан → 3 эхэлсэн");
  gates[2].resolve(); gates[3].resolve();
  assert.deepEqual(await run, [0, 1, 2, 3]);
});

test("checkMany: дугаар бүрт үр дүн, оролтын дарааллаар", async () => {
  const api = stubApi(winsOn7);
  const r = await checkMany(["123457", "123456", "100001"], { api, limit: 2 });
  assert.deepEqual(r.map((x) => x.number), ["123457", "123456", "100001"]);
  assert.deepEqual(r.map((x) => x.win), [true, false, false]);
});
test("checkMany: холимог — invalid, ok, error, timeout зэрэг ангилагдана, хэзээ ч татгалзахгүй", async () => {
  const api = stubApi((n) => {
    if (n.endsWith("13")) return Promise.reject(new Error("унав"));
    if (n.endsWith("00")) return new Promise(() => {});
    return winsOn7(n);
  });
  const r = await checkMany(["12ab", "123457", "123413", "123400"], { api, limit: 4, timeoutMs: 25, retries: 0 });
  assert.deepEqual(r.map((x) => x.status), ["invalid", "ok", "error", "timeout"]);
});
test("checkMany: api-д нэгэн зэрэг хамгийн ихдээ limit хүсэлт очино", async () => {
  const p = probe();
  const api = stubApi(async (n) => { await p.run(15); return { win: false, prize: null }; });
  const numbers = Array.from({ length: 8 }, (_, i) => String(100001 + i));
  const r = await checkMany(numbers, { api, limit: 3 });
  assert.equal(r.length, 8);
  assert.ok(r.every((x) => x.status === "ok"));
  assert.equal(p.max, 3);
});
test("checkMany: хоосон жагсаалт → []", async () => {
  assert.deepEqual(await checkMany([], { api: stubApi(winsOn7) }), []);
});
test("checkMany: onProgress дугаар бүрт нэг удаа (result, index)-тэй дуудагдана", async () => {
  const api = stubApi(winsOn7);
  const seen = [];
  await checkMany(["123457", "123456", "100001"], { api, limit: 2, onProgress: (result, index) => seen.push([index, result.number]) });
  assert.deepEqual(seen.sort(), [[0, "123457"], [1, "123456"], [2, "100001"]]);
});
test("checkMany: цуцлавал явж буй болон эхлээгүй бүх дугаар aborted болно", async () => {
  const c = new AbortController();
  const api = stubApi((n, signal) => sleep(1000, { signal }).then(() => ({ win: false })));
  const numbers = Array.from({ length: 6 }, (_, i) => String(100001 + i));
  setTimeout(() => c.abort(), 30);
  const [r, ms] = await elapsed(() => checkMany(numbers, { api, limit: 2, signal: c.signal, timeoutMs: 5000, retries: 0 }));
  assert.equal(r.length, 6);
  assert.ok(r.every((x) => x.status === "aborted"));
  assert.equal(api.calls.length, 2, "зөвхөн эхний 2 нь эхэлсэн");
  assert.ok(ms < 500, `хугацаа ${ms} мс`);
});

// =========================================================
// Даалгавар 4 — хуудас: setBusy, showResult, onSubmit, цуцлах (5 тест)
// (+ гараар шалгах хэсэг: README.md)
// =========================================================
group("Даалгавар 4 — хуудас (setBusy, showResult, onSubmit, цуцлах)", 5);

/** DOM-гүй орчинд ажиллах хуурамч элемент. innerHTML-д утга оноовол алдаа шидэнэ. */
const fakeEl = (tag) => {
  const el = {
    tag, className: "", textContent: "", children: [], attrs: {},
    hidden: false, disabled: false, readOnly: false, value: "",
    append(...kids) { this.children.push(...kids); },
    replaceChildren(...kids) { this.children = [...kids]; },
    setAttribute(name, value) { this.attrs[name] = value; }
  };
  Object.defineProperty(el, "innerHTML", { get: () => "", set() { throw new Error("innerHTML хэрэглэж болохгүй (XSS)"); } });
  return el;
};
const fakeUi = () => ({
  doc: { createElement: fakeEl },
  input: fakeEl("textarea"), submitBtn: fakeEl("button"), cancelBtn: fakeEl("button"),
  list: fakeEl("ul"), status: fakeEl("p")
});
const fakeEvent = () => ({ prevented: false, preventDefault() { this.prevented = true; } });

test("setBusy: идэвхтэй үед товч түгжигдэж, «Цуцлах» гарч, aria-busy тохирно; дуусахад буцна", () => {
  const ui = fakeUi();
  ui.cancelBtn.hidden = true;
  Page.setBusy(ui, true);
  assert.equal(ui.submitBtn.disabled, true);
  assert.equal(ui.input.readOnly, true);
  assert.equal(ui.cancelBtn.hidden, false);
  assert.equal(ui.cancelBtn.disabled, false);
  assert.equal(ui.list.attrs["aria-busy"], "true");
  assert.equal(ui.status.textContent, "Шалгаж байна…");

  Page.setBusy(ui, false);
  assert.equal(ui.submitBtn.disabled, false);
  assert.equal(ui.input.readOnly, false);
  assert.equal(ui.cancelBtn.hidden, true);
  assert.equal(ui.list.attrs["aria-busy"], "false");
});

test("showResult: хэрэглэгчийн дугаарыг textContent-ээр оруулна (XSS ажиллахгүй, innerHTML хэрэглэхгүй)", () => {
  const ui = fakeUi();
  const payload = '<img src=x onerror="alert(1)">';
  const item = Page.showResult(ui, { number: payload, status: "invalid", message: "Дугаар яг 6 оронтой тоо байх ёстой", attempts: 0 });
  assert.equal(ui.list.children.length, 1);
  assert.equal(item.children[0].tag, "strong");
  assert.equal(item.children[0].textContent, payload);                 // текст хэвээр, HTML болоогүй
  assert.ok(item.children.every((child) => child.tag !== "img"));
});

test("showResult: ok(хожсон/хожоогүй), invalid, timeout, error, aborted бүгд зөв class, тайлбартай", () => {
  const ui = fakeUi();
  const cases = [
    [{ number: "123457", status: "ok", win: true, prize: "10,000₮", attempts: 1 }, "result--ok result--win", "Хожсон — 10,000₮"],
    [{ number: "123456", status: "ok", win: false, prize: null, attempts: 1 }, "result--ok", "Хожоогүй"],
    [{ number: "12ab", status: "invalid", message: "буруу", attempts: 0 }, "result--invalid", "Буруу дугаар — буруу"],
    [{ number: "123400", status: "timeout", message: "x", attempts: 3 }, "result--timeout", "Хугацаа хэтэрсэн — сервер хариу өгсөнгүй · 3 оролдлого"],
    [{ number: "123413", status: "error", message: "унав", attempts: 1 }, "result--error", "Алдаа — унав"],
    [{ number: "123499", status: "aborted", attempts: 0 }, "result--aborted", "Цуцлагдсан"]
  ];
  for (const [result, className, text] of cases) {
    const item = Page.showResult(ui, result);
    assert.ok(item.className.includes(className), `${result.status}: ${item.className}`);
    assert.equal(item.children[1].textContent, text);
  }
  assert.equal(ui.list.children.length, 6);
});

test("onSubmit: preventDefault, дугаарыг задлан checkMany-д өгч, үр дүнг харуулж, төгсгөлд busy-г буцаана", async () => {
  const ui = fakeUi();
  ui.input.value = " 123457,\n abc  100001 ";
  const state = { controller: null };
  const event = fakeEvent();
  let received;
  const results = await Page.onSubmit(event, {
    ui, state, api: {}, limit: 2,
    checkMany: async (numbers, options) => {
      received = { numbers, limit: options.limit, hasSignal: options.signal instanceof AbortSignal };
      for (const [i, n] of numbers.entries()) options.onProgress({ number: n, status: "ok", win: false, attempts: 1 }, i);
      return numbers.map((n) => ({ number: n, status: "ok", win: false, attempts: 1 }));
    }
  });
  assert.equal(event.prevented, true);
  assert.deepEqual(received, { numbers: ["123457", "abc", "100001"], limit: 2, hasSignal: true });
  assert.equal(ui.list.children.length, 3);
  assert.equal(results.length, 3);
  assert.match(ui.status.textContent, /^Дууслаа: 3 дугаар/);
  assert.equal(ui.submitBtn.disabled, false);
  assert.equal(state.controller, null);
});

test("цуцлах товч: явж буй шалгалтыг зогсоож, үр дүн aborted болж, busy төлөв буцна", async () => {
  const ui = fakeUi();
  ui.input.value = "100001 100002 100003 100004";
  const state = { controller: null };
  const api = stubApi((n, signal) => sleep(2000, { signal }).then(() => ({ win: false })));

  const running = Page.onSubmit(fakeEvent(), { ui, state, checkMany, api, limit: 2, timeoutMs: 5000, retries: 0 });
  await tick();
  assert.equal(ui.submitBtn.disabled, true, "шалгалт явж байна");
  assert.ok(state.controller, "AbortController үүссэн");

  Page.onCancel(ui, state);
  const [results, ms] = await elapsed(() => running);

  assert.ok(ms < 500, `2000 мс хүлээлгүй зогссон байх ёстой (${ms} мс)`);
  assert.equal(results.length, 4);
  assert.ok(results.every((r) => r.status === "aborted"));
  assert.equal(ui.list.children.length, 4);
  assert.match(ui.status.textContent, /цуцлагдсан 4/);
  assert.equal(ui.submitBtn.disabled, false);
  assert.equal(ui.cancelBtn.hidden, true);
  assert.equal(state.controller, null);
});

// =========================================================
// Ажиллуулах
// =========================================================
const withDeadline = (promise, ms, name) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`тест ${ms} мс-д дуусаагүй: ${name}`)), ms).unref())]);

(async () => {
  let passed = 0, total = 0;
  const wrongCount = [];

  for (const g of groups) {
    console.log(`\n${g.name}`);
    if (g.tests.length !== g.expected) wrongCount.push(`${g.name}: ${g.tests.length} тест (хүлээсэн ${g.expected})`);
    let ok = 0;
    for (const t of g.tests) {
      total++;
      try {
        await withDeadline(Promise.resolve().then(t.fn), 5000, t.name);
        ok++; passed++;
        console.log(`  ✔ ${t.name}`);
      } catch (error) {
        console.log(`  ✘ ${t.name}\n      ${String(error.message).split("\n").join("\n      ")}`);
      }
    }
    console.log(`  → ${ok}/${g.tests.length}`);
  }

  const auto = groups.slice(0, 3).reduce((s, g) => s + g.tests.length, 0);
  console.log(`\nДаалгавар 1–3 (автомат): ${auto} тест; Даалгавар 4: ${groups[3].tests.length} тест + гараар шалгах`);
  console.log(`НИЙТ: ${passed}/${total} амжилттай`);
  if (wrongCount.length) console.log("АНХААР — тестийн тоо зөрсөн:\n  " + wrongCount.join("\n  "));
  process.exitCode = passed === total && wrongCount.length === 0 ? 0 : 1;
})();
