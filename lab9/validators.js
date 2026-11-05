// =========================================================
// Лаб 9 / 3-р даалгавар — js/validators.js
//
// Функц бүр { valid, message, value } объект буцаана:
//   valid   — true / false
//   message — алдааны мессеж (зөв бол "")
//   value   — цэвэрлэсэн (trim хийсэн) утга (нууц үгэнд байхгүй)
// =========================================================
"use strict";

// Хязгаарыг нэг дор тодорхойлно (мессеж, form-ын тоолуур хоёулаа ашиглана)
var LIMITS = {
  nameMin: 2,
  nameMax: 50,
  passwordMin: 8,
  messageMin: 10,
  messageMax: 500
};

// Кирилл (U+0400–U+04FF, Ө Ү Ё орно) эсвэл латин үсэг
var LETTER_RE = /[A-Za-z\u0400-\u04FF]/;
// нэр@домэйн.өргөтгөл — нэр, домэйн, өргөтгөл хоосон биш; зай, хоёр @, "a@b..c" байхгүй
var EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

function makeOk(value) {
  return { valid: true, message: "", value: value };
}

function makeFail(message) {
  return { valid: false, message: message };
}

/** Тэмдэгт мөр болгож, undefined/null-ийг "" болгоно. */
function asText(value) {
  return value === undefined || value === null ? "" : String(value);
}

/** Нэр: хоёр захын зайг хасна. Хоосон биш, 2–50 тэмдэгт, тоо агуулахгүй. */
function validateName(value) {
  var v = asText(value).trim();
  if (v === "") return makeFail("Нэрээ оруулна уу.");
  if (v.length < LIMITS.nameMin) {
    return makeFail("Нэр дор хаяж " + LIMITS.nameMin + " тэмдэгт байна.");
  }
  if (v.length > LIMITS.nameMax) {
    return makeFail("Нэр " + LIMITS.nameMax + " тэмдэгтээс ихгүй байна.");
  }
  if (/\d/.test(v)) return makeFail("Нэр тоо агуулж болохгүй.");
  return makeOk(v);
}

/** Имэйл: хоосон биш, «нэр@домэйн.өргөтгөл» хэлбэр (regex), зай агуулахгүй. */
function validateEmail(value) {
  var v = asText(value).trim();
  if (v === "") return makeFail("Имэйл хаягаа оруулна уу.");
  if (/\s/.test(v)) return makeFail("Имэйл хаяг дотор зай байж болохгүй.");
  if (!EMAIL_RE.test(v)) {
    return makeFail("Имэйлийг «нэр@домэйн.өргөтгөл» хэлбэрээр оруулна уу.");
  }
  return makeOk(v);
}

/** Нууц үг: дор хаяж 8 тэмдэгт, хоосон зайгүй, үсэг (кирилл эсвэл латин) ба тоо агуулна.
 *  Зайг trim хийхгүй — зай байвал алдаа гэж үзнэ. */
function validatePassword(value) {
  var v = asText(value);
  if (v === "") return makeFail("Нууц үгээ оруулна уу.");
  if (v.length < LIMITS.passwordMin) {
    return makeFail("Нууц үг дор хаяж " + LIMITS.passwordMin + " тэмдэгт байна.");
  }
  if (/\s/.test(v)) return makeFail("Нууц үг зай агуулж болохгүй.");
  if (!LETTER_RE.test(v)) return makeFail("Нууц үг дор хаяж нэг үсэг агуулна.");
  if (!/\d/.test(v)) return makeFail("Нууц үг дор хаяж нэг тоо агуулна.");
  return makeOk();                   // нууц үгийн утгыг буцаахгүй
}

/** Зурвас: хоёр захын зайг хасна. Хоосон биш, 10–500 тэмдэгт. */
function validateMessage(value) {
  var v = asText(value).trim();
  if (v === "") return makeFail("Зурвасаа бичнэ үү.");
  if (v.length < LIMITS.messageMin) {
    return makeFail("Зурвас дор хаяж " + LIMITS.messageMin + " тэмдэгт байна.");
  }
  if (v.length > LIMITS.messageMax) {
    return makeFail("Зурвас " + LIMITS.messageMax + " тэмдэгтээс ихгүй байна.");
  }
  return makeOk(v);
}

// Node.js дээр туршихад зориулсан (browser-д нөлөөгүй)
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    validateName: validateName, validateEmail: validateEmail,
    validatePassword: validatePassword, validateMessage: validateMessage,
    LIMITS: LIMITS
  };
}
