
"use strict";

const initAddForm = ({ album, onAdded }) => {
  const form = document.getElementById("add-form");
  const success = document.getElementById("add-success");
  const addedCount = makeCounter();                 // utils.js

  const fields = [
    { id: "photo-title", validate: (v) => validateName(v, "Зургийн нэр"), touched: false },
    { id: "photo-place", validate: (v) => validateName(v, "Газрын нэр"), touched: false },
    { id: "photo-date",  validate: (v) => validateDate(v),               touched: false }
  ];

  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  document.getElementById("photo-date").max =
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const check = (field) => {
    const input = document.getElementById(field.id);
    const result = field.validate(input.value);
    input.classList.toggle("is-invalid", !result.valid);
    input.classList.toggle("is-valid", result.valid);
    input.setAttribute("aria-invalid", String(!result.valid));
    document.getElementById(`${field.id}-feedback`).textContent = result.message;
    return result;
  };

  const clear = (field) => {
    const input = document.getElementById(field.id);
    input.classList.remove("is-invalid", "is-valid");
    input.removeAttribute("aria-invalid");
    document.getElementById(`${field.id}-feedback`).textContent = "";
    field.touched = false;
  };

  fields.forEach((field) => {
    const input = document.getElementById(field.id);
    input.addEventListener("blur", () => { field.touched = true; check(field); });
    input.addEventListener("input", () => { if (field.touched) check(field); });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    success.classList.add("d-none");

    const results = fields.map((field) => { field.touched = true; return check(field); });
    const firstInvalid = fields.find((_, i) => !results[i].valid);
    if (firstInvalid) {
      document.getElementById(firstInvalid.id).focus();
      return;
    }

    const [title, place, date] = results.map((r) => r.value);       
    const stored = album.add(mergeDefaults({ title, place, date }, { src: PLACEHOLDER_SRC }));

    success.textContent = `«${stored.title}» зураг нэмэгдлээ (id ${stored.id}). Нийт нэмсэн: ${addedCount()}.`;
    success.classList.remove("d-none");

    form.reset();
    fields.forEach(clear);
    onAdded(stored);
  });
};
