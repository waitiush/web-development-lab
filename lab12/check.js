// =========================================================
// Лаб 12 / 2–3-р даалгавар — check.js
// checkOne  — нэг дугаарыг шалгана, ХЭЗЭЭ Ч ШИДЭХГҮЙ
// mapLimit  — нэгэн зэрэг хамгийн ихдээ limit ажил
// checkMany — олон дугаарыг mapLimit-ээр шалгана
//
// api-ийн гэрээ: api.checkTicket(number, { signal }) → Promise<{ win, prize }>
//   татгалзвал: error.code === "INVALID" (сервер буруу дугаар гэсэн),
//               error.name === "AbortError" (цуцлагдсан), бусад нь "error".
// =========================================================
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./asyncTools.js"));
  else root.CheckTools = factory(root.AsyncTools);
})(typeof globalThis !== "undefined" ? globalThis : this, function (AsyncTools) {
  "use strict";
  const { withTimeout, retry, isAbortError } = AsyncTools;

  /** Сугалааны дугаар: яг 6 оронтой тоо (мөр хэлбэртэй; тэргүүн тэг алдагдахгүйн тулд). */
  const isValidNumber = (value) => typeof value === "string" && /^\d{6}$/.test(value.trim());

  const describeError = (error) => (error instanceof Error ? error.message : String(error));

  /** Алдааг 4 ангилалд оруулна: invalid, timeout, error, aborted. */
  const classify = (error, number, attempts) => {
    if (isAbortError(error)) return { number, status: "aborted", message: "Цуцлагдсан", attempts };
    if (error && error.name === "TimeoutError") return { number, status: "timeout", message: describeError(error), attempts };
    if (error && error.code === "INVALID") return { number, status: "invalid", message: describeError(error), attempts };
    return { number, status: "error", message: describeError(error), attempts };
  };

  /**
   * Нэг дугаарыг шалгана. Үргэлж биелнэ (Promise хэзээ ч татгалзахгүй).
   * @returns {Promise<{number, status: "ok"|"invalid"|"timeout"|"error"|"aborted",
   *                    win?, prize?, message?, attempts}>}
   * options: { api, timeoutMs = 1000, retries = 2, retryDelay = 50, signal }
   */
  const checkOne = async (number, options) => {
    let label = "";
    let attempts = 0;
    try {
      label = typeof number === "string" ? number.trim() : String(number ?? "");
      const { api, timeoutMs = 1000, retries = 2, retryDelay = 50, signal } = options ?? {};

      if (!isValidNumber(number)) {
        return { number: label, status: "invalid", message: "Дугаар яг 6 оронтой тоо байх ёстой", attempts: 0 };
      }
      if (signal && signal.aborted) return classify(new AsyncTools.AbortError(), label, 0);

      const data = await retry(
        () => {
          attempts += 1;
          return withTimeout((s) => api.checkTicket(label, { signal: s }), timeoutMs, { signal });
        },
        {
          retries,
          delay: retryDelay,
          signal,
          shouldRetry: (error) => !isAbortError(error) && !(error && error.code === "INVALID")
        }
      );
      return { number: label, status: "ok", win: Boolean(data && data.win), prize: (data && data.prize) ?? null, attempts };
    } catch (error) {
      return classify(error, label, attempts);
    }
  };

  /**
   * items-ийг fn-ээр боловсруулна, нэгэн зэрэг ХАМГИЙН ИХДЭЭ limit ажил ажиллана.
   * Үр дүн нь оролтын дарааллаар. fn шидвэл эхний алдаагаар татгалзаж, шинэ ажил эхлүүлэхээ болино.
   * limit нь 1-ээс их бүхэл тоо биш бол RangeError.
   */
  const mapLimit = async (items, limit, fn) => {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new RangeError("limit нь 1 ба түүнээс их бүхэл тоо байх ёстой");
    }
    const list = Array.from(items);
    const results = new Array(list.length);
    let next = 0;
    let failed = false;

    // limit ширхэг «ажилтан»; тус бүр дараагийн дугаарыг авч дуустал давтана
    const worker = async () => {
      while (!failed && next < list.length) {
        const index = next++;
        try {
          results[index] = await fn(list[index], index);
        } catch (error) {
          failed = true;
          throw error;
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(limit, list.length) }, worker));
    return results;
  };

  /**
   * Олон дугаарыг шалгана (checkOne-ийг mapLimit-ээр). Үр дүн нь оролтын дарааллаар.
   * options: checkOne-ийн сонголтууд + { limit = 3, onProgress(result, index) }
   */
  const checkMany = (numbers, { limit = 3, onProgress, ...options } = {}) =>
    mapLimit(numbers, limit, async (number, index) => {
      const result = await checkOne(number, options);
      if (onProgress) {
        try { onProgress(result, index); } catch { /* UI-ийн алдаа шалгалтыг эвдэхгүй */ }
      }
      return result;
    });

  return { isValidNumber, checkOne, mapLimit, checkMany };
});
