// Earnings page: reads /earnings/data.json and draws the figures, the weekly
// chart (earnings bars over a licenses line, sharing one row of dates) and
// the table. To update the page, edit data.json only.
(function () {
  "use strict";

  var root = document.getElementById("earnings");
  var chartBox = document.getElementById("earn-chart");
  if (!root || !chartBox || !window.fetch) return;

  var kpiBox = document.getElementById("earn-kpis");
  var tip = document.getElementById("earn-tip");
  var table = document.getElementById("earn-table");
  var updatedEl = document.getElementById("earn-updated");
  var rangeEl = document.getElementById("earn-range");

  var SVGNS = "http://www.w3.org/2000/svg";
  var MAX_WEEKS = 26; // the chart shows the latest 26 weeks; the table keeps every week
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var EARN = "#6d28d9", LIC = "#0891b2";

  // Dates are plain days, so they are read and shown in UTC to avoid time zone shifts
  function parseDay(s) {
    var p = String(s).split("-");
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function addDays(d, n) { return new Date(d.getTime() + n * 86400000); }
  function dayMonth(d) { return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()]; }
  function fullDate(d) { return dayMonth(d) + " " + d.getUTCFullYear(); }
  function weekRange(d) {
    var end = addDays(d, 6);
    if (d.getUTCFullYear() !== end.getUTCFullYear()) return fullDate(d) + " – " + fullDate(end);
    if (d.getUTCMonth() !== end.getUTCMonth()) return dayMonth(d) + " – " + fullDate(end);
    return d.getUTCDate() + "–" + fullDate(end);
  }
  function money(v, cents) {
    var digits = cents ? 2 : 0;
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }

  // Clean axis steps: 1, 2, 2.5 or 5 times a power of ten (whole steps for counts)
  function niceTicks(max, count, whole) {
    if (!(max > 0)) max = whole ? 1 : 10;
    var raw = max / count;
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var mults = whole ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
    var step = mag * 10;
    for (var i = 0; i < mults.length; i++) { if (mults[i] * mag >= raw) { step = mults[i] * mag; break; } }
    if (whole) step = Math.max(1, Math.round(step));
    var top = Math.ceil(max / step - 1e-9) * step;
    var ticks = [];
    for (var t = 0; t <= top + 1e-9; t += step) ticks.push(Math.round(t * 100) / 100);
    return { top: top, ticks: ticks };
  }

  function svgEl(name, attrs, parent) {
    var node = document.createElementNS(SVGNS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  function htmlEl(name, cls, text, parent) {
    var node = document.createElement(name);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  var weeks = [], shown = [], lastWidth = 0, active = -1, hits = [], washes = [], bars = [], geo = null;

  function showMessage(text) {
    chartBox.textContent = "";
    htmlEl("p", "chart-msg", text, chartBox);
    root.removeAttribute("aria-busy");
  }

  fetch("/earnings/data.json", { cache: "no-cache" })
    .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
    .then(start)
    .catch(function () { showMessage("The chart couldn't load. Please refresh the page."); });

  function start(data) {
    weeks = (data && data.weeks || []).map(function (w) {
      return { start: parseDay(w.week), earnings: Math.max(0, +w.earnings || 0), licenses: Math.max(0, Math.round(+w.licenses || 0)) };
    }).filter(function (w) { return w.start; }).sort(function (a, b) { return a.start - b.start; });
    if (!weeks.length) { showMessage("No weeks to show yet."); return; }

    shown = weeks.slice(-MAX_WEEKS);
    drawFigures();
    drawTable();
    var updated = parseDay(data.updated);
    var first = shown[0].start, lastEnd = addDays(shown[shown.length - 1].start, 6);
    if (rangeEl) rangeEl.textContent = "US dollars, " + (first.getUTCFullYear() === lastEnd.getUTCFullYear() ? dayMonth(first) : fullDate(first)) + " – " + fullDate(lastEnd);
    if (updatedEl) updatedEl.textContent = (updated ? "Updated " + fullDate(updated) + ". " : "") + "Weeks run Monday to Sunday. Tap or hover a week to see its numbers.";

    draw();
    root.removeAttribute("aria-busy");
    var timer;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { if (Math.round(chartBox.clientWidth) !== lastWidth) draw(); }, 120);
    });
    // A tap anywhere else closes the readout on phones
    document.addEventListener("pointerdown", function (e) {
      if (active >= 0 && hits.indexOf(e.target) < 0) setActive(-1);
    });
  }

  function totals() {
    var e = 0, l = 0;
    weeks.forEach(function (w) { e += w.earnings; l += w.licenses; });
    return { earnings: Math.round(e * 100) / 100, licenses: l };
  }

  function drawFigures() {
    if (!kpiBox) return;
    var t = totals();
    var last = weeks[weeks.length - 1], prev = weeks.length > 1 ? weeks[weeks.length - 2] : null;
    kpiBox.textContent = "";

    var a = htmlEl("div", "kpi", null, kpiBox);
    htmlEl("span", null, "Total earned", a);
    htmlEl("strong", null, money(t.earnings, true), a);
    htmlEl("small", null, "Since " + fullDate(weeks[0].start), a);

    var b = htmlEl("div", "kpi", null, kpiBox);
    htmlEl("span", null, "Licenses sold", b);
    htmlEl("strong", null, t.licenses.toLocaleString("en-US"), b);
    htmlEl("small", null, t.licenses ? "About " + money(t.earnings / t.licenses, true) + " each" : "None yet", b);

    var c = htmlEl("div", "kpi", null, kpiBox);
    htmlEl("span", null, "Latest week", c);
    htmlEl("strong", null, money(last.earnings, true), c);
    htmlEl("small", null, weekRange(last.start), c);
    if (prev && prev.earnings > 0) {
      var change = Math.round((last.earnings - prev.earnings) / prev.earnings * 100);
      var note = htmlEl("small", null, null, c);
      var up = change >= 0;
      htmlEl("span", up ? "up" : null, (up ? "▲ " : "▼ ") + Math.abs(change) + "%", note);
      note.appendChild(document.createTextNode(" on the week before"));
    }
  }

  function drawTable() {
    if (!table) return;
    table.textContent = "";
    var head = htmlEl("thead", null, null, table), hr = htmlEl("tr", null, null, head);
    ["Week", "Earnings", "Licenses"].forEach(function (h) { var th = htmlEl("th", null, h, hr); th.scope = "col"; });
    var body = htmlEl("tbody", null, null, table);
    weeks.slice().reverse().forEach(function (w) {
      var tr = htmlEl("tr", null, null, body);
      var th = htmlEl("th", null, weekRange(w.start), tr); th.scope = "row"; th.style.fontWeight = "400";
      htmlEl("td", null, money(w.earnings, true), tr);
      htmlEl("td", null, String(w.licenses), tr);
    });
    var t = totals(), foot = htmlEl("tfoot", null, null, table), fr = htmlEl("tr", null, null, foot);
    htmlEl("td", null, "Total", fr);
    htmlEl("td", null, money(t.earnings, true), fr);
    htmlEl("td", null, String(t.licenses), fr);
  }

  function draw() {
    var W = Math.max(280, Math.round(chartBox.clientWidth));
    lastWidth = W;
    var narrow = W < 520;
    var n = shown.length;
    var padL = 42, padR = 6;
    var aTop = 26, aH = narrow ? 170 : 220, aBot = aTop + aH;
    var dateY = aBot + 20;
    var bTitleY = dateY + 34, bTop = bTitleY + 20, bH = narrow ? 60 : 76, bBot = bTop + bH;
    var H = bBot + 6;
    var band = (W - padL - padR) / n;
    var barW = Math.min(24, Math.max(4, band * 0.56));
    function cx(i) { return padL + band * (i + 0.5); }

    var maxE = 0, maxL = 0, best = 0;
    shown.forEach(function (w, i) {
      if (w.earnings > maxE) { maxE = w.earnings; best = i; }
      maxL = Math.max(maxL, w.licenses);
    });
    var eT = niceTicks(maxE, 4, false), lT = niceTicks(maxL, 2, true);
    function ya(v) { return aBot - v / eT.top * aH; }
    function yb(v) { return bBot - v / lT.top * bH; }
    geo = { cx: cx, ya: ya, aTop: aTop, band: band };

    active = -1; hits = []; washes = []; bars = [];
    chartBox.textContent = "";
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": "Weekly earnings in US dollars, with licenses sold per week below" }, chartBox);

    // Column washes sit behind everything and light up on hover
    var gW = svgEl("g", { "aria-hidden": "true" }, svg);
    shown.forEach(function (w, i) {
      washes.push(svgEl("rect", { "class": "wash", x: padL + band * i + 1, y: aTop - 12, width: Math.max(1, band - 2), height: bBot - aTop + 12, rx: 8 }, gW));
    });

    // Axes: hairline grid, labels in the muted text colour
    var gA = svgEl("g", { "aria-hidden": "true" }, svg);
    eT.ticks.forEach(function (t) {
      var y = Math.round(ya(t)) + 0.5;
      svgEl("line", { "class": t === 0 ? "base" : "grid", x1: padL, x2: W - padR, y1: y, y2: y }, gA);
      svgEl("text", { "class": "tick", x: padL - 8, y: y + 4, "text-anchor": "end" }, gA).textContent = money(t);
    });
    svgEl("text", { "class": "ptitle", x: 0, y: bTitleY }, gA).textContent = "Licenses per week";
    lT.ticks.forEach(function (t) {
      var y = Math.round(yb(t)) + 0.5;
      svgEl("line", { "class": t === 0 ? "base" : "grid", x1: padL, x2: W - padR, y1: y, y2: y }, gA);
      svgEl("text", { "class": "tick", x: padL - 8, y: y + 4, "text-anchor": "end" }, gA).textContent = String(t);
    });
    var every = Math.max(1, Math.ceil(54 / band));
    shown.forEach(function (w, i) {
      if ((n - 1 - i) % every !== 0) return;
      svgEl("text", { "class": "tick", x: cx(i), y: dateY, "text-anchor": "middle" }, gA).textContent = dayMonth(w.start);
    });

    // Earnings bars: rounded data end, square at the baseline
    var gB = svgEl("g", { "aria-hidden": "true" }, svg);
    shown.forEach(function (w, i) {
      if (!(w.earnings > 0)) { bars.push(null); return; }
      var h = Math.max(1.5, aBot - ya(w.earnings)), r = Math.min(4, h, barW / 2);
      var x0 = cx(i) - barW / 2, x1 = cx(i) + barW / 2, y = aBot - h;
      bars.push(svgEl("path", {
        "class": "bar",
        d: "M" + x0 + " " + aBot + "V" + (y + r) + "Q" + x0 + " " + y + " " + (x0 + r) + " " + y +
           "H" + (x1 - r) + "Q" + x1 + " " + y + " " + x1 + " " + (y + r) + "V" + aBot + "Z"
      }, gB));
    });

    // Licenses line with ringed dots
    var gL = svgEl("g", { "aria-hidden": "true" }, svg);
    svgEl("polyline", { "class": "line", points: shown.map(function (w, i) { return cx(i) + "," + yb(w.licenses); }).join(" ") }, gL);
    shown.forEach(function (w, i) { svgEl("circle", { "class": "dot", cx: cx(i), cy: yb(w.licenses), r: n > 16 ? 3 : 4 }, gL); });

    // Direct labels: the latest week, and the best week when it is a different one
    function label(x, y, text) {
      var anchor = x + 24 > W ? "end" : "middle";
      svgEl("text", { "class": "lab", x: anchor === "end" ? W - padR : x, y: y, "text-anchor": anchor }, gL).textContent = text;
    }
    var last = n - 1;
    if (shown[last].earnings > 0) label(cx(last), ya(shown[last].earnings) - 8, money(shown[last].earnings));
    if (best !== last && maxE > 0) label(cx(best), ya(maxE) - 8, money(maxE));
    label(cx(last), yb(shown[last].licenses) - 10, String(shown[last].licenses));

    // One focusable hit area per week, covering both panels
    var gH = svgEl("g", null, svg);
    shown.forEach(function (w, i) {
      var hit = svgEl("rect", {
        "class": "hit", x: padL + band * i, y: aTop - 12, width: band, height: bBot - aTop + 12, rx: 8,
        tabindex: 0, role: "img",
        "aria-label": weekRange(w.start) + ": " + money(w.earnings, true) + " earned, " + plural(w.licenses, "license")
      }, gH);
      hit.addEventListener("pointerenter", function () { setActive(i); });
      hit.addEventListener("pointerdown", function () { setActive(i); });
      hit.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") setActive(-1); });
      hit.addEventListener("focus", function () { setActive(i); });
      hit.addEventListener("blur", function () { if (active === i) setActive(-1); });
      hits.push(hit);
    });
  }

  function setActive(i) {
    if (active === i) return;
    if (active >= 0) {
      washes[active].classList.remove("on");
      if (bars[active]) bars[active].classList.remove("on");
    }
    active = i;
    if (i < 0) { tip.hidden = true; return; }
    washes[i].classList.add("on");
    if (bars[i]) bars[i].classList.add("on");

    var w = shown[i];
    tip.textContent = "";
    htmlEl("div", "when", weekRange(w.start), tip);
    [[EARN, money(w.earnings, true), "earned"], [LIC, String(w.licenses), w.licenses === 1 ? "license" : "licenses"]].forEach(function (r) {
      var row = htmlEl("div", "row", null, tip);
      htmlEl("i", null, null, row).style.background = r[0];
      htmlEl("b", null, r[1], row);
      htmlEl("span", null, r[2], row);
    });
    tip.hidden = false;

    // Beside the column, on the side with more room, so the bar stays visible
    var card = tip.offsetParent || chartBox.parentNode;
    var x = chartBox.offsetLeft + geo.cx(i), cardW = card.clientWidth, tw = tip.offsetWidth;
    var left = x > cardW / 2 ? x - geo.band / 2 - tw - 6 : x + geo.band / 2 + 6;
    left = Math.max(6, Math.min(cardW - tw - 6, left));
    tip.style.left = left + "px";
    tip.style.top = (chartBox.offsetTop + geo.aTop) + "px";
  }
})();
