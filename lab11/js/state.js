// =========================================================
// Лаб 11 / 1-р даалгавар — js/state.js
// createCounter (closure), toggleInSet (immutable Set)
// =========================================================
"use strict";

/** Тоолуур (closure): count нь гаднаас харагдахгүй, зөвхөн method-оор өөрчлөгдөнө.
 *  { increment, decrement, reset, value } буцаана. increment/decrement нь ШИНЭ утгыг буцаана. */
const createCounter = (start = 0) => {
  let count = start;
  return {
    increment: () => ++count,
    decrement: () => --count,
    reset: () => (count = start),
    value: () => count
  };
};

/** Set-д value байвал хасаж, байхгүй бол нэмсэн ШИНЭ Set буцаана.
 *  Оролтын set ӨӨРЧЛӨГДӨХГҮЙ (immutable хэрэглээ). */
const toggleInSet = (set, value) => {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { createCounter, toggleInSet };
}
