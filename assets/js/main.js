/* ПрАТ «Девон» — інтерфейс і анімації (GSAP 3: ScrollTrigger, SplitText, DrawSVGPlugin) */
(function () {
  "use strict";

  var d = document;
  var root = d.documentElement;
  var I18N = window.DEVON || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var G = window.gsap || null;
  var ST = window.ScrollTrigger || null;
  var canDraw = !!(G && window.DrawSVGPlugin);

  if (G) {
    var plugins = [window.ScrollTrigger, window.SplitText, window.DrawSVGPlugin].filter(Boolean);
    if (plugins.length) G.registerPlugin.apply(G, plugins);
    G.defaults({ ease: "power3.out" });
  }
  var motion = !!G && !reduce;

  // ---------------------------------------------------------------
  // Сповіщення
  // ---------------------------------------------------------------
  var toastEl = d.querySelector("[data-toast]");
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3800);
  }

  function plural(n, forms) {
    if (!forms) return "";
    if (I18N.lang === "uk") {
      var a = n % 10, b = n % 100;
      if (a === 1 && b !== 11) return forms[0];
      if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return forms[1];
      return forms[2];
    }
    return n === 1 ? forms[0] : forms[1];
  }

  // ---------------------------------------------------------------
  // Білий перехід між сторінками
  // ---------------------------------------------------------------
  var veil = d.querySelector(".veil");
  var leaving = false;

  function hideVeil(tl) {
    if (!veil) return;
    veil.style.animation = "none";
    if (motion) {
      (tl || G).to(veil, { autoAlpha: 0, duration: 0.75, ease: "power2.out" }, 0);
    } else {
      veil.style.opacity = "0";
      veil.style.visibility = "hidden";
    }
  }

  function leave(href) {
    if (leaving) return;
    leaving = true;
    if (menuOpen) setMenu(false, true);
    if (!veil || !motion) { location.href = href; return; }
    veil.style.pointerEvents = "auto";
    G.to(veil, {
      autoAlpha: 1, duration: 0.45, ease: "power2.inOut",
      onComplete: function () { location.href = href; },
    });
    // страховка: якщо щось завадило анімації
    setTimeout(function () { location.href = href; }, 900);
  }

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    leaving = false;
    if (veil) {
      if (G) G.set(veil, { autoAlpha: 0 }); else { veil.style.opacity = "0"; veil.style.visibility = "hidden"; }
      veil.style.pointerEvents = "none";
    }
    d.querySelectorAll(".lang").forEach(function (l) { l.classList.remove("to-en", "to-uk"); });
  });

  // ---------------------------------------------------------------
  // Кліки: заглушки, копіювання, переходи
  // ---------------------------------------------------------------
  function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(value);
    return new Promise(function (resolve, reject) {
      var ta = d.createElement("textarea");
      ta.value = value; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      d.body.appendChild(ta); ta.select();
      try { d.execCommand("copy") ? resolve() : reject(); } catch (err) { reject(err); }
      d.body.removeChild(ta);
    });
  }

  d.addEventListener("click", function (e) {
    var copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      var v = copyBtn.getAttribute("data-copy");
      copyText(v).then(function () {
        toast((I18N.copied || "Copied") + ": " + v);
        copyBtn.classList.add("is-done");
        setTimeout(function () { copyBtn.classList.remove("is-done"); }, 1600);
      }, function () { toast(I18N.copyFailed || "Copy failed"); });
      return;
    }

    var stub = e.target.closest("[data-stub]");
    if (stub) { e.preventDefault(); toast(stub.getAttribute("data-stub")); return; }

    if (e.target.closest("[data-top]")) {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      return;
    }

    var a = e.target.closest("a[href]");
    if (!a) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var raw = a.getAttribute("href");
    if (!raw || raw.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(raw)) return;
    var url = new URL(a.href, location.href);
    if (url.protocol !== location.protocol || url.host !== location.host) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // якір на цій сторінці
    e.preventDefault();
    if (a.hasAttribute("data-lang-link")) {
      var sw = a.closest(".lang");
      if (sw) sw.classList.add(a.lang === "en" ? "to-en" : "to-uk");
    }
    leave(url.href);
  });

  // ---------------------------------------------------------------
  // Шапка: ховається при прокручуванні вниз
  // ---------------------------------------------------------------
  var head = d.querySelector("[data-head]");
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (head) {
      head.classList.toggle("is-scrolled", y > 8);
      if (!menuOpen) {
        if (y > lastY + 4 && y > 240) head.classList.add("is-hidden");
        else if (y < lastY - 4 || y < 240) head.classList.remove("is-hidden");
      }
    }
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  if (head) head.addEventListener("focusin", function () { head.classList.remove("is-hidden"); });
  onScroll();

  // ---------------------------------------------------------------
  // Мобільне меню
  // ---------------------------------------------------------------
  var menuBtn = d.querySelector("[data-menu-btn]");
  var mnav = d.querySelector("[data-mnav]");
  var menuOpen = false;
  function setMenu(open, instant) {
    if (!menuBtn || !mnav) return;
    menuOpen = open;
    menuBtn.setAttribute("aria-expanded", String(open));
    var lbl = menuBtn.querySelector(".menu-label");
    if (lbl) lbl.textContent = open ? lbl.getAttribute("data-close") : lbl.getAttribute("data-open");
    d.body.style.overflow = open ? "hidden" : "";
    if (open) {
      head && head.classList.remove("is-hidden");
      mnav.hidden = false;
      if (motion) {
        G.fromTo(mnav, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power1.out" });
        G.fromTo(mnav.querySelectorAll(".mnav-a, .mnav-foot"), { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.045, ease: "expo.out" });
      }
      var first = mnav.querySelector(".mnav-a");
      first && first.focus({ preventScroll: true });
    } else if (motion && !instant) {
      G.to(mnav, { autoAlpha: 0, duration: 0.25, onComplete: function () { mnav.hidden = true; } });
    } else {
      mnav.hidden = true;
    }
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(!menuOpen); });
  d.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuOpen) { setMenu(false); menuBtn.focus(); }
  });
  window.addEventListener("resize", function () { if (menuOpen && window.innerWidth > 1240) setMenu(false, true); });

  // ---------------------------------------------------------------
  // Креслення: контур малюється, потім розміри й підписи
  // ---------------------------------------------------------------
  function drawIll(svg, delay) {
    // пунктирні лінії не можна «малювати» DrawSVG (він перезаписує stroke-dasharray) — вони проявляються
    var isDashed = function (el) { return /\b(dash|center|dot)\b/.test(el.getAttribute("class") || ""); };
    var linesAll = Array.prototype.slice.call(svg.querySelectorAll(".ill-lines > *"));
    var lines = linesAll.filter(function (el) { return !isDashed(el); });
    var dimsAll = Array.prototype.slice.call(svg.querySelectorAll(".ill-dims > *"));
    var dots = dimsAll.filter(function (el) { return el.classList.contains("dot") || el.classList.contains("mk") || el.classList.contains("pulse") || isDashed(el); });
    var dims = dimsAll.filter(function (el) { return dots.indexOf(el) < 0 && !el.classList.contains("ill-flow"); });
    var dashedLines = linesAll.filter(isDashed);
    var fills = svg.querySelectorAll(".ill-fill > *");
    var texts = svg.querySelectorAll(".ill-text > *");
    var needle = svg.querySelector(".ill-needle");

    var tl = G.timeline({ paused: true, delay: delay || 0, onComplete: function () { svg.classList.add("is-drawn"); } });
    var n = lines.length || 1;
    var each = Math.min(0.045, 1.25 / n);
    var linesEnd = each * n + 1.0;
    tl.from(lines, { drawSVG: 0, duration: 1.0, ease: "power2.inOut", stagger: each }, 0);
    if (dashedLines.length) tl.from(dashedLines, { opacity: 0, duration: 0.9, ease: "power1.out", stagger: 0.04 }, linesEnd * 0.35);
    if (fills.length) tl.from(fills, { opacity: 0, duration: 0.9, ease: "power1.out", stagger: 0.02 }, linesEnd * 0.45);
    if (dims.length) tl.from(dims, { drawSVG: 0, duration: 0.7, ease: "power2.out", stagger: 0.04 }, linesEnd * 0.6);
    if (dots.length) tl.from(dots, { opacity: 0, duration: 0.4, stagger: 0.04 }, linesEnd * 0.6);
    if (texts.length) tl.from(texts, { opacity: 0, duration: 0.6, stagger: 0.035 }, linesEnd * 0.75);
    if (needle) {
      var origin = needle.getAttribute("data-cx") + " " + needle.getAttribute("data-cy");
      G.set(needle, { svgOrigin: origin, rotation: -135 });
      tl.to(needle, { rotation: 38, duration: 2.2, ease: "elastic.out(1, 0.45)" }, linesEnd * 0.5);
    }
    return tl;
  }
  window.DEVON_UI = { drawIll: canDraw && motion ? drawIll : null };

  function setupIllustrations() {
    d.querySelectorAll("svg.ill").forEach(function (svg) {
      if (svg.closest(".hero-fallback")) return; // перший екран малює hero3d.js
      if (!canDraw || !motion || !ST) { svg.classList.add("is-drawn"); return; }
      var inHead = svg.closest(".phead");
      var tl = drawIll(svg, inHead ? 0.5 : 0);
      ST.create({ trigger: svg, start: "top 88%", once: true, onEnter: function () { tl.play(); } });
    });
  }

  // ---------------------------------------------------------------
  // Перша поява сторінки
  // ---------------------------------------------------------------
  function intro() {
    var tl = motion ? G.timeline() : null;
    hideVeil(tl);
    if (!motion) return;

    var heads = d.querySelectorAll("[data-split]");
    heads.forEach(function (h) {
      if (window.SplitText) {
        window.SplitText.create(h, {
          type: "lines", mask: "lines", linesClass: "line", autoSplit: true,
          onSplit: function (self) {
            return G.from(self.lines, { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.09, delay: 0.12 });
          },
        });
      } else {
        tl.from(h, { autoAlpha: 0, y: 30, duration: 1 }, 0.1);
      }
    });
    var intros = d.querySelectorAll("[data-intro]");
    if (intros.length) tl.from(intros, { autoAlpha: 0, y: 26, duration: 1.1, stagger: 0.1, ease: "power3.out" }, 0.35);
  }

  // ---------------------------------------------------------------
  // Прокручування: списки, історія, кроки, цифри
  // ---------------------------------------------------------------
  function setupScroll() {
    if (!motion || !ST) return;

    d.querySelectorAll("[data-stagger]").forEach(function (list) {
      G.from(list.children, {
        autoAlpha: 0, y: 20, duration: 0.85, stagger: 0.07,
        scrollTrigger: { trigger: list, start: "top 88%", once: true },
      });
    });

    var board = d.querySelector(".mastboard");
    if (board) {
      G.from(board.querySelectorAll(".stat"), {
        autoAlpha: 0, y: 26, duration: 0.9, stagger: 0.14, delay: 0.5,
        scrollTrigger: { trigger: board, start: "top 75%", once: true },
      });
    }

    var tlw = d.querySelector("[data-timeline]");
    if (tlw) {
      var prog = tlw.querySelector(".tl-prog");
      var items = Array.prototype.slice.call(tlw.querySelectorAll(".tl-i"));
      G.to(prog, {
        scaleY: 1, ease: "none",
        scrollTrigger: {
          trigger: tlw, start: "top 65%", end: "bottom 55%", scrub: 0.6,
          onUpdate: function (self) {
            var h = tlw.offsetHeight;
            items.forEach(function (li) { li.classList.toggle("is-on", self.progress * h >= li.offsetTop - 4); });
          },
        },
      });
    }

    var steps = d.querySelector("[data-steps]");
    if (steps) {
      var stl = G.timeline({ scrollTrigger: { trigger: steps, start: "top 80%", once: true } });
      stl.from(steps.querySelector(".steps-line"), { scaleX: 0, duration: 1.6, ease: "power2.inOut" }, 0)
        .from(steps.querySelectorAll(".steps-n"), { scale: 0.4, autoAlpha: 0, duration: 0.7, stagger: 0.3, ease: "back.out(2.2)" }, 0)
        .from(steps.querySelectorAll(".steps-t, .steps-x"), { autoAlpha: 0, y: 14, duration: 0.7, stagger: 0.12 }, 0.2);
    }
  }

  // ---------------------------------------------------------------
  // Фільтри документів і новин
  // ---------------------------------------------------------------
  function setupFilter(box, key, param, forms) {
    var list = box.querySelector("[data-list]");
    if (!list) return;
    var items = Array.prototype.slice.call(list.children);
    var chipsBox = box.querySelector(".chips");
    var chips = Array.prototype.slice.call(chipsBox.querySelectorAll(".chip"));
    var pill = chipsBox.querySelector(".chips-pill");
    var year = box.querySelector("[data-year]");
    var result = box.querySelector("[data-result]");
    var empty = box.querySelector("[data-empty]");
    var state = { v: "all", y: "all" };

    var qs = new URLSearchParams(location.search);
    if (qs.get(param) && chips.some(function (c) { return c.getAttribute("data-v") === qs.get(param); })) state.v = qs.get(param);
    if (year && qs.get("year")) { year.value = qs.get("year"); state.y = year.value || "all"; }

    chipsBox.classList.add("has-pill");

    function movePill(animate) {
      var c = chips.filter(function (x) { return x.getAttribute("data-v") === state.v; })[0];
      if (!c || !pill) return;
      var p = { x: c.offsetLeft, y: c.offsetTop, width: c.offsetWidth, height: c.offsetHeight };
      if (G) {
        if (animate && motion) G.to(pill, Object.assign({ duration: 0.6, ease: "power3.inOut" }, p));
        else G.set(pill, p);
      } else {
        pill.style.transform = "translate(" + p.x + "px," + p.y + "px)";
        pill.style.width = p.width + "px"; pill.style.height = p.height + "px";
      }
    }

    function match(it) {
      return (state.v === "all" || it.getAttribute("data-" + key) === state.v) &&
        (!year || state.y === "all" || it.getAttribute("data-year") === state.y);
    }

    function apply(animate) {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-v") === state.v)); });
      movePill(animate);
      var show = items.filter(match);
      function swap() {
        items.forEach(function (it) { it.hidden = !match(it); });
        if (empty) empty.hidden = show.length > 0;
        if (result) result.textContent = show.length + " " + plural(show.length, forms);
        if (animate && motion) G.fromTo(show, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.035, clearProps: "opacity,visibility,transform" });
        if (ST) ST.refresh();
      }
      if (animate && motion) {
        var visible = items.filter(function (it) { return !it.hidden; });
        if (visible.length) G.to(visible, { autoAlpha: 0, y: -8, duration: 0.18, ease: "power1.in", stagger: 0.008, onComplete: swap });
        else swap();
      } else swap();

      if (animate) {
        var p = new URLSearchParams(location.search);
        if (state.v === "all") p.delete(param); else p.set(param, state.v);
        if (year) { if (state.y === "all") p.delete("year"); else p.set("year", state.y); }
        var q = p.toString();
        history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
      }
    }

    chipsBox.addEventListener("click", function (e) {
      var c = e.target.closest(".chip");
      if (!c || c.getAttribute("data-v") === state.v) return;
      state.v = c.getAttribute("data-v");
      apply(true);
    });
    if (year) year.addEventListener("change", function () { state.y = year.value; apply(true); });
    window.addEventListener("resize", function () { movePill(false); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { movePill(false); });
    apply(false);
  }

  var docBox = d.querySelector("[data-doc-filter]");
  if (docBox) setupFilter(docBox, "type", "type", I18N.docsCount);
  var newsBox = d.querySelector("[data-news-filter]");
  if (newsBox) setupFilter(newsBox, "cat", "cat", I18N.newsCount);

  // ---------------------------------------------------------------
  // Старт
  // ---------------------------------------------------------------
  var started = false;
  function start() {
    if (started) return;
    started = true;
    intro();
    setupIllustrations();
    setupScroll();
    if (ST) setTimeout(function () { ST.refresh(); }, 300);
  }
  var fontsReady = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 700); })]).then(start);
})();
