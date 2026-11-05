// =========================================================
// Лаб 9 / 2-р даалгавар — js/algorithms.js
//
// 8 функц. Бэлэн функц ХЭРЭГЛЭХГҮЙ: Math.*, Array/String-ийн
// method (push, reverse, split, indexOf, toLowerCase ...), regex
// байхгүй. Зөвхөн хувьсагч, оператор, нөхцөл, давталт, .length
// болон индексээр хандах (str[i], arr[i]) ашигласан.
// =========================================================
"use strict";

// ---------- Туслах өгөгдөл ----------
var UPPER  = "ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ";
var LOWER  = "abcdefghijklmnopqrstuvwxyzабвгдеёжзийклмноөпрстуүфхцчшщъыьэюя";
var DIGITS = "0123456789";
var VOWELS = "aeiouAEIOU" + "аэиоуөүеёюяыАЭИОУӨҮЕЁЮЯЫ"; // латин + кирилл

// ---------- Туслах функцүүд (дотоодод хэрэглэнэ) ----------

/** n нь төгсгөлөг бүхэл тоо мөн эсэх (NaN, Infinity, 2.5, "5" → false). */
function isInt(n) {
  return typeof n === "number" && n === n &&
         n !== Infinity && n !== -Infinity && n % 1 === 0;
}

/** set мөрөнд ch тэмдэгт хэд дэх байрлалд байгааг буцаана, байхгүй бол -1. */
function indexOfChar(set, ch) {
  for (var i = 0; i < set.length; i++) {
    if (set[i] === ch) return i;
  }
  return -1;
}

/** Үсгийг жижиг болгоно (латин, кирилл). Бусад тэмдэгт хэвээр. */
function toLowerChar(ch) {
  var i = indexOfChar(UPPER, ch);
  return i === -1 ? ch : LOWER[i];
}

/** Үсэг эсвэл цифр мөн эсэх. */
function isAlnumChar(ch) {
  return indexOfChar(UPPER, ch) !== -1 ||
         indexOfChar(LOWER, ch) !== -1 ||
         indexOfChar(DIGITS, ch) !== -1;
}

// ---------- 8 функц ----------

/** 1 + 2 + ... + n. n < 1 бол 0. Бүхэл тоо биш бол NaN. */
function sumTo(n) {
  if (!isInt(n)) return NaN;
  var sum = 0;
  for (var i = 1; i <= n; i++) {
    sum += i;
  }
  return sum;
}

/** n! = 1 * 2 * ... * n. 0! = 1. Сөрөг эсвэл бүхэл биш бол NaN.
 *  (n > 18 үед үр дүн 2^53-аас хэтэрч нарийвчлал алдагдана.) */
function factorial(n) {
  if (!isInt(n) || n < 0) return NaN;
  var result = 1;
  for (var i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

/** Анхны тоо мөн эсэх. Хуваагчийг √n хүртэл л шалгана. */
function isPrime(n) {
  if (!isInt(n) || n < 2) return false;
  if (n < 4) return true;            // 2, 3
  if (n % 2 === 0) return false;
  for (var i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

/** 1-ээс n хүртэл массив: 3-т хуваагдвал "Fizz", 5-д "Buzz",
 *  хоёуланд нь "FizzBuzz", бусад үед тухайн тоо. */
function fizzBuzz(n) {
  var out = [];
  if (!isInt(n)) return out;
  for (var i = 1; i <= n; i++) {
    var item;
    if (i % 15 === 0)     item = "FizzBuzz";
    else if (i % 3 === 0) item = "Fizz";
    else if (i % 5 === 0) item = "Buzz";
    else                  item = i;
    out[out.length] = item;          // push() хэрэглэхгүй
  }
  return out;
}

/** Мөр доторх эгшгийн тоо (латин a e i o u, кирилл а э и о у ө ү е ё ю я ы). */
function countVowels(str) {
  if (typeof str !== "string") return 0;
  var count = 0;
  for (var i = 0; i < str.length; i++) {
    if (indexOfChar(VOWELS, str[i]) !== -1) count++;
  }
  return count;
}

/** Палиндром мөн эсэх. Том/жижиг үсэг, зай, тэмдэгтийг тооцохгүй.
 *  Хоёр заагчийг (зүүн, баруун) голын чиглэл рүү ойртуулна. */
function isPalindrome(str) {
  if (typeof str !== "string") return false;
  var left = 0;
  var right = str.length - 1;
  while (left < right) {
    if (!isAlnumChar(str[left]))  { left++;  continue; }
    if (!isAlnumChar(str[right])) { right--; continue; }
    if (toLowerChar(str[left]) !== toLowerChar(str[right])) return false;
    left++;
    right--;
  }
  return true;
}

/** Тоон массивын хамгийн их утга. Хоосон/массив биш бол undefined,
 *  тоо биш элемент (эсвэл NaN) байвал NaN. */
function maxOf(arr) {
  if (typeof arr !== "object" || arr === null ||
      typeof arr.length !== "number" || arr.length === 0) {
    return undefined;
  }
  var max = arr[0];
  for (var i = 0; i < arr.length; i++) {
    var x = arr[i];
    if (typeof x !== "number" || x !== x) return NaN;
    if (x > max) max = x;
  }
  return max;
}

/** Цифрүүдийн нийлбэр. Сөрөг тоонд модулийг нь авна. Бүхэл биш бол NaN. */
function digitSum(n) {
  if (!isInt(n)) return NaN;
  if (n < 0) n = -n;
  var sum = 0;
  while (n > 0) {
    var d = n % 10;
    sum += d;
    n = (n - d) / 10;                // Math.floor() хэрэглэхгүй
  }
  return sum;
}

// Node.js дээр туршихад зориулсан (browser-д нөлөөгүй)
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    sumTo: sumTo, factorial: factorial, isPrime: isPrime, fizzBuzz: fizzBuzz,
    countVowels: countVowels, isPalindrome: isPalindrome, maxOf: maxOf,
    digitSum: digitSum, UPPER: UPPER, LOWER: LOWER
  };
}
