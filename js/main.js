(function () {
  "use strict";
  var S = window.SITE || { analytics: {}, routes: {} };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* ---------- Аналітика: вмикається, лише коли в data.js вписано ID ---------- */
  var A = S.analytics || {};
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var firstId = A.GA4_ID || A.ADS_ID;
  if (firstId) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + firstId;
    document.head.appendChild(s);
    window.gtag("js", new Date());
    if (A.GA4_ID) window.gtag("config", A.GA4_ID);
    if (A.ADS_ID) window.gtag("config", A.ADS_ID);
  }
  // Будь-який елемент з data-track="call|viber|telegram" рахується як конверсія
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-track]");
    if (!el) return;
    var kind = el.getAttribute("data-track");
    var box = el.closest("section,header,footer,.dock");
    var place = box ? (box.id || box.className.split(" ")[0]) : "";
    window.gtag("event", "contact_" + kind, { method: kind, link_location: place });
    var label = A.ADS_LABELS && A.ADS_LABELS[kind];
    if (A.ADS_ID && label) window.gtag("event", "conversion", { send_to: A.ADS_ID + "/" + label });
  });

  /* ---------- Мітки джерела: запам'ятовуємо, звідки прийшов відвідувач ---------- */
  try {
    var qs = new URLSearchParams(location.search);
    if (qs.get("gclid") || qs.get("utm_source") || !sessionStorage.getItem("lt_src")) {
      var src = qs.get("gclid") ? "Google Ads" : (qs.get("utm_source") || (document.referrer ? new URL(document.referrer).hostname : "прямий захід"));
      sessionStorage.setItem("lt_src", src + (qs.get("utm_campaign") ? " / " + qs.get("utm_campaign") : ""));
    }
  } catch (err) {}

  /* ---------- Форма заявки ---------- */
  var form = document.getElementById("order-form");
  if (form) {
    var ru = document.documentElement.lang === "ru";
    var T = ru ? {
      need: "Заполните, пожалуйста: откуда, куда и телефон.",
      phone: "Проверьте номер телефона.",
      sending: "Отправляем…",
      ok: "Спасибо! Перезвоним вам в ближайшее время. Если срочно, звоните 093 842 53 63.",
      err: "Не удалось отправить. Позвоните нам: 093 842 53 63 или напишите в Viber/Telegram."
    } : {
      need: "Заповніть, будь ласка: звідки, куди й телефон.",
      phone: "Перевірте номер телефону.",
      sending: "Надсилаємо…",
      ok: "Дякуємо! Передзвонимо вам найближчим часом. Якщо терміново, дзвоніть 093 842 53 63.",
      err: "Не вдалося надіслати. Зателефонуйте нам: 093 842 53 63 або напишіть у Viber/Telegram."
    };
    var msg = form.querySelector(".order__msg");
    var btn = form.querySelector(".order__btn");
    var say = function (text, cls) { msg.textContent = text; msg.className = "order__msg" + (cls ? " " + cls : ""); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements, bad = [];
      ["from", "to", "phone"].forEach(function (n) {
        var empty = !f[n].value.trim();
        f[n].setAttribute("aria-invalid", empty ? "true" : "false");
        if (empty) bad.push(f[n]);
      });
      if (bad.length) { say(T.need, "is-err"); bad[0].focus(); return; }
      var digits = f.phone.value.replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 13) { f.phone.setAttribute("aria-invalid", "true"); say(T.phone, "is-err"); f.phone.focus(); return; }
      if (f.website.value) { say(T.ok, "is-ok"); form.reset(); return; } // бот-спамер
      var data = {
        from: f.from.value.trim(), to: f.to.value.trim(), when: (f.when || {}).value || "", pax: (f.pax || {}).value || "",
        name: ((f.name && f.name.value) || "").trim(), phone: f.phone.value.trim(), contact: (form.querySelector("[name=contact]:checked") || {}).value || "Дзвінок",
        trip: (form.querySelector("[name=trip]:checked") || {}).value || "", estimate: lastEstimate,
        comment: ((f.comment && f.comment.value) || "").trim(), lang: ru ? "ru" : "uk", page: location.href.split("#")[0],
        source: (function () { try { return sessionStorage.getItem("lt_src") || ""; } catch (err) { return ""; } })()
      };
      var done = function () {
        say(T.ok, "is-ok"); form.reset(); btn.disabled = false; var eb = form.querySelector(".estimate"); if (eb) eb.hidden = true;
        window.gtag("event", "generate_lead", { form: "order", route: (data.from || "?") + " → " + (data.to || "?") });
        var label = A.ADS_LABELS && A.ADS_LABELS.lead;
        if (A.ADS_ID && label) window.gtag("event", "conversion", { send_to: A.ADS_ID + "/" + label });
      };
      if (!S.LEAD_ENDPOINT) { say(T.err, "is-err"); return; }
      btn.disabled = true; say(T.sending);
      fetch(S.LEAD_ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })
        .then(done)
        .catch(function () { btn.disabled = false; say(T.err, "is-err"); });
    });
  }

  /* ---------- Калькулятор орієнтовної ціни + плитки напрямків ---------- */
  var KM = window.LT_KM || {}, PR = window.LT_PRICES || { oneWay: 40, roundTrip: 25 };
  var norm = function (v) { return String(v || "").toLowerCase().replace(/^(м\.|місто|г\.|город)\s*/, "").replace(/[ʼ'’`]/g, "").replace(/ё/g, "е").trim(); };
  var ALIAS = { "киев": "Київ", "львов": "Львів", "днепр": "Дніпро", "харьков": "Харків", "одесса": "Одеса", "винница": "Вінниця", "житомир": "Житомир", "ровно": "Рівне", "луцк": "Луцьк", "тернополь": "Тернопіль", "ивано-франковск": "Івано-Франківськ", "франківськ": "Івано-Франківськ", "ужгород": "Ужгород", "черновцы": "Чернівці", "хмельницкий": "Хмельницький", "полтава": "Полтава", "черкассы": "Черкаси", "чернигов": "Чернігів", "сумы": "Суми", "запорожье": "Запоріжжя", "кропивницкий": "Кропивницький", "николаев": "Миколаїв", "буковель": "Буковель", "трускавец": "Трускавець", "белая церковь": "Біла Церква", "борисполь": "Бориспіль", "умань": "Умань", "мукачево": "Мукачево", "моршин": "Моршин", "сколе": "Сколе", "славское": "Славське", "шегини": "Шегині", "краковец": "Краковець", "рава-русская": "Рава-Руська", "ягодин": "Ягодин", "стрый": "Стрий", "дрогобыч": "Дрогобич", "яремче": "Яремче" };
  var names = {};
  Object.keys(KM).forEach(function (a) { names[norm(a)] = a; Object.keys(KM[a]).forEach(function (b) { names[norm(b)] = b; }); });
  var city = function (v) { var n = norm(v); return names[n] || ALIAS[n] || null; };
  var kmBetween = function (a, b) { a = city(a); b = city(b); if (!a || !b || a === b) return 0; return (KM[a] && KM[a][b]) || (KM[b] && KM[b][a]) || 0; };
  var money = function (n) { return String(Math.round(n / 100) * 100).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " грн"; };
  var lastEstimate = "";
  var dl = document.getElementById("cities");
  var RU = { "Київ": "Киев", "Львів": "Львов", "Дніпро": "Днепр", "Харків": "Харьков", "Одеса": "Одесса", "Вінниця": "Винница", "Рівне": "Ровно", "Луцьк": "Луцк", "Тернопіль": "Тернополь", "Івано-Франківськ": "Ивано-Франковск", "Чернівці": "Черновцы", "Хмельницький": "Хмельницкий", "Черкаси": "Черкассы", "Чернігів": "Чернигов", "Суми": "Сумы", "Запоріжжя": "Запорожье", "Кропивницький": "Кропивницкий", "Миколаїв": "Николаев", "Трускавець": "Трускавец", "Біла Церква": "Белая Церковь", "Бориспіль": "Борисполь", "Умань": "Умань", "Славське": "Славское", "Шегині": "Шегини", "Краковець": "Краковец", "Рава-Руська": "Рава-Русская", "Стрий": "Стрый", "Дрогобич": "Дрогобыч" };
  if (dl && document.documentElement.lang === "ru") Object.keys(names).map(function (k) { var n = names[k]; return RU[n] || n; }).sort().forEach(function (n) { var o = document.createElement("option"); o.value = n; dl.appendChild(o); });
  else if (dl) Object.keys(names).map(function (k) { return names[k]; }).sort().forEach(function (n) { var o = document.createElement("option"); o.value = n; dl.appendChild(o); });
  function updateEstimate() {
    if (!form) return;
    var box = form.querySelector(".estimate"); if (!box) return;
    var km = kmBetween(form.elements.from.value, form.elements.to.value);
    var round = (form.querySelector("[name=trip]:checked") || {}).value === (document.documentElement.lang === "ru" ? "Туда и обратно" : "Туди й назад");
    var fv = form.elements.from.value.trim(), tv = form.elements.to.value.trim();
    if (!km) {
      lastEstimate = "";
      var known = city(fv) && city(tv) && city(fv) === city(tv);
      if (fv.length > 2 && tv.length > 2 && !known) { box.classList.add("is-unknown"); box.hidden = false; }
      else { box.classList.remove("is-unknown"); box.hidden = true; }
      return;
    }
    box.classList.remove("is-unknown");
    var sum = round ? km * 2 * PR.roundTrip : km * PR.oneWay;
    var isRu = document.documentElement.lang === "ru";
    var hh = Math.max(1, Math.round(km / 80 * 2) / 2); var hTxt = String(hh).replace(".", ",") + (isRu ? " ч" : " год");
    box.querySelector(".estimate__km").textContent = "≈ " + km + " км · " + (isRu ? "в пути" : "у дорозі") + " ≈ " + hTxt + (round ? (isRu ? " · туда и обратно " : " · туди й назад ") + km * 2 + " км" : "");
    box.querySelector(".estimate__sum").textContent = "≈ " + money(sum);
    box.hidden = false; lastEstimate = "≈ " + money(sum) + " (" + km + " км, " + (round ? "туди й назад" : "в один бік") + ")";
  }
  if (form) {
    updateEstimate();
    ["input", "change"].forEach(function (ev) { form.addEventListener(ev, function (e) { if (/^(from|to|trip)$/.test(e.target.name)) updateEstimate(); }); });
    document.querySelectorAll(".route[data-from]").forEach(function (a) {
      a.addEventListener("click", function () {
        form.elements.from.value = a.getAttribute("data-from"); form.elements.to.value = a.getAttribute("data-to");
        updateEstimate();
        window.gtag("event", "route_click", { route: a.getAttribute("data-from") + " → " + a.getAttribute("data-to") });
      });
    });
  }

  /* ---------- Мобільне меню ---------- */
  var burger = document.querySelector(".burger");
  var nav = document.getElementById("nav");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    var ru = document.documentElement.lang === "ru"; burger.setAttribute("aria-label", open ? (ru ? "Закрыть меню" : "Закрити меню") : (ru ? "Открыть меню" : "Відкрити меню"));
  }
  burger.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu-open")); });
  nav.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  /* ---------- Скрол: лінія маршруту, кроки, паралакс ---------- */
  var trip = document.querySelector(".trip");
  var tripStops = trip ? trip.querySelectorAll("[data-at]") : [];
  var steps = document.querySelector(".steps");
  var stepItems = steps ? steps.querySelectorAll("li") : [];
  var para = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function setTrip(p) {
    trip.style.setProperty("--p", p.toFixed(3));
    tripStops.forEach(function (li) { li.classList.toggle("on", p >= parseFloat(li.getAttribute("data-at")) - 0.02); });
  }
  function setSteps(p) {
    steps.style.setProperty("--p", p.toFixed(3));
    stepItems.forEach(function (li, i) { li.classList.toggle("on", p >= (i / (stepItems.length - 1)) * 0.98); });
  }

  if (reduce) {
    if (trip) setTrip(1);
    if (steps) setSteps(1);
  } else {
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      if (trip) {
        var t = trip.getBoundingClientRect();
        // з'явилася на екрані: показуємо перший відрізок, далі лінія «прокладається» зі скролом
        setTrip(t.top < vh ? clamp(0.2 + (vh - t.top) / (vh * 0.6)) : 0);
      }
      if (steps) {
        var r = steps.getBoundingClientRect();
        setSteps(clamp((vh * 0.85 - r.top) / (r.height + vh * 0.15)));
      }
      para.forEach(function (el) {
        var box = el.parentNode.getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        var k = parseFloat(el.getAttribute("data-parallax")) || 0.06;
        var off = (box.top + box.height / 2 - vh / 2) * -k;
        el.style.transform = "translate3d(0," + off.toFixed(1) + "px,0)";
      });
    };
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------- Поява блоків ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var groups = [".sec__head", ".story__text", ".reviews__list", ".reviews__cta", ".svc", ".corp__text", ".corp__photo", ".perks li", ".faq details", ".steps li", ".final__in"];
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("is-in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    groups.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        el.classList.add("reveal");
        el.style.setProperty("--d", ((i % 6) * 0.07).toFixed(2) + "s");
        io.observe(el);
      });
    });
  }

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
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
    var promoOn = now < new Date("2026-12-24T00:00:00+02:00");
    bar.innerHTML = promoOn
      ? (ru ? "🚕 <a href=\"/ru/lviv-kyiv/\">23 декабря: такси Львов → Киев со скидкой 37% — 13 500 грн за всю машину</a>"
            : "🚕 <a href=\"/lviv-kyiv/\">23 грудня: таксі Львів → Київ зі знижкою 37% — 13 500 грн за всю машину</a>")
      : ru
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

/* Reviews carousel */
(function () {
  var list = document.querySelector(".reviews__list");
  if (!list) return;
  var items = list.querySelectorAll(".review");
  if (items.length < 2) return;
  var ru = document.documentElement.lang === "ru";
  var nav = document.createElement("div");
  nav.className = "rv-nav";
  nav.innerHTML = '<button type="button" class="rv-prev" aria-label="' + (ru ? "Предыдущий отзыв" : "Попередній відгук") + '"><svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" aria-hidden=\"true\"><path d=\"M15 5l-7 7 7 7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><div class="rv-dots" aria-hidden="true"></div><button type="button" class="rv-next" aria-label="' + (ru ? "Следующий отзыв" : "Наступний відгук") + '"><svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" aria-hidden=\"true\"><path d=\"M9 5l7 7-7 7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button>';
  list.parentNode.insertBefore(nav, list.nextSibling);
  var dots = nav.querySelector(".rv-dots");
  for (var i = 0; i < items.length; i++) dots.appendChild(document.createElement("i"));
  var prev = nav.querySelector(".rv-prev"), next = nav.querySelector(".rv-next");
  for (var q = 0; q < items.length; q++) (function (card) {
    var bq = card.querySelector("blockquote");
    if (!bq || bq.scrollHeight <= bq.clientHeight + 2) return;
    var more = document.createElement("button");
    more.type = "button"; more.className = "rv-more";
    more.textContent = ru ? "Читать полностью" : "Читати повністю";
    more.addEventListener("click", function () {
      var open = card.classList.toggle("is-open");
      more.textContent = open ? (ru ? "Свернуть" : "Згорнути") : (ru ? "Читать полностью" : "Читати повністю");
    });
    bq.parentNode.insertBefore(more, bq.nextSibling);
  })(items[q]);
  function step() { return items[0].getBoundingClientRect().width + 14; }
  function update() {
    var idx = Math.round(list.scrollLeft / step());
    var max = list.scrollWidth - list.clientWidth - 2;
    if (list.scrollLeft >= max) idx = items.length - 1;
    for (var k = 0; k < dots.children.length; k++) dots.children[k].className = k === idx ? "on" : "";
    prev.disabled = list.scrollLeft <= 2;
    next.disabled = list.scrollLeft >= max;
  }
  prev.addEventListener("click", function () { list.scrollBy({ left: -step(), behavior: "smooth" }); });
  next.addEventListener("click", function () { list.scrollBy({ left: step(), behavior: "smooth" }); });
  list.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update);
  update();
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

/* Акції з датою завершення: ховаємо після data-until */
(function () {
  var els = document.querySelectorAll("[data-until]");
  for (var i = 0; i < els.length; i++) {
    var u = new Date(els[i].getAttribute("data-until") + "T00:00:00+02:00");
    if (new Date() >= u) els[i].hidden = true;
  }
})();
