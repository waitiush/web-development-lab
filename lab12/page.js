// =========================================================
// Лаб 12 / 4-р даалгавар — page.js
// setBusy, showResult, onSubmit, onCancel (+ parseNumbers, summarize, initPage)
//
// Функцүүд нь DOM элементүүдийг `ui` объектоор, хамаарлуудыг (checkMany, api)
// параметрээр авдаг тул Node дээр хуурамч DOM-оор туршиж болно.
// ui = { doc, input, submitBtn, cancelBtn, list, status }
//
// Аюулгүй байдал: хэрэглэгчийн оруулсан дугаарыг ЗӨВХӨН textContent-ээр оруулна
// (innerHTML хэрэглэхгүй) — тиймээс <img onerror=...> гэх мэт XSS ажиллахгүй.
// =========================================================
(function (root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  else root.Page = exported;
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => exported.initPage(document));
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /** Текстийг (мөр, зай, таслал, цэгтэй таслалаар тусгаарласан) дугаарын жагсаалт болгоно. */
  const parseNumbers = (text) => String(text ?? "").split(/[\s,;]+/).filter(Boolean);

  /** Үр дүн бүрийн хүнд ойлгомжтой тайлбар. */
  const describe = (result) => {
    let text;
    switch (result.status) {
      case "ok":      text = result.win ? `Хожсон — ${result.prize}` : "Хожоогүй"; break;
      case "invalid": text = `Буруу дугаар — ${result.message}`; break;
      case "timeout": text = "Хугацаа хэтэрсэн — сервер хариу өгсөнгүй"; break;
      case "aborted": text = "Цуцлагдсан"; break;
      default:        text = `Алдаа — ${result.message}`;
    }
    if (result.attempts > 1) text += ` · ${result.attempts} оролдлого`;
    return text;
  };

  /** Шалгалт явагдаж буй / дууссан төлөвийг UI дээр тусгана. */
  const setBusy = (ui, busy) => {
    ui.submitBtn.disabled = busy;
    ui.input.readOnly = busy;                 // disabled биш — focus алдагдахгүй
    ui.cancelBtn.hidden = !busy;
    ui.cancelBtn.disabled = !busy;
    ui.list.setAttribute("aria-busy", String(busy));
    if (busy) ui.status.textContent = "Шалгаж байна…";
  };

  /** Нэг үр дүнг жагсаалтад нэмнэ. Дугаарыг textContent-ээр оруулна. */
  const showResult = (ui, result) => {
    const item = ui.doc.createElement("li");
    item.className =
      `result result--${result.status}` + (result.status === "ok" && result.win ? " result--win" : "");

    const number = ui.doc.createElement("strong");
    number.className = "result__number";
    number.textContent = result.number === "" ? "(хоосон)" : result.number;   // ← хэрэглэгчийн текст

    const text = ui.doc.createElement("span");
    text.className = "result__text";
    text.textContent = describe(result);

    item.append(number, text);
    ui.list.append(item);
    return item;
  };

  /** Дүнгийн мөр: «Дууслаа: 5 дугаар — хожсон 1, хожоогүй 3, цуцлагдсан 1». */
  const summarize = (results) => {
    const count = (pred) => results.filter(pred).length;
    const parts = [
      ["хожсон", count((r) => r.status === "ok" && r.win)],
      ["хожоогүй", count((r) => r.status === "ok" && !r.win)],
      ["буруу", count((r) => r.status === "invalid")],
      ["хугацаа хэтэрсэн", count((r) => r.status === "timeout")],
      ["алдаатай", count((r) => r.status === "error")],
      ["цуцлагдсан", count((r) => r.status === "aborted")]
    ].filter(([, n]) => n > 0).map(([label, n]) => `${label} ${n}`);
    return `Дууслаа: ${results.length} дугаар — ${parts.join(", ")}`;
  };

  /** form submit. deps = { ui, state, checkMany, api, limit, timeoutMs, retries } */
  const onSubmit = async (event, deps) => {
    event.preventDefault();
    const { ui, state, checkMany, api, limit = 3, timeoutMs, retries } = deps;
    if (state.controller) return;                       // давхар дарахаас сэргийлнэ

    const numbers = parseNumbers(ui.input.value);
    if (numbers.length === 0) {
      ui.status.textContent = "Дор хаяж нэг дугаар оруулна уу.";
      return [];
    }

    const controller = new AbortController();
    state.controller = controller;
    ui.list.replaceChildren();
    setBusy(ui, true);

    try {
      const results = await checkMany(numbers, {
        api, limit, timeoutMs, retries,
        signal: controller.signal,
        onProgress: (result) => showResult(ui, result)  // үр дүн бэлэн болох бүрт шууд харуулна
      });
      ui.status.textContent = summarize(results);
      return results;
    } catch (error) {
      ui.status.textContent = `Алдаа гарлаа: ${error.message}`;
      return [];
    } finally {
      state.controller = null;
      setBusy(ui, false);
    }
  };

  /** «Цуцлах» товч: явж буй шалгалтыг AbortController-оор зогсооно. */
  const onCancel = (ui, state) => {
    if (!state.controller) return;
    ui.status.textContent = "Цуцалж байна…";
    state.controller.abort();
  };

  // ---------- Хөтөч дээр холбох ----------
  const SAMPLE = ["123457", "123456", "12ab", "123400", "123413", "123499"];

  const initPage = (doc) => {
    const $ = (id) => doc.getElementById(id);
    const { checkMany } = root.CheckTools;
    const ui = {
      doc, input: $("numbers"), submitBtn: $("check-btn"),
      cancelBtn: $("cancel-btn"), list: $("results"), status: $("status")
    };
    const state = { controller: null };

    $("check-form").addEventListener("submit", (event) =>
      onSubmit(event, {
        ui, state, checkMany,
        api: root.MockApi.createMockApi(),              // submit бүрт шинэ «сервер»
        limit: Number($("limit").value),
        timeoutMs: 800,
        retries: 2
      })
    );
    ui.cancelBtn.addEventListener("click", () => onCancel(ui, state));
    $("sample-btn").addEventListener("click", () => { ui.input.value = SAMPLE.join("\n"); ui.input.focus(); });

    // ---------- 5-р даалгавар: хугацаа хэмжих ----------
    const benchBtn = $("bench-btn");
    benchBtn.addEventListener("click", async () => {
      benchBtn.disabled = true;
      $("bench-status").textContent = "Хэмжиж байна (~3.2 секунд)…";
      const rows = await root.Bench.runBenchmark({ count: 5, limit: 3, latency: 400 });
      const body = $("bench-body");
      body.replaceChildren();
      for (const r of rows) {
        const tr = doc.createElement("tr");
        for (const value of [r.mode, r.measuredMs, r.theoryMs, (r.diffMs > 0 ? "+" : "") + r.diffMs]) {
          const td = doc.createElement("td");
          td.textContent = value;
          tr.append(td);
        }
        body.append(tr);
      }
      $("bench-status").textContent = "Дууслаа.";
      benchBtn.disabled = false;
    });
  };

  return { parseNumbers, describe, setBusy, showResult, summarize, onSubmit, onCancel, initPage };
});
