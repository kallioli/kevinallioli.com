// The only script on the site. It does a few small things and nothing else:
//
// 1. Theme. It reads a stored preference, applies it before first paint,
//    and reveals the toggle. The site is dark by default, in CSS; light is
//    an explicit choice, never the system preference, so the toggle has a
//    well-defined state even when nothing is stored.
// 2. Menu. On a narrow screen the main navigation slides in from the right.
//    Without this script the same links simply wrap under the brand, so the
//    page never depends on it.
// 3. Slider. The recommendations scroll sideways on their own; the script
//    adds arrows and folds the long quotes behind a "read more".
// 4. Counters. The figures on the home page count up from zero the first
//    time they scroll into view. The HTML holds the final value, so without
//    the script, or with reduced motion, the figure is simply there.
// 5. Copy. Every code block in an article gets a "Copy" button. A click puts
//    the code on the clipboard and the button says so for two seconds; a
//    screen reader hears the same through a polite live region.
(function () {
  var root = document.documentElement;
  var KEY = "theme";
  var stored;
  try {
    stored = localStorage.getItem(KEY);
  } catch (e) {}
  if (stored === "light" || stored === "dark") {
    root.setAttribute("data-theme", stored);
  }
  root.classList.add("js");

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.hidden = false;
      btn.addEventListener("click", function () {
        var isLight = root.getAttribute("data-theme") === "light";
        var next = isLight ? "dark" : "light";
        root.setAttribute("data-theme", next);
        try {
          localStorage.setItem(KEY, next);
        } catch (e) {}
      });
    }

    countUp();
    sliders();

    var open = document.getElementById("nav-open");
    var nav = document.getElementById("site-nav");
    if (!open || !nav) return;
    open.hidden = false;
    var closers = document.querySelectorAll("[data-nav-close]");

    function setOpen(on) {
      if (on) {
        root.setAttribute("data-nav", "open");
      } else {
        root.removeAttribute("data-nav");
      }
      open.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) {
        var first = nav.querySelector("a");
        if (first) first.focus();
      } else {
        open.focus();
      }
    }

    open.addEventListener("click", function () {
      setOpen(root.getAttribute("data-nav") !== "open");
    });
    for (var i = 0; i < closers.length; i++) {
      closers[i].addEventListener("click", function () {
        setOpen(false);
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.getAttribute("data-nav") === "open") {
        setOpen(false);
      }
    });
  });

  function countUp() {
    var els = document.querySelectorAll("[data-count]");
    if (!els.length || !("IntersectionObserver" in window)) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // "5 000+" -> 5000, separator " ", suffix "+". The figure is rebuilt
    // with the same separator, so the final frame is the original text.
    function parse(text) {
      var m = /^([0-9][0-9\s.,\u00a0\u202f']*)(.*)$/.exec(text.trim());
      if (!m) return null;
      var sep = (m[1].match(/[^0-9]/) || [""])[0];
      return { n: parseInt(m[1].replace(/[^0-9]/g, ""), 10), sep: sep, rest: m[2], text: text };
    }
    function format(n, sep) {
      var s = String(n);
      return sep ? s.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : s;
    }
    function run(el, v) {
      var t0 = null, dur = 1400;
      function frame(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var e = 1 - Math.pow(1 - p, 3); // ease-out
        el.textContent = p < 1 ? format(Math.round(v.n * e), v.sep) + v.rest : v.text;
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var v = parse(entry.target.textContent);
        if (v && v.n > 0) run(entry.target, v);
      });
    }, { threshold: 0.6 });

    for (var i = 0; i < els.length; i++) {
      // The screen-reader text stays the final figure throughout.
      els[i].setAttribute("aria-label", els[i].textContent.trim());
      io.observe(els[i]);
    }
  }

  function sliders() {
    var all = document.querySelectorAll("[data-slider]");
    for (var i = 0; i < all.length; i++) setupSlider(all[i]);
  }
  function setupSlider(root) {
    var track = root.querySelector(".slider__track");
    var nav = root.querySelector(".slider__nav");
    if (!track) return;

    // Fold quotes taller than eight lines, with a toggle to unfold them.
    var cards = track.children;
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var quote = card.querySelector(".reco__quote");
        var more = card.querySelector(".reco__more");
        if (!quote || !more) return;
        var line = parseFloat(getComputedStyle(quote).lineHeight) || 24;
        if (quote.scrollHeight <= line * 8.5) return;
        card.classList.add("reco--long");
        more.hidden = false;
        var label = more.textContent;
        more.addEventListener("click", function () {
          var open = card.classList.toggle("is-open");
          more.setAttribute("aria-expanded", open ? "true" : "false");
          more.textContent = open ? (root.getAttribute("data-less") || label) : label;
        });
      })(cards[i]);
    }

    if (!nav) return;
    var prev = nav.querySelector('[data-dir="-1"]');
    var next = nav.querySelector('[data-dir="1"]');
    function step() {
      var c = track.children[0];
      return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 16) : track.clientWidth;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      nav.hidden = max <= 0;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }
    prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // ------------------------------------------------------------------ copy
  document.addEventListener("DOMContentLoaded", function () {
    var blocks = document.querySelectorAll(".prose pre");
    if (!blocks.length) return;
    var fr = (root.getAttribute("lang") || "").indexOf("fr") === 0;
    var L = fr
      ? { copy: "Copier", done: "Copié", fail: "Échec", said: "Code copié dans le presse-papiers", aria: "Copier le code" }
      : { copy: "Copy", done: "Copied", fail: "Failed", said: "Code copied to the clipboard", aria: "Copy the code" };

    var live = document.createElement("p");
    live.className = "visually-hidden";
    live.setAttribute("aria-live", "polite");
    document.body.appendChild(live);

    function textOf(pre) {
      var code = pre.querySelector("code") || pre;
      var clone = code.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll(".ln, .lnt"), function (n) { n.remove(); });
      return clone.textContent.replace(/\n$/, "");
    }

    function write(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
      }
      return new Promise(function (resolve, reject) {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.className = "visually-hidden";
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) {}
        area.remove();
        ok ? resolve() : reject();
      });
    }

    Array.prototype.forEach.call(blocks, function (pre) {
      var wrap = pre.closest(".codeblock");
      if (!wrap) {
        var host = pre.parentElement && pre.parentElement.classList.contains("highlight") ? pre.parentElement : pre;
        wrap = document.createElement("div");
        wrap.className = "codeblock";
        host.parentNode.insertBefore(wrap, host);
        wrap.appendChild(host);
      }
      var bar = wrap.querySelector(".codeblock__bar") || wrap;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = L.copy;
      btn.setAttribute("aria-label", L.aria);
      bar.appendChild(btn);

      var timer;
      btn.addEventListener("click", function () {
        write(textOf(pre)).then(function () {
          btn.textContent = "\u2713 " + L.done;
          btn.classList.add("is-copied");
          live.textContent = L.said;
        }, function () {
          btn.textContent = L.fail;
        });
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = L.copy;
          btn.classList.remove("is-copied");
          live.textContent = "";
        }, 2000);
      });
    });
  });
})();
