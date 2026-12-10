# Лаб 10 — Функц, массив, объект, class: цомгийн өгөгдөл боловсруулах

## Файлын бүтэц

```
lab10/
├── index.html        цомгийн хуудас (шүүлтүүр, like, зураг нэмэх form)
├── tests.html        автомат тест (нээгээд үр дүнг харна)
├── css/custom.css
├── img/              photo1.jpg … photo6.jpg  ← lab7/img-ээс хуулна
└── js/
    ├── utils.js        1. 6 arrow функц
    ├── photoTools.js   2. 8 функц (for/while-гүй, шинэ массив буцаана)
    ├── objectTools.js  3. 8 функц (spread, destructuring, rest) + groupByPlace
    ├── album.js        4. class Album (#photos) + FeaturedAlbum
    ├── app.js          4. currentList(), like listener, шүүлтүүрийн listener
    ├── render.js       makeCard, renderCards (бэлэн — өөрчлөөгүй)
    ├── addForm.js      нэмэлт: зураг нэмэх form + Лаб 9-ийн validator
    ├── validators.js   Лаб 9-ийн validator + validateDate
    ├── data.js         анхны 6 зураг
    └── tests.js        55 тест (өөрийн 5 нэмэлт тест орсон)
```

## Даалгавар → хэрэгжилт

| Даалгавар | Хаана | Тэмдэглэл |
|---|---|---|
| 1. 6 функц (arrow) | `utils.js` | `clamp, average, greet, makeCounter, applyN, compose`; тест нь `fn.prototype === undefined`-ээр arrow мөн эсэхийг шалгана |
| 2. 8 функц | `photoTools.js` | `byPlace, withTag, searchPhotos, sortByLikes, sortByDate, topLiked, uniquePlaces, uniqueTags`; `for`/`while` байхгүй; тест өгөгдлийг `Object.freeze`-ээр хөлдөөдөг тул өөрчлөх гэвэл унана |
| 3. 8 функц | `objectTools.js` | `likePhoto, addTag, removeTag, updatePhoto, pick, omit, summarize, mergeDefaults` (spread, destructuring, rest) |
| 4. `class Album` | `album.js` | `#photos` private; `size`, `photos` (гүн хуулбар), `find`, `add`, `remove`, `like`, `toJSON`, `static from` |
| 4. `app.js` | `app.js` | `currentList()`, like-ийн event delegation, 3 шүүлтүүрийн listener |
| 6. `FeaturedAlbum` | `album.js` | `extends Album`, `super` ашигласан; like ≥ 3 болмогц автоматаар онцлоно |
| 6. `groupByPlace` | `objectTools.js` | `Object.groupBy` (хуучин хөтөчид зориулсан fallback-тай) |
| 6. Нэмэх form | `addForm.js` | `validateName` (зургийн нэр, газар), `validateDate` (шинэ) → `Album.add` |
| 6. 5 шинэ тест | `tests.js` («Нэмэлт» бүлэг) | хоосон массив, давхардсан like, зөвхөн зай бүхий хайлт, байхгүй id, том/жижиг үсэг |

## Минийхээр тайлбарласан хэсгүүд (даалгаварт тодорхой бичээгүй)

- `makeCounter(start)`: дуудах бүрт **шинэ** утгыг буцаана (`makeCounter(10)()` → 11).
- `average()` аргументгүй бол `0`.
- `Album.add`: давхардсан `id` өгвөл `Error`; хадгалсан зургийн хуулбарыг буцаана. `like(id)` шинэ like тоог буцаана, id олдохгүй бол `undefined`.
- «Давхардсан like»: нэг зурагт дахин дахин like өгвөл бүрийг тоолно.
- `photoTools`, `objectTools`-ийн функцийн нэрийг даалгаварт заагаагүй тул би өөрөө нэрлэсэн. Багшийн өгсөн тест/starter өөр нэр шаардвал нэрийг нь л солино.

## Хөтөчийн дэмжлэг (caniuse.com, 2026 оны 12-р сар)

| Боломж | Chrome / Edge | Firefox | Safari / iOS | Бусад | MDN |
|---|---|---|---|---|---|
| `Object.groupBy()` | 117+ | 119+ | 17.4+ (16.4–17.3 хэсэгчилсэн) | Opera 103+, Samsung 24+, IE ✘ | Baseline 2024 (2024-03-оос) |
| `Array.prototype.toSorted()` | 110+ | 115+ | 16.0+ | Opera 96+, Samsung 21+, IE ✘ | Baseline Widely available (2023-07-оос) |
| `structuredClone()` | 98+ | 94+ | 15.4+ | Opera 84+, Samsung 18+ | Widely available |

Эх сурвалж: https://caniuse.com/mdn-javascript_builtins_object_groupby ,
https://caniuse.com/mdn-javascript_builtins_array_tosorted ,
https://caniuse.com/mdn-api_structuredclone

**Дүгнэлт:** 2026 онд эдгээр бүх хөтөч дээр ажиллана. `Object.groupBy` хамгийн сүүлд (2023–2024) нэмэгдсэн тул `groupByPlace`-д `typeof Object.groupBy === "function"` шалгаж, дэмжихгүй хөтөчид `reduce`-ээр fallback хийсэн. `toSorted` ба `structuredClone`-д fallback хийгээгүй (Safari 16 / 15.4-өөс хуучин төхөөрөмж дээр ажиллахгүй).

## Туршиж үзэх

1. `lab7/img/photo1.jpg … photo6.jpg`-ийг `lab10/img/` руу хуулна.
2. VS Code-д `web-lab` хавтсаа нээгээд `lab10/index.html`-ийг Live Server-ээр нээнэ.
3. `lab10/tests.html`-ийг нээвэл «Лаб 10 — тест: 55 / 55 амжилттай» гарна.

## 5. Алдаа олох (`bugs.js`)

`bugs.js` (3 функц, тус бүр нэг алдаатай) нь багшийн өгсөн файл тул энд оруулаагүй. Алдааг олох арга:

1. Унасан тестийн **хүлээсэн** ба **гарсан** утгыг харьцуул.
2. Функцийн дотор `console.log("i =", i, "sum =", sum)` гэж завсрын утгыг хэвлэнэ.
3. Эсвэл DevTools → **Sources** → файлаа нээгээд мөрийн дугаар дээр дарж **breakpoint** тавина. Тест/хуудсыг дахин ажиллуулахад тэр мөр дээр зогсоно. `F10` — дараагийн мөр, `F11` — функцийн дотор орох, баруун талын **Scope**, **Watch** хэсгээс хувьсагчийн утгыг хар.

| Функц | Алдаатай мөр | Шалтгаан | Засвар | Хэрхэн олсон |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |
