// =========================================================
// Лаб 9 — js/tests.js
// algorithms.js, validators.js-ийн автомат тест. Хуудас ачаалахад
// Console дээр "Лаб 9 — автомат тест" бүлэг гарна.
// =========================================================
(function () {
  "use strict";

  var rows = [];
  var failures = [];

  function show(v) {
    if (v !== v) return "NaN";
    if (typeof v === "string") return '"' + v + '"';
    if (v === undefined) return "undefined";
    return JSON.stringify(v);
  }

  function same(a, b) {
    if (a !== a && b !== b) return true;        // NaN == NaN гэж үзнэ
    return show(a) === show(b);
  }

  function t(group, call, actual, expected) {
    var pass = same(actual, expected);
    var r = { "бүлэг": group, "дуудлага": call, "хүлээсэн": show(expected),
              "гарсан": show(actual), "үр дүн": pass ? "OK" : "АЛДААТАЙ" };
    rows[rows.length] = r;
    if (!pass) failures[failures.length] = r;
  }

  function repeat(ch, n) {
    var s = "";
    for (var i = 0; i < n; i++) s += ch;
    return s;
  }

  // ---------- algorithms.js ----------
  t("sumTo", "sumTo(0)", sumTo(0), 0);
  t("sumTo", "sumTo(1)", sumTo(1), 1);
  t("sumTo", "sumTo(10)", sumTo(10), 55);
  t("sumTo", "sumTo(100)", sumTo(100), 5050);
  t("sumTo", "sumTo(-5)", sumTo(-5), 0);
  t("sumTo", "sumTo(2.5)", sumTo(2.5), NaN);
  t("sumTo", 'sumTo("5")', sumTo("5"), NaN);

  t("factorial", "factorial(0)", factorial(0), 1);
  t("factorial", "factorial(1)", factorial(1), 1);
  t("factorial", "factorial(5)", factorial(5), 120);
  t("factorial", "factorial(10)", factorial(10), 3628800);
  t("factorial", "factorial(-1)", factorial(-1), NaN);

  t("isPrime", "isPrime(0)", isPrime(0), false);
  t("isPrime", "isPrime(1)", isPrime(1), false);
  t("isPrime", "isPrime(2)", isPrime(2), true);
  t("isPrime", "isPrime(3)", isPrime(3), true);
  t("isPrime", "isPrime(4)", isPrime(4), false);
  t("isPrime", "isPrime(17)", isPrime(17), true);
  t("isPrime", "isPrime(25)", isPrime(25), false);
  t("isPrime", "isPrime(97)", isPrime(97), true);
  t("isPrime", "isPrime(100)", isPrime(100), false);
  t("isPrime", "isPrime(7919)", isPrime(7919), true);
  t("isPrime", "isPrime(-7)", isPrime(-7), false);

  t("fizzBuzz", "fizzBuzz(5)", fizzBuzz(5), [1, 2, "Fizz", 4, "Buzz"]);
  t("fizzBuzz", "fizzBuzz(15)[14]", fizzBuzz(15)[14], "FizzBuzz");
  t("fizzBuzz", "fizzBuzz(15).length", fizzBuzz(15).length, 15);
  t("fizzBuzz", "fizzBuzz(0)", fizzBuzz(0), []);

  t("countVowels", 'countVowels("Hello")', countVowels("Hello"), 2);
  t("countVowels", 'countVowels("Монгол")', countVowels("Монгол"), 2);
  t("countVowels", 'countVowels("Өвөл")', countVowels("Өвөл"), 2);
  t("countVowels", 'countVowels("Сайн байна уу")', countVowels("Сайн байна уу"), 5);
  t("countVowels", 'countVowels("rhythm")', countVowels("rhythm"), 0);
  t("countVowels", 'countVowels("")', countVowels(""), 0);
  t("countVowels", "countVowels(123)", countVowels(123), 0);

  t("isPalindrome", 'isPalindrome("level")', isPalindrome("level"), true);
  t("isPalindrome", 'isPalindrome("Level")', isPalindrome("Level"), true);
  t("isPalindrome", 'isPalindrome("hello")', isPalindrome("hello"), false);
  t("isPalindrome", 'isPalindrome("А роза упала на лапу Азора")',
    isPalindrome("А роза упала на лапу Азора"), true);
  t("isPalindrome", 'isPalindrome("A man, a plan, a canal: Panama")',
    isPalindrome("A man, a plan, a canal: Panama"), true);
  t("isPalindrome", 'isPalindrome("12321")', isPalindrome("12321"), true);
  t("isPalindrome", 'isPalindrome("Монгол")', isPalindrome("Монгол"), false);
  t("isPalindrome", 'isPalindrome("")', isPalindrome(""), true);

  t("maxOf", "maxOf([3, 9, 2])", maxOf([3, 9, 2]), 9);
  t("maxOf", "maxOf([-5, -1, -9])", maxOf([-5, -1, -9]), -1);
  t("maxOf", "maxOf([7])", maxOf([7]), 7);
  t("maxOf", "maxOf([])", maxOf([]), undefined);
  t("maxOf", 'maxOf([1, "2"])', maxOf([1, "2"]), NaN);
  t("maxOf", 'maxOf("abc")', maxOf("abc"), undefined);

  t("digitSum", "digitSum(0)", digitSum(0), 0);
  t("digitSum", "digitSum(5)", digitSum(5), 5);
  t("digitSum", "digitSum(123)", digitSum(123), 6);
  t("digitSum", "digitSum(9999)", digitSum(9999), 36);
  t("digitSum", "digitSum(-123)", digitSum(-123), 6);
  t("digitSum", "digitSum(12.5)", digitSum(12.5), NaN);

  // ---------- validators.js ----------
  t("validateName", 'validateName("  Болд  ").value', validateName("  Болд  ").value, "Болд");
  t("validateName", 'validateName("")', validateName("").valid, false);
  t("validateName", 'validateName("   ")', validateName("   ").valid, false);
  t("validateName", 'validateName("А")', validateName("А").valid, false);
  t("validateName", 'validateName("Аб")', validateName("Аб").valid, true);
  t("validateName", 'validateName("Bold1")', validateName("Bold1").valid, false);
  t("validateName", "validateName(50 тэмдэгт)", validateName(repeat("а", 50)).valid, true);
  t("validateName", "validateName(51 тэмдэгт)", validateName(repeat("а", 51)).valid, false);

  t("validateEmail", 'validateEmail("bold@example.com")', validateEmail("bold@example.com").valid, true);
  t("validateEmail", 'validateEmail(" bold@example.com ").value',
    validateEmail(" bold@example.com ").value, "bold@example.com");
  t("validateEmail", 'validateEmail("")', validateEmail("").valid, false);
  t("validateEmail", 'validateEmail("bold@")', validateEmail("bold@").valid, false);
  t("validateEmail", 'validateEmail("bold@example")', validateEmail("bold@example").valid, false);
  t("validateEmail", 'validateEmail("bo ld@example.com")', validateEmail("bo ld@example.com").valid, false);
  t("validateEmail", 'validateEmail("@example.com")', validateEmail("@example.com").valid, false);
  t("validateEmail", 'validateEmail("a@b..c")', validateEmail("a@b..c").valid, false);
  t("validateEmail", 'validateEmail("a@@b.c")', validateEmail("a@@b.c").valid, false);
  t("validateEmail", 'validateEmail("бат@жишээ.мн")', validateEmail("бат@жишээ.мн").valid, true);

  t("validatePassword", 'validatePassword("abc12345")', validatePassword("abc12345").valid, true);
  t("validatePassword", 'validatePassword("Нууц1234")', validatePassword("Нууц1234").valid, true);
  t("validatePassword", 'validatePassword("short1")', validatePassword("short1").valid, false);
  t("validatePassword", 'validatePassword("12345678")', validatePassword("12345678").valid, false);
  t("validatePassword", 'validatePassword("abcdefgh")', validatePassword("abcdefgh").valid, false);
  t("validatePassword", 'validatePassword("abc 12345")', validatePassword("abc 12345").valid, false);
  t("validatePassword", 'validatePassword(" abc12345")', validatePassword(" abc12345").valid, false);
  t("validatePassword", 'validatePassword("")', validatePassword("").valid, false);

  t("validateMessage", 'validateMessage("Сайн байна уу!")', validateMessage("Сайн байна уу!").valid, true);
  t("validateMessage", 'validateMessage("Сайн")', validateMessage("Сайн").valid, false);
  t("validateMessage", 'validateMessage("          ")', validateMessage("          ").valid, false);
  t("validateMessage", 'validateMessage("   short   ")', validateMessage("   short   ").valid, false);
  t("validateMessage", "validateMessage(500 тэмдэгт)", validateMessage(repeat("а", 500)).valid, true);
  t("validateMessage", "validateMessage(501 тэмдэгт)", validateMessage(repeat("а", 501)).valid, false);

  // ---------- Үр дүн ----------
  var passed = rows.length - failures.length;
  var title = "Лаб 9 — автомат тест: " + passed + " / " + rows.length + " амжилттай";

  console.groupCollapsed(title);
  console.table(rows);
  console.groupEnd();

  if (failures.length > 0) {
    console.error("Алдаатай тест:", failures.length);
    console.table(failures);
  } else {
    console.log("%c" + title, "color: #1f6f5c; font-weight: bold");
  }
})();
