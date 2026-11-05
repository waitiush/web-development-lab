// =========================================================
// Лаб 9 / 4-р даалгавар — js/form.js
// validators.js-ийн 4 функцийг form-той холбоно.
//   • талбараас гарахад (blur) шалгана
//   • нэг удаа шалгасны дараа бичих бүрт (input) дахин шалгана
//   • "Илгээх" дарахад бүгдийг шалгаж, эхний алдаатай талбар руу focus хийнэ
// =========================================================
(function () {
  "use strict";

  var form = document.getElementById("contact-form");
  var success = document.getElementById("form-success");
  var counter = document.getElementById("message-counter");

  // Талбар бүр: id + харгалзах validator
  var fields = [
    { id: "name",     validate: validateName,     touched: false },
    { id: "email",    validate: validateEmail,    touched: false },
    { id: "password", validate: validatePassword, touched: false },
    { id: "message",  validate: validateMessage,  touched: false }
  ];

  function inputOf(field) {
    return document.getElementById(field.id);
  }

  /** Validator-ийн үр дүнг талбар дээр харуулна. valid-г буцаана. */
  function check(field) {
    var input = inputOf(field);
    var feedback = document.getElementById(field.id + "-feedback");
    var result = field.validate(input.value);

    input.classList.toggle("is-invalid", !result.valid);
    input.classList.toggle("is-valid", result.valid);
    input.setAttribute("aria-invalid", result.valid ? "false" : "true");
    feedback.textContent = result.message;
    return result;
  }

  /** Талбарыг анхны төлөвт (шалгаагүй) буцаана. */
  function clearState(field) {
    var input = inputOf(field);
    input.classList.remove("is-invalid", "is-valid");
    input.removeAttribute("aria-invalid");
    document.getElementById(field.id + "-feedback").textContent = "";
    field.touched = false;
  }

  function updateCounter() {
    var length = document.getElementById("message").value.trim().length;
    counter.textContent = length + " / " + LIMITS.messageMax;
    counter.classList.toggle("text-danger", length > LIMITS.messageMax);
  }

  // ---------- Талбар бүрт event холбох ----------
  fields.forEach(function (field) {
    var input = inputOf(field);

    input.addEventListener("blur", function () {
      field.touched = true;
      check(field);
    });

    input.addEventListener("input", function () {
      if (field.touched) check(field);
      if (field.id === "message") updateCounter();
    });
  });

  // ---------- Илгээх ----------
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    success.classList.add("d-none");

    var firstInvalid = null;
    var data = {};

    fields.forEach(function (field) {
      field.touched = true;
      var result = check(field);
      if (!result.valid && firstInvalid === null) {
        firstInvalid = inputOf(field);
      }
      if (result.valid && field.id !== "password") {
        data[field.id] = result.value;     // нууц үгийг хэзээ ч log хийхгүй
      }
    });

    if (firstInvalid !== null) {
      firstInvalid.focus();
      return;
    }

    console.log("Form-оос илгээгдсэн өгөгдөл (нууц үггүй):");
    console.table(data);

    success.textContent = "Баярлалаа, " + data.name + "! Таны хүсэлт амжилттай илгээгдлээ.";
    success.classList.remove("d-none");

    form.reset();
    fields.forEach(clearState);
    updateCounter();
  });
})();
