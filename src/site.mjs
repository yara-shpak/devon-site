// Шаблони сторінок і розмітка. Викликається з build.mjs.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CDN = {
  gsap: "https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/",
};
const PAGES = ["home", "about", "operations", "disclosure", "news", "careers", "partners", "contacts", "privacy"];
const FILE = { home: "index.html" };
const fileOf = (key) => FILE[key] || `${key}.html`;
const NAV = ["about", "operations", "disclosure", "news", "careers", "partners", "contacts"];
const HEAD_ILL = { about: "well", disclosure: "archive", news: "gauge", careers: "helmet", partners: "valve", contacts: "locator" };

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = esc;

// ---------- іконки ----------
const icon = {
  arrow: `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>`,
  right: `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`,
  down: `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg>`,
  copy: `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>`,
  file: `<svg class="i i-file" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15.5h6M9 19h3"/></svg>`,
  up: `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M6 11l6-6 6 6"/></svg>`,
  chev: `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
};

// ---------- логотип ----------
function logoDefs(root) {
  const svg = fs.readFileSync(path.join(root, "devon-logo-black.svg"), "utf8");
  const d = (id) => svg.match(new RegExp(`id="${id}" d="([^"]+)"`))[1];
  return `<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>` +
    `<g id="lg-mark"><path fill-rule="evenodd" d="${d("znak")}"/></g>` +
    `<g id="lg-word"><path fill-rule="evenodd" d="${d("devon")}"/><path fill-rule="evenodd" d="${d("reg")}"/></g>` +
    `</defs></svg>`;
}
const logo = (cls = "") => `<svg class="logo ${cls}" viewBox="0 0 2229.02 893.41" aria-hidden="true" focusable="false"><use class="logo-mark" href="#lg-mark"/><use href="#lg-word"/></svg>`;

// ---------- утиліти ----------
function plural(code, n, forms) {
  if (code === "uk") {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return forms[0];
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return forms[1];
    return forms[2];
  }
  return n === 1 ? forms[0] : forms[1];
}
const fmtDate = (t, iso) => { const [y, m, d] = iso.split("-"); return t.code === "uk" ? `${+d} ${t.ui.months[m - 1]} ${y}` : `${+d} ${t.ui.months[m - 1]} ${y}`; };
const fmtShort = (iso) => iso.split("-").reverse().join(".");
const byDateDesc = (a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
const label = (list, id) => (list.find((x) => x.id === id) || {}).label || "";

// =====================================================================
export async function renderSite({ root, stamp }) {
  const imp = (p) => import(pathToFileURL(path.join(root, p)).href + stamp);
  const uk = (await imp("src/content/uk.mjs")).default;
  const en = (await imp("src/content/en.mjs")).default;
  const { ill } = await imp("src/illustrations.mjs");
  const LOGO_DEFS = logoDefs(root);
  const files = [];


  // =====================================================================
  function layout(ctx, main, opts) {
    const { t, other, pageKey } = ctx;
    const meta = t.meta[pageKey] || {};
    const title = opts.title ? `${opts.title} — ${t.siteName}` : pageKey === "home" ? meta.title : `${meta.title} — ${t.siteName}`;
    const desc = opts.description || meta.description || "";
    const altRel = opts.altRel || fileOf(pageKey);
    const navKey = pageKey === "article" ? "news" : pageKey;
    const i18n = {
      lang: t.code, copied: t.ui.copied, copyFailed: t.ui.copyFailed,
      docsCount: t.ui.docsCount, newsCount: t.ui.newsCount,
    };
    const gs = ["gsap", "ScrollTrigger", "SplitText", "DrawSVGPlugin"]
      .map((f) => `<script src="${CDN.gsap}${f}.min.js" defer></script>`).join("\n");

    return `<!DOCTYPE html>
<html lang="${t.htmlLang}" data-page="${pageKey}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${attr(desc)}">
<meta name="robots" content="noindex, nofollow">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(desc)}">
<meta property="og:locale" content="${t.ogLocale}">
<meta name="theme-color" content="#F3F6FB">
<link rel="alternate" hreflang="${t.htmlLang}" href="${ctx.href(altRel)}">
<link rel="alternate" hreflang="${other.htmlLang}" href="${ctx.href(altRel, other.code)}">
<link rel="icon" href="${ctx.asset("img/favicon.svg")}" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preload" href="https://cdn.jsdelivr.net/gh/macpaw/fixel@main/fonts/webfonts/FixelDisplay-Light.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="https://cdn.jsdelivr.net/gh/macpaw/fixel@main/fonts/webfonts/FixelText-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ctx.asset("css/main.css")}">
<noscript><style>.veil{display:none}</style></noscript>
<script>document.documentElement.classList.add("js");window.DEVON=${JSON.stringify(i18n)};</script>
</head>
<body>
<div class="veil" aria-hidden="true"></div>
${LOGO_DEFS}
<a class="skip" href="#main">${esc(t.ui.skip)}</a>

<header class="site-head" data-head>
  <div class="wrap head-row">
    <a class="brand" href="${ctx.page("home")}" aria-label="${attr(t.brandAria)}">${logo()}</a>
    <nav class="nav" aria-label="${attr(t.ui.navLabel)}">
      ${NAV.map((k) => `<a class="nav-a" href="${ctx.page(k)}"${navKey === k ? ' aria-current="page"' : ""}><span>${esc(t.nav[k])}</span></a>`).join("\n      ")}
    </nav>
    ${langSwitch(ctx, altRel)}
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav" data-menu-btn>
      <span class="menu-lines" aria-hidden="true"><i></i><i></i></span>
      <span class="menu-label" data-open="${attr(t.ui.menu)}" data-close="${attr(t.ui.close)}">${esc(t.ui.menu)}</span>
    </button>
  </div>
</header>

<div class="mnav" id="mnav" data-mnav hidden>
  <nav class="wrap mnav-in" aria-label="${attr(t.ui.navLabel)}">
    <a class="mnav-a" href="${ctx.page("home")}"${navKey === "home" ? ' aria-current="page"' : ""}>${esc(t.ui.home)}</a>
    ${NAV.map((k) => `<a class="mnav-a" href="${ctx.page(k)}"${navKey === k ? ' aria-current="page"' : ""}>${esc(t.nav[k])}</a>`).join("\n    ")}
    <div class="mnav-foot">${langSwitch(ctx, altRel)}</div>
  </nav>
</div>

<main id="main">
${main}
</main>

<footer class="site-foot">
  <div class="strata-bar" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="brand brand--foot" href="${ctx.page("home")}" aria-label="${attr(t.brandAria)}">${logo()}</a>
        <p>${esc(t.footer.about)}</p>
      </div>
      <div>
        <h2 class="foot-h">${esc(t.footer.company)}</h2>
        <ul><li><a href="${ctx.page("about")}">${esc(t.nav.about)}</a></li><li><a href="${ctx.page("operations")}">${esc(t.nav.operations)}</a></li><li><a href="${ctx.page("news")}">${esc(t.nav.news)}</a></li></ul>
      </div>
      <div>
        <h2 class="foot-h">${esc(t.footer.investors)}</h2>
        <ul><li><a href="${ctx.page("disclosure")}">${esc(t.nav.disclosure)}</a></li><li><a href="${ctx.page("disclosure")}?type=fin">${esc(t.footer.finReports)}</a></li><li><a href="${ctx.page("disclosure")}?type=eiti">${esc(t.footer.eiti)}</a></li></ul>
      </div>
      <div>
        <h2 class="foot-h">${esc(t.footer.cooperation)}</h2>
        <ul><li><a href="${ctx.page("partners")}">${esc(t.nav.partners)}</a></li><li><a href="${ctx.page("careers")}">${esc(t.nav.careers)}</a></li><li><a href="${ctx.page("contacts")}">${esc(t.nav.contacts)}</a></li></ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span>${esc(t.footer.copyright)}</span>
      <span class="num">${esc(t.footer.edrpou)}</span>
      <a href="${ctx.page("privacy")}">${esc(t.footer.privacy)}</a>
      <button class="to-top" type="button" data-top>${esc(t.ui.toTop)} ${icon.up}</button>
    </div>
  </div>
</footer>

<div class="toast" role="status" aria-live="polite" data-toast></div>

${gs}
<script src="${ctx.asset("js/main.js")}" defer></script>
${pageKey === "home" ? `<script src="${ctx.asset("js/hero3d.js")}" defer></script>` : ""}
</body>
</html>
`;
  }

  function langSwitch(ctx, altRel) {
    const { t } = ctx;
    return `<div class="lang" role="group" aria-label="${attr(t.ui.langGroup)}">
      <span class="lang-pill" aria-hidden="true"></span>
      ${[uk, en].map((L) => `<a class="lang-a" href="${ctx.href(altRel, L.code)}" hreflang="${L.htmlLang}" lang="${L.htmlLang}"${L.code === t.code ? ' aria-current="true"' : ""} data-lang-link>${L.label}</a>`).join("")}
    </div>`;
  }

  // ---------- спільні блоки ----------
  function crumbs(ctx, items) {
    const { t } = ctx;
    return `<nav class="crumbs" aria-label="${attr(t.ui.crumbsLabel)}"><a href="${ctx.page("home")}">${esc(t.ui.home)}</a>${items.map(([text, href]) => `<span class="crumbs-sep" aria-hidden="true">/</span>${href ? `<a href="${href}">${esc(text)}</a>` : `<span aria-current="page">${esc(text)}</span>`}`).join("")}</nav>`;
  }

  function sheet(ctx, svg, caption, o = {}) {
    return `<figure class="sheet ${o.cls || ""}"${o.attrs || ""}>
      <div class="sheet-paper">${svg}</div>
      <figcaption class="sheet-cap"><span>${esc(caption)}</span><span class="sheet-tag">${esc(ctx.t.ui.schematic)}</span></figcaption>
    </figure>`;
  }

  function pageHead(ctx, data, illName) {
    const { t } = ctx;
    const fig = illName ? sheet(ctx, ill(illName, t, { label: data.figCaption }), data.figCaption, { cls: "phead-fig", attrs: " data-intro" }) : "";
    return `<section class="phead${illName ? "" : " phead--plain"}">
  <div class="wrap phead-grid">
    <div class="phead-text">
      ${crumbs(ctx, [[data.title]])}
      <h1 class="h1" data-split>${esc(data.title)}</h1>
      ${data.lead ? `<p class="lead" data-intro>${esc(data.lead)}</p>` : ""}
    </div>
    ${fig}
  </div>
</section>`;
  }

  const sec = (inner, cls = "", id = "") => `<section class="sec ${cls}"${id ? ` id="${id}"` : ""}>${inner}</section>`;
  const ledger = (head, body, o = {}) => `<div class="wrap ledger${o.cls ? " " + o.cls : ""}">
    <div class="ledger-h">${head}</div>
    <div class="ledger-b">${body}</div>
  </div>`;

  const ticks = (items) => `<ul class="ticks" data-stagger>${items.map((it) => `<li>${Array.isArray(it) ? `<strong>${esc(it[0])}</strong> ${esc(it[1])}` : esc(it)}</li>`).join("")}</ul>`;

  function kv(ctx, rows) {
    return `<table class="kv"><tbody>${rows.map(([k, v, mode]) => `<tr><th scope="row">${esc(k)}</th><td><span class="kv-v">${esc(v)}</span>${mode === "copy" ? `<button class="copy" type="button" data-copy="${attr(v)}" aria-label="${attr(ctx.t.ui.copy + ": " + v)}">${icon.copy}</button>` : ""}</td></tr>`).join("")}</tbody></table>`;
  }

  function docRow(ctx, x) {
    const { t } = ctx;
    return `<li class="doc" data-type="${x.type}" data-year="${x.d.slice(0, 4)}">
      <a class="doc-a" href="#" data-stub="${attr(t.stubs.file)}">
        <span class="doc-date num"><time datetime="${x.d}">${fmtShort(x.d)}</time></span>
        <span class="doc-main">${icon.file}<span><span class="doc-title">${esc(x.t)}</span><span class="doc-type">${esc(label(t.docTypes, x.type))}</span></span></span>
        <span class="doc-file num">${esc(x.f)}</span>
        <span class="doc-dl" aria-hidden="true">${icon.down}</span>
        <span class="vh">${esc(t.ui.download)}</span>
      </a>
    </li>`;
  }

  function newsRow(ctx, n) {
    const { t } = ctx;
    return `<li class="nrow" data-cat="${n.cat}">
      <a class="nrow-a" href="${ctx.href("news/" + n.id + ".html")}">
        <span class="nrow-date"><time datetime="${n.d}">${fmtDate(t, n.d)}</time><span class="nrow-cat">${esc(label(t.newsCats, n.cat))}</span></span>
        <span class="nrow-main"><span class="nrow-title"><span>${esc(n.t)}</span></span><span class="nrow-x">${esc(n.x)}</span></span>
        <span class="chip-arrow" aria-hidden="true">${icon.arrow}</span>
      </a>
    </li>`;
  }

  function newsCard(ctx, n) {
    const { t } = ctx;
    return `<li class="ncard">
      <a class="ncard-a" href="${ctx.href("news/" + n.id + ".html")}">
        <span class="ncard-meta"><time datetime="${n.d}">${fmtDate(t, n.d)}</time><span>${esc(label(t.newsCats, n.cat))}</span></span>
        <span class="ncard-title"><span>${esc(n.t)}</span></span>
        <span class="ncard-x">${esc(n.x)}</span>
        <span class="chip-arrow" aria-hidden="true">${icon.arrow}</span>
      </a>
    </li>`;
  }

  function chips(ctx, list, items, key, groupLabel, extra = "") {
    const count = (id) => (id === "all" ? items.length : items.filter((x) => x[key] === id).length);
    return `<div class="filter" data-filter-bar>
      <div class="chips" role="group" aria-label="${attr(groupLabel)}">
        <span class="chips-pill" aria-hidden="true"></span>
        ${list.map((c) => `<button class="chip" type="button" data-v="${c.id}" aria-pressed="${c.id === "all"}">${esc(c.label)}<sup class="num">${count(c.id)}</sup></button>`).join("")}
      </div>
      ${extra}
    </div>`;
  }

  const btn = (href, text, cls = "") => `<a class="btn ${cls}" href="${href}"><span class="btn-t"><span data-t="${attr(text)}">${esc(text)}</span></span></a>`;
  const linkArrow = (href, text) => `<a class="link-arrow" href="${href}"><span>${esc(text)}</span>${icon.right}</a>`;
  const mailStub = (ctx, mail) => `<button class="mail" type="button" data-stub="${attr(ctx.t.stubs.mail)}">${esc(mail)}</button>`;

  // =====================================================================
  // СТОРІНКИ
  // =====================================================================
  function homePage(ctx) {
    const { t } = ctx, h = t.home;
    const docs = t.docs.slice().sort(byDateDesc).slice(0, 4);
    const news = t.news.slice().sort(byDateDesc).slice(0, 3);
    return `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <h1 class="h1 hero-title" data-split>${esc(h.title)}</h1>
      <p class="lead" data-intro>${esc(h.lead)}</p>
      <div class="btn-row" data-intro>
        ${btn(ctx.page("disclosure"), h.ctaPrimary, "btn--primary")}
        ${btn(ctx.page("about"), h.ctaSecondary, "btn--line")}
      </div>
    </div>
    <figure class="hero-fig" data-hero3d>
      <div class="hero-stage" role="img" aria-label="${attr(h.figAlt)}">
        <div class="hero-fallback" aria-hidden="true">${ill("strata", t)}</div>
        <canvas class="hero-canvas" aria-hidden="true"></canvas>
        <div class="hero-labels" aria-hidden="true">
          ${h.layers.map((l, i) => `<span class="hl${l.key ? " is-key" : ""}" data-layer="${i}"><i></i><b>${esc(l.name)}</b>${l.note ? `<em>${esc(l.note)}</em>` : ""}</span>`).join("\n          ")}
        </div>
      </div>
      <figcaption class="hero-cap" data-intro>${esc(h.figCaption)}</figcaption>
    </figure>
  </div>
</section>

${sec(`<div class="wrap">
  <div class="sec-head">
    <h2 class="h2">${esc(h.directionsTitle)}</h2>
    ${linkArrow(ctx.page("operations"), h.directionsLink)}
  </div>
  <ul class="cells cells--4" data-stagger>
    ${t.directions.map((d) => `<li class="cell">
      <a class="cell-a" href="${ctx.page("operations")}#${d.id}">
        <span class="cell-ill">${ill(d.ill, t, { compact: true })}</span>
        <span class="cell-title">${esc(d.title)}</span>
        <span class="cell-text">${esc(d.text)}</span>
        <span class="cell-code num">${esc(d.code)}</span>
        <span class="chip-arrow" aria-hidden="true">${icon.arrow}</span>
      </a>
    </li>`).join("\n    ")}
  </ul>
</div>`)}

${sec(ledger(
  `<h2 class="h2">${esc(h.briefTitle)}</h2>
   <p class="lead lead--s">${esc(h.briefLead)}</p>
   ${kv(ctx, h.briefTable)}
   ${linkArrow(ctx.page("about"), h.briefLink)}`,
  `<figure class="mastboard">
     <div class="mastboard-ill">${ill("mast", t, { labels: false, label: h.mastCaption })}</div>
     ${h.stats.map((s, i) => `<div class="stat stat--${i + 1}"><span class="stat-v num">${esc(s.value)}${s.sup ? `<sup>${esc(s.sup)}</sup>` : ""}</span><span class="stat-l">${esc(s.label)}</span></div>`).join("\n     ")}
     <figcaption class="mastboard-cap">${esc(h.mastCaption)}</figcaption>
   </figure>`,
  { cls: "ledger--brief" }
))}

${sec(`<div class="wrap">
  <div class="sec-head">
    <h2 class="h2">${esc(h.docsTitle)}</h2>
    ${linkArrow(ctx.page("disclosure"), t.ui.allDocs)}
  </div>
  <ul class="docs" data-stagger>${docs.map((x) => docRow(ctx, x)).join("")}</ul>
</div>`)}

${sec(`<div class="wrap">
  <div class="sec-head">
    <h2 class="h2">${esc(h.newsTitle)}</h2>
    ${linkArrow(ctx.page("news"), t.ui.allNews)}
  </div>
  <ul class="ncards" data-stagger>${news.map((n) => newsCard(ctx, n)).join("")}</ul>
</div>`)}

${sec(`<div class="wrap">
  <div class="cta">
    <div class="cta-text">
      <h2 class="h2">${esc(h.ctaTitle)}</h2>
      <p>${esc(h.ctaText)}</p>
      <div class="btn-row">
        ${btn(ctx.page("partners"), h.ctaBtn1, "btn--white")}
        ${btn(ctx.page("partners") + "#tenders", h.ctaBtn2, "btn--ghost")}
      </div>
    </div>
    <div class="cta-ill" aria-hidden="true">${ill("valve", t, { compact: true })}</div>
  </div>
</div>`, "sec--cta")}
`;
  }

  function aboutPage(ctx) {
    const { t } = ctx, a = t.about;
    return `${pageHead(ctx, a, HEAD_ILL.about)}
${sec(ledger(
  `<h2 class="h2">${esc(a.historyTitle)}</h2><p class="muted">${esc(a.historyNote)}</p>`,
  `<div class="tl-wrap" data-timeline>
    <span class="tl-track" aria-hidden="true"><span class="tl-prog"></span></span>
    <ol class="tl">${a.history.map((it) => `<li class="tl-i${it.placeholder ? " is-ph" : ""}"><span class="tl-y num">${esc(it.year)}</span><p>${esc(it.text)}</p></li>`).join("")}</ol>
  </div>`
))}
${sec(`<div class="wrap">
  <div class="sec-head sec-head--stack">
    <h2 class="h2">${esc(a.peopleTitle)}</h2>
    <p class="lead lead--s">${esc(a.peopleLead)}</p>
  </div>
  <ul class="cells cells--3 people" data-stagger>
    ${a.people.map((p) => `<li class="cell person"><span class="person-role">${esc(p.role)}</span><span class="person-name is-ph">${esc(p.name)}</span></li>`).join("")}
  </ul>
</div>`)}
${sec(ledger(`<h2 class="h2">${esc(a.principlesTitle)}</h2>`, ticks(a.principles)))}
${sec(ledger(`<h2 class="h2">${esc(a.detailsTitle)}</h2>`, kv(ctx, a.details)), "", "details")}
`;
  }

  function operationsPage(ctx) {
    const { t } = ctx, o = t.operations;
    return `<section class="phead phead--wide">
  <div class="wrap">
    <div class="phead-text">
      ${crumbs(ctx, [[o.title]])}
      <h1 class="h1" data-split>${esc(o.title)}</h1>
      <p class="lead" data-intro>${esc(o.lead)}</p>
    </div>
  </div>
</section>
${sec(`<div class="wrap">
  <div class="sec-head sec-head--stack">
    <h2 class="h2">${esc(o.flowTitle)}</h2>
    <p class="lead lead--s">${esc(o.flowLead)}</p>
  </div>
  <figure class="sheet sheet--flow">
    <div class="sheet-paper flow-scroll">${ill("flow", t, { label: o.flowTitle })}</div>
    <ol class="flow-steps">
      ${o.flow.map((f, i) => `<li><span class="flow-n num">${i + 1}</span><span class="flow-t">${esc(f.title)}</span><span class="flow-x">${esc(f.text)}</span></li>`).join("")}
    </ol>
  </figure>
</div>`, "sec--flush")}
${sec(`<div class="wrap dirs">
  ${t.directions.map((d, i) => `<article class="dir${i % 2 ? " dir--flip" : ""}" id="${d.id}">
    ${sheet(ctx, ill(d.ill, t, { label: d.fig }), d.fig, { cls: "dir-fig" })}
    <div class="dir-text">
      <span class="dir-code num">${esc(d.code)}</span>
      <h2 class="h2">${esc(d.longTitle)}</h2>
      <p>${esc(d.long)}</p>
    </div>
  </article>`).join("\n  ")}
</div>`)}
${sec(ledger(`<h2 class="h2">${esc(o.hseTitle)}</h2>`, ticks(o.hse) + `<aside class="note"><p><strong>${esc(o.noteTitle)}</strong> ${esc(o.noteText)}</p></aside>`))}
`;
  }

  function disclosurePage(ctx) {
    const { t } = ctx, d = t.disclosure;
    const docs = t.docs.slice().sort(byDateDesc);
    const years = [...new Set(docs.map((x) => x.d.slice(0, 4)))].sort().reverse();
    const select = `<label class="select">
      <span class="vh">${esc(d.yearLabel)}</span>
      <select data-year aria-label="${attr(d.yearLabel)}">
        <option value="all">${esc(d.allYears)}</option>
        ${years.map((y) => `<option value="${y}">${y}</option>`).join("")}
      </select>${icon.chev}
    </label>`;
    return `${pageHead(ctx, d, HEAD_ILL.disclosure)}
${sec(`<div class="wrap" data-doc-filter>
  ${chips(ctx, t.docTypes, docs, "type", d.filterLabel, select)}
  <div class="docs-head" aria-hidden="true"><span>${esc(d.colDate)}</span><span>${esc(d.colDoc)}</span><span>${esc(d.colFile)}</span></div>
  <ul class="docs docs--full" data-list>${docs.map((x) => docRow(ctx, x)).join("")}</ul>
  <p class="empty" data-empty hidden>${esc(d.empty)}</p>
  <div class="docs-foot">
    <p class="result num" aria-live="polite" data-result></p>
    <p class="muted small">${esc(d.keepNote)}</p>
  </div>
</div>`)}
${sec(ledger(`<h2 class="h2">${esc(d.shareholdersTitle)}</h2>`,
  `<ul class="links" data-stagger>${d.shareholders.map((s) => `<li><a class="links-a" href="#" data-stub="${attr(t.stubs.page)}"><span>${esc(s)}</span>${icon.right}</a></li>`).join("")}</ul>`))}
`;
  }

  function newsPage(ctx) {
    const { t } = ctx, p = t.newsPage;
    const items = t.news.slice().sort(byDateDesc);
    return `${pageHead(ctx, p, HEAD_ILL.news)}
${sec(`<div class="wrap" data-news-filter>
  ${chips(ctx, t.newsCats, items, "cat", p.filterLabel)}
  <ul class="nrows" data-list>${items.map((n) => newsRow(ctx, n)).join("")}</ul>
  <p class="result num" aria-live="polite" data-result></p>
</div>`)}
`;
  }

  function article(ctx, n) {
    const { t } = ctx;
    const more = t.news.filter((x) => x.id !== n.id).sort(byDateDesc).slice(0, 3);
    return `<section class="phead phead--plain phead--article">
  <div class="wrap">
    ${crumbs(ctx, [[t.nav.news, ctx.page("news")], [n.t]])}
    <div class="article-head">
      <p class="article-meta"><time datetime="${n.d}">${fmtDate(t, n.d)}</time><span>${esc(label(t.newsCats, n.cat))}</span></p>
      <h1 class="h1 h1--article" data-split>${esc(n.t)}</h1>
      <p class="lead" data-intro>${esc(n.x)}</p>
    </div>
  </div>
</section>
${sec(`<div class="wrap">
  <div class="prose">${n.b.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
  <p class="back">${linkArrow(ctx.page("news"), t.ui.allNews)}</p>
</div>`, "sec--tight")}
${sec(`<div class="wrap">
  <div class="sec-head"><h2 class="h2">${esc(t.ui.moreNews)}</h2></div>
  <ul class="ncards" data-stagger>${more.map((m) => newsCard(ctx, m)).join("")}</ul>
</div>`)}
`;
  }

  function careersPage(ctx) {
    const { t } = ctx, c = t.careers;
    return `${pageHead(ctx, c, HEAD_ILL.careers)}
${sec(ledger(`<h2 class="h2">${esc(c.offerTitle)}</h2>`, ticks(c.offer)))}
${sec(`<div class="wrap">
  <div class="sec-head sec-head--stack">
    <h2 class="h2">${esc(c.vacanciesTitle)}</h2>
    <p class="muted">${esc(c.vacanciesNote)}</p>
  </div>
  <ul class="vac" data-stagger>
    ${c.vacancies.map((v) => `<li><a class="vac-a" href="#apply"><span class="vac-t">${esc(v.title)}</span><span class="vac-m">${esc(v.loc)}</span><span class="vac-m">${esc(v.emp)}</span><span class="vac-i" aria-hidden="true">${icon.right}</span></a></li>`).join("\n    ")}
  </ul>
</div>`)}
${sec(ledger(`<h2 class="h2">${esc(c.applyTitle)}</h2>`,
  `<p class="lead lead--s">${esc(c.applyBefore)} ${mailStub(ctx, c.applyMail)} ${esc(c.applyAfter)}</p>
   <p class="muted small">${esc(c.applyPrivacy)}</p>`), "", "apply")}
`;
  }

  function partnersPage(ctx) {
    const { t } = ctx, p = t.partners;
    return `${pageHead(ctx, p, HEAD_ILL.partners)}
${sec(`<div class="wrap">
  <div class="sec-head"><h2 class="h2">${esc(p.stepsTitle)}</h2></div>
  <div class="steps-wrap" data-steps>
    <span class="steps-line" aria-hidden="true"></span>
    <ol class="steps">${p.steps.map(([h, x], i) => `<li><span class="steps-n num">${i + 1}</span><span class="steps-t">${esc(h)}</span><span class="steps-x">${esc(x)}</span></li>`).join("")}</ol>
  </div>
</div>`)}
${sec(ledger(`<h2 class="h2">${esc(p.reqTitle)}</h2>`, ticks(p.req)))}
${sec(ledger(`<h2 class="h2">${esc(p.tendersTitle)}</h2>`,
  `<ul class="docs docs--tenders" data-stagger>${p.tenders.map((x) => `<li class="doc"><a class="doc-a" href="#" data-stub="${attr(t.stubs.file)}">
      <span class="doc-date num">${esc(x.until)}</span>
      <span class="doc-main">${icon.file}<span><span class="doc-title">${esc(x.title)}</span><span class="doc-type">${esc(x.kind)}</span></span></span>
      <span class="doc-file">${esc(x.link)}</span>
      <span class="doc-dl" aria-hidden="true">${icon.down}</span>
    </a></li>`).join("")}</ul>
   <p class="muted small mt">${esc(p.tendersMailBefore)} ${mailStub(ctx, p.tendersMail)}.</p>`), "", "tenders")}
`;
  }

  function contactsPage(ctx) {
    const { t } = ctx, c = t.contacts;
    return `${pageHead(ctx, c, HEAD_ILL.contacts)}
${sec(`<div class="wrap">
  <ul class="cells cells--3 contacts" data-stagger>
    <li class="cell">
      <h2 class="h3">${esc(c.officeTitle)}</h2>
      <p class="contact-addr">${esc(c.address)}<button class="copy" type="button" data-copy="${attr(c.address)}" aria-label="${attr(t.ui.copy + ": " + c.address)}">${icon.copy}</button></p>
      <p><a class="tel num" href="tel:${c.phoneHref}">${esc(c.phone)}</a></p>
      <p class="muted small">${esc(c.hours)}</p>
    </li>
    <li class="cell">
      <h2 class="h3">${esc(c.topicsTitle)}</h2>
      <dl class="topics">${c.topics.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${mailStub(ctx, v)}</dd></div>`).join("")}</dl>
    </li>
    <li class="cell cell--sky">
      <h2 class="h3">${esc(c.hotlineTitle)}</h2>
      <p>${esc(c.hotlineText)}</p>
      <p>${`<a class="link-arrow" href="#" data-stub="${attr(t.stubs.hotline)}"><span>${esc(c.hotlineLink)}</span>${icon.right}</a>`}</p>
    </li>
  </ul>
</div>`)}
`;
  }

  function privacyPage(ctx) {
    const { t } = ctx, p = t.privacy;
    return `${pageHead(ctx, { title: p.title }, null)}
${sec(`<div class="wrap"><div class="prose">${p.body.map((x) => `<p>${esc(x)}</p>`).join("")}</div></div>`, "sec--tight")}
`;
  }

  function pageRenderers() { return { home: homePage, about: aboutPage, operations: operationsPage, disclosure: disclosurePage, news: newsPage, careers: careersPage, partners: partnersPage, contacts: contactsPage, privacy: privacyPage }; }

  // ---------- збірка ----------
  for (const t of [uk, en]) {
    const other = t.code === "uk" ? en : uk;
    const prefix = (code) => (code === "en" ? "en/" : "");

    const make = (rel, pageKey, body, opts = {}) => {
      const out = prefix(t.code) + rel;
      const depth = out.split("/").length - 1;
      const base = "../".repeat(depth);
      const ctx = {
        t, other, base, pageKey,
        href: (r, code = t.code) => base + prefix(code) + r,
        page: (key, code = t.code) => base + prefix(code) + fileOf(key),
        asset: (p) => base + "assets/" + p,
      };
      files.push([out, layout(ctx, typeof body === "function" ? body(ctx) : body, { ...opts, rel })]);
    };

    for (const key of PAGES) make(fileOf(key), key, (ctx) => pageRenderers()[key](ctx, ill));
    for (const item of t.news) make(`news/${item.id}.html`, "article", (ctx) => article(ctx, item), { title: item.t, description: item.x, altRel: `news/${item.id}.html` });
  }
  return files;
}
