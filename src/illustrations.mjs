// Технічні креслення сайту. Кожне креслення — функція, що повертає inline SVG.
// Шари всередині SVG (JS анімує їх по черзі):
//   .ill-fill  — заливки, штрихування (проявляються)
//   .ill-lines — основний контур (малюється лінією)
//   .ill-dims  — розмірні лінії та виноски (малюються після контуру)
//   .ill-text  — підписи (проявляються в кінці)

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (v) => Math.round(v * 100) / 100;
let UID = 0;

class Sheet {
  constructor() {
    this.F = []; this.L = []; this.D = []; this.T = []; this.defs = [];
    this.uid = "i" + (++UID);
  }
  _push(g, s) { (this[g || "L"]).push(s); return this; }
  _cls(o) { return o && o.cls ? ` class="${o.cls}"` : ""; }
  rect(x, y, w, h, o = {}) {
    return this._push(o.g, `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${o.rx ? ` rx="${o.rx}"` : ""}${this._cls(o)}${o.fill ? ` fill="${o.fill}"` : ""}${o.tr ? ` transform="${o.tr}"` : ""}/>`);
  }
  line(x1, y1, x2, y2, o = {}) {
    return this._push(o.g, `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"${this._cls(o)}/>`);
  }
  circle(cx, cy, r, o = {}) {
    return this._push(o.g, `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"${this._cls(o)}${o.fill ? ` fill="${o.fill}"` : ""}/>`);
  }
  ellipse(cx, cy, rx, ry, o = {}) {
    return this._push(o.g, `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"${this._cls(o)}/>`);
  }
  path(d, o = {}) {
    return this._push(o.g, `<path d="${d}"${this._cls(o)}${o.fill ? ` fill="${o.fill}"` : ""}${o.tr ? ` transform="${o.tr}"` : ""}${o.attrs || ""}/>`);
  }
  text(x, y, s, o = {}) {
    const a = o.anchor ? ` text-anchor="${o.anchor}"` : "";
    const tr = o.rotate ? ` transform="rotate(${o.rotate} ${n(x)} ${n(y)})"` : "";
    return this._push("T", `<text x="${n(x)}" y="${n(y)}"${a}${tr}${this._cls(o)}>${esc(s)}</text>`);
  }
  tick(x, y) { return `M${n(x - 3)} ${n(y + 3)}L${n(x + 3)} ${n(y - 3)}`; }
  // горизонтальний розмір
  dimH(x1, x2, y, label, o = {}) {
    let d = `M${n(x1)} ${n(y)}L${n(x2)} ${n(y)}` + this.tick(x1, y) + this.tick(x2, y);
    if (o.from != null) d += `M${n(x1)} ${n(o.from)}L${n(x1)} ${n(y + (y > o.from ? 4 : -4))}M${n(x2)} ${n(o.from2 ?? o.from)}L${n(x2)} ${n(y + (y > (o.from2 ?? o.from) ? 4 : -4))}`;
    this.path(d, { g: "D" });
    if (label) this.text((x1 + x2) / 2, y - 5, label, { anchor: "middle", cls: "dim-t" });
    return this;
  }
  // вертикальний розмір
  dimV(x, y1, y2, label, o = {}) {
    let d = `M${n(x)} ${n(y1)}L${n(x)} ${n(y2)}` + this.tick(x, y1) + this.tick(x, y2);
    if (o.from != null) d += `M${n(o.from)} ${n(y1)}L${n(x + (x > o.from ? 4 : -4))} ${n(y1)}M${n(o.from2 ?? o.from)} ${n(y2)}L${n(x + (x > (o.from2 ?? o.from) ? 4 : -4))} ${n(y2)}`;
    this.path(d, { g: "D" });
    if (label) this.text(x - 5, (y1 + y2) / 2, label, { anchor: "middle", rotate: -90, cls: "dim-t" });
    return this;
  }
  // виноска: точка на деталі → злам → підпис
  callout(x, y, x2, y2, label, side = "right") {
    const sh = side === "right" ? 12 : -12;
    this.circle(x, y, 2.2, { g: "D", cls: "dot" });
    this.path(`M${n(x)} ${n(y)}L${n(x2)} ${n(y2)}L${n(x2 + sh)} ${n(y2)}`, { g: "D" });
    this.text(x2 + sh + (side === "right" ? 5 : -5), y2 + 4, label, { anchor: side === "right" ? "start" : "end", cls: "call-t" });
    return this;
  }
  ground(x1, x2, y, step = 9) {
    this.line(x1, y, x2, y);
    let d = "";
    for (let x = x1 + 6; x <= x2; x += step) d += `M${n(x)} ${n(y)}L${n(x - 6)} ${n(y + 6)}`;
    this.path(d, { cls: "thin" });
    return this;
  }
  hatchDef(name = "h", gap = 5, angle = 45) {
    const id = `${name}-${this.uid}`;
    this.defs.push(`<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><line x1="0" y1="0" x2="0" y2="${gap}"/></pattern>`);
    return `url(#${id})`;
  }
  dotsDef(name = "d", gap = 7, r = 0.9) {
    const id = `${name}-${this.uid}`;
    this.defs.push(`<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse"><circle cx="${gap / 2}" cy="${gap / 2}" r="${r}"/></pattern>`);
    return `url(#${id})`;
  }
  svg({ vb, name, label, compact, extraClass = "" }) {
    const role = label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true" focusable="false"`;
    return `<svg class="ill ill--${name}${compact ? " ill--compact" : ""}${extraClass ? " " + extraClass : ""}" viewBox="${vb}" ${role} xmlns="http://www.w3.org/2000/svg">` +
      (this.defs.length ? `<defs>${this.defs.join("")}</defs>` : "") +
      `<g class="ill-fill">${this.F.join("")}</g>` +
      `<g class="ill-lines">${this.L.join("")}</g>` +
      (compact ? "" : `<g class="ill-dims">${this.D.join("")}</g><g class="ill-text">${this.T.join("")}</g>`) +
      `</svg>`;
  }
}

// ------------------------------------------------------------------
// Деталі, що повторюються
function flangeH(s, x, y, w, h = 10) { // горизонтальний фланець (для вертикальної арматури)
  s.rect(x, y, w, h);
  let d = "";
  for (let i = 1; i < 4; i++) { const bx = x + (w / 4) * i; d += `M${n(bx)} ${n(y)}L${n(bx)} ${n(y + h)}`; }
  s.path(d, { cls: "thin" });
}
function flangeV(s, x, y, w, h) { // вертикальний фланець (для горизонтальної труби)
  s.rect(x, y, w, h);
  let d = "";
  for (let i = 1; i < 4; i++) { const by = y + (h / 4) * i; d += `M${n(x)} ${n(by)}L${n(x + w)} ${n(by)}`; }
  s.path(d, { cls: "thin" });
}
function wheelFront(s, cx, cy, r) { // маховик, вид спереду
  s.circle(cx, cy, r);
  s.circle(cx, cy, r - 5, { cls: "thin" });
  s.circle(cx, cy, 4);
  let d = "";
  for (const a of [90, 210, 330]) {
    const rad = (a * Math.PI) / 180;
    d += `M${n(cx + Math.cos(rad) * 4)} ${n(cy - Math.sin(rad) * 4)}L${n(cx + Math.cos(rad) * (r - 5))} ${n(cy - Math.sin(rad) * (r - 5))}`;
  }
  s.path(d);
}
function breakLine(s, x, y1, y2) { // знак розриву труби
  const m = (y1 + y2) / 2;
  s.path(`M${n(x)} ${n(y1 - 4)}L${n(x)} ${n(m - 5)}L${n(x - 5)} ${n(m)}L${n(x + 5)} ${n(m + 2)}L${n(x)} ${n(m + 7)}L${n(x)} ${n(y2 + 4)}`, { cls: "thin" });
}

// ------------------------------------------------------------------
// 1. Фонтанна арматура
function wellhead(t, o = {}) {
  const L = t.ill.wellhead, s = new Sheet(), C = 240;
  s.ground(96, 384, 472);
  // колона під землею
  s.path(`M222 472L222 516M258 472L258 516`, { cls: "thin" });
  s.path(`M234 472L234 516M246 472L246 516`, { cls: "thin dash" });
  // колонна головка
  flangeH(s, 188, 462, 104, 10);
  s.rect(202, 432, 76, 30);
  flangeH(s, 186, 422, 108, 10);
  s.rect(150, 439, 52, 16); flangeV(s, 142, 431, 8, 32); s.rect(130, 441, 12, 12);
  // трубна головка
  s.rect(208, 388, 64, 34);
  flangeH(s, 192, 378, 96, 10);
  // корінні засувки
  flangeH(s, 196, 368, 88, 10); s.rect(210, 314, 60, 54); flangeH(s, 196, 304, 88, 10); wheelFront(s, C, 341, 22);
  flangeH(s, 196, 294, 88, 10); s.rect(210, 240, 60, 54); flangeH(s, 196, 230, 88, 10); wheelFront(s, C, 267, 22);
  // хрестовина
  flangeH(s, 190, 220, 100, 10); s.rect(208, 168, 64, 52); flangeH(s, 190, 158, 100, 10);
  s.rect(186, 180, 22, 28); s.rect(272, 180, 22, 28);
  // бокові (струнні) засувки
  for (const side of [-1, 1]) {
    const bx = side < 0 ? 134 : 302;
    flangeV(s, side < 0 ? 178 : 294, 172, 8, 44);
    s.rect(bx, 176, 44, 36);
    flangeV(s, side < 0 ? 126 : 346, 172, 8, 44);
    s.rect(bx + 10, 152, 24, 24);
    s.line(bx + 22, 152, bx + 22, 136);
    s.ellipse(bx + 22, 133, 18, 4);
    const x1 = side < 0 ? 70 : 354, x2 = side < 0 ? 126 : 410;
    s.path(`M${x1} 184L${x2} 184M${x1} 204L${x2} 204`);
    breakLine(s, side < 0 ? 70 : 410, 184, 204);
  }
  // буферна засувка
  flangeH(s, 196, 148, 88, 10); s.rect(210, 96, 60, 52); flangeH(s, 196, 86, 88, 10); wheelFront(s, C, 122, 20);
  // ковпак і манометр
  s.rect(218, 62, 44, 24); s.rect(226, 56, 28, 6);
  s.line(C, 56, C, 44); s.rect(234, 38, 12, 6);
  s.circle(C, 22, 16); s.circle(C, 22, 12, { cls: "thin" });
  s.line(C, 22, C + 8, 14, { cls: "accent" });
  // стрілка потоку
  s.path(`M372 194L398 194M392 189L398 194L392 199`, { g: "D" });
  // розміри і виноски
  s.dimV(70, 56, 472, "2 400", { from: 216, from2: 96 });
  s.callout(256, 22, 392, 22, L.gauge);
  s.callout(284, 91, 392, 74, L.swab);
  s.callout(290, 225, 392, 246, L.cross);
  s.callout(270, 300, 392, 300, L.master);
  s.callout(294, 427, 392, 427, L.head);
  return s.svg({ vb: o.compact ? "56 0 370 520" : "40 0 500 524", name: "wellhead", label: o.label, compact: o.compact });
}

// 2. Підйомна установка (щогла)
function mast(t, o = {}) {
  const L = t.ill.mast, s = new Sheet();
  const yb = 470, yt = 82;
  const xl = (y) => 160 + ((yb - y) / (yb - yt)) * 30;
  const xr = (y) => 260 - ((yb - y) / (yb - yt)) * 30;
  s.ground(24, 396, 560);
  // основа і підвишка
  s.rect(100, 530, 220, 14);
  s.rect(112, 544, 12, 16); s.rect(296, 544, 12, 16);
  s.rect(150, 470, 120, 60);
  s.path(`M150 470L270 530M270 470L150 530`, { cls: "thin" });
  s.rect(198, 548, 24, 12, { cls: "thin" });
  // ноги щогли
  s.path(`M160 ${yb}L190 ${yt}M260 ${yb}L230 ${yt}`);
  // решітка
  let d = "", k = 0;
  const ys = [];
  for (let y = yb; y >= yt; y -= 26) ys.push(y);
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    d += `M${n(xl(y))} ${y}L${n(xr(y))} ${y}`;
    if (i < ys.length - 1) {
      const y2 = ys[i + 1];
      d += k++ % 2 ? `M${n(xl(y))} ${y}L${n(xr(y2))} ${y2}` : `M${n(xr(y))} ${y}L${n(xl(y2))} ${y2}`;
    }
  }
  s.path(d, { cls: "thin" });
  // полатi верхового
  s.path(`M${n(xl(250))} 250L138 250L138 258L${n(xl(258))} 258`);
  // кронблок
  s.rect(180, 64, 60, 18); s.circle(197, 73, 6); s.circle(223, 73, 6);
  s.path(`M186 64L194 52L226 52L234 64`, { cls: "thin" });
  // талева система
  s.path(`M200 82L200 250M206 82L206 250M214 82L214 250M220 82L220 250`, { cls: "thin" });
  s.rect(194, 250, 32, 42, { rx: 6 });
  s.path(`M210 292L210 304C210 316 222 316 222 306`);
  // лебідка і ходовий кінець
  s.circle(130, 515, 12); s.circle(130, 515, 4);
  s.line(191, 73, 130, 503, { cls: "thin" });
  // відтяжка
  s.line(192, 96, 44, 560, { cls: "thin dash" });
  s.rect(38, 554, 12, 6);
  // розміри
  s.dimV(352, 52, 560, "24 000", { from: 240, from2: 320 });
  s.dimH(160, 260, 506, "2 400");
  if (o.labels !== false) {
    s.callout(240, 73, 290, 40, L.crown);
    s.callout(226, 271, 290, 220, L.block);
    s.callout(xr(380), 380, 290, 380, L.mast);
    s.callout(270, 500, 290, 470, L.base);
  }
  return s.svg({ vb: o.compact ? "20 40 390 528" : "20 30 380 540", name: "mast", label: o.label, compact: o.compact });
}

// 3. Газопоршнева установка
function genset(t, o = {}) {
  const L = t.ill.genset, s = new Sheet();
  s.ground(20, 540, 300);
  // рама
  s.rect(60, 280, 400, 20); s.path(`M60 286L460 286M60 294L460 294`, { cls: "thin" });
  // контейнер
  s.rect(70, 150, 380, 130);
  let d = "";
  for (let x = 236; x <= 350; x += 12) d += `M${x} 158L${x} 272`;
  s.path(d, { cls: "thin" });
  s.rect(88, 176, 58, 98); s.rect(152, 176, 58, 98);
  s.path(`M138 222L138 234M160 222L160 234`);
  // жалюзі
  s.rect(364, 172, 70, 46);
  d = ""; for (let y = 180; y < 216; y += 6) d += `M370 ${y}L428 ${y}`;
  s.path(d, { cls: "thin" });
  // радіатор
  s.rect(300, 108, 140, 42);
  s.circle(338, 129, 14); s.circle(402, 129, 14);
  for (const cx of [338, 402]) s.path(`M${cx} 129L${cx} 117M${cx} 129L${cx + 10} 135M${cx} 129L${cx - 10} 135`, { cls: "thin" });
  // вихлоп
  s.rect(96, 90, 28, 60, { rx: 4 }); s.rect(104, 32, 12, 58);
  s.path(`M98 34L110 22L122 34`);
  // підведення газу
  s.path(`M20 246L66 246M20 256L66 256`); flangeV(s, 66, 240, 6, 22);
  s.path(`M26 232L50 232M44 227L50 232L44 237`, { g: "D" });
  // трансформатор і кабель
  s.path(`M450 200L470 200`);
  s.rect(470, 176, 52, 104);
  d = ""; for (let y = 190; y < 270; y += 10) d += `M476 ${y}L516 ${y}`;
  s.path(d, { cls: "thin" });
  s.path(`M482 176L482 160M496 176L496 160M510 176L510 160`);
  s.circle(482, 156, 4); s.circle(496, 156, 4); s.circle(510, 156, 4);
  s.path(`M528 120L516 140L530 140L518 160`, { g: "D" });
  s.dimH(60, 460, 324, "12 000", { from: 300 });
  s.text(32, 222, L.gas, { cls: "call-t" });
  s.text(540, 112, L.power, { anchor: "end", cls: "call-t" });
  s.callout(116, 60, 170, 40, L.stack);
  s.callout(440, 112, 470, 82, L.cooler);
  s.callout(180, 150, 180, 72, L.unit);
  return s.svg({ vb: o.compact ? "14 14 530 320" : "10 10 548 330", name: "genset", label: o.label, compact: o.compact });
}

// 4. Вузол обліку газу
function metering(t, o = {}) {
  const L = t.ill.metering, s = new Sheet();
  s.ground(20, 540, 250);
  // труба
  s.path(`M20 156L540 156M20 184L540 184`);
  for (const x of [110, 200, 290, 380, 470]) flangeV(s, x - 4, 144, 8, 52);
  // фільтр
  s.rect(134, 106, 42, 104, { rx: 14 });
  s.path(`M140 130L170 130M140 186L170 186`, { cls: "thin" });
  s.rect(146, 94, 18, 12);
  // лічильник
  s.rect(302, 146, 66, 48, { rx: 4 });
  s.rect(316, 110, 38, 36);
  s.rect(322, 117, 26, 13, { cls: "accent" });
  s.path(`M335 146L335 138`, { cls: "thin" });
  // засувка
  s.rect(394, 150, 62, 40);
  s.rect(412, 112, 26, 38);
  s.line(425, 112, 425, 92);
  s.ellipse(425, 89, 24, 5);
  // опори
  for (const x of [64, 250, 514]) {
    s.path(`M${x - 18} 184C${x - 18} 196 ${x + 18} 196 ${x + 18} 184`, { cls: "thin" });
    s.path(`M${x} 192L${x} 244M${x - 14} 244L${x + 14} 244`);
  }
  // потік
  s.path(`M36 170L84 170M78 165L84 170L78 175`, { g: "D" });
  s.path(`M482 170L530 170M524 165L530 170L524 175`, { g: "D" });
  s.text(36, 144, L.flow, { cls: "call-t" });
  s.callout(155, 94, 155, 60, L.filter, "right");
  s.callout(335, 110, 335, 60, L.meter, "right");
  s.callout(440, 89, 470, 60, L.valve, "right");
  s.dimH(110, 470, 270, "3 600", { from: 200 });
  return s.svg({ vb: o.compact ? "14 40 530 228" : "10 30 548 256", name: "metering", label: o.label, compact: o.compact });
}

// 5. Конструкція свердловини
function well(t, o = {}) {
  const L = t.ill.well, s = new Sheet(), C = 180;
  const hatch = s.hatchDef("hw", 5, 45);
  const dots = s.dotsDef("dw", 6, 0.9);
  // пласти (тонкі межі)
  s.path(`M20 150L340 150M20 262L340 262M20 420L340 420`, { cls: "thin dash" });
  // газоносний пласт
  s.path(`M20 500C90 494 260 506 340 498L340 566C260 572 90 562 20 568Z`, { g: "F", cls: "s" });
  s.path(`M20 500C90 494 260 506 340 498L340 566C260 572 90 562 20 568Z`, { g: "F", fill: dots, cls: "pat" });
  s.path(`M20 500C90 494 260 506 340 498M20 568C90 562 260 572 340 566`, { cls: "thin" });
  s.ground(52, 340, 60);
  // колони: [півширина, низ]
  const cs = [[46, 110], [36, 200], [26, 360], [17, 540]];
  let prev = 60;
  cs.forEach(([w, b], i) => {
    // цементне кільце
    s.rect(C - w - 7, prev, 7, b - prev, { g: "F", fill: hatch, cls: "pat" });
    s.rect(C + w, prev, 7, b - prev, { g: "F", fill: hatch, cls: "pat" });
    s.path(`M${C - w - 7} ${prev}L${C - w - 7} ${b}M${C + w + 7} ${prev}L${C + w + 7} ${b}`, { cls: "thin" });
    // колона з башмаком
    s.path(`M${C - w} 52L${C - w} ${b}L${C - w + 5} ${b - 6}M${C + w} 52L${C + w} ${b}L${C + w - 5} ${b - 6}`);
    prev = b;
  });
  // НКТ і пакер
  s.path(`M${C - 7} 30L${C - 7} 500M${C + 7} 30L${C + 7} 500`);
  s.rect(C - 17, 476, 10, 14, { g: "F", fill: hatch, cls: "pat" });
  s.rect(C + 7, 476, 10, 14, { g: "F", fill: hatch, cls: "pat" });
  s.rect(C - 17, 476, 10, 14); s.rect(C + 7, 476, 10, 14);
  // гирло
  s.rect(C - 26, 40, 52, 12); s.rect(C - 14, 24, 28, 16);
  // перфорація
  let d = "";
  for (const y of [512, 522, 532, 542, 552]) d += `M${C - 17} ${y}L${C - 34} ${y}M${C + 17} ${y}L${C + 34} ${y}`;
  s.path(d, { cls: "accent" });
  // шкала глибин
  s.line(40, 60, 40, 560, { g: "D" });
  const ticks = [[60, "0"], [110, "30"], [200, "400"], [360, "2 000"], [540, "5 000"]];
  ticks.forEach(([y, lab]) => { s.path(`M36 ${y}L44 ${y}`, { g: "D" }); s.text(34, y + 4, lab, { anchor: "end", cls: "dim-t" }); });
  s.text(40, 40, L.depth, { anchor: "middle", cls: "dim-t" });
  // виноски
  s.callout(C + 46, 84, 268, 84, L.conductor);
  s.callout(C + 36, 136, 268, 136, L.surface);
  s.callout(C + 40, 186, 268, 186, L.cement);
  s.callout(C + 26, 300, 268, 300, L.inter);
  s.callout(C + 7, 396, 268, 396, L.tubing);
  s.callout(C + 17, 452, 268, 452, L.prod);
  s.callout(C + 34, 532, 268, 532, L.perf);
  return s.svg({ vb: o.compact ? "10 10 340 570" : "0 10 420 570", name: "well", label: o.label, compact: o.compact });
}

// 6. Архів звітності
function archive(t, o = {}) {
  const L = t.ill.archive, s = new Sheet();
  s.rect(40, 290, 440, 10); s.path(`M48 300L48 316M472 300L472 316`);
  const hs = [178, 192, 184, 196, 188, 200];
  L.years.forEach((yr, i) => {
    const x = 62 + i * 62, h = hs[i], y = 290 - h, last = i === L.years.length - 1;
    const tr = last ? `rotate(-7 ${x + 52} 290)` : "";
    if (last) s.rect(x, y, 52, h, { g: "F", cls: "s", rx: 3, tr });
    s.rect(x, y, 52, h, { rx: 3, tr, cls: last ? "accent" : "" });
    s.rect(x + 10, y + 22, 32, 52, { tr, cls: "thin" });
    s.circle(x + 26, 262, 8);
    s.path(`M${x + 6} ${y}L${x + 6} 290`, { cls: "thin", tr });
    s.text(x + 26, y + 52, yr, { anchor: "middle", cls: last ? "call-t strong" : "call-t" });
    if (last) s.T[s.T.length - 1] = s.T[s.T.length - 1].replace("<text ", `<text transform="${tr}" `);
  });
  s.dimH(62, 424, 68, L.span, { from: 96, from2: 90 });
  // аркуш звіту
  const tr = "rotate(5 450 210)";
  s.path(`M410 150L470 150L486 166L486 276L410 276Z`, { g: "F", cls: "w", tr });
  s.path(`M410 150L470 150L486 166L486 276L410 276Z M470 150L470 166L486 166`, { tr });
  let d = ""; for (let y = 178; y < 214; y += 8) d += `M420 ${y}L${y === 178 ? 460 : 476} ${y}`;
  s.path(d, { cls: "thin", tr });
  s.path(`M422 262L422 248M434 262L434 240M446 262L446 230M458 262L458 236M470 262L470 222`, { cls: "accent", tr });
  s.callout(452, 268, 452, 318, L.doc, "left");
  return s.svg({ vb: o.compact ? "30 40 470 284" : "26 40 480 300", name: "archive", label: o.label, compact: o.compact });
}

// 7. Манометр
function gauge(t, o = {}) {
  const L = t.ill.gauge, s = new Sheet(), cx = 180, cy = 170;
  const pt = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const ang = (v) => ((135 + (v / 10) * 270) * Math.PI) / 180;
  s.circle(cx, cy, 128); s.circle(cx, cy, 118, { cls: "thin" });
  let maj = "", min = "";
  for (let v = 0; v <= 10; v += 0.5) {
    const a = ang(v), major = Number.isInteger(v);
    const [x1, y1] = pt(a, 106), [x2, y2] = pt(a, major ? 90 : 98);
    (major ? (maj += `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`) : (min += `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`));
    if (major) { const [tx, ty] = pt(a, 74); s.text(tx, ty + 4, String(v), { anchor: "middle", cls: "dim-t big" }); }
  }
  s.path(maj); s.path(min, { cls: "thin" });
  // робоча зона
  const [ax, ay] = pt(ang(7.5), 110), [bx, by] = pt(ang(10), 110);
  s.path(`M${n(ax)} ${n(ay)}A110 110 0 0 1 ${n(bx)} ${n(by)}`, { cls: "accent wide" });
  s.text(cx, cy + 52, L.unit, { anchor: "middle", cls: "call-t" });
  // стрілка
  s.path(`M${cx - 5} ${cy}L${cx} ${cy - 98}L${cx + 5} ${cy}Z`, { cls: "ill-needle accent-fill", attrs: ` data-cx="${cx}" data-cy="${cy}"` });
  s.circle(cx, cy, 9); s.circle(cx, cy, 3);
  // штуцер
  s.rect(cx - 14, 298, 28, 20);
  s.path(`M${cx - 32} 318L${cx + 32} 318L${cx + 32} 344L${cx - 32} 344Z M${cx - 12} 318L${cx - 12} 344M${cx + 12} 318L${cx + 12} 344`);
  s.rect(cx - 16, 344, 32, 40);
  let d = ""; for (let y = 350; y < 382; y += 6) d += `M${cx - 16} ${y + 4}L${cx + 16} ${y}`;
  s.path(d, { cls: "thin" });
  s.dimH(cx - 128, cx + 128, 22, "Ø 250", { from: cy, from2: cy });
  s.dimV(cx + 160, 344, 384, "M20×1,5", { from: cx + 16 });
  return s.svg({ vb: o.compact ? "40 30 280 360" : "36 0 316 400", name: "gauge", label: o.label, compact: o.compact });
}

// 8. Захисна каска
function helmet(t, o = {}) {
  const L = t.ill.helmet, s = new Sheet();
  // внутрішнє оснащення
  s.path(`M150 234C160 272 204 292 280 292C352 292 398 272 410 234`, { cls: "thin dash" });
  s.path(`M176 234C186 258 222 270 280 270C338 270 374 258 384 234`, { cls: "thin dash" });
  // підборідний ремінець
  s.path(`M214 240C222 290 246 318 282 318C318 318 340 290 348 240`, { cls: "thin dash" });
  // корпус
  s.path(`M124 228C124 140 194 82 282 82C370 82 432 140 434 228`, { g: "F", cls: "s" });
  s.path(`M124 228C124 140 194 82 282 82C370 82 432 140 434 228`);
  s.path(`M170 226C172 160 220 104 282 100C344 104 392 160 396 226`, { cls: "thin" });
  s.path(`M224 98C246 90 318 90 340 98`, { cls: "thin" });
  s.path(`M282 82L282 100`, { cls: "thin" });
  // поля і козирок
  s.path(`M64 238C84 226 108 222 124 222L434 224C446 224 454 230 454 238C454 242 450 244 444 244L132 244C104 244 82 244 64 238Z`);
  s.rect(300, 208, 44, 10, { rx: 4 });
  s.path(`M196 162C206 150 222 144 238 144`, { cls: "thin" });
  s.dimH(124, 434, 40, "310", { from: 222, from2: 224 });
  s.dimV(24, 82, 244, "165", { from: 64 });
  s.callout(392, 120, 456, 92, L.shell);
  s.callout(82, 238, 70, 286, L.visor, "left");
  s.callout(390, 262, 452, 290, L.harness);
  s.callout(282, 318, 312, 344, L.strap);
  return s.svg({ vb: o.compact ? "50 70 420 270" : "0 20 560 340", name: "helmet", label: o.label, compact: o.compact });
}

// 9. Засувка клинова (вид з торця)
function valve(t, o = {}) {
  const L = t.ill.valve, s = new Sheet(), C = 220, cy = 370;
  // осьові
  s.path(`M70 ${cy}L370 ${cy}M${C} 20L${C} 520`, { cls: "thin center" });
  // маховик
  s.ellipse(C, 70, 82, 16); s.ellipse(C, 70, 72, 12, { cls: "thin" });
  s.ellipse(C, 70, 10, 4);
  s.path(`M${C - 10} 70L${C - 72} 70M${C + 10} 70L${C + 72} 70M${C - 6} 73L${C - 38} 81M${C + 6} 67L${C + 38} 59`, { cls: "thin" });
  // шпиндель
  s.path(`M${C - 5} 30L${C - 5} 160M${C + 5} 30L${C + 5} 160`);
  let d = ""; for (let y = 36; y < 58; y += 4) d += `M${C - 5} ${y + 3}L${C + 5} ${y}`;
  s.path(d, { cls: "thin" });
  // бугель
  s.path(`M184 172L196 96L244 96L256 172`);
  s.rect(200, 88, 40, 12);
  // кришка
  flangeH(s, 166, 172, 108, 12);
  s.path(`M178 184L184 236L256 236L262 184`);
  flangeH(s, 166, 236, 108, 12);
  // фланець корпуса
  s.circle(C, cy, 124);
  s.circle(C, cy, 102, { cls: "thin dash" });
  s.circle(C, cy, 80);
  s.circle(C, cy, 60, { g: "F", cls: "s" });
  s.circle(C, cy, 60);
  for (let i = 0; i < 12; i++) {
    const a = ((15 + i * 30) * Math.PI) / 180;
    s.circle(C + Math.cos(a) * 102, cy + Math.sin(a) * 102, 8);
  }
  // клин (наполовину відкрито)
  s.path(`M${C - 44} ${cy - 40}L${C + 44} ${cy - 40}L${C + 40} ${cy - 2}L${C - 40} ${cy - 2}Z`, { cls: "accent" });
  s.path(`M${C - 30} 248L${C - 30} ${cy - 40}M${C + 30} 248L${C + 30} ${cy - 40}`, { cls: "thin" });
  s.dimH(C - 124, C + 124, 530, "Ø 300", { from: cy, from2: cy });
  s.callout(C + 80, 72, 330, 40, L.wheel);
  s.callout(C + 5, 132, 330, 132, L.stem);
  s.callout(262, 210, 330, 210, L.bonnet);
  s.callout(C + 116, 320, 352, 300, L.flange);
  return s.svg({ vb: o.compact ? "86 10 268 500" : "60 10 380 540", name: "valve", label: o.label, compact: o.compact, extraClass: o.extraClass });
}

// 10. Локатор офісу
function locator(t, o = {}) {
  const L = t.ill.locator, s = new Sheet(), c = 210;
  s.path(`M30 ${c}L390 ${c}M${c} 30L${c} 390`, { cls: "thin center" });
  let d = "";
  for (let k = -150; k <= 150; k += 50) if (k) d += `M${c + k} 40L${c + k} 380M40 ${c + k}L380 ${c + k}`;
  s.path(d, { cls: "thin dot" });
  s.circle(c, c, 170); s.circle(c, c, 120, { cls: "thin" }); s.circle(c, c, 60, { cls: "thin" });
  d = "";
  for (let a = 0; a < 360; a += 10) {
    const r1 = 170, r2 = a % 30 ? 164 : 158, rad = (a * Math.PI) / 180;
    d += `M${n(c + Math.cos(rad) * r1)} ${n(c + Math.sin(rad) * r1)}L${n(c + Math.cos(rad) * r2)} ${n(c + Math.sin(rad) * r2)}`;
  }
  s.path(d, { cls: "thin" });
  // північ
  s.path(`M${c} 18L${c - 8} 38L${c} 33L${c + 8} 38Z`, { cls: "accent" });
  s.text(c + 14, 30, L.north, { cls: "call-t" });
  // мітка
  s.circle(c, c, 22, { g: "D", cls: "pulse" });
  s.circle(c, c, 7, { g: "F", cls: "b" });
  s.circle(c, c, 14);
  s.text(386, c - 8, L.lat, { anchor: "end", cls: "dim-t" });
  s.text(c + 8, 400, L.lon, { cls: "dim-t" });
  return s.svg({ vb: "10 0 400 416", name: "locator", label: o.label, compact: o.compact });
}

// 11. Розріз пластів (запасний варіант для 3D)
function strata(t, o = {}) {
  const layers = t.home.layers, s = new Sheet();
  const hs = [30, 56, 62, 54, 58, 44, 40, 42];
  const fills = ["#FFFFFF", "#EEF2FA", "#E2E9F7", "#D3DEF4", "#BFCFEE", "#A9BEE6", "#3A6BDC", "#24324A"];
  const pats = [s.dotsDef("p1", 8, 1.1), s.hatchDef("p2", 9, 0), s.dotsDef("p3", 6, 0.8), s.dotsDef("p4", 5, 0.9), s.hatchDef("p5", 7, 0), s.hatchDef("p6", 8, 90), s.dotsDef("p7", 8, 1.4), s.hatchDef("p8", 8, 45)];
  let y = 60;
  const x = 90, w = 170;
  layers.forEach((ly, i) => {
    const h = hs[i] * 1.12;
    s.rect(x, y, w, h, { g: "F", fill: fills[i] });
    s.rect(x, y, w, h, { g: "F", fill: pats[i], cls: i >= 6 ? "pat light" : "pat" });
    if (i) s.line(x, y, x + w, y, { cls: "thin" });
    s.line(x + w + 6, y + h / 2, x + w + 24, y + h / 2, { g: "D" });
    s.text(x + w + 30, y + h / 2 + 4, ly.name + (ly.note ? " — " + ly.note : ""), { cls: ly.key ? "call-t strong" : "call-t" });
    y += h;
  });
  s.rect(x, 60, w, y - 60);
  s.path(`M${x + w / 2} 32L${x + w / 2} ${60 + (30 + 56 + 62 + 54 + 58 + 44 + 20) * 1.12}`, { cls: "wide" });
  s.path(`M${x + w / 2 - 12} 60L${x + w / 2} 26L${x + w / 2 + 12} 60`);
  s.line(60, 60, 60, y, { g: "D" });
  ["0", "1000", "2000", "3000", "4000", "5000"].forEach((lab, i) => {
    const yy = 60 + ((y - 60) / 5) * i;
    s.path(`M56 ${n(yy)}L64 ${n(yy)}`, { g: "D" });
    s.text(52, yy + 4, i ? lab : `0 ${t.home.depthUnit}`, { anchor: "end", cls: "dim-t" });
  });
  return s.svg({ vb: "0 10 520 " + (y + 10), name: "strata", label: o.label });
}

// 12. Схема «від пласта до споживача»
function flow(t, o = {}) {
  const s = new Sheet();
  const dots = s.dotsDef("fd", 7, 1.1);
  // пласт
  const lens = `M30 292C120 260 330 258 430 284C440 300 430 316 420 322C320 340 120 340 36 322C26 312 24 300 30 292Z`;
  s.path(lens, { g: "F", cls: "s" });
  s.path(lens, { g: "F", fill: dots, cls: "pat" });
  s.path(lens);
  s.path(`M30 210C200 200 420 220 520 212M30 246C200 238 400 252 560 246M40 356C240 350 420 362 560 356`, { cls: "thin dash" });
  s.ground(30, 1170, 150, 12);
  // свердловина
  s.path(`M354 300L354 150M366 300L366 150`);
  s.rect(346, 128, 28, 22); s.rect(342, 112, 36, 16); s.rect(350, 98, 20, 14);
  // трубопровід до установки підготовки
  s.path(`M378 116L540 116M378 126L540 126`);
  // сепаратор
  s.rect(540, 92, 130, 56, { rx: 28 });
  s.path(`M570 148L560 150M640 148L650 150`, { cls: "thin" });
  s.path(`M556 148L556 150M654 148L654 150`);
  s.path(`M605 92L605 72L700 72`);
  // колона осушення
  s.rect(700, 40, 34, 110, { rx: 14 });
  s.path(`M706 70L728 70M706 110L728 110`, { cls: "thin" });
  s.path(`M734 120L820 120M734 130L820 130`);
  // вузол обліку
  s.rect(820, 108, 44, 34, { rx: 3 }); s.rect(830, 86, 24, 22); s.rect(834, 92, 16, 8, { cls: "accent" });
  s.path(`M864 120L980 120M864 130L980 130`);
  // розгалуження: генерація і споживач
  s.path(`M980 120L1090 120M980 130L1090 130M986 120L986 74L1004 74M996 120L996 84L1004 84`);
  s.rect(1004, 50, 66, 42); s.rect(1052, 26, 10, 24);
  s.path(`M1080 42L1072 56L1084 56L1076 70`, { g: "D" });
  // споживач (цех)
  s.path(`M1090 150L1090 90L1110 70L1110 90L1130 70L1130 90L1150 70L1150 90L1166 90L1166 150`);
  s.rect(1112, 112, 18, 38, { cls: "thin" });
  // маркери етапів
  [120, 360, 600, 840, 1080].forEach((x, i) => {
    const top = [330, 300, 150, 150, 150][i];
    s.path(`M${x} 352L${x} ${top}`, { g: "D", cls: "dash" });
    s.circle(x, 370, 15, { g: "D", cls: "mk" });
    s.text(x, 375, String(i + 1), { anchor: "middle", cls: "mk-t" });
  });
  // траса газу для анімації потоку
  s.path(`M360 296L360 121L540 121M670 121L700 121M734 125L820 125M864 125L1090 125`, { g: "D", cls: "ill-flow" });
  return s.svg({ vb: "0 0 1200 400", name: "flow", label: o.label });
}

export const illustrations = { wellhead, mast, genset, metering, well, archive, gauge, helmet, valve, locator, strata, flow };
export function ill(name, t, opts = {}) {
  const fn = illustrations[name];
  if (!fn) throw new Error("Unknown illustration " + name);
  return fn(t, opts);
}
