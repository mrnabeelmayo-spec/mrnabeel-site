(function () {
  "use strict";

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Phone menu
  var header = document.querySelector(".site-header");
  var menu = document.querySelector(".menu-btn");
  if (header && menu) {
    menu.addEventListener("click", function () {
      var open = header.classList.toggle("open");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
      menu.textContent = open ? "Close" : "Menu";
    });
  }

  // A soft shadow under the header once the page scrolls
  if (header) {
    var onScroll = function () { header.classList.toggle("scrolled", window.pageYOffset > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sections ease in as they scroll into view. Anything already on screen
  // stays as it is, and without this script nothing is hidden.
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (reveals.length && !reduceMotion && "IntersectionObserver" in window) {
    var fold = (window.innerHeight || document.documentElement.clientHeight) * 0.95;
    reveals = reveals.filter(function (el) {
      if (el.getBoundingClientRect().top < fold) { el.classList.remove("reveal"); return false; }
      return true;
    });
    document.documentElement.classList.add("reveal-on");
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        ro.unobserve(el);
        el.classList.add("in");
        // Drop the reveal styles once shown, so hover effects keep their own timing
        setTimeout(function () { el.classList.remove("reveal", "in"); }, 1200);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  // Loop previews: load and play only while on screen. Visitors who ask for
  // reduced motion or data saving get hover-to-play instead.
  var saveData = navigator.connection && navigator.connection.saveData;
  var autoplay = !reduceMotion && !saveData;
  var videos = Array.prototype.slice.call(document.querySelectorAll("video[data-src]"));

  function play(v) {
    if (!v.getAttribute("src")) v.setAttribute("src", v.dataset.src);
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  videos.forEach(function (v) {
    v.muted = true;
    if (!autoplay) {
      var host = v.closest("figure, .frame, .visual") || v;
      host.addEventListener("mouseenter", function () { play(v); });
      host.addEventListener("mouseleave", function () { v.pause(); });
    }
  });
  if (autoplay && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) play(e.target); else e.target.pause(); });
    }, { threshold: 0.4 });
    videos.forEach(function (v) { io.observe(v); });
  }

  // YouTube showreel: the player loads only after a click.
  Array.prototype.forEach.call(document.querySelectorAll(".yt[data-id]"), function (box) {
    var button = box.querySelector("button");
    if (!button) return;
    button.addEventListener("click", function () {
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + box.dataset.id + "?autoplay=1&rel=0";
      frame.title = box.dataset.title || "YouTube video";
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      frame.allowFullscreen = true;
      box.innerHTML = "";
      box.appendChild(frame);
    });
  });

  // Contact form: a Netlify form, sent in the background so the visitor stays
  // on the page. Without JavaScript it still posts and Netlify shows its own page.
  var form = document.getElementById("contact-form");
  var status = document.getElementById("form-status");
  if (form && status && window.fetch && window.URLSearchParams && window.FormData) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      status.className = "form-status";
      status.textContent = "Sending...";
      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.reset();
        form.hidden = true;
        status.className = "form-status ok";
        status.textContent = "Thanks, your message was sent. I'll reply by email.";
      }).catch(function () {
        button.disabled = false;
        status.className = "form-status err";
        status.textContent = "Sorry, the message didn't send. Please email " + form.dataset.email + " instead.";
      });
    });
  }
})();
