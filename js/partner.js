(function () {
  "use strict";
  var S = window.SITE || {}, A = S.analytics || {};
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  if (A.GA4_ID) {
    var sc = document.createElement("script"); sc.async = true;
    sc.src = "https://www.googletagmanager.com/gtag/js?id=" + A.GA4_ID; document.head.appendChild(sc);
    window.gtag("js", new Date()); window.gtag("config", A.GA4_ID);
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-track]"); if (el) window.gtag("event", "contact_" + el.getAttribute("data-track"), { link_location: "vodiyam" });
  });
  var burger = document.querySelector(".burger");
  if (burger) burger.addEventListener("click", function () {
    var open = !document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open); burger.setAttribute("aria-expanded", String(open));
  });
  var y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear();

  var form = document.getElementById("partner-form"); if (!form) return;
  var ru = document.documentElement.lang === "ru";
  var T = ru ? { need: "Укажите имя и телефон.", phone: "Проверьте номер телефона.", sending: "Отправляем…", ok: "Спасибо! Заявку получили. Люси свяжется с вами.", err: "Не удалось отправить. Позвоните: 093 842 53 63." }
             : { need: "Вкажіть ім'я та телефон.", phone: "Перевірте номер телефону.", sending: "Надсилаємо…", ok: "Дякуємо! Заявку отримали. Люсі зв'яжеться з вами.", err: "Не вдалося надіслати. Зателефонуйте: 093 842 53 63." };
  var msg = form.querySelector(".order__msg"), btn = form.querySelector(".order__btn");
  var say = function (t, c) { msg.textContent = t; msg.className = "order__msg" + (c ? " " + c : ""); };
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements, bad = [];
    ["name", "phone"].forEach(function (n) { var x = !f[n].value.trim(); f[n].setAttribute("aria-invalid", x ? "true" : "false"); if (x) bad.push(f[n]); });
    if (bad.length) { say(T.need, "is-err"); bad[0].focus(); return; }
    var d = f.phone.value.replace(/\D/g, "");
    if (d.length < 9 || d.length > 13) { f.phone.setAttribute("aria-invalid", "true"); say(T.phone, "is-err"); return; }
    if (f.website.value) { say(T.ok, "is-ok"); form.reset(); return; }
    if (!S.LEAD_ENDPOINT) { say(T.err, "is-err"); return; }
    var data = { type: "partner", name: f.name.value.trim(), phone: f.phone.value.trim(), city: f.city.value.trim(), car: f.car.value.trim(), comment: f.comment.value.trim(), lang: ru ? "ru" : "uk", page: location.href.split("#")[0] };
    btn.disabled = true; say(T.sending);
    fetch(S.LEAD_ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })
      .then(function () { say(T.ok, "is-ok"); form.reset(); btn.disabled = false; window.gtag("event", "partner_lead"); })
      .catch(function () { btn.disabled = false; say(T.err, "is-err"); });
  });
})();

/* Логотип і посилання «на початок»: шапка липка, тому #top сам не прокручує — крутимо вручну */
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest('a[href="#top"]');
  if (!a) return;
  e.preventDefault();
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
  var nav = document.querySelector(".nav.is-open, .header.is-open"); if (nav) nav.classList.remove("is-open");
});

/* Новорічний настрій: стрічка над шапкою, гірлянда і сніг на чорному першому екрані. Вимикається сама 15 січня. */
(function () {
  var now = new Date();
  var on = (now.getMonth() === 11 && now.getDate() >= 1) || (now.getMonth() === 0 && now.getDate() <= 14);
  if (!on) return;
  var ru = document.documentElement.lang === "ru";
  document.documentElement.classList.add("festive");
  var header = document.querySelector(".header");
  if (header) {
    var bar = document.createElement("div");
    bar.className = "fest-bar";
    bar.innerHTML = ru
      ? "<span aria-hidden=\"true\">❄</span> Едете к родным на праздники? Бронируйте поездку заранее <span aria-hidden=\"true\">❄</span>"
      : "<span aria-hidden=\"true\">❄</span> Їдете до рідних на свята? Бронюйте поїздку заздалегідь <span aria-hidden=\"true\">❄</span>";
    header.parentNode.insertBefore(bar, header);
    var g = document.createElement("div");
    g.className = "fest-garland"; g.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 40; i++) { var b = document.createElement("i"); b.style.animationDelay = (i % 4) * 0.4 + "s"; g.appendChild(b); }
    header.appendChild(g);
  }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    var s = document.createElement("div");
    s.className = "fest-snow"; s.setAttribute("aria-hidden", "true");
    var count = window.innerWidth < 700 ? 10 : 16;
    for (var j = 0; j < count; j++) {
      var f = document.createElement("i");
      var size = 10 + Math.random() * 12;
      f.style.left = (Math.random() * 96) + "%";
      f.style.width = f.style.height = size + "px";
      f.style.opacity = (0.45 + Math.random() * 0.4).toFixed(2);
      f.style.animationDuration = (14 + Math.random() * 12) + "s";
      f.style.animationDelay = (-Math.random() * 26) + "s";
      s.appendChild(f);
    }
    document.body.appendChild(s);
  }
})();
/* Festive tree on logo roof */
(function () {
  if (!document.documentElement.classList.contains("festive")) return;
  var svg = '<svg class="fest-tree" viewBox="0 -2 30 34" aria-hidden="true">' +
    '<path d="M15 1 L18 5 L16.6 5 L21 11 L18.8 11 L24.5 18 L21.8 18 L28 26 L2 26 L8.2 18 L5.5 18 L11.2 11 L9 11 L13.4 5 L12 5Z" fill="#2f8f4a" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<rect x="13" y="26" width="4" height="4" fill="#6b4423" stroke="#000" stroke-width="1.2"/>' +
    '<path d="M15 -1 l1 2.2 2.4.2-1.8 1.6.6 2.3-2.2-1.3-2.2 1.3.6-2.3-1.8-1.6 2.4-.2z" fill="#FCED4F" stroke="#000" stroke-width=".8"/>' +
    '<circle class="ft-b1" cx="12" cy="15" r="1.6" fill="#e23b3b"/><circle class="ft-b2" cx="18" cy="21" r="1.6" fill="#FCED4F" stroke="#000" stroke-width=".5"/>' +
    '<circle class="ft-b2" cx="16" cy="9" r="1.3" fill="#fff"/><circle class="ft-b1" cx="9" cy="22" r="1.4" fill="#fff"/>' +
    '</svg>';
  var logos = document.querySelectorAll(".logo");
  for (var i = 0; i < logos.length; i++) logos[i].insertAdjacentHTML("afterbegin", svg);
})();
