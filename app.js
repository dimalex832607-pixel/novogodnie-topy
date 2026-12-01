(function () {
  "use strict";
  var TOPS = window.TOPS || [];
  var $ = function (s) { return document.querySelector(s); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = { sec: TOPS[0] && TOPS[0].id, sort: "score", q: "" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function f1(x) { return (Math.round(x * 10) / 10).toString().replace(".", ","); }
  function votes(v) {
    if (!v) return "";
    if (v >= 1e6) return f1(v / 1e6) + " млн";
    if (v >= 1e3) return Math.round(v / 1e3) + " тыс.";
    return String(v);
  }

  /* ---------- общий градиент для колец ---------- */
  document.body.insertAdjacentHTML("afterbegin",
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#ffe9a6"/><stop offset=".55" stop-color="#f6c453"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient></defs></svg>');

  /* ---------- вкладки ---------- */
  var tabs = $("#tabs");
  TOPS.forEach(function (s) {
    var b = document.createElement("button");
    b.className = "tab"; b.setAttribute("role", "tab"); b.dataset.sec = s.id;
    b.innerHTML = esc(s.name) + " <em>" + s.items.length + "</em>";
    b.onclick = function () { select(s.id, true); };
    tabs.appendChild(b);
  });
  var how = document.createElement("a");
  how.className = "tab how-link"; how.href = "#how"; how.textContent = "Как считали";
  tabs.appendChild(how);

  function select(id, scroll) {
    if (!TOPS.some(function (s) { return s.id === id; })) id = TOPS[0].id;
    state.sec = id; state.q = ""; $("#q").value = "";
    [].forEach.call(tabs.querySelectorAll(".tab[data-sec]"), function (b) {
      var on = b.dataset.sec === id;
      b.setAttribute("aria-selected", on ? "true" : "false");
      if (on) tabs.scrollTo({ left: b.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
    });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    render();
    if (scroll) {
      var y = $("#tops").getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > y + 5 || scroll === "force") window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    }
  }

  /* ---------- сортировка и поиск ---------- */
  [].forEach.call(document.querySelectorAll(".sort button"), function (b) {
    b.onclick = function () {
      state.sort = b.dataset.sort;
      [].forEach.call(document.querySelectorAll(".sort button"), function (x) { x.classList.toggle("on", x === b); });
      render();
    };
  });
  var qTimer;
  $("#q").addEventListener("input", function (e) {
    clearTimeout(qTimer);
    qTimer = setTimeout(function () { state.q = e.target.value.trim().toLowerCase(); render(); }, 120);
  });

  /* ---------- карточка ---------- */
  function bar(name, v, max, c, tip) {
    return '<div class="bar" title="' + esc(tip) + '"><span>' + name + " <i>" + f1(v) + "</i></span>" +
      '<div style="--w:' + Math.max(2, Math.round(v / max * 100)) + "%;--c:" + c + '"></div></div>';
  }
  function card(it, cls) {
    var sec = state.sec;
    var url = it.kp ? "https://www.kinopoisk.ru/" + (it.ser ? "series/" : "film/") + it.kp + "/" : "";
    var t = url ? '<a href="' + url + '" target="_blank" rel="noopener" title="Открыть на Кинопоиске">' + esc(it.t) + "</a>" : esc(it.t);
    var meta = [it.y, it.d].filter(Boolean).map(esc).join(" · ");
    var rates = [];
    if (it.kr) rates.push("Кинопоиск <b>" + it.kr.toFixed(1).replace(".", ",") + "</b>" + (it.kv ? " (" + votes(it.kv) + ")" : ""));
    if (it.ir) rates.push("IMDb <b>" + it.ir.toFixed(1).replace(".", ",") + "</b>" + (it.iv ? " (" + votes(it.iv) + ")" : ""));
    if (!rates.length) rates.push('<span class="flag">оценок зрителей нет</span>');
    if (it.ser) rates.push('<span class="flag">оценка всего сериала</span>');
    if (it.src === "IMDb" && it.kr) rates.push('<span class="flag">баллы по IMDb</span>');
    return '<article class="card ' + (cls || "") + '">' +
      '<div class="poster">' + (it.p ? '<img src="' + esc(it.p) + '" alt="Постер: ' + esc(it.t) + '" loading="lazy" decoding="async">' : "") +
      '<span class="rank">' + it.r + "</span></div>" +
      '<div class="body"><div class="top"><div class="ttl"><h3>' + t + "</h3>" +
      (it.o ? '<div class="meta">' + esc(it.o) + "</div>" : "") +
      '<div class="meta">' + meta + "</div></div>" +
      '<div class="ring" title="Итог: ' + it.s + ' из 100"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="28"/><circle class="fg" cx="32" cy="32" r="28" data-s="' + it.s + '"/></svg><b data-n="' + it.s + '">0</b></div></div>' +
      '<p class="why">' + esc(it.w) + "</p>" +
      '<div class="bars">' +
      bar("Зрители", it.z, 30, "var(--cz)", "Оценка зрителей: " + f1(it.z) + " из 30") +
      bar("Известность", it.i, 15, "var(--ci)", "Число оценок: " + f1(it.i) + " из 15") +
      bar("Новый год", it.n, 35, "var(--cn)", "Новогодность: " + it.n + " из 35") +
      bar("Традиция", it.tr, 20, "var(--ct)", "Традиция: " + it.tr + " из 20") +
      "</div>" + '<div class="rates">' + rates.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div></div></article>";
  }

  /* ---------- вывод списка ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }) : null;

  /* запасной путь: при быстрой прокрутке (ползунок, End, ссылка «Как считали») карточка может пролететь
     мимо экрана незамеченной — показываем все карточки, чей верх уже выше нижнего края окна */
  var pend = [], sweepRaf = 0;
  function sweep() {
    sweepRaf = 0;
    var lim = window.innerHeight * 0.95;
    pend = pend.filter(function (c) {
      if (c.classList.contains("in")) return false;
      if (c.getBoundingClientRect().top < lim) { show(c); if (io) io.unobserve(c); return false; }
      return true;
    });
  }
  window.addEventListener("scroll", function () { if (!sweepRaf && pend.length) sweepRaf = requestAnimationFrame(sweep); }, { passive: true });

  function show(el) {
    if (el.classList.contains("in")) return;
    el.classList.add("in");
    var fg = el.querySelector(".fg"), b = el.querySelector(".ring b");
    var s = +fg.dataset.s;
    fg.style.strokeDashoffset = String(176 - 176 * s / 100);
    if (reduce) { b.textContent = s; return; }
    var t0 = null;
    (function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / 1300), e = 1 - Math.pow(1 - k, 3);
      b.textContent = Math.round(s * e);
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  function render() {
    var sec = TOPS.filter(function (s) { return s.id === state.sec; })[0];
    $("#list-title").textContent = sec.name + " · " + sec.tag;
    $("#list-desc").textContent = sec.desc;
    var items = sec.items.slice();
    if (state.q) items = items.filter(function (it) { return (it.t + " " + (it.o || "") + " " + it.d + " " + it.y).toLowerCase().indexOf(state.q) >= 0; });
    if (state.sort === "year") items.sort(function (a, b) { return (a.y || 0) - (b.y || 0) || a.r - b.r; });
    if (state.sort === "z") items.sort(function (a, b) { return b.z - a.z || a.r - b.r; });
    var pod = state.sort === "score" && !state.q ? items.slice(0, 3) : [];
    var rest = items.slice(pod.length);
    $("#podium").innerHTML = pod.map(function (it, i) { return card(it, "p" + (i + 1)); }).join("");
    $("#podium").style.display = pod.length ? "" : "none";
    $("#grid").innerHTML = rest.map(function (it) { return card(it); }).join("");
    $("#empty").hidden = items.length > 0;
    var cards = document.querySelectorAll("#podium .card, #grid .card");
    pend = [];
    [].forEach.call(cards, function (c, i) {
      c.style.transitionDelay = (i < 3 ? i * 0.12 : (i % 2) * 0.08) + "s";
      if (io && !reduce) { io.observe(c); pend.push(c); } else show(c);
    });
  }

  function isSec(id) { return TOPS.some(function (s) { return s.id === id; }); }
  window.addEventListener("hashchange", function () {
    var id = location.hash.slice(1);
    if (isSec(id) && id !== state.sec) select(id, "force");
  });
  var startId = (location.hash || "").slice(1);
  select(isSec(startId) ? startId : TOPS[0].id, false);
  if (startId === "how") { var hw = document.getElementById("how"); if (hw) setTimeout(function () { hw.scrollIntoView(); }, 50); }

  /* ---------- отсчёт до Нового года ---------- */
  var target = new Date(2027, 0, 1, 0, 0, 0).getTime();
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function tick() {
    var d = Math.max(0, target - Date.now()), s = Math.floor(d / 1000);
    if (d <= 0) { $("#countdown .cd-label").textContent = "С Новым 2027 годом!"; }
    $("#cd-d").textContent = Math.floor(s / 86400);
    $("#cd-h").textContent = pad(Math.floor(s % 86400 / 3600));
    $("#cd-m").textContent = pad(Math.floor(s % 3600 / 60));
    $("#cd-s").textContent = pad(s % 60);
  }
  tick(); setInterval(tick, 1000);

  /* ---------- гирлянда ---------- */
  var COLORS = ["#ff4d6d", "#ffd23f", "#3ddc97", "#4cc9f0", "#c77dff", "#ff9f1c"];
  function garland() {
    var g = $("#garland"), w = g.clientWidth || window.innerWidth;
    var n = Math.max(3, Math.round(w / 190)), seg = w / n, d = "M0 6", html = "";
    for (var i = 0; i < n; i++) d += " Q" + (seg * i + seg / 2) + " 58 " + (seg * (i + 1)) + " 6";
    html += '<svg viewBox="0 0 ' + w + ' 70" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="#2a3757" stroke-width="2.5"/></svg>';
    var k = 0;
    for (i = 0; i < n; i++) {
      for (var j = 1; j <= 5; j++) {
        var t = j / 6, x = seg * i + seg * t, y = 6 + 2 * (1 - t) * t * 52 + 0.5;
        var c = COLORS[k % COLORS.length];
        html += '<span class="bulb" style="left:' + (x - 7) + "px;top:" + (y + 4) + "px;background:" + c + ";box-shadow:0 0 12px 3px " + c +
          ";animation-delay:" + ((k * 0.37) % 1.6).toFixed(2) + "s," + ((k * 0.23) % 4).toFixed(2) + 's"></span>';
        k++;
      }
    }
    g.innerHTML = html;
  }
  garland();
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { garland(); sizeSnow(); }, 150); });

  /* ---------- снег ---------- */
  var cv = $("#snow"), ctx = cv.getContext && cv.getContext("2d"), flakes = [], W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
  function sizeSnow() {
    if (!ctx) return;
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var want = reduce ? 0 : Math.min(180, Math.round(W * H / 9000));
    while (flakes.length < want) flakes.push(flake(true));
    flakes.length = want;
  }
  function flake(any) {
    var r = Math.random() * 2.6 + 0.8;
    return { x: Math.random() * W, y: any ? Math.random() * H : -10, r: r, v: 0.35 + r * 0.33, a: Math.random() * 6.28, s: 0.004 + Math.random() * 0.012, o: 0.45 + Math.random() * 0.5 };
  }
  function frame() {
    if (!document.hidden && ctx) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.a += f.s; f.y += f.v; f.x += Math.sin(f.a) * 0.5;
        if (f.y > H + 10) { flakes[i] = flake(false); continue; }
        if (f.x > W + 10) f.x = -10; else if (f.x < -10) f.x = W + 10;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fillStyle = "rgba(255,255,255," + f.o + ")"; ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }
  sizeSnow(); if (!reduce) requestAnimationFrame(frame);
})();
