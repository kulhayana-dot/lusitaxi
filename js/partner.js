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
