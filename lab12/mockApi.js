// =========================================================
// Лаб 12 / 6-р даалгавар — mockApi.js (жишиг сервер)
// Бодит сервер байхгүй тул хариуг дуурайна. Дугаарын сүүлээр үр дүнг нь тодорхойлно:
//   сүүл "7"   → хожно (10,000₮);  сүүл "777" → 1,000,000₮
//   сүүл "00"  → маш удаан (slowMs) → клиент хугацаа хэтэрсэнд тооцно (timeout)
//   сүүл "13"  → сервер үргэлж 500 алдаа өгнө (error)
//   сүүл "99"  → эхний 2 дуудлагад алдаа, 3-р дуудлагад амжилттай (retry-г харуулна)
//   6 оронтой тоо биш → code "INVALID" (invalid)
// Хариу удах хугацаа: latency + random * jitter мс. signal-аар цуцалж болно.
// =========================================================
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./asyncTools.js"));
  else root.MockApi = factory(root.AsyncTools);
})(typeof globalThis !== "undefined" ? globalThis : this, function (AsyncTools) {
  "use strict";
  const { sleep } = AsyncTools;

  const failure = (code, message) => Object.assign(new Error(message), { code });

  /** Шинэ «сервер» үүсгэнэ (дуудлагын тоолуур энэ сервер бүрт тусдаа). */
  const createMockApi = ({ latency = 300, jitter = 400, slowMs = 5000, random = Math.random } = {}) => {
    const callCount = new Map();

    return {
      async checkTicket(number, { signal } = {}) {
        const n = String(number);
        if (!/^\d{6}$/.test(n)) throw failure("INVALID", "Дугаар буруу форматтай");

        const delay = n.endsWith("00") ? slowMs : latency + random() * jitter;
        await sleep(delay, { signal });

        if (n.endsWith("13")) throw failure("SERVER", "Сервер 500: дотоод алдаа");
        if (n.endsWith("99")) {
          const calls = (callCount.get(n) ?? 0) + 1;
          callCount.set(n, calls);
          if (calls <= 2) throw failure("SERVER", "Сервер түр ажиллахгүй байна");
        }

        const win = n.endsWith("7");
        return { number: n, win, prize: n.endsWith("777") ? "1,000,000₮" : win ? "10,000₮" : null };
      }
    };
  };

  return { createMockApi };
});
