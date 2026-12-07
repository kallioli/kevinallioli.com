// The only script on the site. It does two small things and nothing else:
//
// 1. Theme. It reads a stored preference, applies it before first paint,
//    and reveals the toggle. The site is dark by default, in CSS; light is
//    an explicit choice, never the system preference, so the toggle has a
//    well-defined state even when nothing is stored.
// 2. Menu. On a narrow screen the main navigation slides in from the right.
//    Without this script the same links simply wrap under the brand, so the
//    page never depends on it.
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
})();
