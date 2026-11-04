# Лаб 8 — Bootstrap ба Tailwind CSS: нэг хуудас, хоёр арга

Лаб 6-ийн фото цомгийн хуудсыг (navbar, 3 баганатай card grid, form validation, dark mode) хоёр аргаар бүтээв.

| Хуудас | Файл |
|---|---|
| Bootstrap 5.3.8 (CDN) | [`bootstrap/index.html`](bootstrap/index.html) |
| Tailwind CSS 4.3.4 (`@tailwindcss/cli`) | [`tailwind/index.html`](tailwind/index.html) |

> Зургууд `../../lab7/img/photo1.jpg … photo6.jpg` замаар Лаб 7-ийн хавтсаас уншигдана. Тиймээс `lab7/img/` хавтас repo-д байх ёстой.

## Шаардлага тус бүрийн хэрэгжилт

| # | Шаардлага | Bootstrap | Tailwind |
|---|---|---|---|
| 1 | Navbar, 3 баганатай card grid, form validation | `navbar-expand-md`, `row-cols-lg-3`, `needs-validation` + `.was-validated` | `flex` navbar, `lg:grid-cols-3`, `group-data-validated:` + `peer-invalid:` |
| 2 | Холболт / build | CDN (SRI hash-тай) | `npm run build` → `@tailwindcss/cli` → `dist/output.css` |
| 3 | Dark mode товч | `<html data-bs-theme="dark">` | `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));` |
| 4 | Брэнд өнгө | `.btn-brand` — `--brand` CSS variable | `@theme { --color-brand: #1f6f5c; }` → `bg-brand`, `hover:bg-brand-dark` |

## Хэмжилтийн үр дүн

Хэмжилтийн нөхцөл: raw нь файлын хэмжээ, gzip нь `gzip -9`-ийн дараах хэмжээ (сүлжээгээр дамжих хэмжээнд ойролцоо). KB = 1024 байт. Хоёр хуудас ижил Google Font (Manrope) ашигладаг тул фонтыг хасч тооцсон. Bootstrap-ийн CSS/JS-ийн хэмжээг `bootstrap@5.3.8` npm багцын `dist/` файлаас авсан (CDN-ээс ирэх файлтай ижил).

| Үзүүлэлт | Bootstrap | Tailwind |
|---|---|---|
| CSS (framework + өөрийн) — raw / gzip | 228.2 KB / 30.8 KB | 13.0 KB / 3.4 KB |
| JS (framework + өөрийн) — raw / gzip | 80.0 KB / 23.8 KB | 1.7 KB / 0.7 KB |
| HTML — raw / gzip | 9.2 KB / 2.8 KB | 11.1 KB / 2.9 KB |
| **Нийт (HTML+CSS+JS) — raw / gzip** | **317.4 KB / 57.3 KB** | **25.7 KB / 7.0 KB** |
| Нэг card-ын class тоо (`<article>` дотор) | 15 (`col` wrapper-тай 16) | 31 |
| Build алхам | Шаардлагагүй (CDN) | `npm run build` |
| Lighthouse — Performance | _хэмжиж бөглөх_ | _хэмжиж бөглөх_ |
| Lighthouse — Accessibility | _хэмжиж бөглөх_ | _хэмжиж бөглөх_ |
| Lighthouse — Best Practices | _хэмжиж бөглөх_ | _хэмжиж бөглөх_ |
| Lighthouse — SEO | _хэмжиж бөглөх_ | _хэмжиж бөглөх_ |

**Class тоолсон арга:** card-ын `<article>` элемент болон түүний бүх хүүхэд элемент (`img`, `div`, `h3`, `p`, `a`) дээрх `class` атрибутын токенуудыг нийлүүлэн тоолсон.

### Lighthouse хэрхэн хэмжих вэ

1. VS Code-д `web-lab` үндсэн хавтсаа нээгээд (`lab8` биш — зургийн зам `../../lab7/img` тул) `bootstrap/index.html`-ийг Live Server-ээр нээнэ. Эсвэл GitHub Pages дээр push хийсний дараах хаягийг ашиглана.
2. Chrome-ийг **Incognito** горимд (өргөтгөлгүй) нээж, F12 → **Lighthouse** таб → Mode: *Navigation*, Device: *Mobile*, дөрвөн категорийг тэмдэглээд **Analyze page load**.
3. Хоёр хуудсанд ижил тохиргоогоор 3 удаа ажиллуулж, дундаж (median) оноог дээрх хүснэгтэд бөглө.

## Дүгнэлт

Хэмжилтээр Tailwind хуудас нийт 12.3 дахин жижиг (raw), gzip-ээр 8.2 дахин жижиг байв: Bootstrap нь бүх компонентын CSS (226.7 KB) болон Popper-тэй JS bundle (78.6 KB)-ийг ачаалдаг хэдий ч энэ хуудсанд ашигласан зүйл нь navbar collapse, card, form л байсан бол Tailwind нь зөвхөн хуудсанд бодитоор хэрэглэсэн utility-г л 13.0 KB CSS болгон гаргасан. Харин markup-ийн хувьд Bootstrap card 15 class-тай бол Tailwind-ийнх 31 class-тай (2 дахин их), учир нь Bootstrap нь `card`, `btn` гэх мэт бэлэн компонентын нэрээр олон шинж чанарыг нэг class-д багтаадаг. Dark mode-ийг Bootstrap нь `data-bs-theme` нэг атрибутаар бүх компонентод автоматаар хэрэглэдэг бол Tailwind-д элемент бүр дээр `dark:` variant-ыг зааж өгөх шаардлагатай болсон, гэхдээ `@custom-variant`-аар сонгогчийг өөрсдөө тодорхойлж болох нь уян хатан. Брэнд өнгөний хувьд Bootstrap-д `.btn-brand`-ийг 10 гаруй `--bs-btn-*` хувьсагчаар гараар бичих хэрэгтэй байсан бол Tailwind-д `@theme`-ийн нэг мөр `--color-brand` нь `bg-brand`, `text-brand`, `hover:bg-brand-dark` зэрэг бүх utility-г өөрөө үүсгэв. Иймд form, navbar зэрэг бэлэн компонент хэрэгтэй, хурдан прототип хийх үед Bootstrap, жижиг хэмжээтэй, өөрийн дизайн систем бүхий төсөлд Tailwind илүү тохиромжтой гэж дүгнэв.
