// FH6 Pascal Fix — site interactions
(function () {
  "use strict";

  // ---- before/after compare slider ----
  var compare = document.getElementById("compare");
  var range = document.getElementById("compareRange");
  function setPos(v) {
    if (!compare) return;
    var p = Math.max(0, Math.min(100, Number(v)));
    compare.style.setProperty("--pos", p + "%");
    var handle = compare.querySelector(".handle");
    if (handle) handle.style.left = p + "%";
    var after = compare.querySelector(".scene.after");
    if (after) after.style.clipPath = "inset(0 0 0 " + p + "%)";
  }
  if (range) {
    range.addEventListener("input", function () { setPos(range.value); });
    setPos(range.value);
    // click on the compare area jumps there
    if (compare) {
      compare.addEventListener("pointerdown", function (e) {
        if (e.target === range) return;
        var r = compare.getBoundingClientRect();
        var v = ((e.clientX - r.left) / r.width) * 100;
        range.value = v;
        setPos(v);
      });
    }
  }

  // ---- reveal on scroll ----
  var reveals = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // ---- count up numbers ----
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
  function animate(el) {
    var target = Number(el.getAttribute("data-count")) || 0;
    var start = null, dur = 1200;
    function tick(ts) {
      if (!start) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animate(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = Number(el.getAttribute("data-count")).toLocaleString("en-US"); });
  }

  // ---- copy buttons ----
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  Array.prototype.forEach.call(document.querySelectorAll(".copy"), function (btn) {
    var original = btn.textContent;
    btn.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var text = btn.getAttribute("data-copy") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else { fallbackCopy(text); done(); }
      function done() {
        btn.textContent = "已复制 ✓";
        setTimeout(function () { btn.textContent = original; }, 1500);
      }
    });
  });

  // ---- nav active state on scroll ----
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".links a"));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  if ("IntersectionObserver" in window) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          navLinks.forEach(function (a, i) {
            a.style.color = sections[i] === en.target ? "#0067c0" : "";
            a.style.background = sections[i] === en.target ? "rgba(0,103,192,.10)" : "";
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { if (s) sio.observe(s); });
  }
})();
