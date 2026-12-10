// =========================================================
// Лаб 10 — js/validators.js
// Лаб 9-ийн 4 validator + нэмэлт validateDate.
// Өөрчлөлт: validateName(value, label = "Нэр") — мессеж дэх нэрийг
// солих боломжтой (зургийн нэр, газрын нэр дээр дахин ашиглахын тулд).
// Функц бүр { valid, message, value } буцаана.
// =========================================================
"use strict";

var LIMITS = { nameMin: 2, nameMax: 50, passwordMin: 8, messageMin: 10, messageMax: 500 };
var LETTER_RE = /[A-Za-z\u0400-\u04FF]/;
var EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

function makeOk(value) { return { valid: true, message: "", value: value }; }
function makeFail(message) { return { valid: false, message: message }; }
function asText(value) { return value === undefined || value === null ? "" : String(value); }

/** Хоёр захын зайг хасна. Хоосон биш, 2–50 тэмдэгт, тоо агуулахгүй. */
function validateName(value, label) {
  label = label || "Нэр";
  var v = asText(value).trim();
  if (v === "") return makeFail(label + " оруулна уу.");
  if (v.length < LIMITS.nameMin) return makeFail(label + " дор хаяж " + LIMITS.nameMin + " тэмдэгт байна.");
  if (v.length > LIMITS.nameMax) return makeFail(label + " " + LIMITS.nameMax + " тэмдэгтээс ихгүй байна.");
  if (/\d/.test(v)) return makeFail(label + " тоо агуулж болохгүй.");
  return makeOk(v);
}

function validateEmail(value) {
  var v = asText(value).trim();
  if (v === "") return makeFail("Имэйл хаягаа оруулна уу.");
  if (/\s/.test(v)) return makeFail("Имэйл хаяг дотор зай байж болохгүй.");
  if (!EMAIL_RE.test(v)) return makeFail("Имэйлийг «нэр@домэйн.өргөтгөл» хэлбэрээр оруулна уу.");
  return makeOk(v);
}

function validatePassword(value) {
  var v = asText(value);
  if (v === "") return makeFail("Нууц үгээ оруулна уу.");
  if (v.length < LIMITS.passwordMin) return makeFail("Нууц үг дор хаяж " + LIMITS.passwordMin + " тэмдэгт байна.");
  if (/\s/.test(v)) return makeFail("Нууц үг зай агуулж болохгүй.");
  if (!LETTER_RE.test(v)) return makeFail("Нууц үг дор хаяж нэг үсэг агуулна.");
  if (!/\d/.test(v)) return makeFail("Нууц үг дор хаяж нэг тоо агуулна.");
  return makeOk();
}

function validateMessage(value) {
  var v = asText(value).trim();
  if (v === "") return makeFail("Зурвасаа бичнэ үү.");
  if (v.length < LIMITS.messageMin) return makeFail("Зурвас дор хаяж " + LIMITS.messageMin + " тэмдэгт байна.");
  if (v.length > LIMITS.messageMax) return makeFail("Зурвас " + LIMITS.messageMax + " тэмдэгтээс ихгүй байна.");
  return makeOk(v);
}

/** Нэмэлт: огноо «ЖЖЖЖ-СС-ӨӨ». Бодит огноо байх, 1900-аас хойш, ирээдүйд биш.
 *  now — туршилтад зориулсан (анхдагч: одоогийн цаг). */
function validateDate(value, now) {
  now = now || new Date();
  var v = asText(value).trim();
  if (v === "") return makeFail("Огноо сонгоно уу.");
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return makeFail("Огноог ЖЖЖЖ-СС-ӨӨ хэлбэрээр оруулна уу.");
  var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  var date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return makeFail("Ийм огноо байхгүй байна.");
  }
  if (y < 1900) return makeFail("Огноо 1900 оноос хойших байна.");
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var today = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  if (v > today) return makeFail("Огноо ирээдүйд байж болохгүй.");
  return makeOk(v);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { validateName, validateEmail, validatePassword, validateMessage, validateDate, LIMITS };
}
