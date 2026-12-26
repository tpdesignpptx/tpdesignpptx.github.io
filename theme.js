/* TP DESIGN PPTX — Giao diện theo mùa (Noel / Tết), điều khiển bằng ô A1 của Google Sheet.
   Cách gắn: thêm dòng  <script src="theme.js?v=1" defer></script>  ngay SAU dòng chatbot.js trong index.html.
   Xem thử không cần Sheet:  https://tpdesignpptx.github.io/?theme=noel   hoặc   ?theme=tet            */
(function () {
"use strict";

var API_THEME = "https://script.google.com/macros/s/AKfycbyDiobmtUiBeTWEpXMs3cIYUPIlmhMRWzyv-Lleyd39KlPZYkIOolmB-0eVfqSSrm__0g/exec";   /* URL /exec của Apps Script đọc ô A1 (và B1 nếu muốn dòng chữ riêng) */
var CACHE_KEY = "tp_theme_v2";
var POLL_MS   = 60000;                     /* web tự kiểm tra Sheet mỗi 60 giây */

function s(v) { return v == null ? "" : String(v); }
function isUrl(u) { return /^https?:\/\//i.test(s(u).trim()); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function rnd(a, b) { return a + Math.random() * (b - a); }
/* Máy yếu / điện thoại: tự giảm số hiệu ứng cho mượt */
var LITE = (navigator.hardwareConcurrency || 8) <= 4 || window.innerWidth < 640;

/* ======================= Cấu hình các theme ======================= */
var THEMES = {
  noel: {
    color: "#08150f",
    tag: "🎄 Giáng sinh an lành",
    ticker: "🎄 Merry Christmas! TP DESIGN chúc các bạn một mùa Giáng sinh ấm áp, học tập và làm việc thật hiệu quả! 🎅",
    p: { bg: "#08150f", bg1: "#0a1a12", bg2: "#10261a", hdr: "8,21,15", a: "#e63946", aRGB: "230,57,70", b: "#2ecc71", bRGB: "46,204,113", c: "#ffd166", g2: "#ff7b54",
         text: "linear-gradient(110deg,#ff6b6b,#ffd166,#2ecc71,#ff6b6b)" }
  },
  tet: {
    color: "#1a0507",
    tag: "🧧 Chúc mừng năm mới",
    ticker: "🧧 Chúc mừng năm mới! TP DESIGN chúc các bạn năm mới vạn sự như ý, học tập tấn tới, công việc thuận lợi! 🌸",
    p: { bg: "#1a0507", bg1: "#220608", bg2: "#2e0a0d", hdr: "26,5,7", a: "#ff3b30", aRGB: "255,59,48", b: "#ffc933", bRGB: "255,201,51", c: "#ff8fab", g2: "#ffc933",
         text: "linear-gradient(110deg,#ffc933,#ff6b4a,#ff8fab,#ffc933)" }
  }
};
var ALIAS = { "giang sinh": "noel", "christmas": "noel", "xmas": "noel", "noel": "noel", "tet": "tet", "tet nguyen dan": "tet", "mac dinh": "default", "default": "default", "": "default" };
function themeKey(v) {
  var k = s(v).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ");
  k = ALIAS[k] || k;
  return THEMES.hasOwnProperty(k) ? k : "default";
}

/* ======================= SVG nhỏ ======================= */
var HAT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 56"><path d="M10 44C10 22 26 8 46 10C40 18 42 30 52 44Z" fill="#e63946"/><path d="M10 44C10 34 14 26 20 19C18 28 20 38 26 44Z" fill="#b3202d" opacity=".55"/><rect x="4" y="39" width="56" height="13" rx="6.5" fill="#fff"/><circle cx="48" cy="10" r="7.5" fill="#fff"/></svg>';

function flowerG(cx, cy, R, fill, ctr, rot) {
  var g = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
  for (var i = 0; i < 5; i++) {
    var a = (i * 72 - 90) * Math.PI / 180;
    g += '<circle cx="' + (Math.cos(a) * R * .6).toFixed(1) + '" cy="' + (Math.sin(a) * R * .6).toFixed(1) + '" r="' + (R * .5).toFixed(1) + '" fill="' + fill + '"/>';
  }
  return g + '<circle r="' + (R * .2).toFixed(1) + '" fill="' + ctr + '"/></g>';
}
var MAI_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 44 44">' + flowerG(0, 0, 18, "#ffd23f", "#ff9f1c", 10) + '</svg>';

function treeSVG() {
  var cols = ["#ffd166", "#ff6b6b", "#4cc9f0", "#ffffff", "#f72585"];
  var pts = [[50, 40], [38, 58], [62, 60], [28, 80], [50, 78], [72, 82], [20, 104], [42, 100], [60, 102], [82, 106]];
  var b = pts.map(function (p, i) {
    return '<circle class="dc-tb" cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + cols[i % cols.length] + '" style="animation-delay:-' + ((i % 5) * .3).toFixed(1) + 's"/>';
  }).join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 132">' +
    '<polygon points="50,18 86,62 14,62" fill="#1f8a4c"/><polygon points="50,38 92,92 8,92" fill="#23a05a"/><polygon points="50,58 96,116 4,116" fill="#2ecc71"/>' +
    '<rect x="43" y="116" width="14" height="13" rx="2" fill="#7b4a2a"/>' + b +
    '<path d="M50 2L53 10L62 10L55 15L58 24L50 19L42 24L45 15L38 10L47 10Z" fill="#ffd166" class="dc-tb"/></svg>';
}

function lanternSVG() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 112">' +
    '<line x1="30" y1="0" x2="30" y2="14" stroke="#d4a017" stroke-width="2"/><rect x="19" y="12" width="22" height="8" rx="2" fill="#d4a017"/>' +
    '<ellipse cx="30" cy="48" rx="27" ry="30" fill="#e63329"/>' +
    '<ellipse cx="30" cy="48" rx="16" ry="30" fill="none" stroke="#ffcf4d" stroke-opacity=".55" stroke-width="1.5"/>' +
    '<ellipse cx="30" cy="48" rx="6" ry="30" fill="none" stroke="#ffcf4d" stroke-opacity=".55" stroke-width="1.5"/>' +
    '<ellipse cx="22" cy="36" rx="6" ry="11" fill="#fff" opacity=".18"/>' +
    '<text x="30" y="56" text-anchor="middle" font-size="22" font-weight="800" fill="#ffe08a" font-family="serif">福</text>' +
    '<rect x="19" y="76" width="22" height="8" rx="2" fill="#d4a017"/>' +
    '<path d="M24 84V104M30 84V108M36 84V104" stroke="#ffcf4d" stroke-width="2" stroke-linecap="round"/></svg>';
}

function branchSVG() {
  var fl = [[56, 178, 14, "#ffd23f"], [96, 154, 17, "#ffd23f"], [138, 120, 16, "#ffd23f"], [176, 90, 18, "#ffd23f"], [212, 52, 15, "#ffd23f"],
            [84, 130, 12, "#ff9ebb"], [122, 94, 13, "#ff9ebb"], [158, 66, 12, "#ffd23f"], [196, 22, 11, "#ff9ebb"], [30, 196, 11, "#ffd23f"], [112, 138, 10, "#ffd23f"]];
  var f = fl.map(function (o, i) { return flowerG(o[0], o[1], o[2], o[3], o[3] === "#ffd23f" ? "#ff9f1c" : "#e63a6a", i * 23); }).join("");
  var buds = [[70, 160], [150, 104], [188, 70], [104, 116], [224, 36]].map(function (o) { return '<circle cx="' + o[0] + '" cy="' + o[1] + '" r="4" fill="#ff9f1c"/>'; }).join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220">' +
    '<g fill="none" stroke="#5b3a24" stroke-linecap="round"><path d="M0 214C45 186 80 160 118 128S190 66 236 30" stroke-width="5"/>' +
    '<path d="M62 172C70 156 80 146 96 140" stroke-width="3"/><path d="M118 128C128 110 144 98 164 92" stroke-width="3"/><path d="M176 88C182 72 190 58 206 48" stroke-width="3"/><path d="M150 100C152 84 160 72 168 64" stroke-width="2.5"/></g>' +
    buds + f + '</svg>';
}

/* ======================= CSS ======================= */
var cssDone = false;
function themeCSS(n, p) {
  var t = "html[data-theme=" + n + "]", A = p.aRGB, B = p.bRGB;
  var out = [
    t + "," + t + " body{background:" + p.bg + "}",
    t + "{--bg:" + p.bg + ";--bg1:" + p.bg1 + ";--bg2:" + p.bg2 + ";--accent:" + p.a + ";--accent2:" + p.b + ";--accent3:" + p.c + ";--glow:0 0 60px rgba(" + A + ",.25)}",
    t + " .bg-orb1{background:radial-gradient(closest-side," + p.a + ",transparent)}",
    t + " .bg-orb2{background:radial-gradient(closest-side," + p.b + ",transparent)}",
    t + " .bg-orb3{background:radial-gradient(closest-side," + p.c + ",transparent)}",
    t + " .site-header{background:rgba(" + p.hdr + ",.9);border-bottom-color:rgba(" + A + ",.3)}",
    t + " .btn-primary," + t + " .welcome-confirm{background:linear-gradient(135deg," + p.a + "," + p.g2 + ")!important;box-shadow:0 1px 0 rgba(255,255,255,.4) inset,0 4px 20px rgba(" + A + ",.45)}",
    t + " .type-btn.active{background:linear-gradient(135deg,rgba(" + A + ",.85),rgba(" + B + ",.65))}",
    t + " .nav a.active{background:rgba(" + A + ",.2);border-color:rgba(" + A + ",.45)}",
    t + " .hero-tag{background:rgba(" + A + ",.14);border-color:rgba(" + A + ",.4);color:" + p.c + "}",
    t + " .hero-tag-dot{background:" + p.c + "}",
    t + " .hero-h1 .grad," + t + " .notice-title span," + t + " .welcome-title span{background-image:" + p.text + ";background-size:250% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:dcShine 6s ease-in-out infinite alternate}",
    t + " .ticker{background:linear-gradient(90deg,rgba(" + A + ",.22),rgba(" + B + ",.12),rgba(" + A + ",.22))}",
    t + " .card:hover{border-color:rgba(" + A + ",.55);box-shadow:0 24px 60px rgba(0,0,0,.45),0 0 0 1px rgba(" + A + ",.25),0 0 50px rgba(" + A + ",.22)}",
    t + " .card:hover .card-title{color:" + p.c + "}",
    t + " .card-glow-line{background:linear-gradient(90deg,transparent," + p.a + "," + p.b + ",transparent)}",
    t + " .card-view-btn{background:rgba(" + A + ",.92)}",
    t + " .search-wrap:focus-within{border-color:rgba(" + A + ",.55);box-shadow:0 0 0 3px rgba(" + A + ",.14)}",
    /* chatbot (chatbot.js) */
    t + " .tpc-fab{background:linear-gradient(160deg,rgba(" + A + ",.6),rgba(" + B + ",.4));box-shadow:0 12px 34px rgba(" + A + ",.45)}",
    t + " .tpc-panel{border-color:rgba(" + A + ",.35)}",
    t + " .tpc-head{background:linear-gradient(90deg,rgba(" + A + ",.18),rgba(" + B + ",.08))}",
    t + " .tpc-m.user," + t + " .tpc-b," + t + " .tpc-send{background:linear-gradient(135deg," + p.a + "," + p.g2 + ");box-shadow:0 4px 14px rgba(" + A + ",.35)}",
    t + " .tpc-b.g{background:rgba(255,255,255,.08);box-shadow:none}",
    t + " .tpc-chip:hover{background:rgba(" + A + ",.2);border-color:rgba(" + A + ",.5)}",
    t + " .tpc-in input:focus{border-color:rgba(" + A + ",.7)}",
    t + " .tpc-queue{background:rgba(" + A + ",.14);border-color:rgba(" + A + ",.4)}",
    t + " .tpc-spin{border-top-color:" + p.b + ";border-right-color:" + p.a + "}",
    t + " .tpc-d3 i{background:" + p.b + "}",
    t + " .tpc-card:hover{border-color:rgba(" + A + ",.6)}"
  ];
  if (n === "noel") {
    out.push(
      /* tuyết phủ trên đầu mỗi thẻ */
      t + " .card-img::before{content:\"\";position:absolute;left:0;right:0;top:0;height:14px;z-index:4;pointer-events:none;opacity:.93;background:radial-gradient(circle 7px at 7px 0,#fff 96%,transparent) 0 0/22px 14px repeat-x,linear-gradient(#fff,#fff) 0 0/100% 4px no-repeat}",
      /* mũ ông già Noel trên nút chatbot */
      t + " .tpc-fab::before{content:\"\";position:absolute;left:-11px;top:-17px;width:40px;height:34px;z-index:3;pointer-events:none;transform:rotate(-20deg);background:url(\"data:image/svg+xml," + encodeURIComponent(HAT_SVG) + "\") center/contain no-repeat;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}"
    );
  } else {
    out.push(
      t + " .card{border-color:rgba(255,201,51,.16)}",
      t + " .tpc-fab::before{content:\"\";position:absolute;left:-10px;top:-10px;width:32px;height:32px;z-index:3;pointer-events:none;background:url(\"data:image/svg+xml," + encodeURIComponent(MAI_SVG) + "\") center/contain no-repeat;animation:dcSpinSlow 12s linear infinite;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4))}"
    );
  }
  return out.join("\n");
}

function injectCSS() {
  if (cssDone) return; cssDone = true;
  var st = document.createElement("style"); st.id = "dcCSS";
  st.textContent = [
    ".dc-canvas{position:fixed;left:0;top:0;width:100%;height:100%;z-index:3;pointer-events:none}",
    "body{transition:background-color .8s ease}",
    /* dây đèn nhấp nháy */
    ".dc-lights{position:fixed;top:0;left:0;right:0;height:32px;z-index:101;pointer-events:none;display:flex;justify-content:space-around;align-items:flex-start}",
    ".dc-lights::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:rgba(0,0,0,.55)}",
    ".dc-lights i{position:relative;display:block;width:8px;height:12px;margin-top:2px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:currentColor;box-shadow:0 0 9px 2px currentColor;animation:dcTwinkle 1.8s ease-in-out infinite}",
    ".dc-lights i:nth-child(even){margin-top:7px}",
    ".dc-lights i::before{content:\"\";position:absolute;left:50%;top:-4px;width:4px;height:4px;margin-left:-2px;background:#222;border-radius:1px}",
    /* mũ Noel ở logo */
    ".dc-hat{position:absolute;left:-9px;top:-14px;width:34px;height:30px;transform:rotate(-18deg);pointer-events:none;z-index:3;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}.dc-hat svg{display:block;width:100%;height:100%}",
    /* cây thông + nền tuyết */
    ".dc-tree{position:fixed;left:12px;bottom:12px;width:82px;z-index:4;pointer-events:none}.dc-tree svg{display:block;width:100%;height:auto}.dc-tb{animation:dcTwinkle 1.5s ease-in-out infinite}",
    ".dc-ground{position:fixed;left:0;right:0;bottom:0;height:24px;z-index:2;pointer-events:none;opacity:.92;background:radial-gradient(circle 16px at 18px 100%,#eef6ff 97%,transparent) 0 0/36px 100% repeat-x,linear-gradient(#eef6ff,#eef6ff) 0 100%/100% 8px no-repeat}",
    /* quả châu đung đưa ở hero */
    "@media(max-width:640px){.dc-tree{display:none}.dc-ground{height:10px;opacity:.85}}",
    ".dc-baubles{position:absolute;right:6%;top:-8px;display:flex;gap:22px;align-items:flex-start;pointer-events:none;z-index:2}",
    ".dc-bauble{display:flex;flex-direction:column;align-items:center;transform-origin:50% 0;animation:dcSwing 3.6s ease-in-out infinite}.dc-bauble:nth-child(2n){animation-duration:4.2s}",
    ".dc-bauble u{display:block;width:1px;height:var(--h);background:rgba(255,255,255,.55);text-decoration:none}",
    ".dc-bauble b{display:block;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.9),rgba(255,255,255,0) 30%),var(--c);box-shadow:inset -3px -4px 7px rgba(0,0,0,.3),0 4px 12px rgba(0,0,0,.35)}",
    "@media(max-width:720px){.dc-baubles{display:none}}",
    /* đèn lồng + cành mai (Tết) */
    ".dc-lantern{position:fixed;z-index:102;pointer-events:none;display:none;transform-origin:50% 0;animation:dcSwing 4.4s ease-in-out infinite;will-change:transform}.dc-lantern svg{display:block;width:100%;height:auto}",
    ".dc-lantern.l1{left:12px;top:0;width:56px}.dc-lantern.l2{left:76px;top:-20px;width:44px;animation-delay:-1.2s}.dc-lantern.r1{right:12px;top:0;width:56px;animation-delay:-.6s}.dc-lantern.r2{right:76px;top:-20px;width:44px;animation-delay:-2s}",
    "@media(min-width:1340px){.dc-lantern{display:block}}",
    ".dc-branch{position:fixed;left:0;bottom:0;width:230px;z-index:4;pointer-events:none;transform-origin:0 100%;animation:dcSway 6s ease-in-out infinite;will-change:transform}.dc-branch svg{display:block;width:100%;height:auto}",
    "@media(max-width:640px){.dc-branch{width:130px}}",
    /* bầu trời sao: sao nhấp nháy + sao 4 cánh + sao băng */
    ".dc-stars{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}",
    ".dc-star{position:absolute;border-radius:50%;background:#fff;animation:dcTwinkle var(--d,3s) ease-in-out infinite}",
    ".dc-sparkle{position:absolute;width:var(--s);height:var(--s);background:currentColor;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);animation:dcTwinkle var(--d,3s) ease-in-out infinite}",
    ".dc-shoot{position:absolute;width:130px;height:2px;border-radius:2px;background:linear-gradient(90deg,rgba(255,255,255,0),#fff);opacity:0;transform:rotate(35deg);animation:dcShoot 8s linear infinite}",
    "@keyframes dcShoot{0%{opacity:0;transform:translate(0,0) rotate(35deg)}2%{opacity:1}12%{opacity:0;transform:translate(380px,266px) rotate(35deg)}100%{opacity:0}}",
    "@keyframes dcTwinkle{0%,100%{opacity:1}50%{opacity:.3}}",
    "@keyframes dcSwing{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}",
    "@keyframes dcSway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}",
    "@keyframes dcShine{0%{background-position:0% 50%}100%{background-position:100% 50%}}",
    "@keyframes dcSpinSlow{to{transform:rotate(360deg)}}",
    "@media(prefers-reduced-motion:reduce){.dc-el,.dc-el *,.tpc-fab::before{animation:none!important}}",
    themeCSS("noel", THEMES.noel.p),
    themeCSS("tet", THEMES.tet.p)
  ].join("\n");
  document.head.appendChild(st);
}

/* ======================= Trang trí (DOM) ======================= */
function mk(tag, cls, html) { var e = document.createElement(tag); e.className = "dc-el " + (cls || ""); e.setAttribute("aria-hidden", "true"); if (html != null) e.innerHTML = html; return e; }

function addLights(cols) {
  var n = window.innerWidth < 640 ? 14 : window.innerWidth < 1100 ? 22 : 34, w = mk("div", "dc-lights");
  for (var i = 0; i < n; i++) {
    var b = document.createElement("i");
    b.style.color = cols[i % cols.length];
    b.style.animationDelay = "-" + ((i % 5) * .35).toFixed(2) + "s";
    w.appendChild(b);
  }
  document.body.appendChild(w);
}
function addHat() {
  var br = document.querySelector(".site-header .brand");
  if (br) { br.style.position = "relative"; br.appendChild(mk("span", "dc-hat", HAT_SVG)); }
}
function addBaubles() {
  var hero = document.querySelector(".hero"); if (!hero) return;
  var w = mk("div", "dc-baubles"), cs = ["#e63946", "#ffd166", "#2ecc71", "#4cc9f0", "#f72585"];
  [[34, 0], [58, .6], [26, 1.1], [48, 1.7], [38, 2.2]].forEach(function (o, i) {
    var b = document.createElement("span"); b.className = "dc-bauble";
    b.style.cssText = "--h:" + o[0] + "px;--c:" + cs[i % cs.length] + ";animation-delay:-" + o[1] + "s";
    b.innerHTML = "<u></u><b></b>"; w.appendChild(b);
  });
  hero.appendChild(w);
}
function addLanterns() {
  ["l1", "l2", "r1", "r2"].forEach(function (c) { document.body.appendChild(mk("div", "dc-lantern " + c, lanternSVG())); });
}

function addStars(sparkleColor) {
  var w = mk("div", "dc-stars"), small = window.innerWidth < 640, i, e;
  for (i = 0; i < (LITE ? 28 : 60); i++) {
    e = document.createElement("span"); e.className = "dc-star";
    var z = rnd(1, 2.8).toFixed(1);
    e.style.cssText = "left:" + rnd(0, 100).toFixed(1) + "%;top:" + rnd(0, 100).toFixed(1) + "%;width:" + z + "px;height:" + z + "px;--d:" + rnd(2, 5).toFixed(1) + "s;animation-delay:-" + rnd(0, 5).toFixed(1) + "s;opacity:" + rnd(.5, 1).toFixed(2);
    w.appendChild(e);
  }
  for (i = 0; i < (LITE ? 4 : 8); i++) {
    e = document.createElement("span"); e.className = "dc-sparkle";
    e.style.cssText = "left:" + rnd(3, 97).toFixed(1) + "%;top:" + rnd(4, 92).toFixed(1) + "%;--s:" + rnd(10, 20).toFixed(0) + "px;--d:" + rnd(2.5, 4.5).toFixed(1) + "s;animation-delay:-" + rnd(0, 4).toFixed(1) + "s;color:" + sparkleColor;
    w.appendChild(e);
  }
  for (i = 0; i < (LITE ? 1 : 2); i++) {
    e = document.createElement("span"); e.className = "dc-shoot";
    e.style.cssText = "left:" + rnd(0, 55).toFixed(0) + "%;top:" + rnd(2, 35).toFixed(0) + "%;animation-delay:" + (i * 2.7 + rnd(0, 2)).toFixed(1) + "s;animation-duration:" + rnd(7, 11).toFixed(1) + "s";
    w.appendChild(e);
  }
  document.body.appendChild(w);
}

/* ======================= Hiệu ứng canvas: tuyết / hoa rơi / pháo hoa ======================= */
var cv = null, cx = null, parts = [], sparks = [], raf = 0, W = 0, H = 0, DPR = 1, pMode = "", nextFw = 0;

function resizeCv() {
  if (!cv) return;
  DPR = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
function newPart(first) {
  var p = { x: rnd(0, W), y: first ? rnd(-H * .1, H) : rnd(-40, -8), ph: rnd(0, 6.28), dph: rnd(.01, .03), rot: rnd(0, 6.28), vr: rnd(-.03, .03), flip: rnd(0, 6.28), a: rnd(.55, .95) };
  if (pMode === "noel") {
    p.k = "snow"; p.r = rnd(1.4, 4.6); p.vy = rnd(.5, 1.5) + p.r * .12; p.sw = rnd(.3, .9); p.vx = rnd(-.15, .2); p.flake = p.r > 3.6;
  } else {
    var q = Math.random();
    p.k = q < .38 ? "mai" : q < .66 ? "dao" : q < .85 ? "coin" : "env";
    p.r = p.k === "env" ? rnd(7, 10) : rnd(5, 9); p.vy = rnd(.7, 1.6); p.sw = rnd(.4, 1.1); p.vx = rnd(-.2, .2);
  }
  return p;
}
function drawPart(p) {
  cx.save(); cx.globalAlpha = p.a; cx.translate(p.x, p.y);
  var r = p.r, i;
  if (p.k === "snow") {
    if (p.flake) {
      cx.rotate(p.rot); cx.strokeStyle = "#fff"; cx.lineWidth = 1; cx.beginPath();
      for (i = 0; i < 3; i++) { var a = i * Math.PI / 3; cx.moveTo(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6); cx.lineTo(-Math.cos(a) * r * 1.6, -Math.sin(a) * r * 1.6); }
      cx.stroke();
    } else { cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(0, 0, r, 0, 6.283); cx.fill(); }
  } else if (p.k === "mai" || p.k === "dao") {
    cx.rotate(p.rot); cx.scale(1, .5 + .5 * Math.abs(Math.cos(p.flip)));
    cx.fillStyle = p.k === "mai" ? "#ffd23f" : "#ff9ebb";
    for (i = 0; i < 5; i++) { var b = i * 1.2566; cx.beginPath(); cx.arc(Math.cos(b) * r * .6, Math.sin(b) * r * .6, r * .5, 0, 6.283); cx.fill(); }
    cx.fillStyle = p.k === "mai" ? "#ff9f1c" : "#e63a6a"; cx.beginPath(); cx.arc(0, 0, r * .2, 0, 6.283); cx.fill();
  } else if (p.k === "coin") {
    cx.rotate(p.rot * .3); cx.scale(.25 + .75 * Math.abs(Math.cos(p.flip)), 1);
    cx.fillStyle = "#ffc933"; cx.beginPath(); cx.arc(0, 0, r, 0, 6.283); cx.fill();
    cx.strokeStyle = "#d99a00"; cx.lineWidth = 1; cx.beginPath(); cx.arc(0, 0, r * .8, 0, 6.283); cx.stroke();
    cx.fillStyle = "#7a1d0b"; cx.fillRect(-r * .26, -r * .26, r * .52, r * .52);
  } else {
    cx.rotate(p.rot * .3);
    cx.fillStyle = "#e11d2e"; cx.fillRect(-r * .7, -r, r * 1.4, r * 2);
    cx.fillStyle = "#b5121f"; cx.beginPath(); cx.moveTo(-r * .7, -r); cx.lineTo(r * .7, -r); cx.lineTo(0, -r * .1); cx.closePath(); cx.fill();
    cx.fillStyle = "#ffc933"; cx.beginPath(); cx.arc(0, r * .2, r * .3, 0, 6.283); cx.fill();
  }
  cx.restore();
}
function burst() {
  var x = rnd(W * .1, W * .9), y = rnd(H * .1, H * .42), h = pick([0, 10, 45, 50, 330]), n = LITE ? 24 : 40;
  for (var i = 0; i < n; i++) {
    var a = i / n * 6.283 + rnd(-.05, .05), sp = rnd(1.2, 3);
    sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, dec: rnd(.011, .02), h: h + rnd(-12, 12) });
  }
}
function fireworks(t) {
  if (t > nextFw) { burst(); nextFw = t + rnd(2600, 5200); }
  cx.globalCompositeOperation = "lighter";
  for (var i = sparks.length - 1; i >= 0; i--) {
    var q = sparks[i];
    q.vx *= .985; q.vy = q.vy * .985 + .035; q.x += q.vx; q.y += q.vy; q.life -= q.dec;
    if (q.life <= 0) { sparks.splice(i, 1); continue; }
    cx.globalAlpha = Math.max(0, q.life) * .85; cx.fillStyle = "hsl(" + q.h + ",100%,62%)";
    cx.beginPath(); cx.arc(q.x, q.y, 1.7, 0, 6.283); cx.fill();
  }
  cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
}
var lastT = 0;
function loop(t) {
  raf = requestAnimationFrame(loop);
  var dt = t - lastT;
  if (dt < 30) return;                      /* giới hạn ~30 khung hình/giây cho nhẹ máy */
  lastT = t;
  var k = Math.min(dt / 16.7, 3);           /* bù tốc độ để chuyển động không bị chậm lại */
  cx.clearRect(0, 0, W, H);
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    p.ph += p.dph * k; p.x += (p.vx + Math.sin(p.ph) * p.sw) * k; p.y += p.vy * k; p.rot += p.vr * k; p.flip += .04 * k;
    if (p.x < -30) p.x = W + 20; else if (p.x > W + 30) p.x = -20;
    if (p.y > H + 20) { parts[i] = p = newPart(false); }
    drawPart(p);
  }
  if (pMode === "tet") fireworks(t);
}
function startFx(mode) {
  stopFx();
  if (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  pMode = mode; cv = mk("canvas", "dc-canvas"); document.body.appendChild(cv);
  cx = cv.getContext("2d"); resizeCv();
  var n = LITE ? 22 : 42; parts = []; sparks = [];
  for (var i = 0; i < n; i++) parts.push(newPart(true));
  nextFw = performance.now() + 1500; raf = requestAnimationFrame(loop);
}
function stopFx() {
  cancelAnimationFrame(raf); raf = 0;
  if (cv && cv.parentNode) cv.parentNode.removeChild(cv);
  cv = null; cx = null; parts = []; sparks = []; pMode = "";
}
window.addEventListener("resize", function () { if (cv) resizeCv(); });
document.addEventListener("visibilitychange", function () {
  if (!cv) return;
  if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) raf = requestAnimationFrame(loop);
});

/* ======================= Áp dụng theme ======================= */
var cur = null, curMsg = null, orig = { ticker: null, tag: null };

function setTexts(cfg, msg) {
  var spans = document.querySelectorAll(".ticker-track span");
  if (orig.ticker === null && spans.length) orig.ticker = spans[0].textContent;
  var txt = msg || (cfg && cfg.ticker) || orig.ticker;
  if (txt != null) spans.forEach(function (sp) { sp.textContent = txt; });
  var tag = document.querySelector(".hero-tag");
  if (tag) {
    if (orig.tag === null) orig.tag = tag.innerHTML;
    tag.innerHTML = cfg ? '<span class="hero-tag-dot"></span> ' + cfg.tag : orig.tag;
  }
}
function teardown() {
  stopFx();
  Array.prototype.forEach.call(document.querySelectorAll(".dc-el"), function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
}
function apply(key, msg) {
  msg = s(msg).trim();
  if (key === cur && msg === curMsg) return;
  cur = key; curMsg = msg;
  injectCSS(); teardown();
  var cfg = THEMES[key] || null, root = document.documentElement;
  if (cfg) root.setAttribute("data-theme", key); else root.removeAttribute("data-theme");
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", cfg ? cfg.color : "#060818");
  setTexts(cfg, msg);

  if (key === "noel") {
    addStars("#ffe9a8");
    addHat(); addBaubles();
    document.body.appendChild(mk("div", "dc-ground"));
    document.body.appendChild(mk("div", "dc-tree", treeSVG()));
    startFx("noel");
  } else if (key === "tet") {
    addStars("#ffd966");
    addLanterns();
    document.body.appendChild(mk("div", "dc-branch", branchSVG()));
    startFx("tet");
  }
}

/* ======================= Lấy theme từ Google Sheet ======================= */
function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) { return null; } }
function writeCache(o) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(o)); } catch (e) {} }

async function refresh() {
  if (!isUrl(API_THEME)) return;
  var ctrl = new AbortController(), t = setTimeout(function () { ctrl.abort(); }, 8000);
  try {
    var url = API_THEME + (API_THEME.indexOf("?") > -1 ? "&" : "?") + "t=" + Date.now();
    var r = await (await fetch(url, { cache: "no-store", signal: ctrl.signal })).json();
    if (r && r.ok) {
      var key = themeKey(r.mode), msg = s(r.msg).trim();
      writeCache({ key: key, msg: msg });
      apply(key, msg);
    }
  } catch (e) {} finally { clearTimeout(t); }
}

function init() {
  var q = (location.search.match(/[?&]theme=([^&]+)/) || [])[1];   /* ?theme=noel để xem thử */
  if (q) { apply(themeKey(decodeURIComponent(q)), ""); return; }
  var c = readCache();
  if (c) apply(themeKey(c.key), c.msg);   /* hiện ngay theme lần trước, tránh nháy màu */
  refresh();
  setInterval(refresh, POLL_MS);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
