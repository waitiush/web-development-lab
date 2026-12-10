// =========================================================
// Лаб 12 / 5-р даалгавар — bench.js
// 5 дугаарыг дараалан / 3-аар / бүгдийг зэрэг шалгаж хугацааг хэмжээд
// онолын тооцоотой харьцуулна.
//
// Онол (бүх хүсэлт ижил latency = L, n дугаар, limit = k):
//     хугацаа = ceil(n / min(k, n)) × L
//   дараалан  (k = 1): n × L          → 5 × 400 = 2000 мс
//   3-аар     (k = 3): ceil(5/3) × L  → 2 × 400 =  800 мс  (3 + 2 гэсэн хоёр «давалгаа»)
//   зэрэг     (k = 5): 1 × L          → 1 × 400 =  400 мс
//
// Node: node bench.js          Browser: index.html дээрх «Хугацаа хэмжих» товч
// =========================================================
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root, require("./check.js"), require("./mockApi.js"));
  } else {
    root.Bench = factory(root, root.CheckTools, root.MockApi);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, CheckTools, MockApi) {
  "use strict";

  /** Онолын хугацаа (мс) — бүх хүсэлт ижил latency-тэй гэж үзнэ. */
  const theoryMs = (count, limit, latency) => Math.ceil(count / Math.min(limit, count)) * latency;

  const runBenchmark = async ({ count = 5, limit = 3, latency = 400 } = {}) => {
    // jitter = 0 → хүсэлт бүр яг ижил хугацаатай (онолтой харьцуулах нөхцөл)
    const api = MockApi.createMockApi({ latency, jitter: 0 });
    const numbers = Array.from({ length: count }, (_, i) => String(100001 + i));

    const modes = [
      { name: "Дараалан (limit = 1)", limit: 1 },
      { name: `${limit}-аар (limit = ${limit})`, limit },
      { name: `Бүгдийг зэрэг (limit = ${count})`, limit: count }
    ];

    const rows = [];
    for (const mode of modes) {
      const start = root.performance.now();
      const results = await CheckTools.checkMany(numbers, {
        api, limit: mode.limit, timeoutMs: latency * 3, retries: 0
      });
      const measuredMs = Math.round(root.performance.now() - start);
      const expectedMs = theoryMs(count, mode.limit, latency);
      rows.push({
        mode: mode.name,
        limit: mode.limit,
        measuredMs,
        theoryMs: expectedMs,
        diffMs: measuredMs - expectedMs,
        allOk: results.every((r) => r.status === "ok")
      });
    }
    return rows;
  };

  return { runBenchmark, theoryMs };
});

// `node bench.js` гэж ажиллуулбал хүснэгт хэвлэнэ
if (typeof require === "function" && typeof module === "object" && require.main === module) {
  module.exports.runBenchmark().then((rows) => {
    console.table(rows.map((r) => ({
      "Горим": r.mode, "Хэмжсэн (мс)": r.measuredMs, "Онолын (мс)": r.theoryMs, "Зөрүү (мс)": r.diffMs
    })));
  });
}
