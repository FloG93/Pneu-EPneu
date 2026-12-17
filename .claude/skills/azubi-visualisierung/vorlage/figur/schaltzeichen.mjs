// Directional-valve symbols after ISO 1219-1, drawn as SVG.
//
// The module knows nothing about one particular valve: it draws whatever the
// `art` description says — how many fields, which ports are joined in each
// field, which ports sit below and above. A 3/2 or 5/3 is a different
// description, not different code.
//
// How to read the symbol: every field is one switching position. The ports
// are fixed to the housing and stand under and over ONE field — the one that
// is active. Switching slides the whole row of fields (with the actuations
// attached to it) until the other field stands over the ports.
//
// The only writing in the drawing: the port numbers and the pilot numbers.

/**
 * 5/2 valve. Field 0 (left) is position 14, field 1 (right) position 12.
 * A pair is `[from, to]`: the arrow runs from the first port to the second.
 * `unten` and `oben` list the ports along the bottom and top edge; `zufuhr`
 * is the supply port: paths leaving it are drawn strong, all others pale.
 */
export const VENTIL_5_2 = { felder: [[[1, 4], [2, 3]], [[1, 2], [4, 5]]], unten: [5, 1, 3], oben: [4, 2], zufuhr: 1, steuer: [14, 12] };

/**
 * 3/2 valves. Field 0 is the actuated position, field 1 the rest position
 * (spring side). `steuer` lists the pilot numbers left and right of the row:
 * `null` = no pilot number there (the spring side).
 * NC: closed in rest (2 vented), signal 12 connects 1→2.
 * NO: open in rest (1→2), signal 10 vents 2.
 */
export const VENTIL_3_2_NC = { felder: [[[1, 2]], [[2, 3]]], unten: [1, 3], oben: [2], zufuhr: 1, steuer: [12, null] };
export const VENTIL_3_2_NO = { felder: [[[2, 3]], [[1, 2]]], unten: [1, 3], oben: [2], zufuhr: 1, steuer: [10, null] };

const STRICH = 1.6;

const zahl = (x) => String(Math.round(x * 100) / 100);

/** Horizontal position of a port inside a field, as a fraction of the field. */
function anschlussBruchteil(art, nr) {
  for (const reihe of [art.unten, art.oben]) {
    const i = reihe.indexOf(nr);
    if (i >= 0) return { x: (i + 0.5) / reihe.length, unten: reihe === art.unten };
  }
  throw new Error(`Anschluss ${nr} steht weder unten noch oben`);
}

/** A filled arrow head at (x, y) pointing along (dx, dy). */
function spitze(x, y, dx, dy, l, b) {
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n, uy = dy / n;
  const bx = x - ux * l, by = y - uy * l;
  return `M${zahl(x)} ${zahl(y)}L${zahl(bx - uy * b)} ${zahl(by + ux * b)}L${zahl(bx + uy * b)} ${zahl(by - ux * b)}Z`;
}

function pfeil(art, paar, x0, yUnten, yOben, f) {
  const [von, nach] = paar;
  const a = anschlussBruchteil(art, von), b = anschlussBruchteil(art, nach);
  const ax = x0 + a.x * f, ay = a.unten ? yUnten : yOben;
  const bx = x0 + b.x * f, by = b.unten ? yUnten : yOben;
  const rolle = von === art.zufuhr ? "druck" : "abluft";
  const d = `M${zahl(ax)} ${zahl(ay)}L${zahl(bx)} ${zahl(by)}${spitze(bx, by, bx - ax, by - ay, f * 0.17, f * 0.06)}`;
  return `<path class="sz-weg" data-weg="${von}-${nach}" data-rolle="${rolle}" d="${d}" fill="currentColor" stroke="currentColor" stroke-width="${STRICH}" stroke-linejoin="miter"/>`;
}

/** A blocked port: a short stub with a bar across it, the "T". */
function sperre(art, nr, x0, yUnten, yOben, f) {
  const p = anschlussBruchteil(art, nr);
  const x = x0 + p.x * f;
  const richtung = p.unten ? -1 : 1;
  const y0 = p.unten ? yUnten : yOben;
  const y1 = y0 + richtung * f * 0.14;
  const w = f * 0.09;
  return `<path class="sz-sperre" data-sperre="${nr}" d="M${zahl(x)} ${zahl(y0)}L${zahl(x)} ${zahl(y1)}M${zahl(x - w)} ${zahl(y1)}L${zahl(x + w)} ${zahl(y1)}" fill="none" stroke="currentColor" stroke-width="${STRICH}"/>`;
}

/**
 * One actuation, attached to the outer edge of a field. `seite` is "links" or
 * "rechts"; `xKante` is the x of that edge, `yMitte` the height of its middle.
 */
function betaetigung(seite, art, xKante, yMitte, f, nummer) {
  const r = seite === "links" ? -1 : 1;
  const lang = f * 0.8;
  const attr = `class="sz-betaetigung" data-seite="${seite}" data-art="${art}"`;
  if (art === "feder") {
    // Zigzag with four peaks between two straight stubs.
    const stub = lang * 0.15, zick = lang - 2 * stub, h = f * 0.11;
    let d = `M${zahl(xKante)} ${zahl(yMitte)}L${zahl(xKante + r * stub)} ${zahl(yMitte)}`;
    for (let i = 0; i < 8; i += 1) {
      const x = xKante + r * (stub + (zick * (i + 0.5)) / 8);
      d += `L${zahl(x)} ${zahl(yMitte + (i % 2 === 0 ? -h : h))}`;
    }
    d += `L${zahl(xKante + r * (lang - stub))} ${zahl(yMitte)}L${zahl(xKante + r * lang)} ${zahl(yMitte)}`;
    return `<g ${attr}><path d="${d}" fill="none" stroke="currentColor" stroke-width="${STRICH}" stroke-linejoin="round"/></g>`;
  }
  if (art === "taster") {
    // Push button (ISO 1219-1 Druckknopf): a short stub out of the field that ends in a
    // half circle, the flat side at the stub's end, the bulge pointing away from the valve.
    const stub = lang * 0.55, rad = f * 0.14;
    const xe = xKante + r * stub;
    const d = `M${zahl(xKante)} ${zahl(yMitte)}L${zahl(xe)} ${zahl(yMitte)}`
      + `M${zahl(xe)} ${zahl(yMitte - rad)}A${zahl(rad)} ${zahl(rad)} 0 0 ${r > 0 ? 1 : 0} ${zahl(xe)} ${zahl(yMitte + rad)}Z`;
    return `<g ${attr}><path d="${d}" fill="none" stroke="currentColor" stroke-width="${STRICH}" stroke-linejoin="round"/></g>`;
  }
  if (art === "steuerdreieck") {
    // Pilot signal that comes from a line of the circuit (time delay valve): a short stub out of the field, an open triangle
    // pointing at the field, then a solid line out. The page's runtime joins that line to the circuit, so it has no number.
    const spitzeX = xKante + r * f * 0.14, basis = spitzeX + r * f * 0.24, hb = f * 0.12;
    const d = `M${zahl(xKante)} ${zahl(yMitte)}L${zahl(spitzeX)} ${zahl(yMitte)}`
      + `M${zahl(spitzeX)} ${zahl(yMitte)}L${zahl(basis)} ${zahl(yMitte - hb)}L${zahl(basis)} ${zahl(yMitte + hb)}Z`
      + `M${zahl(basis)} ${zahl(yMitte)}L${zahl(xKante + r * lang)} ${zahl(yMitte)}`;
    return `<g ${attr}><path d="${d}" fill="none" stroke="currentColor" stroke-width="${STRICH}" stroke-linejoin="miter"/></g>`;
  }
  // Pneumatic: a filled triangle pointing at the field, a dashed pilot line out.
  const tl = f * 0.2, tb = f * 0.1;
  const tri = `M${zahl(xKante)} ${zahl(yMitte)}L${zahl(xKante + r * tl)} ${zahl(yMitte - tb)}L${zahl(xKante + r * tl)} ${zahl(yMitte + tb)}Z`;
  const linie = `M${zahl(xKante + r * tl)} ${zahl(yMitte)}L${zahl(xKante + r * lang)} ${zahl(yMitte)}`;
  const tx = xKante + r * lang * 0.62;
  const beschriftung = nummer == null ? ""
    : `<text class="sz-text" x="${zahl(tx)}" y="${zahl(yMitte - f * 0.1)}" text-anchor="middle" font-size="${zahl(f * 0.2)}" fill="currentColor">${nummer}</text>`;
  return `<g ${attr}><path d="${tri}" fill="currentColor" stroke="currentColor" stroke-width="${STRICH}" stroke-linejoin="miter"/>`
    + `<path d="${linie}" fill="none" stroke="currentColor" stroke-width="${STRICH}" stroke-dasharray="${zahl(f * 0.08)} ${zahl(f * 0.06)}"/>`
    + `${beschriftung}</g>`;
}

/**
 * The symbol of a directional valve as an SVG string.
 * `links`/`rechts`: "pneumatisch" or "feder". `feld`: edge of one field in px.
 * The viewBox is wide enough for both end positions of the sliding row.
 */
export function wegeventilSymbol(art, { links = "pneumatisch", rechts = "feder", feld = 60 } = {}) {
  const f = feld;
  const n = art.felder.length;
  const anschl = f / 3;                 // length of a port line
  const rand = 4;
  const lang = f * 0.8;                 // length of an actuation
  const nummer = art.steuer ?? [];      // pilot numbers, left and right; null = none
  const tH = f * 0.2;                   // text height
  const yOben = rand + tH + 2 + anschl;
  const yUnten = yOben + f;
  const hoehe = Math.ceil(yUnten + anschl + tH + 2 + rand);
  // The ports stand over the slot at x0. At anteil 1 (no shift) field 0 is in
  // the slot and the row reaches to x0 + n·f + lang on the right; at anteil 0
  // the row is shifted left by (n−1)·f and reaches to x0 − (n−1)·f − lang on
  // the left. The viewBox spans both reaches plus a margin, so it holds the
  // whole symbol in either end position — and before the first symbolStellen.
  const x0 = rand + (n - 1) * f + lang;
  const breite = Math.ceil(x0 + n * f + lang + rand);

  const alle = [...art.unten, ...art.oben].sort((a, b) => a - b);
  const feldTeile = art.felder.map((paare, i) => {
    const fx = x0 + i * f;
    const benutzt = new Set(paare.flat());
    const gesperrt = alle.filter((p) => !benutzt.has(p));
    return `<g data-feld="${i}"><rect class="sz-rahmen" x="${zahl(fx)}" y="${zahl(yOben)}" width="${zahl(f)}" height="${zahl(f)}" fill="none" stroke="currentColor" stroke-width="${STRICH}"/>`
      + paare.map((p) => pfeil(art, p, fx, yUnten, yOben, f)).join("")
      + gesperrt.map((p) => sperre(art, p, fx, yUnten, yOben, f)).join("")
      + "</g>";
  });
  const mitteY = yOben + f / 2;
  const seitlich = betaetigung("links", links, x0, mitteY, f, nummer[0])
    + betaetigung("rechts", rechts, x0 + n * f, mitteY, f, nummer[1]);

  // Fixed ports: lines and numbers, not part of the sliding group.
  const feste = (reihe, unten) => reihe.map((nr, i) => {
    const x = x0 + ((i + 0.5) / reihe.length) * f;
    const y0 = unten ? yUnten : yOben;
    const y1 = unten ? yUnten + anschl : yOben - anschl;
    const ty = unten ? y1 + tH : y1 - 2;
    return `<g data-anschluss="${nr}"><path d="M${zahl(x)} ${zahl(y0)}L${zahl(x)} ${zahl(y1)}" fill="none" stroke="currentColor" stroke-width="${STRICH}"/>`
      + `<text class="sz-text" x="${zahl(x)}" y="${zahl(ty)}" text-anchor="middle" font-size="${zahl(tH)}" fill="currentColor">${nr}</text></g>`;
  }).join("");

  const text = (a) => (a === "feder" ? "Feder" : a === "taster" ? "Druckknopf" : "pneumatisch");
  const beschr = `Schaltzeichen ${alle.length}/${n}-Wegeventil, links ${text(links)}${links === "pneumatisch" && nummer[0] != null ? ` (${nummer[0]})` : ""}, rechts ${text(rechts)}${rechts === "pneumatisch" && nummer[1] != null ? ` (${nummer[1]})` : ""}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" data-feldbreite="${f}" color="currentColor">`
    + `<g data-felder>${feldTeile.join("")}${seitlich}</g><!--felder-->`
    + feste(art.unten, true) + feste(art.oben, false)
    + "</svg>";
  return { svg, breite, hoehe };
}

/**
 * The symbol of a single-acting cylinder with spring return: the housing, the
 * piston, the rod through the spring side, the one air port on the piston side
 * and the vent on the spring side. `feld` is the height of the housing in px.
 * Static; the viewBox holds all of it.
 */
export function zylinderSymbol({ feld = 60 } = {}) {
  const f = feld;
  const rand = 4, hoeheKasten = f * 0.7, laenge = f * 2.3;
  const x0 = rand + f * 0.35;                 // housing's left edge, the port stub stands left of it
  const y0 = rand + f * 0.2, ym = y0 + hoeheKasten / 2;
  const xKolben = x0 + laenge * 0.28, xEnde = x0 + laenge, xStange = xEnde + f * 0.55;
  const zick = 9, h = hoeheKasten * 0.2;
  let feder = `M${zahl(xKolben)} ${zahl(ym)}`;
  const a = xKolben + 3, b = xEnde - 3;
  for (let i = 0; i < zick; i += 1) feder += `L${zahl(a + ((b - a) * (i + 0.5)) / zick)} ${zahl(ym + (i % 2 === 0 ? -h : h))}`;
  feder += `L${zahl(xEnde)} ${zahl(ym)}`;
  const yAnschluss = y0 + hoeheKasten * 0.5, yEntl = y0 + hoeheKasten * 0.18;
  const breite = Math.ceil(xStange + rand), hoehe = Math.ceil(y0 + hoeheKasten + rand + 2);
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" `
    + `aria-label="Schaltzeichen einfachwirkender Zylinder mit Federrückstellung: ein Luftanschluss auf der Kolbenseite, Feder und Entlüftung auf der Stangenseite" color="currentColor">`
    + `<rect class="sz-rahmen" x="${zahl(x0)}" y="${zahl(y0)}" width="${zahl(laenge)}" height="${zahl(hoeheKasten)}" ${strich}/>`
    + `<path class="sz-kolben" d="M${zahl(xKolben)} ${zahl(y0)}L${zahl(xKolben)} ${zahl(y0 + hoeheKasten)}" ${strich} stroke-width="${STRICH * 1.6}"/>`
    + `<path class="sz-stange" d="M${zahl(xKolben)} ${zahl(ym)}L${zahl(xStange)} ${zahl(ym)}" ${strich}/>`
    + `<path class="sz-feder" d="${feder}" ${strich} stroke-linejoin="round"/>`
    + `<path class="sz-anschluss" d="M${zahl(rand)} ${zahl(yAnschluss)}L${zahl(x0)} ${zahl(yAnschluss)}" ${strich}/>`
    + `<path class="sz-entlueftung" d="M${zahl(xEnde)} ${zahl(yEntl)}L${zahl(xEnde + f * 0.16)} ${zahl(yEntl)}" ${strich}/>`
    + `</svg>`;
  return { svg, breite, hoehe };
}

/**
 * Styles for the symbol. Colours come only through CSS variables; the
 * fallbacks keep a bare page readable. The page sets --sz-stark and --sz-blass
 * to the two blues of figur/luft.mjs, so the symbol and the drawing agree.
 */
export const SYMBOL_CSS = `
.sz-symbol { color: var(--sz-strich, currentColor); overflow: visible; }
.sz-symbol .sz-rahmen, .sz-symbol .sz-sperre { stroke: var(--sz-strich, currentColor); }
.sz-symbol .sz-betaetigung { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-weg { color: var(--sz-strich, currentColor); stroke: currentColor; fill: currentColor; }
.sz-symbol .sz-weg.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-weg.blass { color: var(--sz-blass, #5a8cbf); }
.sz-symbol .sz-text { fill: var(--sz-strich, currentColor); font-family: inherit; font-weight: 600; }
.sz-symbol [data-felder] { transition: none; }
`;

/**
 * Runtime, inlined as a classic script. `symbolStellen(svgEl, anteil, offen)`
 * slides the row of fields: anteil 1 = field 0 over the ports, 0 = field 1.
 * `offen` is { a, b } as wegeOffen() gives it: a = how far the paths of field
 * 0 are open, b those of field 1, 0…1. An open path takes the strong tone when
 * it carries supply air, the pale tone when it carries exhaust air; a closed
 * one takes none.
 */
export const SYMBOL_LAUFZEIT = String.raw`
function symbolKlasse(weg, an, rolle) {
  weg.classList.remove("stark");
  weg.classList.remove("blass");
  if (an) weg.classList.add(rolle === "druck" ? "stark" : "blass");
}

function symbolStellen(svgEl, anteil, offen) {
  var gruppe = svgEl.querySelector("[data-felder]");
  if (!gruppe) return;
  var feld = Number(svgEl.getAttribute("data-feldbreite")) || 0;
  var t = Number(anteil);
  t = t > 1 ? 1 : t >= 0 ? t : 0;     // also catches a value that is not a number
  var schub = (-(1 - t) * feld) || 0; // no negative zero
  gruppe.setAttribute("transform", "translate(" + Math.round(schub * 100) / 100 + " 0)");
  var wege = svgEl.querySelectorAll("[data-weg]");
  for (var i = 0; i < wege.length; i += 1) {
    var weg = wege[i];
    var f = weg.closest("[data-feld]").getAttribute("data-feld");
    var mass = offen ? (f === "0" ? offen.a : offen.b) : 0;
    symbolKlasse(weg, mass > 0, weg.getAttribute("data-rolle"));
  }
}
`;

/**
 * The symbol of an adjustable throttle check valve (ISO 1219-1): port 1 on the
 * left, port 2 on the right, two parallel branches between them.
 * Upper branch = adjustable throttle: two facing arcs (the constriction) that
 * the line passes between, crossed by a slanted arrow (adjustable).
 * Lower branch = check valve with spring: a ball (circle) pressed by a spring
 * against a V seat. The seat lies on the 2 side, so flow 1→2 presses the ball
 * onto it (blocked) and flow 2→1 lifts it (free).
 * Each branch is one group with `data-weg` ("drossel" / "rueckschlag") for the
 * runtime to colour. `feld` is the scale in px (distance of the two branches
 * is 0,9 · feld). `feder: false` draws the check valve without its spring (ball against
 * the V seat, no stop bar): the lip seal of a Festo GR/GRA has none.
 */
export function drosselRueckschlagSymbol({ feld = 60, feder = true } = {}) {
  const f = feld;
  const rand = 4, tH = f * 0.2;
  const anschl = f * 0.5;                       // port stub length
  const xL = rand + anschl, xR = xL + f * 1.8;  // the two junctions
  const xm = (xL + xR) / 2;
  const yOben = rand + f * 0.3;                 // throttle line
  const ym = yOben + f * 0.45;                  // port line
  const yUnten = ym + f * 0.45;                 // check valve line
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;

  // Throttle: line through the gap of two arcs, slanted arrow across.
  const a = f * 0.2, b = f * 0.17, s = f * 0.11;
  const rb = (a * a + s * s) / (2 * s);          // radius of an arc with chord 2a and sagitta s
  const bogenOben = `M${zahl(xm - a)} ${zahl(yOben - b)}A${zahl(rb)} ${zahl(rb)} 0 0 0 ${zahl(xm + a)} ${zahl(yOben - b)}`;
  const bogenUnten = `M${zahl(xm - a)} ${zahl(yOben + b)}A${zahl(rb)} ${zahl(rb)} 0 0 1 ${zahl(xm + a)} ${zahl(yOben + b)}`;
  const pa = { x: xm - f * 0.3, y: yOben + f * 0.24 }, pe = { x: xm + f * 0.3, y: yOben - f * 0.24 };
  const drossel = `<g class="sz-zweig" data-weg="drossel">`
    + `<path class="sz-leitung" d="M${zahl(xL)} ${zahl(yOben)}L${zahl(xR)} ${zahl(yOben)}" ${strich}/>`
    + `<path class="sz-bogen" d="${bogenOben}" ${strich}/>`
    + `<path class="sz-bogen" d="${bogenUnten}" ${strich}/>`
    + `<path class="sz-verstell" d="M${zahl(pa.x)} ${zahl(pa.y)}L${zahl(pe.x)} ${zahl(pe.y)}${spitze(pe.x, pe.y, pe.x - pa.x, pe.y - pa.y, f * 0.15, f * 0.055)}" fill="currentColor" stroke="currentColor" stroke-width="${STRICH}" stroke-linejoin="miter"/>`
    + `</g>`;

  // Check valve: stop, spring, ball, V seat opening towards the ball.
  const r = f * 0.1, d = f * 0.17;
  const xb = xm - f * 0.02;                     // ball centre
  const xSpitze = xb + r * Math.SQRT2;          // seat apex, arms at 45° touch the ball
  const xStop = xb - r - f * 0.3;
  const zick = 6, h = f * 0.065;
  let federPfad = `M${zahl(xStop)} ${zahl(yUnten)}`;
  const fa = xStop + f * 0.03, fe = xb - r - f * 0.02;
  for (let i = 0; i < zick; i += 1) federPfad += `L${zahl(fa + ((fe - fa) * (i + 0.5)) / zick)} ${zahl(yUnten + (i % 2 === 0 ? -h : h))}`;
  federPfad += `L${zahl(xb - r)} ${zahl(yUnten)}`;
  const leitungUnten = feder
    ? `M${zahl(xL)} ${zahl(yUnten)}L${zahl(xStop)} ${zahl(yUnten)}M${zahl(xSpitze)} ${zahl(yUnten)}L${zahl(xR)} ${zahl(yUnten)}`
    : `M${zahl(xL)} ${zahl(yUnten)}L${zahl(xb - r)} ${zahl(yUnten)}M${zahl(xSpitze)} ${zahl(yUnten)}L${zahl(xR)} ${zahl(yUnten)}`;
  const rueck = `<g class="sz-zweig" data-weg="rueckschlag">`
    + `<path class="sz-leitung" d="${leitungUnten}" ${strich}/>`
    + (feder
      ? `<path class="sz-anschlag" d="M${zahl(xStop)} ${zahl(yUnten - d * 0.7)}L${zahl(xStop)} ${zahl(yUnten + d * 0.7)}" ${strich}/>`
        + `<path class="sz-feder" d="${federPfad}" ${strich} stroke-linejoin="round"/>`
      : "")
    + `<circle class="sz-kugel" cx="${zahl(xb)}" cy="${zahl(yUnten)}" r="${zahl(r)}" ${strich}/>`
    + `<path class="sz-sitz" d="M${zahl(xSpitze - d)} ${zahl(yUnten - d)}L${zahl(xSpitze)} ${zahl(yUnten)}L${zahl(xSpitze - d)} ${zahl(yUnten + d)}" ${strich} stroke-linejoin="miter"/>`
    + `</g>`;

  // Fixed parts: the two junction lines and the ports with their numbers.
  const fest = `<path class="sz-knoten" d="M${zahl(xL)} ${zahl(yOben)}L${zahl(xL)} ${zahl(yUnten)}M${zahl(xR)} ${zahl(yOben)}L${zahl(xR)} ${zahl(yUnten)}" ${strich}/>`
    + [[1, rand, xL], [2, xR, xR + anschl]].map(([nr, x0, x1]) =>
      `<g data-anschluss="${nr}"><path d="M${zahl(x0)} ${zahl(ym)}L${zahl(x1)} ${zahl(ym)}" ${strich}/>`
      + `<text class="sz-text" x="${zahl((x0 + x1) / 2)}" y="${zahl(ym - 3)}" text-anchor="middle" font-size="${zahl(tH)}" fill="currentColor">${nr}</text></g>`).join("");

  const breite = Math.ceil(xR + anschl + rand);
  const hoehe = Math.ceil(yUnten + f * 0.2 + rand);
  const beschr = `Schaltzeichen Drosselrückschlagventil: oben die einstellbare Drossel, unten parallel das ${feder ? "federbelastete " : ""}Rückschlagventil${feder ? "" : " ohne Feder"}, von Anschluss 1 nach Anschluss 2`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" color="currentColor">`
    + drossel + rueck + fest + "</svg>";
  return { svg, breite, hoehe };
}

/** Styles for the throttle check valve symbol; add to SYMBOL_CSS on the page. */
export const DROSSEL_SYMBOL_CSS = `
.sz-symbol .sz-zweig { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-zweig.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-zweig.blass { color: var(--sz-blass, #5a8cbf); }
`;

/**
 * Runtime, inlined as a classic script. `drosselSymbolStellen(svgEl, offen)`
 * colours the branches that carry air: `offen` is { drossel, rueckschlag, ton }
 * with the share of each branch in use (0 = none) and the tone of the air,
 * "stark" or "blass". A branch with no flow takes no tone.
 */
export const DROSSEL_SYMBOL_LAUFZEIT = String.raw`
function drosselSymbolStellen(svgEl, offen) {
  var zweige = svgEl.querySelectorAll("[data-weg]");
  for (var i = 0; i < zweige.length; i += 1) {
    var z = zweige[i];
    var mass = Number(offen && offen[z.getAttribute("data-weg")]) || 0;
    z.classList.remove("stark");
    z.classList.remove("blass");
    if (mass > 0) z.classList.add(offen.ton === "blass" ? "blass" : "stark");
  }
}
`;

/**
 * The symbol of a shuttle valve (OR element, ISO 1219-1), after the DIN ISO 1219-1
 * table of the SMC catalogue: a rectangle, a straight line through it, between two V
 * seats that face each other a ball, a dot on the line and the branch to output 2.
 * Ports are numbered as the Festo catalogue and Wikipedia do: both inputs "1" (left and
 * right), output "2" on top. (SMC numbers 1 / 3 / 2 with the output below.)
 * Parts for the runtime: `data-teil` = "links" / "rechts" (the line of an input),
 * "ausgang" (dot, branch and the two pieces of line inside the housing, all at the
 * pressure of the chamber) and "kugel" (the ball, slid by `data-kugelweg` px).
 * At rest the ball sits in the left seat. `feld` is the height of the rectangle in px.
 */
export function wechselventilSymbol({ feld = 60 } = {}) {
  const f = feld;
  const rand = 4, tH = f * 0.2;
  const stummel = f * 0.28;                       // port stub length outside the rectangle
  const x0 = rand + stummel, br = f * 2;          // rectangle: 2 : 1
  const yAnschluss = rand;                        // free end of the output branch
  const yOben = yAnschluss + stummel, yMitte = yOben + f / 2, yUnten = yOben + f;
  const xMitte = x0 + f;
  const d = f * 0.235;                            // arm of a seat (45°)
  const apexL = x0 + f * 0.31, apexR = x0 + br - f * 0.31;
  const r = f * 0.16;                             // ball
  const kx0 = apexL + r * Math.SQRT2;             // ball centre in the left seat: the arms touch it
  const weg = (apexR - r * Math.SQRT2) - kx0;     // travel to the right seat
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;
  const sitz = (xs, xe) => `<path class="sz-sitz" d="M${zahl(xe)} ${zahl(yMitte - d)}L${zahl(xs)} ${zahl(yMitte)}L${zahl(xe)} ${zahl(yMitte + d)}" ${strich} stroke-linejoin="miter"/>`;
  const rechtsSitz = `<path class="sz-sitz" d="M${zahl(apexR - d)} ${zahl(yMitte - d)}L${zahl(apexR)} ${zahl(yMitte)}L${zahl(apexR - d)} ${zahl(yMitte + d)}" ${strich} stroke-linejoin="miter"/>`;
  // Line inside the housing between a seat apex and the ball: only where the ball is away from it.
  const stueck = (von, bis) => `M${zahl(von)} ${zahl(yMitte)}L${zahl(bis)} ${zahl(yMitte)}`;
  const rechtsStueck = stueck(kx0 + r, apexR);

  const links = `<g data-teil="links" class="sz-teil"><path class="sz-leitung" d="${stueck(x0 - stummel, apexL)}" ${strich}/></g>`;
  const rechts = `<g data-teil="rechts" class="sz-teil"><path class="sz-leitung" d="${stueck(apexR, x0 + br + stummel)}" ${strich}/></g>`;
  const ausgang = `<g data-teil="ausgang" class="sz-teil">`
    + `<path class="sz-leitung" data-mitte="links" d="" ${strich}/>`
    + `<path class="sz-leitung" data-mitte="rechts" d="${rechtsStueck}" ${strich}/>`
    + `<path class="sz-leitung" d="M${zahl(xMitte)} ${zahl(yAnschluss)}L${zahl(xMitte)} ${zahl(yMitte)}" ${strich}/>`
    + `<circle class="sz-knoten" cx="${zahl(xMitte)}" cy="${zahl(yMitte)}" r="${zahl(f * 0.055)}" fill="currentColor" stroke="none"/></g>`;
  const kugel = `<g data-teil="kugel" transform="translate(0 0)"><circle class="sz-kugel" cx="${zahl(kx0)}" cy="${zahl(yMitte)}" r="${zahl(r)}" ${strich}/></g>`;
  const rahmen = `<rect class="sz-rahmen" x="${zahl(x0)}" y="${zahl(yOben)}" width="${zahl(br)}" height="${zahl(f)}" ${strich}/>`;
  const text = (nr, x, y, anker) => `<text class="sz-text" x="${zahl(x)}" y="${zahl(y)}" text-anchor="${anker}" font-size="${zahl(tH)}" fill="currentColor">${nr}</text>`;
  const ziffern = `<g data-anschluss="1">${text(1, x0 - stummel / 2, yMitte - 3, "middle")}</g>`
    + `<g data-anschluss="1">${text(1, x0 + br + stummel / 2, yMitte - 3, "middle")}</g>`
    + `<g data-anschluss="2">${text(2, xMitte - 4, yAnschluss + tH, "end")}</g>`;

  const breite = Math.ceil(x0 + br + stummel + rand);
  const hoehe = Math.ceil(yUnten + rand);
  const beschr = "Schaltzeichen Wechselventil (ODER): in einem Rechteck eine Leitung von Eingang 1 links nach Eingang 1 rechts, dazwischen eine Kugel zwischen zwei Sitzen, in der Mitte der Abzweig nach oben zum Ausgang 2";
  const attr = `data-kugelweg="${zahl(weg)}" data-kugel-x0="${zahl(kx0)}" data-kugel-r="${zahl(r)}" data-apex-l="${zahl(apexL)}" data-apex-r="${zahl(apexR)}" data-ym="${zahl(yMitte)}" data-luecke="${zahl(f * 0.08)}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" ${attr} color="currentColor">`
    + rahmen + sitz(apexL, apexL + d) + rechtsSitz + links + rechts + ausgang + kugel + ziffern + "</svg>";
  return { svg, breite, hoehe };
}

/** Styles for the shuttle valve symbol; add to SYMBOL_CSS on the page. */
export const WECHSEL_SYMBOL_CSS = `
.sz-symbol .sz-teil { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-teil.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-teil.blass { color: var(--sz-blass, #5a8cbf); }
.sz-symbol [data-teil="kugel"] { color: var(--sz-strich, currentColor); }
`;

/**
 * Runtime, inlined as a classic script. `wechselSymbolStellen(svgEl, { s, links, rechts, ausgang })`
 * slides the ball: `s` 0 = in the left seat, 1 = in the right seat (as the model's `s`).
 * The line of an input and the output take the tone given: "stark", "blass", or nothing
 * (null) for the ink colour. The pieces of line inside the housing appear only where the
 * ball is away from the seat apex, so a shut seat shows its gap as in the standard symbol.
 */
export const WECHSEL_SYMBOL_LAUFZEIT = String.raw`
function wechselSymbolStellen(svgEl, zustand) {
  var num = function (n) { return Number(svgEl.getAttribute(n)) || 0; };
  var s = Number(zustand && zustand.s);
  s = s > 1 ? 1 : s >= 0 ? s : 0;                 // also catches a value that is not a number
  var weg = num("data-kugelweg");
  var schub = Math.round(s * weg * 100) / 100;
  var teile = svgEl.querySelectorAll("[data-teil]");
  for (var i = 0; i < teile.length; i += 1) {
    var t = teile[i];
    var name = t.getAttribute("data-teil");
    if (name === "kugel") { t.setAttribute("transform", "translate(" + schub + " 0)"); continue; }
    t.classList.remove("stark");
    t.classList.remove("blass");
    var ton = zustand && zustand[name];
    if (ton === "stark" || ton === "blass") t.classList.add(ton);
  }
  var cx = num("data-kugel-x0") + s * weg, r = num("data-kugel-r"), ym = num("data-ym");
  var apexL = num("data-apex-l"), apexR = num("data-apex-r"), luecke = num("data-luecke");
  var stuecke = svgEl.querySelectorAll("[data-mitte]");
  for (var j = 0; j < stuecke.length; j += 1) {
    var links = stuecke[j].getAttribute("data-mitte") === "links";
    var von = links ? apexL : cx + r, bis = links ? cx - r : apexR;
    stuecke[j].setAttribute("d", bis - von > luecke ? "M" + von + " " + ym + "L" + bis + " " + ym : "");
  }
}
`;

/**
 * The zigzag of a spring between two x positions, from the stop `x1` to the ball `x0` (x0 < x1), on the line at height `y`.
 * Self-contained (no free variables, plain syntax) because the runtime below embeds its text; the static drawing and the
 * runtime therefore draw the same spring.
 */
function rueckFederPfad(x0, x1, y, amp, n) {
  var rd = function (v) { return Math.round(v * 100) / 100; };
  var pad = 0.06 * (x1 - x0), xa = x1 - pad, xe = x0 + pad;
  var d = "M" + rd(x1) + " " + rd(y);
  for (var i = 0; i < n; i += 1) d += "L" + rd(xa + ((xe - xa) * (i + 0.5)) / n) + " " + rd(y + (i % 2 === 0 ? -amp : amp));
  return d + "L" + rd(x0) + " " + rd(y);
}

/**
 * The symbol of a spring-loaded check valve (ISO 1219-1): a line from port 1 on the left to port 2 on the right, in it a ball
 * in a V seat whose apex points to 1 and whose arms open towards the ball, on the far side of the ball a spring against a stop
 * bar. The spring presses the ball into the seat; air from 1 lifts it off (free flow 1 to 2), air from 2 presses it in (blocked).
 * The standard draws no rectangle round it. Parts for the runtime: `data-teil` = "eingang" (the line of port 1 and the short
 * piece between apex and ball, which exists only while the ball is lifted: the opened seat), "kugel" (the ball, lifted by up to
 * `data-kugelweg` px) and "ausgang" (spring, stop bar and the line of port 2: the spring chamber is at the pressure of 2).
 * `feld` is the scale in px.
 */
export function rueckschlagventilSymbol({ feld = 60 } = {}) {
  const f = feld;
  const q = (v) => Math.round(v * 100) / 100;      // every placed number is rounded once, so that the runtime redraws the same picture
  const rand = 4, tH = f * 0.2;
  const ym = q(rand + tH + 4);
  const r = q(f * 0.14), d = f * 0.2;
  const xA = q(rand + f * 0.65);                   // seat apex
  const kx0 = q(xA + r * Math.SQRT2);              // ball centre on the seat: the arms touch it
  const weg = q(f * 0.2);                          // lift of the ball in the picture
  const anschlag = q(kx0 + r + f * 0.55);          // the spring's stop bar
  const xE = q(anschlag + f * 0.45);
  const amp = q(f * 0.07), n = 6;
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;
  const waag = (x0, x1) => `M${zahl(x0)} ${zahl(ym)}L${zahl(x1)} ${zahl(ym)}`;

  const eingang = `<g data-teil="eingang" class="sz-teil"><path class="sz-leitung" d="${waag(rand, xA)}" ${strich}/>`
    + `<path class="sz-leitung" data-mitte d="" ${strich}/></g>`;
  const kugel = `<g data-teil="kugel" transform="translate(0 0)"><circle class="sz-kugel" cx="${zahl(kx0)}" cy="${zahl(ym)}" r="${zahl(r)}" ${strich}/></g>`;
  const ausgang = `<g data-teil="ausgang" class="sz-teil">`
    + `<path class="sz-anschlag" d="M${zahl(anschlag)} ${zahl(ym - d * 0.8)}L${zahl(anschlag)} ${zahl(ym + d * 0.8)}" ${strich}/>`
    + `<path class="sz-feder" d="${rueckFederPfad(q(kx0 + r), anschlag, ym, amp, n)}" data-feder ${strich} stroke-linejoin="round"/>`
    + `<path class="sz-leitung" d="${waag(anschlag, xE)}" ${strich}/></g>`;
  const sitz = `<path class="sz-sitz" d="M${zahl(xA + d)} ${zahl(ym - d)}L${zahl(xA)} ${zahl(ym)}L${zahl(xA + d)} ${zahl(ym + d)}" ${strich} stroke-linejoin="miter"/>`;
  const text = (nr, x) => `<g data-anschluss="${nr}"><text class="sz-text" x="${zahl(x)}" y="${zahl(ym - 4)}" text-anchor="middle" font-size="${zahl(tH)}" fill="currentColor">${nr}</text></g>`;

  const breite = Math.ceil(xE + rand);
  const hoehe = Math.ceil(ym + d + rand);
  const beschr = "Schaltzeichen Rückschlagventil mit Feder: eine Leitung von Anschluss 1 links nach Anschluss 2 rechts, darin eine Kugel in einem V-Sitz, von einer Feder gegen den Sitz gedrückt; frei von 1 nach 2, gesperrt von 2 nach 1";
  const attr = `data-kugelweg="${zahl(weg)}" data-kugel-x0="${zahl(kx0)}" data-kugel-r="${zahl(r)}" data-apex="${zahl(xA)}" data-ym="${zahl(ym)}" data-luecke="${zahl(f * 0.08)}" data-anschlag="${zahl(anschlag)}" data-feder-amp="${zahl(amp)}" data-feder-n="${n}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" ${attr} color="currentColor">`
    + sitz + eingang + ausgang + kugel + text(1, (rand + xA) / 2) + text(2, (anschlag + xE) / 2) + "</svg>";
  return { svg, breite, hoehe };
}

/** Styles for the check valve symbol; add to SYMBOL_CSS on the page. */
export const RUECK_SYMBOL_CSS = `
.sz-symbol .sz-teil { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-teil.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-teil.blass { color: var(--sz-blass, #5a8cbf); }
.sz-symbol [data-teil="kugel"] { color: var(--sz-strich, currentColor); }
`;

/**
 * Runtime, inlined as a classic script. `rueckSymbolStellen(svgEl, { h, eingang, ausgang })` lifts the ball: `h` 0 = on the
 * seat, 1 = fully lifted (the model's `h`); the spring is redrawn shorter by the lift. The line of port 1 and the line of
 * port 2 with the spring take the tone given: "stark", "blass", or nothing (null) for the ink colour. The piece of line
 * between apex and ball appears only while the ball is away from the seat, so a shut seat shows its gap as in the standard symbol.
 */
export const RUECK_SYMBOL_LAUFZEIT = String.raw`
${rueckFederPfad.toString()}
function rueckSymbolStellen(svgEl, zustand) {
  var num = function (n) { return Number(svgEl.getAttribute(n)) || 0; };
  var h = Number(zustand && zustand.h);
  h = h > 1 ? 1 : h >= 0 ? h : 0;                 // also catches a value that is not a number
  var weg = num("data-kugelweg");
  var schub = Math.round(h * weg * 100) / 100;
  var teile = svgEl.querySelectorAll("[data-teil]");
  for (var i = 0; i < teile.length; i += 1) {
    var t = teile[i];
    var name = t.getAttribute("data-teil");
    if (name === "kugel") { t.setAttribute("transform", "translate(" + schub + " 0)"); continue; }
    t.classList.remove("stark");
    t.classList.remove("blass");
    var ton = zustand && zustand[name];
    if (ton === "stark" || ton === "blass") t.classList.add(ton);
  }
  var cx = num("data-kugel-x0") + schub, r = num("data-kugel-r"), ym = num("data-ym");
  var apex = num("data-apex"), luecke = num("data-luecke");
  var stuecke = svgEl.querySelectorAll("[data-mitte]");
  for (var j = 0; j < stuecke.length; j += 1) {
    stuecke[j].setAttribute("d", cx - r - apex > luecke ? "M" + apex + " " + ym + "L" + (Math.round((cx - r) * 100) / 100) + " " + ym : "");
  }
  var feder = svgEl.querySelector("[data-feder]");
  if (feder) feder.setAttribute("d", rueckFederPfad(Math.round((cx + r) * 100) / 100, num("data-anschlag"), ym, num("data-feder-amp"), num("data-feder-n")));
}
`;

/**
 * The symbol of a quick exhaust valve (ISO 1219-1, drawn after the Festo catalogue SE/SEU): a rectangle 2 : 1; port 1 enters on
 * the left, on the line an open V seat (apex to 1, free flow towards 2), a dot in the middle with the branch up to port 2; right
 * of the dot a ball in a V seat whose apex points to 3 (the way 2 to 3, shut while the ball sits in it), the line out of the
 * rectangle to the silencer (a rectangle with a tooth pattern and an open triangle). A dashed pilot line leads from the branch
 * of 2 to the way on the right: the pressure at 2 is what lifts the ball. Parts for the runtime: `data-teil` = "eingang" (the
 * line of port 1 and, while the way 1 to 2 is open, the piece from the seat to the dot), "ausgang" (branch, dot, pilot line, the
 * piece between dot and ball and, while the ball is lifted, the piece between ball and seat apex: everything at the pressure of 2),
 * "abluft" (line to the silencer, silencer and triangle) and "kugel" (the ball, lifted by up to `data-kugelweg` px to the left).
 * At rest (cuff in the middle) the ball sits in its seat and the way on the left shows its gap. `feld` is the height of the
 * rectangle in px.
 */
export function schnellentlueftungsSymbol({ feld = 60 } = {}) {
  const f = feld;
  const q = (v) => Math.round(v * 100) / 100;      // every placed number is rounded once, so that the runtime redraws the same picture
  const rand = 4, tH = f * 0.2;
  const stummel = f * 0.28;                        // port stub length outside the rectangle
  const x0 = rand + stummel, br = f * 2;           // rectangle: 2 : 1
  const xR = x0 + br;                              // right edge of the rectangle
  const yAnschluss = rand;                         // free end of the branch of 2
  const yOben = yAnschluss + f * 0.5, yMitte = yOben + f / 2, yUnten = yOben + f;
  const xM = q(x0 + f);                            // the dot
  const d = f * 0.235;                             // arm of a seat (45°)
  const apexL = q(x0 + f * 0.31), apexR = q(x0 + br - f * 0.31);
  const r = q(f * 0.16);                           // ball
  const kx0 = q(apexR - r * Math.SQRT2);           // ball centre in its seat: the arms touch it
  const weg = q(f * 0.2);                          // lift of the ball in the picture
  const ym = q(yMitte);
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;
  const waag = (xa, xb) => `M${zahl(xa)} ${zahl(ym)}L${zahl(xb)} ${zahl(ym)}`;
  const sitzLinks = `<path class="sz-sitz" d="M${zahl(apexL + d)} ${zahl(ym - d)}L${zahl(apexL)} ${zahl(ym)}L${zahl(apexL + d)} ${zahl(ym + d)}" ${strich} stroke-linejoin="miter"/>`;
  const sitzRechts = `<path class="sz-sitz" d="M${zahl(apexR - d)} ${zahl(ym - d)}L${zahl(apexR)} ${zahl(ym)}L${zahl(apexR - d)} ${zahl(ym + d)}" ${strich} stroke-linejoin="miter"/>`;

  // the pilot line: from the branch of 2 up at 45°, over the rectangle, down at its right edge, back to the edge
  const yp0 = yOben - f * 0.06, yTop = rand + f * 0.1, xp = xM + (yp0 - yTop), xPR = xR + f * 0.1, yEnde = yOben + f * 0.16;
  const steuer = `<path class="sz-steuer" d="M${zahl(xM)} ${zahl(yp0)}L${zahl(xp)} ${zahl(yTop)}L${zahl(xPR)} ${zahl(yTop)}L${zahl(xPR)} ${zahl(yEnde)}L${zahl(xR)} ${zahl(yEnde)}"`
    + ` fill="none" stroke="currentColor" stroke-width="${STRICH}" stroke-dasharray="${zahl(f * 0.07)} ${zahl(f * 0.05)}"/>`;

  // the silencer: a rectangle with a tooth pattern and an open triangle
  const xS = xR + stummel, sw = f * 0.95, sh = f * 0.4, sTop = ym - sh / 2, sBot = ym + sh / 2, xT = xS + sw;
  const zahn = (x, von, bis) => `M${zahl(x)} ${zahl(von)}L${zahl(x)} ${zahl(bis)}`;
  const zaehne = zahn(xS + sw * 0.25, sTop, sTop + sh * 0.6) + zahn(xS + sw * 0.5, sBot, sBot - sh * 0.6) + zahn(xS + sw * 0.75, sTop, sTop + sh * 0.6);
  const daempfer = `<rect class="sz-schalldaempfer" x="${zahl(xS)}" y="${zahl(sTop)}" width="${zahl(sw)}" height="${zahl(sh)}" ${strich}/>`
    + `<path class="sz-zaehne" d="${zaehne}" ${strich}/>`
    + `<path class="sz-dreieck" d="M${zahl(xT)} ${zahl(ym - f * 0.15)}L${zahl(xT + f * 0.2)} ${zahl(ym)}L${zahl(xT)} ${zahl(ym + f * 0.15)}Z" ${strich} stroke-linejoin="miter"/>`;

  const eingang = `<g data-teil="eingang" class="sz-teil"><path class="sz-leitung" d="${waag(x0 - stummel, apexL)}" ${strich}/>`
    + `<path class="sz-leitung" data-mitte="links" d="" ${strich}/></g>`;
  const ausgang = `<g data-teil="ausgang" class="sz-teil">`
    + `<path class="sz-leitung" d="M${zahl(xM)} ${zahl(yAnschluss)}L${zahl(xM)} ${zahl(ym)}" ${strich}/>`
    + `<path class="sz-leitung" data-mitte="kugel" d="${waag(xM, q(kx0 - r))}" ${strich}/>`
    + `<path class="sz-leitung" data-mitte="rechts" d="" ${strich}/>`
    + steuer
    + `<circle class="sz-knoten" cx="${zahl(xM)}" cy="${zahl(ym)}" r="${zahl(f * 0.055)}" fill="currentColor" stroke="none"/></g>`;
  const abluft = `<g data-teil="abluft" class="sz-teil"><path class="sz-leitung" d="${waag(apexR, xS)}" ${strich}/>${daempfer}</g>`;
  const kugel = `<g data-teil="kugel" transform="translate(0 0)"><circle class="sz-kugel" cx="${zahl(kx0)}" cy="${zahl(ym)}" r="${zahl(r)}" ${strich}/></g>`;
  const rahmen = `<rect class="sz-rahmen" x="${zahl(x0)}" y="${zahl(yOben)}" width="${zahl(br)}" height="${zahl(f)}" ${strich}/>`;
  const text = (nr, x, y, anker) => `<g data-anschluss="${nr}"><text class="sz-text" x="${zahl(x)}" y="${zahl(y)}" text-anchor="${anker}" font-size="${zahl(tH)}" fill="currentColor">${nr}</text></g>`;
  const ziffern = text(1, x0 - stummel / 2, ym - 3, "middle") + text(2, xM - 4, yAnschluss + tH, "end") + text(3, xR + stummel / 2, ym - 3, "middle");

  const breite = Math.ceil(xT + f * 0.2 + rand);
  const hoehe = Math.ceil(yUnten + rand);
  const beschr = "Schaltzeichen Schnellentlüftungsventil: in einem Rechteck eine Leitung von Anschluss 1 links über einen offenen Sitz zu einem Knoten, von dort oben der Anschluss 2 und rechts eine Kugel in einem Sitz, dahinter der Anschluss 3 mit Schalldämpfer; eine gestrichelte Steuerleitung führt von 2 zum Weg nach 3";
  const attr = `data-kugelweg="${zahl(weg)}" data-kugel-x0="${zahl(kx0)}" data-kugel-r="${zahl(r)}" data-apex-l="${zahl(apexL)}" data-apex-r="${zahl(apexR)}" data-xm="${zahl(xM)}" data-ym="${zahl(ym)}" data-luecke="${zahl(f * 0.08)}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" ${attr} color="currentColor">`
    + rahmen + sitzLinks + sitzRechts + eingang + ausgang + abluft + kugel + ziffern + "</svg>";
  return { svg, breite, hoehe };
}

/** Styles for the quick exhaust valve symbol; add to SYMBOL_CSS on the page. */
export const SCHNELL_SYMBOL_CSS = `
.sz-symbol .sz-teil { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-teil.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-teil.blass { color: var(--sz-blass, #5a8cbf); }
.sz-symbol [data-teil="kugel"] { color: var(--sz-strich, currentColor); }
`;

/**
 * Runtime, inlined as a classic script. `schnellSymbolStellen(svgEl, { s, eingang, ausgang, abluft })` lifts the ball off the seat
 * of 3: `s` is the model's cuff position, -1 = down (the ball is lifted by the full `data-kugelweg`, the way 2 to 3 is open),
 * 0 and above = the ball sits in the seat. The way on the left (piece between seat and dot) exists only while `s` is above 0,02
 * (the cuff is up: 1 to 2 open), the piece between ball and seat apex only while the ball is away from the apex, so a shut way
 * shows its gap as in the standard symbol. The line of port 1, the group of 2 and the way to the silencer take the tone given:
 * "stark", "blass", or nothing (null) for the ink colour.
 */
export const SCHNELL_SYMBOL_LAUFZEIT = String.raw`
function schnellSymbolStellen(svgEl, zustand) {
  var num = function (n) { return Number(svgEl.getAttribute(n)) || 0; };
  var rd = function (v) { return Math.round(v * 100) / 100; };
  var s = Number(zustand && zustand.s);
  s = s > 1 ? 1 : s < -1 ? -1 : s === s ? s : 0;   // also catches a value that is not a number
  var schub = rd((s < 0 ? -s : 0) * num("data-kugelweg"));
  var teile = svgEl.querySelectorAll("[data-teil]");
  for (var i = 0; i < teile.length; i += 1) {
    var t = teile[i];
    var name = t.getAttribute("data-teil");
    if (name === "kugel") { t.setAttribute("transform", "translate(" + (schub > 0 ? -schub : 0) + " 0)"); continue; }
    t.classList.remove("stark");
    t.classList.remove("blass");
    var ton = zustand && zustand[name];
    if (ton === "stark" || ton === "blass") t.classList.add(ton);
  }
  var cx = num("data-kugel-x0") - schub, r = num("data-kugel-r"), ym = num("data-ym"), xm = num("data-xm");
  var apexL = num("data-apex-l"), apexR = num("data-apex-r"), luecke = num("data-luecke");
  var strecke = function (von, bis) { return "M" + rd(von) + " " + ym + "L" + rd(bis) + " " + ym; };
  var stuecke = svgEl.querySelectorAll("[data-mitte]");
  for (var j = 0; j < stuecke.length; j += 1) {
    var art = stuecke[j].getAttribute("data-mitte");
    var d = "";
    if (art === "links") d = s > 0.02 ? strecke(apexL, xm) : "";
    else if (art === "rechts") d = apexR - (cx + r) > luecke ? strecke(cx + r, apexR) : "";
    else d = strecke(xm, cx - r);
    stuecke[j].setAttribute("d", d);
  }
}
`;

/**
 * The symbol of a dual pressure valve (AND element, ISO 1219-1), after the Festo catalogue (ZK-1/8-B): a rectangle with a bar
 * between two short walls (the dumbbell piston: a head at each end), two short ticks at the top and at the bottom edge (the ends
 * of the neck the heads seat on), both inputs "1" left and right, output "2" on top, in the middle. The heads stand OUTSIDE the
 * neck, so a head on its tick shuts its own input and the other head, away from its tick, leaves that input open.
 * Parts for the runtime: `data-teil` = "x" / "y" (the line of an input and the head on that side: the air at that input),
 * "ausgang" (the branch of 2) and "kolben" (rod and both heads, slid by up to `data-kolbenweg` px to the left).
 * At rest the piston sits on the left tick (input X shut, as the model's `s` = 0). `feld` is the height of the rectangle in px.
 */
export function zweidruckventilSymbol({ feld = 60 } = {}) {
  const f = feld;
  const q = (v) => Math.round(v * 100) / 100;      // every placed number is rounded once, so that the runtime redraws the same picture
  const rand = 4, tH = f * 0.2;
  const stummel = f * 0.28;                        // port stub length outside the rectangle
  const x0 = rand + stummel, br = f * 2;           // rectangle: 2 : 1
  const xR = x0 + br;
  const yAnschluss = rand;                         // free end of the branch of 2
  const yOben = yAnschluss + stummel, yUnten = yOben + f;
  const ym = q(yOben + f / 2);
  const xM = q(x0 + f);                            // middle of the rectangle: the branch of 2
  const xSitzL = q(xM - f * 0.52), xSitzR = q(xM + f * 0.52);   // the neck ends (after the catalogue symbol)
  const kopfLaenge = q(f * 1.4), weg = q(kopfLaenge - (xSitzR - xSitzL));   // head distance, travel from one tick to the other
  const hKopf = f * 0.24, hTick = f * 0.2;         // half height of a head, length of a tick
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;
  const linie = (xa, ya, xb, yb) => `M${zahl(xa)} ${zahl(ya)}L${zahl(xb)} ${zahl(yb)}`;

  const ticks = `<path class="sz-tick" d="${linie(xSitzL, yOben, xSitzL, yOben + hTick)}${linie(xSitzR, yOben, xSitzR, yOben + hTick)}`
    + `${linie(xSitzL, yUnten, xSitzL, yUnten - hTick)}${linie(xSitzR, yUnten, xSitzR, yUnten - hTick)}" ${strich}/>`;
  const kopf = (x) => `<path class="sz-kopf" d="${linie(x, ym - hKopf, x, ym + hKopf)}" ${strich}/>`;
  const kolben = `<g data-teil="kolben" transform="translate(0 0)"><path class="sz-stange" d="${linie(xSitzL, ym, xSitzL + kopfLaenge, ym)}" ${strich}/>`
    + `<g data-teil="x" class="sz-teil">${kopf(xSitzL)}</g><g data-teil="y" class="sz-teil">${kopf(q(xSitzL + kopfLaenge))}</g></g>`;
  const eingangX = `<g data-teil="x" class="sz-teil"><path class="sz-leitung" d="${linie(x0 - stummel, ym, x0, ym)}" ${strich}/></g>`;
  const eingangY = `<g data-teil="y" class="sz-teil"><path class="sz-leitung" d="${linie(xR, ym, xR + stummel, ym)}" ${strich}/></g>`;
  const ausgang = `<g data-teil="ausgang" class="sz-teil"><path class="sz-leitung" d="${linie(xM, yAnschluss, xM, yOben)}" ${strich}/></g>`;
  const rahmen = `<rect class="sz-rahmen" x="${zahl(x0)}" y="${zahl(yOben)}" width="${zahl(br)}" height="${zahl(f)}" ${strich}/>`;
  const text = (nr, x, y, anker) => `<g data-anschluss="${nr}"><text class="sz-text" x="${zahl(x)}" y="${zahl(y)}" text-anchor="${anker}" font-size="${zahl(tH)}" fill="currentColor">${nr}</text></g>`;
  const ziffern = text(1, x0 - stummel / 2, ym - 3, "middle") + text(1, xR + stummel / 2, ym - 3, "middle") + text(2, xM - 4, yAnschluss + tH, "end");

  const breite = Math.ceil(xR + stummel + rand);
  const hoehe = Math.ceil(yUnten + rand);
  const beschr = "Schaltzeichen Zweidruckventil (UND): in einem Rechteck ein Kolben aus einer Stange mit je einer Wand an den Enden, zwei kurze Striche oben und unten am Rand für die Enden des Halses, links und rechts je ein Eingang 1, oben in der Mitte der Ausgang 2";
  const attr = `data-kolbenweg="${zahl(weg)}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" ${attr} color="currentColor">`
    + rahmen + ticks + eingangX + eingangY + ausgang + kolben + ziffern + "</svg>";
  return { svg, breite, hoehe };
}

/** Styles for the dual pressure valve symbol; add to SYMBOL_CSS on the page. */
export const ZWEIDRUCK_SYMBOL_CSS = `
.sz-symbol .sz-teil { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-teil.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-teil.blass { color: var(--sz-blass, #5a8cbf); }
.sz-symbol [data-teil="kolben"] { color: var(--sz-strich, currentColor); }
`;

/**
 * Runtime, inlined as a classic script. `zweidruckSymbolStellen(svgEl, { s, x, y, ausgang })` slides the piston: `s` 0 = head X
 * on its tick (X shut), 1 = head Y on its tick (Y shut), as the model's `s`. The line and head of input X, those of input Y and
 * the branch of 2 take the tone given: "stark", "blass", or nothing (null) for the ink colour.
 */
export const ZWEIDRUCK_SYMBOL_LAUFZEIT = String.raw`
function zweidruckSymbolStellen(svgEl, zustand) {
  var s = Number(zustand && zustand.s);
  s = s > 1 ? 1 : s >= 0 ? s : 0;                 // also catches a value that is not a number
  var schub = Math.round(s * (Number(svgEl.getAttribute("data-kolbenweg")) || 0) * 100) / 100;
  var teile = svgEl.querySelectorAll("[data-teil]");
  for (var i = 0; i < teile.length; i += 1) {
    var t = teile[i];
    var name = t.getAttribute("data-teil");
    if (name === "kolben") { t.setAttribute("transform", "translate(" + (schub > 0 ? -schub : 0) + " 0)"); continue; }
    t.classList.remove("stark");
    t.classList.remove("blass");
    var ton = zustand && zustand[name];
    if (ton === "stark" || ton === "blass") t.classList.add(ton);
  }
}
`;

/**
 * The symbol of the time delay valves VZ (on-delay) and VZO (off-delay), drawn after the Festo function diagram: inside a housing
 * rectangle the adjustable throttle with a check valve in parallel (the lip of the throttle check valve, no spring) from port 12
 * to the reservoir (port 6, closed by a cap), then the control triangle and a 3/2 valve. The valve is `VENTIL_3_2_NC` (VZ: rest =
 * 2 vented) or `VENTIL_3_2_NO` (VZO: rest = 1 to 2 open), pilot on the left, spring on the right. The throttle block is
 * `drosselRueckschlagSymbol`, the valve is `wegeventilSymbol`: this function only places them, so each stays what its own
 * tests say. `feld` is the edge of a valve field in px; the throttle block is drawn at 0,65 of it.
 * Parts for the runtime (see ZEIT_SYMBOL_LAUFZEIT): `data-zweig` = "drossel" / "rueckschlag" (the two branches), `data-zteil` =
 * "zufuhr" (the stub of port 12), "speicher" (line to the reservoir and port 6) and "steuer" (the line from the reservoir to the
 * triangle, which the runtime stretches as the row of fields slides), `data-fuell` (the rectangle that shows the reservoir's
 * pressure from the left) and the valve's own `data-felder` / `data-weg`. At rest the position of the valve is field 0 over the
 * ports (the actuated one) until the runtime has been called.
 */
export function zeitverzoegerungsSymbol({ feld = 60, bauart = "vz" } = {}) {
  if (bauart !== "vz" && bauart !== "vzo") throw new Error(`Unbekannte Bauart ${bauart}`);
  const f = feld;
  const q = (v) => Math.round(v * 100) / 100;      // every placed number is rounded once, so that the runtime redraws the same picture
  const art = { ...(bauart === "vz" ? VENTIL_3_2_NC : VENTIL_3_2_NO), steuer: [null, null] };
  const fd = q(f * 0.65);                          // scale of the throttle block
  const rand = 4, tH = f * 0.2, lang = f * 0.8;
  const strich = `fill="none" stroke="currentColor" stroke-width="${STRICH}"`;
  const innen = (svg) => svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));

  // The valve at the origin: its own symbol with the pilot triangle on the left.
  const ventil = wegeventilSymbol(art, { links: "steuerdreieck", rechts: "feder", feld: f });
  const x0v = rand + f + lang;                                      // field 0 over the ports, as wegeventilSymbol places it
  const yObenV = rand + tH + 2 + f / 3;                             // top edge of a field
  const yA = q(yObenV + f / 2);                                     // the axis of the circuit: the middle of the valve
  // The throttle block, moved down so that its throttle line lies on the axis.
  const drossel = drosselRueckschlagSymbol({ feld: fd, feder: false });
  const dyD = q(yA - (rand + 0.3 * fd));
  const xL = q(rand + 0.5 * fd), xR = q(xL + 1.8 * fd);             // the two junctions of the throttle block (its own geometry)
  const roh = innen(drossel.svg).replace(/<g data-anschluss="[12]">.*?<\/g>/g, "").replaceAll('data-weg="', 'data-zweig="');
  // The reservoir.
  const resL = q(xR + f * 0.3), resB = q(f * 1.1), resH = q(f * 0.5), resR = q(resL + resB);
  const resOben = q(yA - resH / 2), resMitte = q(resL + resB / 2);
  // The valve to the right of it: at rest (row shifted left by one field) the pilot line is still `f * 0.25` long.
  const vx = q(resR + f * 0.25 - rand);
  const x1 = q(vx + x0v - lang);                                    // the pilot line ends here while the valve is actuated
  const gTop = q(yObenV - f * 0.13), gUnten = q(yObenV + f + f * 0.2);  // housing top and bottom
  const gL = q(xL - f * 0.3), gR = q(vx + ventil.breite);
  const stummelOben = q(yObenV - f / 3), tText = q(stummelOben - 2);
  const dot = (x) => `<circle class="sz-knoten-punkt" cx="${zahl(x)}" cy="${zahl(yA)}" r="${zahl(f * 0.04)}" fill="currentColor"/>`;
  const text = (nr, x) => `<g data-anschluss="${nr}"><text class="sz-text" x="${zahl(x)}" y="${zahl(tText)}" text-anchor="middle" font-size="${zahl(tH)}" fill="currentColor">${nr}</text></g>`;

  const gehaeuse = `<rect class="sz-gehaeuse" x="${zahl(gL)}" y="${zahl(gTop)}" width="${zahl(gR - gL)}" height="${zahl(gUnten - gTop)}" fill="none" stroke="currentColor" stroke-width="${STRICH * 0.7}"/>`;
  const zufuhr = `<g data-zteil="zufuhr" class="sz-zteil"><path d="M${zahl(xL)} ${zahl(stummelOben)}L${zahl(xL)} ${zahl(yA)}" ${strich}/></g>`;
  const speicher = `<g data-zteil="speicher" class="sz-zteil"><path d="M${zahl(xR)} ${zahl(yA)}L${zahl(resL)} ${zahl(yA)}M${zahl(resMitte)} ${zahl(stummelOben)}L${zahl(resMitte)} ${zahl(resOben)}" ${strich}/></g>`;
  const steuer = `<g data-zteil="steuer" class="sz-zteil"><path data-steuerlinie d="M${zahl(resR)} ${zahl(yA)}L${zahl(x1)} ${zahl(yA)}" ${strich}/></g>`;
  const wand = `<rect class="sz-speicher" x="${zahl(resL)}" y="${zahl(resOben)}" width="${zahl(resB)}" height="${zahl(resH)}" rx="${zahl(resH / 2)}" ${strich}/>`;
  // one clip path per variant: a page shows both symbols (one hidden), and an id must be unique in the document
  const fuell = `<clipPath id="sz-zv-speicher-${bauart}"><rect x="${zahl(resL)}" y="${zahl(resOben)}" width="${zahl(resB)}" height="${zahl(resH)}" rx="${zahl(resH / 2)}"/></clipPath>`
    + `<rect class="sz-fuell" data-fuell clip-path="url(#sz-zv-speicher-${bauart})" x="${zahl(resL)}" y="${zahl(resOben)}" width="0" height="${zahl(resH)}"/>`;

  const breite = Math.ceil(gR + rand);
  const hoehe = ventil.hoehe;
  const name = bauart === "vz" ? "VZ, einschaltverzögert" : "VZO, ausschaltverzögert";
  const beschr = `Schaltzeichen Zeitverzögerungsventil ${name}: in einem Gehäuse von Anschluss 12 eine einstellbare Drossel mit parallelem Rückschlagventil in einen Druckluftspeicher mit Anschluss 6, dahinter ein Steuerdreieck auf ein 3/2-Wegeventil mit Feder, ${bauart === "vz" ? "in Ruhe gesperrt (2 entlüftet über 3)" : "in Ruhe durchgeschaltet (1 nach 2)"}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="sz-symbol" viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" role="img" aria-label="${beschr}" `
    + `data-bauart="${bauart}" data-feldbreite="${f}" data-steuer-x1="${zahl(x1)}" data-steuer-x0="${zahl(resR)}" data-steuer-y="${zahl(yA)}" data-speicher-breite="${zahl(resB)}" color="currentColor">`
    + `<defs>${fuell.slice(0, fuell.indexOf("</clipPath>") + 11)}</defs>`
    + gehaeuse
    + `<g class="sz-drossel-block" transform="translate(0 ${zahl(dyD)})">${roh}</g>`
    + fuell.slice(fuell.indexOf("</clipPath>") + 11) + wand + zufuhr + speicher + steuer + dot(xL) + dot(xR)
    + `<g transform="translate(${zahl(vx)} 0)">${innen(ventil.svg)}</g>`
    + text(12, xL) + text(6, resMitte)
    + "</svg>";
  return { svg, breite, hoehe };
}

/** Styles for the time delay valve symbol; add to SYMBOL_CSS (and DROSSEL_SYMBOL_CSS, if the page has it) on the page. */
export const ZEIT_SYMBOL_CSS = `
.sz-symbol .sz-zteil, .sz-symbol .sz-zweig { color: var(--sz-strich, currentColor); }
.sz-symbol .sz-zteil.stark, .sz-symbol .sz-zweig.stark, .sz-symbol .sz-betaetigung.stark { color: var(--sz-stark, #123f87); }
.sz-symbol .sz-zteil.blass, .sz-symbol .sz-zweig.blass, .sz-symbol .sz-betaetigung.blass { color: var(--sz-blass, #5a8cbf); }
.sz-symbol .sz-fuell { fill: var(--sz-stark, #123f87); fill-opacity: 0.55; stroke: none; }
.sz-symbol .sz-knoten-punkt { fill: var(--sz-strich, currentColor); }
`;

/**
 * Runtime, inlined as a classic script; it needs SYMBOL_LAUFZEIT (it calls `symbolStellen`) and runs on the symbol above.
 * `zeitSymbolStellen(svgEl, zustand)` with `zustand` = { anteil, offen, fuell, zufuhr, drossel, rueck, speicher, steuer }:
 * `anteil` and `offen` go to `symbolStellen` unchanged (slide of the valve's row of fields and colouring of its open paths: 1 =
 * field 0 over the ports, 0 = field 1); `fuell` 0…1 is how far the reservoir is filled from the left; the five tones are "stark",
 * "blass" or nothing for the ink colour. `steuer` colours the line to the triangle and the triangle itself; that line is drawn again
 * from the reservoir to the triangle at every call, because the triangle slides with the row.
 */
export const ZEIT_SYMBOL_LAUFZEIT = String.raw`
function zeitSymbolStellen(svgEl, zustand) {
  var z = zustand || {};
  symbolStellen(svgEl, z.anteil, z.offen);
  var num = function (n) { return Number(svgEl.getAttribute(n)) || 0; };
  var ton = function (el, name) {
    el.classList.remove("stark");
    el.classList.remove("blass");
    var t = z[name];
    if (t === "stark" || t === "blass") el.classList.add(t);
  };
  var teile = svgEl.querySelectorAll("[data-zteil]");
  for (var i = 0; i < teile.length; i += 1) ton(teile[i], teile[i].getAttribute("data-zteil"));
  var zweige = svgEl.querySelectorAll("[data-zweig]");
  for (var j = 0; j < zweige.length; j += 1) ton(zweige[j], zweige[j].getAttribute("data-zweig") === "drossel" ? "drossel" : "rueck");
  var dreieck = svgEl.querySelector('[data-art="steuerdreieck"]');
  if (dreieck) ton(dreieck, "steuer");
  var f = Number(z.fuell);
  f = f > 1 ? 1 : f >= 0 ? f : 0;                 // also catches a value that is not a number
  var fuell = svgEl.querySelector("[data-fuell]");
  if (fuell) fuell.setAttribute("width", String(Math.round(f * num("data-speicher-breite") * 100) / 100));
  var t = Number(z.anteil);
  t = t > 1 ? 1 : t >= 0 ? t : 0;
  var linie = svgEl.querySelector("[data-steuerlinie]");
  if (linie) {
    var x1 = Math.round((num("data-steuer-x1") - (1 - t) * num("data-feldbreite")) * 100) / 100;
    linie.setAttribute("d", "M" + num("data-steuer-x0") + " " + num("data-steuer-y") + "L" + x1 + " " + num("data-steuer-y"));
  }
}
`;
