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
// 6. Shell. The terminal on the home page answers a few commands once
//    clicked: help, ls, cd, cat, open… Read-only, everything it knows is in
//    the page. Without the script it stays the still picture it was.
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

  // ----------------------------------------------------------------- shell
  document.addEventListener("DOMContentLoaded", function () {
    var term = document.querySelector(".term[data-sh]");
    if (!term) return;
    var data;
    try { data = JSON.parse(term.getAttribute("data-sh")); } catch (e) { return; }
    var fr = data.lang === "fr";
    var body = term.querySelector(".term__body");
    var last = body.lastElementChild;
    if (!body || !last) return;
    var T = fr ? {
      hint: "tapez help",
      label: "Mini terminal : tapez une commande puis Entrée, help pour la liste",
      help: [
        ["help", "cette aide"],
        ["whoami", "qui je suis"],
        ["ls [dossier]", "lister les dossiers et les pages"],
        ["cd <dossier>", "aller dans un dossier, ouvre la page"],
        ["cat <fichier>", "lire le début d'une page"],
        ["open <nom>", "ouvrir une page, un projet ou un article"],
        ["cv", "télécharger mon CV"],
        ["contact", "m'écrire"],
        ["github | linkedin | gerrit", "mes profils"],
        ["theme [clair|sombre]", "changer de thème"],
        ["lang", "passer en anglais"],
        ["history | clear | date | uname | exit", ""]
      ],
      nf: "commande introuvable : ", nofile: "fichier ou dossier introuvable : ",
      sudo: "kevin n'est pas dans le fichier sudoers. Cet incident sera signalé.",
      rm: "Bien essayé. Ce terminal est en lecture seule, comme la prod un vendredi.",
      opening: "ouverture de ", dl: "téléchargement de ", bye: "déconnexion.",
      theme: "thème : ", tip: "astuce : Tab complète, ↑ ↓ rappellent l'historique",
      isdir: " est un dossier, essayez ls ou cd", empty: "(vide)"
    } : {
      hint: "type help",
      label: "Mini terminal: type a command then Enter, help for the list",
      help: [
        ["help", "this help"],
        ["whoami", "who I am"],
        ["ls [dir]", "list folders and pages"],
        ["cd <dir>", "go into a folder, opens the page"],
        ["cat <file>", "read the start of a page"],
        ["open <name>", "open a page, a project or an article"],
        ["cv", "download my CV"],
        ["contact", "write to me"],
        ["github | linkedin | gerrit", "my profiles"],
        ["theme [light|dark]", "switch theme"],
        ["lang", "switch to French"],
        ["history | clear | date | uname | exit", ""]
      ],
      nf: "command not found: ", nofile: "no such file or directory: ",
      sudo: "kevin is not in the sudoers file. This incident will be reported.",
      rm: "Nice try. This terminal is read-only, like production on a Friday.",
      opening: "opening ", dl: "downloading ", bye: "logged out.",
      theme: "theme: ", tip: "tip: Tab completes, ↑ ↓ recall history",
      isdir: " is a directory, try ls or cd", empty: "(empty)"
    };

    var cwd = null;            // null: home, otherwise a dir object
    var hist = [], hpos = 0;
    var active = false, input, out;

    function dir(name) {
      name = (name || "").replace(/^~?\/?/, "").replace(/\/$/, "");
      for (var i = 0; i < data.dirs.length; i++) if (data.dirs[i].name === name) return data.dirs[i];
      return null;
    }
    function find(name) {
      name = (name || "").replace(/\/$/, "");
      var pools = cwd ? [cwd.items, data.files, data.dirs] : [data.files, data.dirs];
      data.dirs.forEach(function (d) { if (d !== cwd) pools.push(d.items); });
      for (var p = 0; p < pools.length; p++)
        for (var i = 0; i < pools[p].length; i++) {
          var it = pools[p][i];
          if (it.name === name || it.name === name + ".txt") return it;
        }
      return null;
    }
    function line(text, cls) {
      var p = document.createElement("p");
      if (cls) p.className = cls;
      p.textContent = text;
      out.appendChild(p);
      return p;
    }
    function link(text, url, pre) {
      var p = document.createElement("p");
      if (pre) p.appendChild(document.createTextNode(pre));
      var a = document.createElement("a");
      a.href = url; a.textContent = text;
      p.appendChild(a);
      out.appendChild(p);
    }
    function go(url, download) {
      setTimeout(function () {
        if (download) {
          var a = document.createElement("a");
          a.href = url; a.setAttribute("download", ""); document.body.appendChild(a); a.click(); a.remove();
        } else { location.href = url; }
      }, 450);
    }
    function prompt() { return (cwd ? "~/" + cwd.name : "~") + " $ "; }

    var cmds = {
      help: function () {
        T.help.forEach(function (h) { line(h[1] ? h[0] + "  ·  " + h[1] : h[0]); });
        line(T.tip, "sh-muted");
      },
      whoami: function () { line("kevin"); line(data.role, "sh-muted"); },
      ls: function (a) {
        var d = a[0] ? dir(a[0]) : cwd;
        if (a[0] && !d) return line("ls: " + T.nofile + a[0], "sh-err");
        if (d) { if (!d.items.length) return line(T.empty, "sh-muted"); d.items.forEach(function (it) { link(it.name, it.url); }); return; }
        data.dirs.forEach(function (x) { link(x.name + "/", x.url); });
        data.files.forEach(function (x) { link(x.name, x.url); });
      },
      cd: function (a) {
        if (!a[0] || a[0] === "~" || a[0] === "/" || a[0] === "..") { cwd = null; return; }
        var d = dir(a[0]);
        if (!d) return line("cd: " + T.nofile + a[0], "sh-err");
        cwd = d;
      },
      cat: function (a) {
        if (!a[0]) return line("cat: ?", "sh-err");
        if (dir(a[0])) return line("cat: " + a[0] + T.isdir, "sh-err");
        var f = find(a[0]);
        if (!f) return line("cat: " + T.nofile + a[0], "sh-err");
        if (f.text) line(f.text); else line(f.title);
        link(f.url, f.url, "→ ");
      },
      open: function (a) {
        var f = a[0] ? (dir(a[0]) || find(a[0])) : null;
        if (!f) return line("open: " + T.nofile + (a[0] || ""), "sh-err");
        line(T.opening + f.url, "sh-muted"); go(f.url);
      },
      cv: function () { line(T.dl + data.cv, "sh-muted"); go(data.cv, true); },
      contact: function () { cmds.open(["contact"]); },
      github: function () { link(data.github, data.github); },
      linkedin: function () { link(data.linkedin, data.linkedin); },
      gerrit: function () { link(data.gerrit, data.gerrit); },
      date: function () { line(new Date().toString()); },
      uname: function () { line("KevinOS 1.0 kevinallioli.com hugo x86_64 GNU/Linux"); },
      history: function () { hist.forEach(function (h, i) { line(String(i + 1).padStart(4) + "  " + h); }); },
      echo: function (a) { line(a.join(" ")); },
      pwd: function () { line(cwd ? "/home/kevin/" + cwd.name : "/home/kevin"); },
      clear: function () { out.textContent = ""; },
      theme: function (a) {
        var want = a[0] ? (/^(light|clair)$/.test(a[0]) ? "light" : "dark")
          : (document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
        document.documentElement.setAttribute("data-theme", want);
        try { localStorage.setItem("theme", want); } catch (e) {}
        line(T.theme + want, "sh-muted");
      },
      lang: function () { line(T.opening + data.other, "sh-muted"); go(data.other); },
      sudo: function () { line(T.sudo, "sh-err"); },
      rm: function () { line(T.rm, "sh-err"); },
      exit: function () { line(T.bye, "sh-muted"); setTimeout(close, 500); }
    };
    cmds.dir = cmds.ls; cmds.ll = cmds.ls; cmds.less = cmds.cat; cmds.more = cmds.cat;
    cmds.xdg = cmds.open; cmds.logout = cmds.exit; cmds.cls = cmds.clear;

    function run(raw) {
      var shown = line("", "sh-cmd");
      var i = document.createElement("i"); i.textContent = prompt();
      shown.appendChild(i); shown.appendChild(document.createTextNode(raw));
      var parts = raw.trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return;
      hist.push(raw.trim()); hpos = hist.length;
      var name = parts[0].toLowerCase();
      var fn = Object.prototype.hasOwnProperty.call(cmds, name) ? cmds[name] : null;
      if (!fn) return line(T.nf + parts[0], "sh-err");
      fn(parts.slice(1));
    }

    function complete() {
      var v = input.value, parts = v.split(/\s+/);
      var cands, word = parts[parts.length - 1];
      if (parts.length === 1) cands = Object.keys(cmds);
      else {
        var pool = cwd ? cwd.items : data.dirs.map(function (d) { return { name: d.name + "/" }; }).concat(data.files);
        cands = pool.map(function (x) { return x.name; });
      }
      var m = cands.filter(function (c) { return c.indexOf(word) === 0; });
      if (m.length === 1) { parts[parts.length - 1] = m[0]; input.value = parts.join(" ") + (parts.length === 1 ? " " : ""); }
      else if (m.length > 1) line(m.join("  "), "sh-muted");
    }

    function start() {
      if (active) { input.focus(); return; }
      active = true;
      term.removeAttribute("aria-hidden");
      term.classList.add("term--live");
      out = document.createElement("div");
      out.className = "sh-out";
      out.setAttribute("aria-live", "polite");
      body.insertBefore(out, last);
      last.textContent = "";
      var label = document.createElement("label");
      label.className = "sh-line";
      var ps = document.createElement("i"); ps.textContent = prompt();
      input = document.createElement("input");
      input.className = "sh-input";
      input.setAttribute("aria-label", T.label);
      input.setAttribute("autocomplete", "off");
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("spellcheck", "false");
      input.placeholder = T.hint;
      label.appendChild(ps); label.appendChild(input);
      last.appendChild(label);
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          run(input.value); input.value = ""; ps.textContent = prompt();
          body.scrollTop = body.scrollHeight;
        } else if (e.key === "Tab") {
          e.preventDefault(); complete();
        } else if (e.key === "ArrowUp") {
          if (hpos > 0) { hpos--; input.value = hist[hpos]; } e.preventDefault();
        } else if (e.key === "ArrowDown") {
          if (hpos < hist.length - 1) { hpos++; input.value = hist[hpos]; } else { hpos = hist.length; input.value = ""; }
          e.preventDefault();
        } else if (e.key === "l" && e.ctrlKey) {
          e.preventDefault(); out.textContent = "";
        } else if (e.key === "c" && e.ctrlKey) {
          e.preventDefault(); run(input.value + "^C"); hist.pop(); hpos = hist.length; input.value = "";
        } else if (e.key === "Escape") {
          e.preventDefault(); big() ? shrink() : close();
        }
      });
      arm(true);
      grow();
      input.focus({ preventScroll: true });
    }

    // The three dots work like a window's: red closes the shell, yellow
    // puts the window back in its place and keeps the session, green
    // toggles the big view. Clicking the terminal opens it big; Escape or a
    // click outside brings it back to its place. Position is animated with
    // top/left/width/height, not a transform, so the text never stretches;
    // styles set from script are allowed by the CSP.
    var spacer, backdrop;
    var dots = term.querySelectorAll(".term__bar span");
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var labels = fr ? ["Fermer le terminal", "Réduire le terminal", "Agrandir ou réduire le terminal"]
                    : ["Close the terminal", "Shrink the terminal", "Enlarge or shrink the terminal"];
    function place(r) {
      term.style.top = r.top + "px"; term.style.left = r.left + "px";
      term.style.width = r.width + "px"; term.style.height = r.height + "px";
    }
    function target() {
      var w = Math.min(960, window.innerWidth * 0.94), h = Math.min(620, window.innerHeight * 0.84);
      return { top: (window.innerHeight - h) / 2, left: (window.innerWidth - w) / 2, width: w, height: h };
    }
    function big() { return !!spacer; }
    function grow() {
      if (big()) return;
      var r = term.getBoundingClientRect();
      spacer = document.createElement("div");
      spacer.className = "term-spacer";
      spacer.style.height = r.height + "px";
      term.parentNode.insertBefore(spacer, term);
      backdrop = document.createElement("div");
      backdrop.className = "sh-backdrop";
      backdrop.addEventListener("click", function () { shrink(); });
      document.body.appendChild(backdrop);
      root.classList.add("sh-open");
      term.classList.add("term--max");
      place(r);
      void term.offsetWidth;
      term.classList.add("term--anim");
      place(target());
      requestAnimationFrame(function () { backdrop.classList.add("is-on"); });
      window.addEventListener("resize", onResize);
      if (input) input.focus({ preventScroll: true });
    }
    function onResize() { if (big()) place(target()); }
    function shrink(then) {
      if (!big()) { if (then) then(); return; }
      window.removeEventListener("resize", onResize);
      place(spacer.getBoundingClientRect());
      backdrop.classList.remove("is-on");
      var sp = spacer, bd = backdrop;
      spacer = null; backdrop = null;
      var done = function () {
        term.classList.remove("term--max", "term--anim");
        term.style.top = term.style.left = term.style.width = term.style.height = "";
        sp.remove(); bd.remove();
        root.classList.remove("sh-open");
        if (then) then();
      };
      if (still) done(); else setTimeout(done, 280);
    }
    function close() {
      if (!active) return;
      shrink(stop);
    }
    function arm(on) {
      Array.prototype.forEach.call(dots, function (d, i) {
        if (on) { d.setAttribute("role", "button"); d.setAttribute("tabindex", "0"); d.setAttribute("aria-label", labels[i]); }
        else { d.removeAttribute("role"); d.removeAttribute("tabindex"); d.removeAttribute("aria-label"); }
      });
      term.classList.toggle("term--armed", on);
    }
    var actions = [close, function () { shrink(); }, function () { big() ? shrink() : grow(); }];
    Array.prototype.forEach.call(dots, function (d, i) {
      d.addEventListener("click", function (e) { if (!active) return; e.stopPropagation(); actions[i](); });
      d.addEventListener("keydown", function (e) {
        if (active && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); actions[i](); }
      });
    });

    function stop() {
      active = false; cwd = null;
      arm(false);
      term.classList.remove("term--live");
      term.setAttribute("aria-hidden", "true");
      out.remove();
      last.innerHTML = "";
      var i = document.createElement("i"); i.textContent = "$ ";
      var c = document.createElement("span"); c.className = "term__cursor";
      last.appendChild(i); last.appendChild(c);
    }

    term.classList.add("term--shell");
    term.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      start();
    });
  });
})();

// Reading progress: a thin bar at the top of an article page that fills as
// the reader goes through the article itself (not the footer).
document.addEventListener("DOMContentLoaded", function () {
  var article = document.querySelector(".article");
  if (!article) return;
  var bar = document.createElement("div");
  bar.className = "read-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var ticking = false;
  function update() {
    ticking = false;
    var r = article.getBoundingClientRect();
    var total = r.height - window.innerHeight;
    var p = total > 0 ? -r.top / total : (r.top < 0 ? 1 : 0);
    p = Math.max(0, Math.min(1, p));
    bar.style.transform = "scaleX(" + p + ")";
  }
  function ask() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  update();
});
