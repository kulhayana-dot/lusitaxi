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
    var groups = [".sec__head", ".story__text", ".reviews__text", ".reviews__cta", ".svc", ".corp__text", ".corp__photo", ".perks li", ".faq details", ".steps li", ".final__in"];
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
