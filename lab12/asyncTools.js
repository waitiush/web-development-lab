// =========================================================
// Лаб 12 / 1-р даалгавар — asyncTools.js
// sleep, withTimeout, retry
//
// Browser: <script src="asyncTools.js"> → window.AsyncTools
// Node:    const { sleep } = require("./asyncTools.js")
// =========================================================
(function (root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  else root.AsyncTools = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /** withTimeout хугацаандаа дуусаагүй үед шидэгдэнэ. */
  class TimeoutError extends Error {
    constructor(ms) {
      super(`Хугацаа хэтэрлээ (${ms} мс)`);
      this.name = "TimeoutError";
      this.ms = ms;
    }
  }

  /** Цуцлагдсан үед шидэгдэнэ (fetch-ийн DOMException "AbortError"-той нэртэй адил). */
  class AbortError extends Error {
    constructor(message = "Цуцлагдсан") {
      super(message);
      this.name = "AbortError";
    }
  }

  const isAbortError = (error) => error != null && error.name === "AbortError";

  /** signal.reason нь AbortError бол түүнийг, эс бөгөөс шинээр үүсгэж буцаана. */
  const toAbortError = (signal) => {
    const reason = signal && signal.reason;
    return reason instanceof Error && reason.name === "AbortError" ? reason : new AbortError();
  };

  /** ms хүлээнэ. signal өгвөл дундаас нь цуцалж болно (AbortError-оор татгалзана). */
  const sleep = (ms, { signal } = {}) =>
    new Promise((resolve, reject) => {
      if (signal && signal.aborted) {
        reject(toAbortError(signal));
        return;
      }
      const onAbort = () => {
        clearTimeout(timer);
        reject(toAbortError(signal));
      };
      const timer = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });

  /** task-ийг ms дотор дуусгана, эс бөгөөс TimeoutError-оор татгалзана.
   *  task нь Promise эсвэл (signal) => Promise функц байж болно.
   *  Функц хэлбэр дээр хугацаа хэтэрвэл (эсвэл гаднах signal цуцлагдвал) өгсөн signal-ыг
   *  abort хийдэг тул ажил өөрөө зогсоно. Таймерыг үргэлж цэвэрлэнэ. */
  const withTimeout = (task, ms, { signal } = {}) =>
    new Promise((resolve, reject) => {
      const controller = new AbortController();
      let settled = false;

      const finish = (settle, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (signal) signal.removeEventListener("abort", onParentAbort);
        settle(value);
      };
      const onParentAbort = () => {
        controller.abort();
        finish(reject, toAbortError(signal));
      };
      const timer = setTimeout(() => {
        controller.abort();
        finish(reject, new TimeoutError(ms));
      }, ms);

      if (signal) {
        if (signal.aborted) {
          onParentAbort();
          return;
        }
        signal.addEventListener("abort", onParentAbort, { once: true });
      }

      let work;
      try {
        work = typeof task === "function" ? task(controller.signal) : task;
      } catch (error) {
        finish(reject, error);
        return;
      }
      Promise.resolve(work).then(
        (value) => finish(resolve, value),
        (error) => finish(reject, error)
      );
    });

  /** fn-ийг амжилттай болтол дахин оролдоно.
   *  retries — нэмэлт оролдлогын тоо (нийт дуудлага = retries + 1)
   *  delay — эхний хүлээлт (мс); оролдлого бүрт factor дахин үржинэ (exponential backoff)
   *  shouldRetry(error, attempt) — false буцаавал дахин оролдохгүй, шууд шидэнэ
   *  AbortError-ийг хэзээ ч дахин оролдохгүй. signal цуцлагдвал хүлээлтийг тасалж шидэнэ. */
  const retry = async (
    fn,
    { retries = 2, delay = 100, factor = 2, shouldRetry = () => true, onRetry, signal } = {}
  ) => {
    let attempt = 0;
    for (;;) {
      attempt += 1;
      if (signal && signal.aborted) throw toAbortError(signal);
      try {
        return await fn(attempt);
      } catch (error) {
        if (isAbortError(error) || attempt > retries || !shouldRetry(error, attempt)) throw error;
        const wait = delay * factor ** (attempt - 1);
        if (onRetry) onRetry(error, attempt, wait);
        await sleep(wait, { signal });
      }
    }
  };

  return { sleep, withTimeout, retry, TimeoutError, AbortError, isAbortError, toAbortError };
});
