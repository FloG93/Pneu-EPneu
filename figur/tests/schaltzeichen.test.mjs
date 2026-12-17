// The symbol must carry the same facts as ISO 1219-1: two fields, the paths in
// each, the fixed ports under one field, and a runtime that slides the fields.
import test from "node:test";
import assert from "node:assert/strict";
import {
  VENTIL_5_2, VENTIL_3_2_NC, VENTIL_3_2_NO, wegeventilSymbol, zylinderSymbol, SYMBOL_CSS, SYMBOL_LAUFZEIT,
  drosselRueckschlagSymbol, DROSSEL_SYMBOL_CSS, DROSSEL_SYMBOL_LAUFZEIT,
  wechselventilSymbol, WECHSEL_SYMBOL_CSS, WECHSEL_SYMBOL_LAUFZEIT,
  rueckschlagventilSymbol, RUECK_SYMBOL_CSS, RUECK_SYMBOL_LAUFZEIT,
  schnellentlueftungsSymbol, SCHNELL_SYMBOL_CSS, SCHNELL_SYMBOL_LAUFZEIT,
  zweidruckventilSymbol, ZWEIDRUCK_SYMBOL_CSS, ZWEIDRUCK_SYMBOL_LAUFZEIT,
  zeitverzoegerungsSymbol, ZEIT_SYMBOL_CSS, ZEIT_SYMBOL_LAUFZEIT,
} from "../schaltzeichen.mjs";

test("5/2 hat zwei Felder mit je zwei Wegen", () => {
  const { svg } = wegeventilSymbol(VENTIL_5_2);
  assert.equal((svg.match(/data-feld="/g) || []).length, 2);
  for (const w of ["1-4", "2-3", "1-2", "4-5"]) assert.ok(svg.includes(`data-weg="${w}"`));
});

test("Anschlüsse 1–5 und Betätigungen 14/12 sind beschriftet", () => {
  const { svg } = wegeventilSymbol(VENTIL_5_2, { rechts: "pneumatisch" });
  for (const n of ["1", "2", "3", "4", "5", "12", "14"]) assert.match(svg, new RegExp(`>${n}<`));
});

test("Feder rechts zeichnet eine Feder, pneumatisch ein Dreieck", () => {
  assert.match(wegeventilSymbol(VENTIL_5_2, { rechts: "feder" }).svg, /data-seite="rechts"[^>]*data-art="feder"/);
  assert.match(wegeventilSymbol(VENTIL_5_2, { rechts: "pneumatisch" }).svg, /data-seite="rechts"[^>]*data-art="pneumatisch"/);
});

test("Kein NaN, deutsche Beschreibung", () => {
  const { svg } = wegeventilSymbol(VENTIL_5_2);
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, /aria-label="Schaltzeichen 5\/2-Wegeventil/);
});

test("Laufzeit ist gültiges Skript", () => assert.doesNotThrow(() => new Function(SYMBOL_LAUFZEIT)));

test("Laufzeit und Stil enthalten keinen Backtick", () => {
  assert.ok(!SYMBOL_LAUFZEIT.includes("`"));
  assert.ok(!SYMBOL_CSS.includes("`"));
});

test("Das Symbol hat Maße, passende viewBox und nur die erlaubte Schrift", () => {
  const { svg, breite, hoehe } = wegeventilSymbol(VENTIL_5_2, { links: "pneumatisch", rechts: "pneumatisch" });
  assert.ok(breite > 0 && hoehe > 0);
  assert.ok(svg.includes(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /role="img"/);
  const texte = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).sort();
  assert.deepEqual(texte, ["1", "12", "14", "2", "3", "4", "5"]);
});

test("Anschlüsse stehen fest unter und über einem Feld, außerhalb der Felder-Gruppe", () => {
  const { svg } = wegeventilSymbol(VENTIL_5_2);
  const felder = svg.slice(svg.indexOf("<g data-felder"), svg.indexOf("</g><!--felder-->"));
  assert.ok(felder.length > 0);
  assert.ok(!felder.includes("data-anschluss"), "Anschlüsse gehören nicht in die bewegte Gruppe");
  assert.match(svg, /data-anschluss="5"/);
});

test("Feldgröße steuert die Breite, Größe skaliert ohne NaN", () => {
  const a = wegeventilSymbol(VENTIL_5_2, { feld: 60 });
  const b = wegeventilSymbol(VENTIL_5_2, { feld: 90 });
  assert.ok(b.breite > a.breite && b.hoehe > a.hoehe);
  assert.ok(!b.svg.includes("NaN"));
});

// A tiny stand-in for the DOM: just what the runtime touches.
function fakeSvg(svg, feld) {
  const klassen = (s) => {
    const set = new Set((s || "").split(/\s+/).filter(Boolean));
    return { set, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) };
  };
  const wege = [...svg.matchAll(/<path [^>]*data-weg="([^"]+)"[^>]*data-rolle="([^"]+)"/g)].map((m, i) => ({
    weg: m[1], rolle: m[2], feld: i < (svg.match(/data-feld="0"[^]*?data-feld="1"/)[0].match(/data-weg=/g) || []).length ? "0" : "1", classList: klassen("sz-weg"),
    getAttribute(n) { return n === "data-weg" ? this.weg : n === "data-rolle" ? this.rolle : null; },
    closest() { return { getAttribute: () => this.feld }; },
  }));
  const gruppe = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute() { return null; } };
  return {
    wege, gruppe,
    getAttribute: (n) => (n === "data-feldbreite" ? String(feld) : null),
    querySelector: (s) => (s === "[data-felder]" ? gruppe : null),
    querySelectorAll: (s) => (s === "[data-weg]" ? wege : []),
  };
}

test("Laufzeit schiebt die Felder und färbt nur offene Wege", () => {
  const { svg } = wegeventilSymbol(VENTIL_5_2, { feld: 60 });
  const el = fakeSvg(svg, 60);
  const stellen = new Function(`${SYMBOL_LAUFZEIT}; return symbolStellen;`)();
  stellen(el, 1, { a: 1, b: 0 });
  assert.match(el.gruppe.attrs.transform, /translate\((-?0|0) 0\)/);
  const k = (w) => [...el.wege.find((x) => x.weg === w).classList.set].join(" ");
  assert.match(k("1-4"), /stark/);
  assert.match(k("2-3"), /blass/);
  assert.ok(!/stark|blass/.test(k("1-2")) && !/stark|blass/.test(k("4-5")));
  stellen(el, 0, { a: 0, b: 1 });
  assert.match(el.gruppe.attrs.transform, /translate\(-60 0\)/);
  assert.ok(!/stark|blass/.test(k("1-4")));
  assert.match(k("1-2"), /stark/);
  assert.match(k("4-5"), /blass/);
  stellen(el, 0.5, { a: 0, b: 0 });
  assert.match(el.gruppe.attrs.transform, /translate\(-30 0\)/);
  for (const w of el.wege) assert.ok(!/stark|blass/.test([...w.classList.set].join(" ")), w.weg);
  stellen(el, 7, { a: 1, b: 1 });   // out of range is clamped, both sets may be open
  assert.match(el.gruppe.attrs.transform, /translate\((-?0) 0\)/);
});

// Horizontal reach of everything inside the sliding group, read from the
// coordinates actually written, at a given shift.
function reichweite(svg, schub) {
  const gruppe = svg.slice(svg.indexOf("<g data-felder"), svg.indexOf("</g><!--felder-->"));
  const xs = [];
  for (const m of gruppe.matchAll(/<rect[^>]*x="([\d.]+)"[^>]*width="([\d.]+)"/g)) xs.push(+m[1], +m[1] + +m[2]);
  for (const m of gruppe.matchAll(/ d="([^"]+)"/g)) for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) xs.push(+p[1]);
  return [Math.min(...xs) + schub, Math.max(...xs) + schub];
}

const VENTIL_3_2 = VENTIL_3_2_NC;

test("Die viewBox fasst das Symbol in beiden Endlagen", () => {
  for (const art of [VENTIL_5_2, VENTIL_3_2]) {
    for (const feld of [60, 90]) {
      const { svg, breite } = wegeventilSymbol(art, { links: "pneumatisch", rechts: "feder", feld });
      const n = art.felder.length;
      const a = reichweite(svg, 0);
      const b = reichweite(svg, -(n - 1) * feld);
      assert.ok(Math.min(a[0], b[0]) >= 0 && Math.max(a[1], b[1]) <= breite, `${feld}: ${a} ${b} in ${breite}`);
      assert.ok(Math.min(a[0], b[0]) < 10 && breite - Math.max(a[1], b[1]) < 10, "kein großer leerer Streifen");
    }
  }
});

test("Starke und blasse Wege richten sich nach dem Zufuhr-Anschluss", () => {
  const { svg } = wegeventilSymbol(VENTIL_3_2);
  assert.match(svg, /data-weg="1-2" data-rolle="druck"/);
  assert.match(svg, /data-weg="2-3" data-rolle="abluft"/);
  const el = fakeSvg(svg, 60);
  const stellen = new Function(`${SYMBOL_LAUFZEIT}; return symbolStellen;`)();
  stellen(el, 1, { a: 1, b: 0 });
  assert.match([...el.wege[0].classList.set].join(" "), /stark/);
  stellen(el, 0, { a: 0, b: 1 });
  assert.match([...el.wege[1].classList.set].join(" "), /blass/);
});

test("3/2 NC: Feld 0 trägt 1→2, Feld 1 trägt 2→3, links 12, rechts Feder ohne Nummer", () => {
  const { svg } = wegeventilSymbol(VENTIL_3_2_NC);
  const f0 = svg.slice(svg.indexOf('data-feld="0"'), svg.indexOf('data-feld="1"'));
  const f1 = svg.slice(svg.indexOf('data-feld="1"'), svg.indexOf("</g><!--felder-->"));
  assert.match(f0, /data-weg="1-2"/); assert.doesNotMatch(f0, /data-weg="2-3"/);
  assert.match(f1, /data-weg="2-3"/); assert.doesNotMatch(f1, /data-weg="1-2"/);
  assert.match(svg, /data-seite="links"[^>]*data-art="pneumatisch"[\s\S]*?>12<\/text>/);
  const rechts = svg.slice(svg.indexOf('data-seite="rechts"'), svg.indexOf("</g><!--felder-->"));
  assert.doesNotMatch(rechts, /<text/);
  assert.doesNotMatch(svg, />1[04]<\/text>/);
});
test("3/2 NO: links 10", () => {
  const { svg } = wegeventilSymbol(VENTIL_3_2_NO);
  assert.match(svg, /data-seite="links"[^>]*data-art="pneumatisch"[\s\S]*?>10<\/text>/);
  assert.match(svg, /data-weg="2-3"/);
});
test("3/2: pneumatisch auf der Federseite bleibt ohne Nummer (steuer null)", () => {
  const { svg } = wegeventilSymbol(VENTIL_3_2_NC, { links: "feder", rechts: "pneumatisch" });
  assert.doesNotMatch(svg, /sz-text" x="[\d.]+" y="[\d.]+" text-anchor="middle" font-size="12" fill="currentColor">null/);
  assert.doesNotMatch(svg, />null<|>undefined</);
});
test("5/2-Symbol byte-gleich zu vorher", async () => {
  // sha256 of the SVG strings as the module produced them before `steuer` existed.
  const { createHash } = await import("node:crypto");
  const h = (o) => createHash("sha256").update(wegeventilSymbol(VENTIL_5_2, o).svg).digest("hex");
  assert.equal(h({}), "637573278cf67f4292340f13587e8e0fe24f78856d65b684ff75bce11264285a");
  assert.equal(h({ rechts: "pneumatisch" }), "c2fcb84e3708513d8c3ada3bf24d3f59976e9742d8d2fc920f7c7101bad30101");
  assert.equal(h({ links: "feder", rechts: "pneumatisch", feld: 90 }), "92940aa95a2355a3db87f2e3a24fda8b990344d0f5f6f9ee4f52871b6c307686");
});
test("steuer der Beschreibungen", () => {
  assert.deepEqual(VENTIL_5_2.steuer, [14, 12]);
  assert.deepEqual(VENTIL_3_2_NC.steuer, [12, null]);
  assert.deepEqual(VENTIL_3_2_NO.steuer, [10, null]);
});

test("Zylinder einfachwirkend: Gehäuse, Kolben, Stange, Feder, ein Luftanschluss und die Entlüftung", () => {
  const { svg, breite, hoehe } = zylinderSymbol();
  for (const klasse of ["sz-rahmen", "sz-kolben", "sz-stange", "sz-feder", "sz-anschluss", "sz-entlueftung"]) {
    assert.equal((svg.match(new RegExp(`class="${klasse}"`, "g")) || []).length, 1, `${klasse} fehlt oder doppelt`);
  }
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /aria-label="Schaltzeichen einfachwirkender Zylinder mit Federrückstellung/);
  // the spring is a zigzag: nine peaks between the piston and the end wall
  assert.equal((svg.match(/class="sz-feder" d="([^"]+)"/)[1].match(/L/g) || []).length, 10);
});

test("Druckknopf als Betätigung: Stummel mit Halbkreis, die Wölbung weg vom Ventil", () => {
  const { svg } = wegeventilSymbol(VENTIL_3_2_NC, { links: "taster", rechts: "feder" });
  assert.match(svg, /data-seite="links" data-art="taster"/);
  assert.match(svg, /links Druckknopf, rechts Feder/);
  const bogen = svg.match(/data-art="taster"><path d="([^"]+)"/)[1];
  assert.match(bogen, /A[\d.]+ [\d.]+ 0 0 0 /, "links: Bogen gegen den Uhrzeigersinn, Wölbung nach links");
  const rechts = wegeventilSymbol(VENTIL_3_2_NC, { links: "feder", rechts: "taster" }).svg;
  assert.match(rechts.match(/data-seite="rechts" data-art="taster"><path d="([^"]+)"/)[1], /A[\d.]+ [\d.]+ 0 0 1 /);
  assert.ok(!svg.includes("NaN"));
});

// --- Drosselrückschlagventil (ISO 1219-1) ---------------------------------

test("Drosselrückschlagventil: zwei parallele Wege, einstellbare Drossel und Rückschlagventil mit Feder", () => {
  const { svg, breite, hoehe } = drosselRueckschlagSymbol();
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Schaltzeichen Drosselrückschlagventil/);
  assert.equal((svg.match(/data-weg="drossel"/g) || []).length, 1);
  assert.equal((svg.match(/data-weg="rueckschlag"/g) || []).length, 1);
  const drossel = svg.slice(svg.indexOf('data-weg="drossel"'), svg.indexOf('data-weg="rueckschlag"'));
  const rueck = svg.slice(svg.indexOf('data-weg="rueckschlag"'), svg.indexOf("</svg>"));
  // throttle: two facing arcs and the slanted adjusting arrow
  assert.equal((drossel.match(/class="sz-bogen"/g) || []).length, 2);
  assert.equal((drossel.match(/A[\d.]+ [\d.]+ 0 0 [01] /g) || []).length, 2, "Drossel: zwei Bögen");
  assert.match(drossel, /class="sz-verstell"/);
  const pfeil = drossel.match(/class="sz-verstell" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/);
  assert.ok(pfeil, "Schrägpfeil");
  assert.ok(+pfeil[1] !== +pfeil[3] && +pfeil[2] !== +pfeil[4], "Pfeil ist schräg");
  assert.ok(!/class="sz-kugel"/.test(drossel));
  // check valve: ball as a circle, V seat, spring
  assert.equal((rueck.match(/<circle class="sz-kugel"/g) || []).length, 1);
  assert.match(rueck, /class="sz-sitz"/);
  assert.match(rueck, /class="sz-feder"/);
  assert.ok((rueck.match(/class="sz-feder" d="([^"]+)"/)[1].match(/L/g) || []).length >= 6, "Feder als Zickzack");
  assert.ok(!/class="sz-bogen"/.test(rueck));
});

test("Drosselrückschlagventil: nur die Anschlüsse 1 und 2 als Schrift, 1 links, 2 rechts", () => {
  const { svg } = drosselRueckschlagSymbol({ feld: 90 });
  const texte = [...svg.matchAll(/<text[^>]*x="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((m) => [+m[1], m[2]]);
  assert.deepEqual(texte.map((t) => t[1]).sort(), ["1", "2"]);
  assert.ok(texte.find((t) => t[1] === "1")[0] < texte.find((t) => t[1] === "2")[0]);
  assert.match(svg, /data-anschluss="1"/); assert.match(svg, /data-anschluss="2"/);
  assert.ok(!drosselRueckschlagSymbol({ feld: 90 }).svg.includes("NaN"));
});

test("Drosselrückschlagventil: alle Koordinaten liegen in der viewBox", () => {
  for (const feld of [60, 90]) {
    const { svg, breite, hoehe } = drosselRueckschlagSymbol({ feld });
    for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
      for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) {
        assert.ok(+p[1] >= 0 && +p[1] <= breite && +p[2] >= 0 && +p[2] <= hoehe, `${feld}: ${p[0]}`);
      }
    }
    for (const m of svg.matchAll(/<circle[^>]*cx="([\d.]+)"[^>]*cy="([\d.]+)"[^>]*r="([\d.]+)"/g)) {
      assert.ok(+m[1] - +m[3] >= 0 && +m[1] + +m[3] <= breite && +m[2] - +m[3] >= 0 && +m[2] + +m[3] <= hoehe);
    }
  }
});

test("Drosselrückschlagventil: Laufzeit färbt nur den durchströmten Weg", () => {
  const { svg } = drosselRueckschlagSymbol();
  const klassen = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) }; };
  const wege = ["drossel", "rueckschlag"].map((w) => ({ w, classList: klassen(), getAttribute: (n) => (n === "data-weg" ? w : null) }));
  const el = { querySelectorAll: (s) => (s === "[data-weg]" ? wege : []) };
  const stellen = new Function(`${DROSSEL_SYMBOL_LAUFZEIT}; return drosselSymbolStellen;`)();
  const k = (w) => [...wege.find((x) => x.w === w).classList.set].join(" ");
  stellen(el, { drossel: 1, rueckschlag: 0, ton: "stark" });
  assert.match(k("drossel"), /stark/); assert.equal(k("rueckschlag"), "");
  stellen(el, { drossel: 0.4, rueckschlag: 1, ton: "blass" });
  assert.match(k("drossel"), /blass/); assert.match(k("rueckschlag"), /blass/);
  stellen(el, { drossel: 0, rueckschlag: 0, ton: "stark" });
  assert.equal(k("drossel"), ""); assert.equal(k("rueckschlag"), "");
  assert.ok(svg.length > 0);
});

test("Drosselrückschlagventil: Laufzeit und Stil ohne Backtick, Laufzeit ist gültig", () => {
  assert.ok(!DROSSEL_SYMBOL_LAUFZEIT.includes("`") && !DROSSEL_SYMBOL_CSS.includes("`"));
  assert.doesNotThrow(() => new Function(DROSSEL_SYMBOL_LAUFZEIT));
  // top-level names must not clash with the directional runtime
  assert.doesNotThrow(() => new Function(`${SYMBOL_LAUFZEIT}\n${DROSSEL_SYMBOL_LAUFZEIT}`));
});

test("Das neue Symbol ändert 3/2 nicht: Ausgabe von 3/2 NC und NO byte-gleich", async () => {
  const { createHash } = await import("node:crypto");
  const h = (art) => createHash("sha256").update(wegeventilSymbol(art, { links: "pneumatisch", rechts: "feder" }).svg).digest("hex");
  assert.equal(h(VENTIL_3_2_NC), "ff4923901b55559e44a706ecff2fde89f05d3940c72d290d00daf31e588608af");
  assert.equal(h(VENTIL_3_2_NO), "71676cac767375e535260c7131341e57834498535cce9450a6496f6f8a565355");
});

test("Drosselrückschlagventil ohne Feder: Kugel auf dem V-Sitz, kein Anschlag, keine Feder; mit Feder bleibt die Ausgabe wie sie war", () => {
  const ohne = drosselRueckschlagSymbol({ feder: false }).svg;
  assert.ok(!ohne.includes("sz-feder") && !ohne.includes("sz-anschlag"));
  assert.match(ohne, /<circle class="sz-kugel"/);
  assert.match(ohne, /class="sz-sitz"/);
  assert.match(ohne, /data-weg="drossel"/);
  assert.match(ohne, /Rückschlagventil ohne Feder/);
  assert.ok(!ohne.includes("NaN"));
  const mit = drosselRueckschlagSymbol().svg;
  assert.ok(mit.includes("sz-feder") && mit.includes("sz-anschlag"));
  assert.equal(drosselRueckschlagSymbol({ feder: true }).svg, mit);
});

// --- Wechselventil (ISO 1219-1) --------------------------------------------
// Drawn after the SMC symbol table (DIN ISO 1219-1): a rectangle, a straight line through it
// with a ball between two V seats that face each other, a dot on the line and the branch
// to port 2. The SMC table numbers 1 / 3 / 2 with 2 below; this page follows Wikipedia and
// the Festo catalogue: 1 – 1 and 2 on top.

test("Wechselventil: Rechteck, eine Kugel, zwei einander zugewandte V-Sitze, ein Knotenpunkt", () => {
  const { svg, breite, hoehe } = wechselventilSymbol();
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Schaltzeichen Wechselventil/);
  assert.equal((svg.match(/<rect class="sz-rahmen"/g) || []).length, 1);
  assert.equal((svg.match(/<circle class="sz-kugel"/g) || []).length, 1);
  assert.equal((svg.match(/<path class="sz-sitz"/g) || []).length, 2);
  assert.equal((svg.match(/<circle class="sz-knoten"/g) || []).length, 1);
  // seats face each other: the left apex lies left of its arms, the right apex right of its arms
  const sitze = [...svg.matchAll(/<path class="sz-sitz" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  assert.equal(sitze.length, 2);
  const [links, rechts] = sitze.sort((a, b) => a[2] - b[2]);
  assert.ok(links[0] > links[2] && links[4] > links[2], "linker Sitz: Spitze links, Schenkel nach rechts");
  assert.ok(rechts[0] < rechts[2] && rechts[4] < rechts[2], "rechter Sitz: Spitze rechts, Schenkel nach links");
  assert.equal(links[3], rechts[3], "beide Spitzen auf der Leitungshöhe");
  // the ball sits in the left seat at rest: its centre is right of the left apex, the seat's arms reach past it
  const kugel = svg.match(/<circle class="sz-kugel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).map(Number);
  assert.ok(kugel[1] > links[2] && kugel[1] < rechts[2]);
  assert.equal(kugel[2], links[3]);
});

test("Wechselventil: nur die Texte 1, 1 und 2; 1 links und rechts, 2 über dem Rechteck", () => {
  const { svg } = wechselventilSymbol({ feld: 90 });
  const texte = [...svg.matchAll(/<text[^>]*x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] }));
  assert.deepEqual(texte.map((t) => t.t).sort(), ["1", "1", "2"]);
  const rahmen = svg.match(/<rect class="sz-rahmen" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/).map(Number);
  const einsen = texte.filter((t) => t.t === "1").sort((a, b) => a.x - b.x);
  assert.ok(einsen[0].x < rahmen[1] && einsen[1].x > rahmen[1] + rahmen[3], "die Ziffern 1 stehen außerhalb links und rechts");
  assert.ok(texte.find((t) => t.t === "2").y < rahmen[2], "die 2 steht über dem Rechteck");
  for (const nr of ["1", "2"]) assert.match(svg, new RegExp(`data-anschluss="${nr}"`));
});

test("Wechselventil: die vier Teile für die Laufzeit tragen data-teil", () => {
  const { svg } = wechselventilSymbol();
  for (const t of ["kugel", "links", "rechts", "ausgang"]) {
    assert.equal((svg.match(new RegExp(`data-teil="${t}"`, "g")) || []).length, 1, t);
  }
  const ausgang = svg.slice(svg.indexOf('data-teil="ausgang"'));
  assert.match(ausgang, /class="sz-knoten"/);                        // dot and branch are the output
});

test("Wechselventil: alle Koordinaten liegen in der viewBox, die Kugel in beiden Sitzen", () => {
  for (const feld of [60, 90]) {
    const { svg, breite, hoehe } = wechselventilSymbol({ feld });
    for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
      for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) {
        assert.ok(+p[1] >= 0 && +p[1] <= breite && +p[2] >= 0 && +p[2] <= hoehe, `${feld}: ${p[0]}`);
      }
    }
    const k = svg.match(/<circle class="sz-kugel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).map(Number);
    const weg = Number(svg.match(/data-kugelweg="([\d.]+)"/)[1]);
    assert.ok(k[1] - k[3] >= 0 && k[1] + weg + k[3] <= breite, "Kugel bleibt auch am rechten Sitz im Bild");
  }
});

// A tiny stand-in for the DOM: just what the runtime touches.
function wechselDom(svg) {
  const klassen = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) }; };
  const attrs = Object.fromEntries([...svg.match(/<svg[^>]*>/)[0].matchAll(/ (data-[a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const teile = ["kugel", "links", "rechts", "ausgang"].map((t) => ({ t, attrs: {}, classList: klassen(),
    getAttribute(n) { return n === "data-teil" ? t : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } }));
  const mitten = ["links", "rechts"].map((m) => ({ m, attrs: {}, getAttribute(n) { return n === "data-mitte" ? m : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } }));
  return {
    teile, mitten,
    getAttribute: (n) => attrs[n] ?? null,
    querySelectorAll: (s) => (s === "[data-teil]" ? teile : s === "[data-mitte]" ? mitten : []),
  };
}

test("Wechselventil: Laufzeit stellt die Kugel und färbt links, rechts und Ausgang nach dem gegebenen Ton", () => {
  const { svg } = wechselventilSymbol({ feld: 60 });
  const el = wechselDom(svg);
  const stellen = new Function(`${WECHSEL_SYMBOL_LAUFZEIT}; return wechselSymbolStellen;`)();
  const weg = Number(svg.match(/data-kugelweg="([\d.]+)"/)[1]);
  const kugel = el.teile[0];
  const ton = (t) => [...el.teile.find((x) => x.t === t).classList.set].join(" ");
  stellen(el, { s: 0, links: null, rechts: "blass", ausgang: "stark" });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  assert.equal(ton("links"), ""); assert.equal(ton("rechts"), "blass"); assert.equal(ton("ausgang"), "stark");
  stellen(el, { s: 1, links: "stark", rechts: null, ausgang: "stark" });
  assert.equal(kugel.attrs.transform, `translate(${Math.round(weg * 100) / 100} 0)`);
  assert.equal(ton("links"), "stark"); assert.equal(ton("rechts"), ""); assert.equal(ton("ausgang"), "stark");
  stellen(el, { s: 0.5, links: "blass", rechts: "blass", ausgang: "blass" });
  assert.equal(kugel.attrs.transform, `translate(${Math.round(weg * 50) / 100} 0)`);
  stellen(el, { s: 7, links: "stark" });                        // out of range is clamped, missing tones clear
  assert.equal(kugel.attrs.transform, `translate(${Math.round(weg * 100) / 100} 0)`);
  assert.equal(ton("rechts"), "");
  stellen(el, { s: Number.NaN });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
});

test("Wechselventil: die Leitung links und rechts von der Kugel entsteht erst, wenn sie den Sitz verlassen hat", () => {
  const { svg } = wechselventilSymbol({ feld: 60 });
  const el = wechselDom(svg);
  const stellen = new Function(`${WECHSEL_SYMBOL_LAUFZEIT}; return wechselSymbolStellen;`)();
  const stueck = (m) => el.mitten.find((x) => x.m === m).attrs.d;
  stellen(el, { s: 0 });
  assert.equal(stueck("links"), "", "am linken Sitz: keine Leitung zwischen Spitze und Kugel");
  assert.match(stueck("rechts"), /^M[\d.]+ [\d.]+L[\d.]+ [\d.]+$/);
  stellen(el, { s: 1 });
  assert.match(stueck("links"), /^M/); assert.equal(stueck("rechts"), "");
  stellen(el, { s: 0.5 });
  assert.match(stueck("links"), /^M/); assert.match(stueck("rechts"), /^M/);
});

test("Wechselventil: Laufzeit und Stil ohne Backtick, Laufzeit gültig, Namen kollidieren nicht mit den anderen Laufzeiten", () => {
  assert.ok(!WECHSEL_SYMBOL_LAUFZEIT.includes("`") && !WECHSEL_SYMBOL_CSS.includes("`"));
  assert.doesNotThrow(() => new Function(WECHSEL_SYMBOL_LAUFZEIT));
  assert.doesNotThrow(() => new Function(`${SYMBOL_LAUFZEIT}\n${DROSSEL_SYMBOL_LAUFZEIT}\n${WECHSEL_SYMBOL_LAUFZEIT}`));
});

test("Das Wechselventil-Symbol ändert die anderen Symbole nicht: Ausgaben byte-gleich", async () => {
  const { createHash } = await import("node:crypto");
  const h = (s) => createHash("sha256").update(s).digest("hex");
  assert.equal(h(drosselRueckschlagSymbol().svg), "2accc274edc18de7d68066ec356a28231b165bfa10469b9c03f7ffa2df534274");
  assert.equal(h(drosselRueckschlagSymbol({ feder: false, feld: 90 }).svg), "34d9394e4f1a3dde1d7d3027d4a1127c5199564ef82af6e9f3b5031713564c0e");
  assert.equal(h(zylinderSymbol().svg), "ea6d02816f27cc00ff1ee42b9fe10a0548aecbd43bd35c74cafeb1beba322e56");
  assert.equal(h(SYMBOL_CSS + DROSSEL_SYMBOL_CSS + SYMBOL_LAUFZEIT + DROSSEL_SYMBOL_LAUFZEIT), "5b19288f6a576f50d1f8bdb45dc4627b3d4d91abf96e788a3b634fbd2e1506d9");
});

// --- Rückschlagventil mit Feder (ISO 1219-1) ---------------------------------------------
// A line from port 1 (left) to port 2 (right); in it a ball in a V seat whose apex points to 1 and whose arms open
// towards the ball, a spring on the other side of the ball pressing it into the seat, a stop bar behind the spring.
// Flow 1 -> 2 lifts the ball off the seat (free), flow 2 -> 1 presses it in (blocked).

test("Rückschlagventil: eine Kugel, ein V-Sitz mit der Spitze zum Anschluss 1, Feder und Anschlag auf der Seite von 2", () => {
  const { svg, breite, hoehe } = rueckschlagventilSymbol();
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Schaltzeichen Rückschlagventil/);
  assert.equal((svg.match(/<circle class="sz-kugel"/g) || []).length, 1);
  assert.equal((svg.match(/<path class="sz-sitz"/g) || []).length, 1);
  assert.equal((svg.match(/<path class="sz-feder"/g) || []).length, 1);
  assert.equal((svg.match(/<path class="sz-anschlag"/g) || []).length, 1);
  assert.equal((svg.match(/<rect/g) || []).length, 0, "ein Rückschlagventil hat kein Rechteck");
  const sitz = svg.match(/<path class="sz-sitz" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/).slice(1).map(Number);
  assert.ok(sitz[0] > sitz[2] && sitz[4] > sitz[2], "Spitze links, Schenkel nach rechts");
  assert.equal(sitz[3], sitz[1] + (sitz[5] - sitz[1]) / 2, "Spitze auf der Mitte der Schenkel");
  const kugel = svg.match(/<circle class="sz-kugel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).slice(1).map(Number);
  assert.ok(Math.abs(kugel[0] - kugel[2] * Math.SQRT2 - sitz[2]) < 0.02, "Ruhelage: die Schenkel berühren die Kugel (Mitte = Spitze + r·√2)");
  assert.equal(kugel[1], sitz[3]);
  const anschlag = svg.match(/<path class="sz-anschlag" d="M([\d.]+) /)[1];
  assert.ok(Number(anschlag) > kugel[0] + kugel[2], "Anschlag rechts von der Kugel");
});

test("Rückschlagventil: nur die Texte 1 und 2; 1 über der Leitung links, 2 über der Leitung rechts", () => {
  const { svg } = rueckschlagventilSymbol({ feld: 90 });
  const texte = [...svg.matchAll(/<text[^>]*x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] }));
  assert.deepEqual(texte.map((t) => t.t).sort(), ["1", "2"]);
  const sitzX = Number(svg.match(/<path class="sz-sitz" d="M[\d.]+ [\d.]+L([\d.]+) /)[1]);
  assert.ok(texte.find((t) => t.t === "1").x < sitzX && texte.find((t) => t.t === "2").x > sitzX);
  for (const nr of ["1", "2"]) assert.match(svg, new RegExp(`data-anschluss="${nr}"`));
});

test("Rückschlagventil: die drei Teile für die Laufzeit tragen data-teil (Eingang, Kugel, Ausgang)", () => {
  const { svg } = rueckschlagventilSymbol();
  for (const t of ["eingang", "kugel", "ausgang"]) assert.equal((svg.match(new RegExp(`data-teil="${t}"`, "g")) || []).length, 1, t);
  const eingang = svg.slice(svg.indexOf('data-teil="eingang"'), svg.indexOf('data-teil="kugel"'));
  assert.match(eingang, /data-mitte/);
  const ausgang = svg.slice(svg.indexOf('data-teil="ausgang"'));
  assert.match(ausgang, /class="sz-feder"/);       // the spring chamber is at the pressure of output 2
  assert.match(ausgang, /class="sz-anschlag"/);
});

test("Rückschlagventil: alle Koordinaten liegen in der viewBox, die Kugel auch bei offenem Teller", () => {
  for (const feld of [60, 90]) {
    const { svg, breite, hoehe } = rueckschlagventilSymbol({ feld });
    for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
      for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) {
        assert.ok(+p[1] >= 0 && +p[1] <= breite && +p[2] >= 0 && +p[2] <= hoehe, `${feld}: ${p[0]}`);
      }
    }
    const k = svg.match(/<circle class="sz-kugel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).map(Number);
    const weg = Number(svg.match(/data-kugelweg="([\d.]+)"/)[1]);
    const anschlag = Number(svg.match(/<path class="sz-anschlag" d="M([\d.]+) /)[1]);
    assert.ok(k[1] + weg + k[3] < anschlag - 0.15 * feld, "die Feder bleibt auch bei offenem Teller sichtbar lang");
  }
});

function rueckDom(svg) {
  const klassen = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) }; };
  const attrs = Object.fromEntries([...svg.match(/<svg[^>]*>/)[0].matchAll(/ (data-[a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const feder = { attrs: {}, getAttribute(n) { return n === "class" ? "sz-feder" : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } };
  feder.attrs.d = svg.match(/<path class="sz-feder" d="([^"]*)"/)[1];
  const teile = ["kugel", "eingang", "ausgang"].map((t) => ({ t, attrs: {}, classList: klassen(),
    getAttribute(n) { return n === "data-teil" ? t : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } }));
  const mitte = { attrs: {}, getAttribute(n) { return n === "data-mitte" ? "" : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } };
  return {
    teile, mitte, feder,
    getAttribute: (n) => attrs[n] ?? null,
    querySelector: (s) => (s === "[data-feder]" ? feder : null),
    querySelectorAll: (s) => (s === "[data-teil]" ? teile : s === "[data-mitte]" ? [mitte] : []),
  };
}

const nahe = (a, e, tol, was) => assert.ok(Math.abs(a - e) <= tol, `${was}: ${a} statt ${e} (±${tol})`);

test("Rückschlagventil: Laufzeit hebt die Kugel um h · Weg, staucht die Feder und färbt Eingang und Ausgang", () => {
  const { svg } = rueckschlagventilSymbol({ feld: 60 });
  const el = rueckDom(svg);
  const stellen = new Function(`${RUECK_SYMBOL_LAUFZEIT}; return rueckSymbolStellen;`)();
  const weg = Number(svg.match(/data-kugelweg="([\d.]+)"/)[1]);
  const kugel = el.teile[0];
  const ton = (t) => [...el.teile.find((x) => x.t === t).classList.set].join(" ");
  stellen(el, { h: 0, eingang: "blass", ausgang: "stark" });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  assert.equal(ton("eingang"), "blass"); assert.equal(ton("ausgang"), "stark");
  const d0 = el.feder.attrs.d;
  assert.equal(d0, svg.match(/<path class="sz-feder" d="([^"]*)"/)[1], "h = 0 zeichnet die Feder wie die statische Zeichnung");
  assert.equal(el.mitte.attrs.d, "", "auf dem Sitz: kein Leitungsstück zwischen Spitze und Kugel");
  stellen(el, { h: 1, eingang: "stark", ausgang: null });
  assert.equal(kugel.attrs.transform, `translate(${Math.round(weg * 100) / 100} 0)`);
  assert.equal(ton("eingang"), "stark"); assert.equal(ton("ausgang"), "");
  assert.match(el.mitte.attrs.d, /^M[\d.]+ [\d.]+L[\d.]+ [\d.]+$/, "offen: das Leitungsstück zwischen Spitze und Kugel erscheint");
  // the spring is shorter by exactly the lift, its stop end stays
  const anschlag = Number(svg.match(/<path class="sz-anschlag" d="M([\d.]+) /)[1]);
  const laenge = (d) => anschlag - Number([...d.matchAll(/[ML]([-\d.]+) /g)].map((m) => m[1]).at(-1));   // stop to the ball's edge
  nahe(laenge(d0) - laenge(el.feder.attrs.d), weg, 0.02, "Feder um den Hub kürzer");
  stellen(el, { h: 7 });                       // out of range is clamped, missing tones clear
  assert.equal(kugel.attrs.transform, `translate(${Math.round(weg * 100) / 100} 0)`);
  assert.equal(ton("eingang"), "");
  stellen(el, { h: Number.NaN });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  stellen(el, { h: 0.5 });
  assert.equal(kugel.attrs.transform, `translate(${Math.round(weg * 50) / 100} 0)`);
});

test("Rückschlagventil: Laufzeit und Stil ohne Backtick, Laufzeit gültig, Namen kollidieren nicht mit den anderen Laufzeiten", () => {
  assert.ok(!RUECK_SYMBOL_LAUFZEIT.includes("`") && !RUECK_SYMBOL_CSS.includes("`"));
  assert.doesNotThrow(() => new Function(RUECK_SYMBOL_LAUFZEIT));
  assert.doesNotThrow(() => new Function(`${SYMBOL_LAUFZEIT}\n${DROSSEL_SYMBOL_LAUFZEIT}\n${WECHSEL_SYMBOL_LAUFZEIT}\n${RUECK_SYMBOL_LAUFZEIT}`));
});

test("Das Rückschlagventil-Symbol ändert die anderen Symbole nicht: Ausgaben byte-gleich", async () => {
  const { createHash } = await import("node:crypto");
  const h = (s) => createHash("sha256").update(s).digest("hex");
  assert.equal(h(drosselRueckschlagSymbol().svg), "2accc274edc18de7d68066ec356a28231b165bfa10469b9c03f7ffa2df534274");
  assert.equal(h(drosselRueckschlagSymbol({ feder: false, feld: 90 }).svg), "34d9394e4f1a3dde1d7d3027d4a1127c5199564ef82af6e9f3b5031713564c0e");
  assert.equal(h(zylinderSymbol().svg), "ea6d02816f27cc00ff1ee42b9fe10a0548aecbd43bd35c74cafeb1beba322e56");
  assert.equal(h(SYMBOL_CSS + DROSSEL_SYMBOL_CSS + SYMBOL_LAUFZEIT + DROSSEL_SYMBOL_LAUFZEIT), "5b19288f6a576f50d1f8bdb45dc4627b3d4d91abf96e788a3b634fbd2e1506d9");
  assert.equal(h(wechselventilSymbol().svg), "d3deb1c0faa09a0b6ec3df1717f695517530df0b0a8a157a3b4054151cc900ac");
  assert.equal(h(wechselventilSymbol({ feld: 90 }).svg), "91a1d40defd3b3074dbbc543665380aa818a4ff030cba8c3f96a742a452a8f86");
  assert.equal(h(WECHSEL_SYMBOL_CSS + WECHSEL_SYMBOL_LAUFZEIT), "cd8f7528e4bf350150259dd883961d8f259d139efe9a592789b771466e968d2e");
  assert.equal(h(wegeventilSymbol(VENTIL_5_2).svg), "637573278cf67f4292340f13587e8e0fe24f78856d65b684ff75bce11264285a");
  assert.equal(h(wegeventilSymbol(VENTIL_3_2_NC).svg), "ff4923901b55559e44a706ecff2fde89f05d3940c72d290d00daf31e588608af");
  assert.equal(h(wegeventilSymbol(VENTIL_3_2_NO).svg), "71676cac767375e535260c7131341e57834498535cce9450a6496f6f8a565355");
});

// --- Schnellentlüftungsventil (Festo SEU, Schaltzeichen nach dem Katalog) ----------------------------------------
// A rectangle 2 : 1; port 1 enters on the left, an open V seat on the line, a dot in the middle with the branch up to port 2;
// right of the dot a ball in a V seat whose apex points to 3, the line out of the rectangle to the silencer (a rectangle with a
// tooth pattern and an open triangle), a dashed pilot line from the branch of 2 to the right way.

test("Schnellentlüftung: Rechteck 2 : 1, offener Sitz links, Kugel im Sitz rechts, Knoten, gestrichelte Steuerleitung, Schalldämpfer", () => {
  const { svg, breite, hoehe } = schnellentlueftungsSymbol();
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Schaltzeichen Schnellentlüftungsventil/);
  const rahmen = svg.match(/<rect class="sz-rahmen" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);
  assert.equal(rahmen[2], 2 * rahmen[3], "2 : 1");
  assert.equal((svg.match(/<circle class="sz-kugel"/g) || []).length, 1);
  assert.equal((svg.match(/<circle class="sz-knoten"/g) || []).length, 1);
  const sitze = [...svg.matchAll(/<path class="sz-sitz" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  assert.equal(sitze.length, 2);
  const [links, rechts] = sitze.sort((a, b) => a[2] - b[2]);
  assert.ok(links[0] > links[2] && links[4] > links[2], "links: Spitze links, Schenkel nach rechts");
  assert.ok(rechts[0] < rechts[2] && rechts[4] < rechts[2], "rechts: Spitze rechts, Schenkel nach links (zum Ball)");
  assert.equal(rechts[3], rechts[1] + (rechts[5] - rechts[1]) / 2, "Spitze auf der Mitte der Schenkel");
  const kugel = svg.match(/<circle class="sz-kugel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).slice(1).map(Number);
  assert.ok(Math.abs(kugel[0] + kugel[2] * Math.SQRT2 - rechts[2]) < 0.02, "Ruhelage: die Schenkel berühren die Kugel (Spitze = Mitte + r·√2)");
  assert.equal(kugel[1], rechts[3]);
  assert.ok(kugel[0] > rahmen[0] + rahmen[2] / 2, "die Kugel liegt rechts vom Knoten");
  assert.match(svg, /<path class="sz-steuer"[^>]*stroke-dasharray="[\d. ]+"/);
  assert.match(svg, /class="sz-schalldaempfer"/);
  assert.equal((svg.match(/<path class="sz-dreieck"/g) || []).length, 1);
  const sd = svg.match(/<rect class="sz-schalldaempfer" x="([\d.]+)"/)[1];
  assert.ok(Number(sd) > rahmen[0] + rahmen[2], "der Schalldämpfer steht außerhalb des Rechtecks");
});

test("Schnellentlüftung: die Texte 1, 2 und 3; 1 links, 2 über dem Rechteck, 3 rechts davon", () => {
  const { svg } = schnellentlueftungsSymbol({ feld: 90 });
  const texte = [...svg.matchAll(/<text[^>]*x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] }));
  assert.deepEqual(texte.map((t) => t.t).sort(), ["1", "2", "3"]);
  const r = svg.match(/<rect class="sz-rahmen" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/).slice(1).map(Number);
  const t = (n) => texte.find((x) => x.t === n);
  assert.ok(t("1").x < r[0], "1 links vom Rechteck");
  assert.ok(t("2").y < r[1] && t("2").x > r[0] && t("2").x < r[0] + r[2], "2 über dem Rechteck");
  assert.ok(t("3").x > r[0] + r[2], "3 rechts vom Rechteck");
  for (const nr of ["1", "2", "3"]) assert.match(svg, new RegExp(`data-anschluss="${nr}"`));
});

test("Schnellentlüftung: die vier Teile für die Laufzeit tragen data-teil (eingang, ausgang, abluft, kugel), der Schalldämpfer gehört zur Abluft", () => {
  const { svg } = schnellentlueftungsSymbol();
  for (const t of ["eingang", "ausgang", "abluft", "kugel"]) assert.equal((svg.match(new RegExp(`data-teil="${t}"`, "g")) || []).length, 1, t);
  const abluft = svg.slice(svg.indexOf('data-teil="abluft"'));
  assert.match(abluft.slice(0, abluft.indexOf("</g>")), /sz-schalldaempfer/);
  assert.match(svg.slice(svg.indexOf('data-teil="eingang"'), svg.indexOf('data-teil="ausgang"')), /data-mitte="links"/);
  const ausgang = svg.slice(svg.indexOf('data-teil="ausgang"'), svg.indexOf('data-teil="abluft"'));
  assert.match(ausgang, /data-mitte="rechts"/);
  assert.match(ausgang, /data-mitte="kugel"/);
  assert.match(ausgang, /sz-knoten/);
});

test("Schnellentlüftung: alle Koordinaten liegen in der viewBox, auch bei abgehobener Kugel", () => {
  for (const feld of [60, 90]) {
    const { svg, breite, hoehe } = schnellentlueftungsSymbol({ feld });
    for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
      for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) {
        assert.ok(+p[1] >= 0 && +p[1] <= breite && +p[2] >= 0 && +p[2] <= hoehe, `${feld}: ${p[0]}`);
      }
    }
    const k = svg.match(/<circle class="sz-kugel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).slice(1).map(Number);
    const weg = Number(svg.match(/data-kugelweg="([\d.]+)"/)[1]);
    const knoten = Number(svg.match(/<circle class="sz-knoten" cx="([\d.]+)"/)[1]);
    assert.ok(k[0] - weg - k[2] > knoten + 0.05 * feld, "auch abgehoben bleibt ein Stück Leitung zwischen Knoten und Kugel");
  }
});

function schnellDom(svg) {
  const klassen = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) }; };
  const attrs = Object.fromEntries([...svg.match(/<svg[^>]*>/)[0].matchAll(/ (data-[a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const teile = ["kugel", "eingang", "ausgang", "abluft"].map((t) => ({ t, attrs: {}, classList: klassen(),
    getAttribute(n) { return n === "data-teil" ? t : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } }));
  const mitten = ["links", "rechts", "kugel"].map((m) => ({ m, attrs: {}, getAttribute(n) { return n === "data-mitte" ? m : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } }));
  return {
    teile, mitten,
    getAttribute: (n) => attrs[n] ?? null,
    querySelectorAll: (s) => (s === "[data-teil]" ? teile : s === "[data-mitte]" ? mitten : []),
  };
}

test("Schnellentlüftung: Laufzeit hebt die Kugel nur nach unten (s < 0), öffnet den Weg links nur oben (s > 0) und färbt die Teile", () => {
  const { svg } = schnellentlueftungsSymbol({ feld: 60 });
  const el = schnellDom(svg);
  const stellen = new Function(`${SCHNELL_SYMBOL_LAUFZEIT}; return schnellSymbolStellen;`)();
  const weg = Number(svg.match(/data-kugelweg="([\d.]+)"/)[1]);
  const kugel = el.teile[0];
  const ton = (t) => [...el.teile.find((x) => x.t === t).classList.set].join(" ");
  const stueck = (m) => el.mitten.find((x) => x.m === m).attrs.d;
  const streckeOk = (d) => /^M[\d.]+ [\d.]+L[\d.]+ [\d.]+$/.test(d);
  // Belüften: cuff up, the nozzle shut, the left way open
  stellen(el, { s: 1, eingang: "stark", ausgang: "stark", abluft: null });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  assert.ok(streckeOk(stueck("links")), "Weg 1 → 2 offen: Leitungsstück vom Sitz zum Knoten");
  assert.equal(stueck("rechts"), "", "Düse zu: kein Stück zwischen Kugel und Sitzspitze");
  assert.equal(ton("eingang"), "stark"); assert.equal(ton("abluft"), "");
  // Entlüften: cuff down, the ball lifts off the seat of 3, the left way is shut
  stellen(el, { s: -1, eingang: null, ausgang: "stark", abluft: "blass" });
  assert.equal(kugel.attrs.transform, `translate(${-Math.round(weg * 100) / 100} 0)`);
  assert.equal(stueck("links"), "", "Weg 1 → 2 zu: die Lücke wie im Normsymbol");
  assert.ok(streckeOk(stueck("rechts")), "Düse offen: das Stück zwischen Kugel und Sitzspitze erscheint");
  assert.equal(ton("eingang"), ""); assert.equal(ton("abluft"), "blass");
  // the piece between dot and ball follows the ball and never has a negative length
  const kugelStueck = stueck("kugel").match(/^M([\d.]+) ([\d.]+)L([\d.]+) /);
  assert.ok(Number(kugelStueck[3]) > Number(kugelStueck[1]));
  // Mitte: both ways shut
  stellen(el, { s: 0 });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  assert.equal(stueck("links"), ""); assert.equal(stueck("rechts"), "");
  assert.equal(ton("ausgang"), "");
  // halfway down: the ball has moved half the way
  stellen(el, { s: -0.5 });
  assert.equal(kugel.attrs.transform, `translate(${-Math.round(weg * 50) / 100} 0)`);
  // out of range is clamped, not a number counts as the middle
  stellen(el, { s: -7 });
  assert.equal(kugel.attrs.transform, `translate(${-Math.round(weg * 100) / 100} 0)`);
  stellen(el, { s: 7 });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  stellen(el, { s: Number.NaN });
  assert.match(kugel.attrs.transform, /translate\(0 0\)/);
  assert.equal(stueck("links"), "");
});

test("Schnellentlüftung: Laufzeit und Stil ohne Backtick, Laufzeit gültig, Namen kollidieren nicht mit den anderen Laufzeiten", () => {
  assert.ok(!SCHNELL_SYMBOL_LAUFZEIT.includes("`") && !SCHNELL_SYMBOL_CSS.includes("`"));
  assert.doesNotThrow(() => new Function(SCHNELL_SYMBOL_LAUFZEIT));
  assert.doesNotThrow(() => new Function(`${SYMBOL_LAUFZEIT}\n${DROSSEL_SYMBOL_LAUFZEIT}\n${WECHSEL_SYMBOL_LAUFZEIT}\n${RUECK_SYMBOL_LAUFZEIT}\n${SCHNELL_SYMBOL_LAUFZEIT}`));
});

test("Das Schnellentlüftungs-Symbol ändert die anderen Symbole nicht: Ausgaben byte-gleich", async () => {
  const { createHash } = await import("node:crypto");
  const h = (s) => createHash("sha256").update(s).digest("hex");
  assert.equal(h(drosselRueckschlagSymbol().svg), "2accc274edc18de7d68066ec356a28231b165bfa10469b9c03f7ffa2df534274");
  assert.equal(h(zylinderSymbol().svg), "ea6d02816f27cc00ff1ee42b9fe10a0548aecbd43bd35c74cafeb1beba322e56");
  assert.equal(h(wechselventilSymbol().svg), "d3deb1c0faa09a0b6ec3df1717f695517530df0b0a8a157a3b4054151cc900ac");
  assert.equal(h(rueckschlagventilSymbol().svg), "8814ea2294a27e9a28ed6d55f748cf9d33d5b263533e6d528faf5d047879bb1f");
  assert.equal(h(WECHSEL_SYMBOL_CSS + WECHSEL_SYMBOL_LAUFZEIT + RUECK_SYMBOL_CSS + RUECK_SYMBOL_LAUFZEIT), "1e5c622fd0cc9ec44ba6b5a3e9ef39576cb130df824a473e428c0b52e5b1d52d");
});

// --- Zweidruckventil (ISO 1219-1) ------------------------------------------
// Drawn after the Festo symbol of the logic element ZK-1/8-B (catalogue 2024/08, page 3): a rectangle, in it a bar with a short
// wall at each end (the dumbbell piston), two short ticks at the top and at the bottom edge (the ends of the neck), both inputs
// "1" left and right, output "2" on top. The heads stand outside the neck: the piston shuts the input on whose tick its head lies.

const zdvTeile = (svg) => [...svg.matchAll(/data-teil="([a-z]+)"/g)].map((m) => m[1]);
const zdvPfade = (svg, klasse) => [...svg.matchAll(new RegExp(`<path class="${klasse}" d="([^"]+)"`, "g"))].map((m) => [...m[1].matchAll(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/g)].map((k) => k.slice(1).map(Number)));

test("Zweidruckventil: Rechteck, Stange mit zwei Wänden, vier Striche am Rand, Ziffern 1, 1, 2", () => {
  const { svg, breite, hoehe } = zweidruckventilSymbol();
  assert.ok(!svg.includes("NaN"));
  assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Schaltzeichen Zweidruckventil/);
  assert.equal((svg.match(/<rect class="sz-rahmen"/g) || []).length, 1);
  assert.equal((svg.match(/<path class="sz-stange"/g) || []).length, 1);
  assert.equal((svg.match(/<path class="sz-kopf"/g) || []).length, 2);
  const rahmen = svg.match(/<rect class="sz-rahmen" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/).map(Number);
  // two ticks at the top edge, two at the bottom edge, each running inwards from its edge
  const ticks = zdvPfade(svg, "sz-tick")[0];
  assert.equal(ticks.length, 4);
  assert.equal(ticks.filter((t) => t[1] === rahmen[2]).length, 2, "zwei Striche am oberen Rand");
  assert.equal(ticks.filter((t) => t[1] === rahmen[2] + rahmen[4]).length, 2, "zwei Striche am unteren Rand");
  for (const t of ticks) assert.equal(t[0], t[2], "senkrecht");
  const xs = [...new Set(ticks.map((t) => t[0]))].sort((a, b) => a - b);
  assert.equal(xs.length, 2, "oben und unten an denselben zwei Stellen");
  // the output sits between the neck ends, in the middle of the rectangle
  const mitte = rahmen[1] + rahmen[3] / 2;
  assert.ok(Math.abs((xs[0] + xs[1]) / 2 - mitte) < 0.02, "der Hals liegt mittig");
  const ausgang = zdvPfade(svg, "sz-leitung").flat().find((p) => p[0] === p[2] && p[3] === rahmen[2]);
  assert.equal(ausgang[0], mitte, "der Abzweig 2 steht in der Mitte");
  // the texts: 1 left and right outside, 2 above
  const texte = [...svg.matchAll(/<text[^>]*x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] }));
  assert.deepEqual(texte.map((t) => t.t).sort(), ["1", "1", "2"]);
  const einsen = texte.filter((t) => t.t === "1").sort((a, b) => a.x - b.x);
  assert.ok(einsen[0].x < rahmen[1] && einsen[1].x > rahmen[1] + rahmen[3], "die Ziffern 1 stehen außerhalb links und rechts");
  assert.ok(texte.find((t) => t.t === "2").y < rahmen[2], "die 2 steht über dem Rechteck");
});

test("Zweidruckventil: die Wände sitzen außerhalb der Halsenden; in der Ruhelage liegt die linke auf ihrem Strich", () => {
  const { svg } = zweidruckventilSymbol({ feld: 90 });
  const ticks = [...new Set(zdvPfade(svg, "sz-tick")[0].map((t) => t[0]))].sort((a, b) => a - b);
  const koepfe = zdvPfade(svg, "sz-kopf").map((p) => p[0][0]).sort((a, b) => a - b);
  assert.equal(koepfe[0], ticks[0], "Kopf X liegt auf dem linken Halsende (X zu)");
  assert.ok(koepfe[1] > ticks[1], "Kopf Y steht rechts außerhalb des rechten Halsendes (Y offen)");
  const weg = Number(svg.match(/data-kolbenweg="([\d.]+)"/)[1]);
  assert.ok(Math.abs(koepfe[1] - weg - ticks[1]) < 0.02, "der Hub schiebt den rechten Kopf genau auf sein Halsende");
  // at the other end of the travel the left head stands outside its tick, still inside the rectangle
  const rahmen = svg.match(/<rect class="sz-rahmen" x="([\d.]+)"/).map(Number);
  assert.ok(koepfe[0] - weg > rahmen[1], "der linke Kopf bleibt auch am anderen Ende im Rechteck");
  // the head is shorter than the rectangle and does not reach the ticks
  const kopf = zdvPfade(svg, "sz-kopf")[0][0];
  const tick = zdvPfade(svg, "sz-tick")[0][0];
  assert.ok(kopf[1] > tick[3] || kopf[3] < tick[1] || Math.abs(kopf[0] - tick[0]) > 0, "Köpfe und Striche berühren sich nicht");
});

test("Zweidruckventil: die Teile für die Laufzeit tragen data-teil", () => {
  const { svg } = zweidruckventilSymbol();
  const namen = zdvTeile(svg);
  assert.equal(namen.filter((n) => n === "kolben").length, 1);
  assert.equal(namen.filter((n) => n === "ausgang").length, 1);
  assert.equal(namen.filter((n) => n === "x").length, 2, "Leitung und Kopf X");
  assert.equal(namen.filter((n) => n === "y").length, 2, "Leitung und Kopf Y");
  for (const nr of ["1", "2"]) assert.match(svg, new RegExp(`data-anschluss="${nr}"`));
});

test("Zweidruckventil: alle Koordinaten liegen in der viewBox, der Kolben auch am anderen Ende des Hubs", () => {
  for (const feld of [60, 90]) {
    const { svg, breite, hoehe } = zweidruckventilSymbol({ feld });
    for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
      for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) {
        assert.ok(+p[1] >= 0 && +p[1] <= breite && +p[2] >= 0 && +p[2] <= hoehe, `${feld}: ${p[0]}`);
      }
    }
    const weg = Number(svg.match(/data-kolbenweg="([\d.]+)"/)[1]);
    const koepfe = zdvPfade(svg, "sz-kopf").map((p) => p[0][0]);
    assert.ok(Math.min(...koepfe) - weg >= 0, "der Kolben bleibt auch am anderen Ende im Bild");
  }
});

// A tiny stand-in for the DOM: just what the runtime touches.
function zweidruckDom(svg) {
  const klassen = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c) }; };
  const attrs = Object.fromEntries([...svg.match(/<svg[^>]*>/)[0].matchAll(/ (data-[a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const teile = zdvTeile(svg).map((t) => ({ t, attrs: {}, classList: klassen(),
    getAttribute(n) { return n === "data-teil" ? t : this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } }));
  return { teile, getAttribute: (n) => attrs[n] ?? null, querySelectorAll: (s) => (s === "[data-teil]" ? teile : []) };
}

test("Zweidruckventil: Laufzeit schiebt den Kolben und färbt X, Y und Ausgang nach dem gegebenen Ton", () => {
  const { svg } = zweidruckventilSymbol({ feld: 60 });
  const el = zweidruckDom(svg);
  const stellen = new Function(`${ZWEIDRUCK_SYMBOL_LAUFZEIT}; return zweidruckSymbolStellen;`)();
  const weg = Number(svg.match(/data-kolbenweg="([\d.]+)"/)[1]);
  const kolben = el.teile.find((x) => x.t === "kolben");
  const ton = (t) => el.teile.filter((x) => x.t === t).map((x) => [...x.classList.set].join(" "));
  stellen(el, { s: 0, x: "stark", y: "blass", ausgang: null });
  assert.equal(kolben.attrs.transform, "translate(0 0)");
  assert.deepEqual(ton("x"), ["stark", "stark"], "Leitung und Kopf X");
  assert.deepEqual(ton("y"), ["blass", "blass"]);
  assert.deepEqual(ton("ausgang"), [""]);
  stellen(el, { s: 1, x: "blass", y: "stark", ausgang: "blass" });
  assert.equal(kolben.attrs.transform, `translate(${-Math.round(weg * 100) / 100} 0)`);
  assert.deepEqual(ton("x"), ["blass", "blass"]); assert.deepEqual(ton("y"), ["stark", "stark"]); assert.deepEqual(ton("ausgang"), ["blass"]);
  stellen(el, { s: 0.5, x: "blass", y: "blass", ausgang: "blass" });
  assert.equal(kolben.attrs.transform, `translate(${-Math.round(weg * 50) / 100} 0)`);
  stellen(el, { s: 7, x: "stark" });                            // out of range is clamped, missing tones clear
  assert.equal(kolben.attrs.transform, `translate(${-Math.round(weg * 100) / 100} 0)`);
  assert.deepEqual(ton("y"), ["", ""]);
  stellen(el, { s: Number.NaN });
  assert.equal(kolben.attrs.transform, "translate(0 0)");
});

test("Zweidruckventil: Laufzeit und Stil ohne Backtick, Laufzeit gültig, Namen kollidieren nicht mit den anderen Laufzeiten", () => {
  assert.ok(!ZWEIDRUCK_SYMBOL_LAUFZEIT.includes("`") && !ZWEIDRUCK_SYMBOL_CSS.includes("`"));
  assert.doesNotThrow(() => new Function(ZWEIDRUCK_SYMBOL_LAUFZEIT));
  assert.doesNotThrow(() => new Function(`${SYMBOL_LAUFZEIT}\n${DROSSEL_SYMBOL_LAUFZEIT}\n${WECHSEL_SYMBOL_LAUFZEIT}\n${RUECK_SYMBOL_LAUFZEIT}\n${SCHNELL_SYMBOL_LAUFZEIT}\n${ZWEIDRUCK_SYMBOL_LAUFZEIT}`));
});

test("Das Zweidruckventil-Symbol ändert die anderen Symbole nicht: Ausgaben byte-gleich", async () => {
  const { createHash } = await import("node:crypto");
  const h = (s) => createHash("sha256").update(s).digest("hex");
  assert.equal(h(drosselRueckschlagSymbol().svg), "2accc274edc18de7d68066ec356a28231b165bfa10469b9c03f7ffa2df534274");
  assert.equal(h(zylinderSymbol().svg), "ea6d02816f27cc00ff1ee42b9fe10a0548aecbd43bd35c74cafeb1beba322e56");
  assert.equal(h(wechselventilSymbol().svg), "d3deb1c0faa09a0b6ec3df1717f695517530df0b0a8a157a3b4054151cc900ac");
  assert.equal(h(rueckschlagventilSymbol().svg), "8814ea2294a27e9a28ed6d55f748cf9d33d5b263533e6d528faf5d047879bb1f");
  assert.equal(h(wegeventilSymbol(VENTIL_5_2).svg), "637573278cf67f4292340f13587e8e0fe24f78856d65b684ff75bce11264285a");
  assert.equal(h(wegeventilSymbol(VENTIL_3_2_NC).svg), "ff4923901b55559e44a706ecff2fde89f05d3940c72d290d00daf31e588608af");
  assert.equal(h(WECHSEL_SYMBOL_CSS + WECHSEL_SYMBOL_LAUFZEIT + RUECK_SYMBOL_CSS + RUECK_SYMBOL_LAUFZEIT), "1e5c622fd0cc9ec44ba6b5a3e9ef39576cb130df824a473e428c0b52e5b1d52d");
  assert.equal(h(schnellentlueftungsSymbol().svg), "b8ec46c7872e54451a1945ce014599a4ecd32072c2ab6dc18d56cd2fb2af130b");
  assert.equal(h(SCHNELL_SYMBOL_CSS + SCHNELL_SYMBOL_LAUFZEIT), "ca5a55bd00af33f0a061c7908d485eaf8d09d53565f56b1868185a154004b542");
});

// --- Zeitverzögerungsventil VZ / VZO (ISO 1219-1) ---------------------------
// Drawn after the Festo function diagram (docs/superpowers/quellen/zeitventil/schaltzeichen-vz-vzo.png): in a housing rectangle
// port 12, the adjustable throttle with a check valve in parallel, the reservoir (port 6), the pilot triangle and the 3/2 valve
// with ports 2 (top), 1 and 3 (bottom) and the spring on the right. VZ: rest field 2 to 3, VZO: rest field 1 to 2.

const zvsBauarten = ["vz", "vzo"];
const zvsWerte = (svg, name) => [...svg.matchAll(new RegExp(` ${name}="([^"]*)"`, "g"))].map((m) => m[1]);

test("Zeitverzögerungsventil: Gehäuse, Drossel mit Rückschlagventil, Speicher, Steuerdreieck, Wegeventil; Ziffern 12, 6, 2, 1, 3", () => {
  for (const bauart of zvsBauarten) {
    const { svg, breite, hoehe } = zeitverzoegerungsSymbol({ bauart });
    assert.ok(!svg.includes("NaN"));
    assert.match(svg, new RegExp(`viewBox="0 0 ${breite} ${hoehe}"`));
    assert.match(svg, /role="img"/);
    assert.match(svg, /aria-label="Schaltzeichen Zeitverzögerungsventil/);
    assert.equal((svg.match(/class="sz-gehaeuse"/g) || []).length, 1, "ein Gehäuse");
    assert.equal((svg.match(/class="sz-speicher"/g) || []).length, 1, "ein Speicher");
    assert.deepEqual(zvsWerte(svg, "data-zweig").sort(), ["drossel", "rueckschlag"]);
    assert.equal((svg.match(/data-art="steuerdreieck"/g) || []).length, 1);
    assert.equal((svg.match(/data-feld="/g) || []).length, 2, "zwei Felder");
    const texte = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).sort();
    assert.deepEqual(texte, ["1", "12", "2", "3", "6"].sort(), "keine Schrift außer den Anschlussziffern");
  }
});

test("Zeitverzögerungsventil: VZ ist das 3/2-Ventil NC (Ruhe 2 → 3), VZO das NO (Ruhe 1 → 2); die Wege stimmen mit den Wegebeschreibungen", () => {
  for (const [bauart, art] of [["vz", VENTIL_3_2_NC], ["vzo", VENTIL_3_2_NO]]) {
    const { svg } = zeitverzoegerungsSymbol({ bauart });
    const felder = svg.split('<g data-feld="').slice(1).map((t) => [...t.slice(0, t.indexOf('<g data-art')).matchAll(/data-weg="(\d)-(\d)"/g)].map((w) => [Number(w[1]), Number(w[2])]));
    assert.deepEqual(felder, art.felder, `${bauart}: Wege je Feld`);
    assert.match(svg, new RegExp(`data-bauart="${bauart}"`));
  }
  assert.throws(() => zeitverzoegerungsSymbol({ bauart: "os" }), /Unbekannte Bauart/);
  assert.notEqual(zeitverzoegerungsSymbol({ bauart: "vz" }).svg, zeitverzoegerungsSymbol({ bauart: "vzo" }).svg);
});

test("Zeitverzögerungsventil: die Teile sitzen in Reihenfolge von links nach rechts (12, Drossel, Speicher, Dreieck, Ventil) auf einer Achse", () => {
  const { svg } = zeitverzoegerungsSymbol({ feld: 60 });
  const achse = Number(svg.match(/data-steuer-y="([\d.]+)"/)[1]);
  const speicher = svg.match(/class="sz-speicher" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/).map(Number);
  assert.ok(Math.abs(speicher[2] + speicher[4] / 2 - achse) < 0.02, "der Speicher sitzt auf der Achse der Steuerleitung");
  const x0 = Number(svg.match(/data-steuer-x0="([\d.]+)"/)[1]);
  assert.ok(Math.abs(x0 - (speicher[1] + speicher[3])) < 0.02, "die Steuerleitung beginnt am rechten Rand des Speichers");
  const x1 = Number(svg.match(/data-steuer-x1="([\d.]+)"/)[1]);
  assert.ok(x1 > x0 + 60 * 0.9, "bei betätigtem Ventil ist die Steuerleitung um ein Feld länger als in Ruhe");
  // port 12 left of the reservoir, port 6 over the reservoir, the valve (with 2) right of it
  const vx = Number(svg.match(/<g transform="translate\(([\d.]+) 0\)">/)[1]);
  const xText = (nr) => Number(svg.match(new RegExp(`data-anschluss="${nr}"><text class="sz-text" x="([\\d.]+)"`))[1]);
  assert.ok(xText(12) < xText(6) && xText(6) < x0 && x0 < vx + 60);
  assert.ok(Math.abs(xText(6) - (speicher[1] + speicher[3] / 2)) < 0.02);
});

test("Zeitverzögerungsventil: alle Koordinaten liegen in der viewBox, auch mit dem Ventil in Ruhe und betätigt", () => {
  for (const bauart of zvsBauarten) for (const feld of [44, 60, 90]) {
    const { svg, breite, hoehe } = zeitverzoegerungsSymbol({ feld, bauart });
    const vx = Number(svg.match(/<g transform="translate\(([\d.]+) 0\)">/)[1]);
    const dy = Number(svg.match(/class="sz-drossel-block" transform="translate\(0 ([\d.]+)\)"/)[1]);
    // the valve group and the throttle group have an offset; every path of the valve is checked with it
    for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
      for (const p of m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) {
        const x = +p[1], y = +p[2];
        assert.ok(x >= 0 && x <= breite && y >= 0 && y <= hoehe + dy, `${bauart} ${feld}: ${p[0]}`);
      }
    }
    assert.ok(vx > 0 && vx < breite);
    const gehaeuse = svg.match(/class="sz-gehaeuse" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/).map(Number);
    assert.ok(gehaeuse[1] >= 0 && gehaeuse[1] + gehaeuse[3] <= breite && gehaeuse[2] + gehaeuse[4] <= hoehe, `${bauart} ${feld}: Gehäuse im Bild`);
  }
});

// A stand-in for the DOM, as far as the runtime touches it: elements with attributes and classes, selected by attribute name.
function zeitDom(svg) {
  const klassen = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c) }; };
  const el = (attrs) => ({ attrs: { ...attrs }, classList: klassen(),
    getAttribute(n) { return this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = String(v); }, closest() { return null; } });
  const wurzel = Object.fromEntries([...svg.match(/<svg[^>]*>/)[0].matchAll(/ (data-[a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const alle = [];
  const neu = (attrs) => { const e = el(attrs); alle.push(e); return e; };
  for (const m of svg.matchAll(/<(?:g|path|rect)[^>]*>/g)) {
    const attrs = Object.fromEntries([...m[0].matchAll(/ ([a-z-]+)(?:="([^"]*)")?/g)].map((a) => [a[1], a[2] ?? ""]));
    if (["data-zteil", "data-zweig", "data-fuell", "data-steuerlinie", "data-felder", "data-weg"].some((k) => k in attrs) || attrs["data-art"] === "steuerdreieck") neu(attrs);
  }
  const passt = (e, sel) => {
    const zt = sel.match(/^\[data-(zteil|zweig)="([a-z]+)"\]$/);
    if (zt) return e.attrs[`data-${zt[1]}`] === zt[2];
    if (sel === "[data-felder]") return "data-felder" in e.attrs;
    if (sel === "[data-weg]") return "data-weg" in e.attrs;
    if (sel === "[data-zteil]") return "data-zteil" in e.attrs;
    if (sel === "[data-zweig]") return "data-zweig" in e.attrs;
    if (sel === "[data-fuell]") return "data-fuell" in e.attrs;
    if (sel === "[data-steuerlinie]") return "data-steuerlinie" in e.attrs;
    if (sel === '[data-art="steuerdreieck"]') return e.attrs["data-art"] === "steuerdreieck";
    throw new Error(`Selektor ${sel} kennt der Ersatz nicht`);
  };
  for (const e of alle) if ("data-weg" in e.attrs) e.closest = () => ({ getAttribute: () => (e.attrs["data-weg"] === "1-2" || e.attrs["data-weg"] === "2-1" ? e.feld ?? "0" : e.feld ?? "0") });
  return { alle, getAttribute: (n) => wurzel[n] ?? null,
    querySelector: (sel) => alle.find((e) => passt(e, sel)) ?? null, querySelectorAll: (sel) => alle.filter((e) => passt(e, sel)) };
}
const zeitStellen = () => new Function(`${SYMBOL_LAUFZEIT}\n${ZEIT_SYMBOL_LAUFZEIT}; return zeitSymbolStellen;`)();

test("Zeitverzögerungsventil: Laufzeit füllt den Speicher von links, färbt die Teile nach Ton und zieht die Steuerleitung mit dem Feld", () => {
  const { svg } = zeitverzoegerungsSymbol({ feld: 60 });
  const el = zeitDom(svg);
  const stellen = zeitStellen();
  const num = (n) => Number(el.getAttribute(n));
  const fuell = el.querySelector("[data-fuell]");
  const linie = el.querySelector("[data-steuerlinie]");
  const ton = (name) => [...el.querySelector(`[data-zteil="${name}"]`).classList.set].join(" ");
  const tonOf = (e) => [...e.classList.set].join(" ");
  stellen(el, { anteil: 0, offen: { a: 0, b: 1 }, fuell: 0 });
  assert.equal(fuell.attrs.width, "0");
  assert.equal(linie.attrs.d, `M${num("data-steuer-x0")} ${num("data-steuer-y")}L${num("data-steuer-x1") - 60} ${num("data-steuer-y")}`, "in Ruhe ist die Leitung ein Feld kürzer");
  stellen(el, { anteil: 1, offen: { a: 1, b: 0 }, fuell: 1, zufuhr: "stark", drossel: "stark", speicher: "stark", steuer: "stark" });
  assert.equal(Number(fuell.attrs.width), num("data-speicher-breite"));
  assert.equal(linie.attrs.d, `M${num("data-steuer-x0")} ${num("data-steuer-y")}L${num("data-steuer-x1")} ${num("data-steuer-y")}`);
  assert.equal(ton("zufuhr"), "stark"); assert.equal(ton("speicher"), "stark"); assert.equal(ton("steuer"), "stark");
  assert.equal(tonOf(el.querySelector('[data-zweig="drossel"]')), "stark");
  assert.equal(tonOf(el.querySelector('[data-zweig="rueckschlag"]')), "", "kein Ton, wenn kein Ton gegeben ist");
  assert.equal(tonOf(el.querySelector('[data-art="steuerdreieck"]')), "stark");
  stellen(el, { anteil: 0.5, fuell: 0.5, rueck: "blass", zufuhr: "blass", steuer: "blass" });
  assert.equal(Number(fuell.attrs.width), Math.round(0.5 * num("data-speicher-breite") * 100) / 100);
  assert.equal(tonOf(el.querySelector('[data-zweig="rueckschlag"]')), "blass");
  assert.equal(tonOf(el.querySelector('[data-zweig="drossel"]')), "");
  assert.equal(ton("speicher"), "");
  assert.equal(linie.attrs.d, `M${num("data-steuer-x0")} ${num("data-steuer-y")}L${num("data-steuer-x1") - 30} ${num("data-steuer-y")}`);
  // out of range is clamped, rubbish counts as 0, a missing state clears everything
  stellen(el, { anteil: 5, fuell: 9 });
  assert.equal(Number(fuell.attrs.width), num("data-speicher-breite"));
  stellen(el, { anteil: Number.NaN, fuell: Number.NaN });
  assert.equal(fuell.attrs.width, "0");
  assert.doesNotThrow(() => stellen(el));
  assert.equal(ton("zufuhr"), "");
});

test("Zeitverzögerungsventil: Laufzeit und Stil ohne Backtick, gültig, ohne Namensstoß mit den anderen Laufzeiten", () => {
  assert.ok(!ZEIT_SYMBOL_LAUFZEIT.includes("`") && !ZEIT_SYMBOL_CSS.includes("`"));
  assert.doesNotThrow(() => new Function(ZEIT_SYMBOL_LAUFZEIT));
  const alle = [SYMBOL_LAUFZEIT, DROSSEL_SYMBOL_LAUFZEIT, WECHSEL_SYMBOL_LAUFZEIT, RUECK_SYMBOL_LAUFZEIT, SCHNELL_SYMBOL_LAUFZEIT, ZWEIDRUCK_SYMBOL_LAUFZEIT, ZEIT_SYMBOL_LAUFZEIT].join("\n");
  assert.doesNotThrow(() => new Function(alle));
  const namen = [...alle.matchAll(/^function ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  assert.deepEqual(namen.filter((n, i) => namen.indexOf(n) !== i), [], "eine Funktion zweimal im selben Skript würde die erste still ersetzen");
});

test("Das Zeitverzögerungs-Symbol und die neue Betätigung ändern die anderen Symbole nicht: Ausgaben byte-gleich", async () => {
  const { createHash } = await import("node:crypto");
  const h = (s) => createHash("sha256").update(s).digest("hex");
  assert.equal(h(wegeventilSymbol(VENTIL_5_2, { rechts: "pneumatisch" }).svg), "c2fcb84e3708513d8c3ada3bf24d3f59976e9742d8d2fc920f7c7101bad30101");
  assert.equal(h(wegeventilSymbol(VENTIL_5_2, { links: "taster", rechts: "feder", feld: 90 }).svg), "0837c2a2338db03fcb7caea7fcd058293ae1fc7db8d405fc96bfdb3cbf2d7af6");
  assert.equal(h(wegeventilSymbol(VENTIL_3_2_NO).svg), "71676cac767375e535260c7131341e57834498535cce9450a6496f6f8a565355");
  assert.equal(h(wegeventilSymbol(VENTIL_3_2_NO, { feld: 90, links: "taster", rechts: "pneumatisch" }).svg), "5777ed027bf509064ad4900bc4541e63dde107a5c64b8410bc602d150f69b03a");
  assert.equal(h(drosselRueckschlagSymbol({ feder: false, feld: 90 }).svg), "34d9394e4f1a3dde1d7d3027d4a1127c5199564ef82af6e9f3b5031713564c0e");
  assert.equal(h(zweidruckventilSymbol().svg), "38c21ac9972c0a6755b2af81d4fba7cdb476deb72d4e9a597ff15b91ec7d11d1");
  assert.equal(h([SYMBOL_CSS, SYMBOL_LAUFZEIT, DROSSEL_SYMBOL_CSS, DROSSEL_SYMBOL_LAUFZEIT, WECHSEL_SYMBOL_CSS, WECHSEL_SYMBOL_LAUFZEIT, RUECK_SYMBOL_CSS, RUECK_SYMBOL_LAUFZEIT,
    SCHNELL_SYMBOL_CSS, SCHNELL_SYMBOL_LAUFZEIT, ZWEIDRUCK_SYMBOL_CSS, ZWEIDRUCK_SYMBOL_LAUFZEIT].join("")), "2f93e809efbc22b8d9eb738fbab2528d13f87999c4462a2a5a2a4a8a6bf94fbc");
});
