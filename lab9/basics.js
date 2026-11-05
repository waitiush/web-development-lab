// =========================================================
// Лаб 9 / 1-р даалгавар — js/basics.js
// Хувьсагч, төрөл, хөрвүүлэлтийн жижиг туршилт.
// Үр дүн: F12 → Console дээр харагдана.
// =========================================================
(function () {
  "use strict";

  /** Утгыг харахад тохиромжтой мөр болгоно (мөрийг хашилттай). */
  function repr(v) {
    if (typeof v === "string") return '"' + v + '"';
    if (typeof v === "bigint") return v + "n";
    if (typeof v === "symbol") return v.toString();
    if (typeof v === "function") return "function";
    if (Array.isArray(v)) return "[" + v.length + " элемент]";
    if (typeof v === "object" && v !== null) return "{...}";
    return String(v);
  }

  /** console.table-д зориулсан мөр: илэрхийлэл, үр дүн, төрөл. */
  function row(expression, value) {
    return { "илэрхийлэл": expression, "үр дүн": repr(value), "typeof": typeof value };
  }

  console.group("Лаб 9 / 1: хувьсагч, төрөл, хөрвүүлэлт");

  // ---------- 1) var / let / const ----------
  var oldStyle = "var — функцийн хүрээтэй, hoisting-тэй";
  let counter = 1;                    // блокийн хүрээтэй, дахин оноож болно
  const PI = 3.14159;                 // дахин оноож болохгүй
  counter = counter + 1;
  console.log("var:", oldStyle);
  console.log("let counter =", counter, "| const PI =", PI);
  try {
    PI = 3;
  } catch (error) {
    console.log("const-д дахин оноовол:", error.name + " — " + error.message);
  }

  // ---------- 2) typeof ----------
  var samples = [
    ["42", 42], ["3.14", 3.14], ['"text"', "text"], ["true", true],
    ["null", null], ["undefined", undefined], ["NaN", NaN],
    ["[]", []], ["{}", {}], ["function () {}", function () {}],
    ["10n", 10n], ['Symbol("id")', Symbol("id")]
  ];
  var typeRows = [];
  for (var i = 0; i < samples.length; i++) {
    typeRows[typeRows.length] = { "утга": samples[i][0], "typeof": typeof samples[i][1] };
  }
  console.log("typeof:");
  console.table(typeRows);
  console.log("Анхаар: typeof null === 'object' (JS-ийн түүхэн алдаа); массивыг Array.isArray([]) =",
              Array.isArray([]), "-аар таних;  typeof NaN === 'number'.");

  // ---------- 3) Хөрвүүлэлт ----------
  console.log("Төрөл хөрвүүлэлт:");
  console.table([
    row('Number("42")', Number("42")),
    row('Number("42px")', Number("42px")),
    row('Number("")', Number("")),
    row('Number(" 7 ")', Number(" 7 ")),
    row("Number(null)", Number(null)),
    row("Number(undefined)", Number(undefined)),
    row("Number(true)", Number(true)),
    row('parseInt("42px")', parseInt("42px", 10)),
    row('parseFloat("3.14abc")', parseFloat("3.14abc")),
    row("String(123)", String(123)),
    row('"5" + 3', "5" + 3),
    row('"5" - 3', "5" - 3),
    row('"5" * "2"', "5" * "2"),
    row("true + 1", true + 1),
    row("[] + []", [] + [])
  ]);

  console.log("Boolean болгох (falsy / truthy):");
  console.table([
    row("Boolean(0)", Boolean(0)),
    row('Boolean("")', Boolean("")),
    row('Boolean("0")', Boolean("0")),
    row("Boolean(null)", Boolean(null)),
    row("Boolean(NaN)", Boolean(NaN)),
    row("Boolean([])", Boolean([])),
    row("Boolean({})", Boolean({}))
  ]);

  console.log("== ба === ялгаа:");
  console.table([
    row('0 == "0"', 0 == "0"),
    row('0 === "0"', 0 === "0"),
    row("null == undefined", null == undefined),
    row("null === undefined", null === undefined),
    row("NaN === NaN", NaN === NaN),
    row("Object.is(NaN, NaN)", Object.is(NaN, NaN))
  ]);

  // ---------- 4) 0.1 + 0.2 ----------
  var sum = 0.1 + 0.2;
  console.log("0.1 + 0.2 =", sum);                                     // 0.30000000000000004
  console.log("0.1 + 0.2 === 0.3 ?", sum === 0.3);                     // false
  console.log("Number.EPSILON-оор жиших:", Math.abs(sum - 0.3) < Number.EPSILON); // true
  console.log("toFixed(2):", sum.toFixed(2), "→ Number:", Number(sum.toFixed(2)));
  console.log("Бүхэл тоо болгож тооцвол:", (0.1 * 10 + 0.2 * 10) / 10);
  console.log("Шалтгаан: 0.1, 0.2 нь хоёртын системд яг илэрхийлэгддэггүй (IEEE 754 float64).");

  console.groupEnd();
})();
