// What `npm test` can say about the built page without starting a browser. The behaviour is checked by
// figur/tests/tools/pruefe-figur.mjs and the module next to it; this catches what would otherwise only show
// as a blank or broken page, and holds every number of the page against the model.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGENDE } from "./tools/legende-schnellentlueftungsventil.mjs";
import { SEU_1_4 as M, durchfluss, absolut, anzeige, anzeigeZeilen, neuerZustand } from "../../figur/schnellentlueftungsventil.mjs";

const HIER = dirname(fileURLToPath(import.meta.url));
const WURZEL = join(HIER, "..", "..");
const SEITE = join(WURZEL, "Schnellentlueftungsventil", "index.html");
const BAU = join(WURZEL, "Schnellentlueftungsventil", "tests", "tools", "build-schnellentlueftungsventil.mjs");

execFileSync(process.execPath, [BAU], { cwd: WURZEL });
const html = readFileSync(SEITE, "utf8");
const komma = (x) => String(x).replace(".", ",");

test("Die Seite enthält keine NaN", () => {
  assert.ok(!html.includes("NaN"), "irgendwo steht NaN in einem Pfad");
});

test("Die Seite steht auf Deutsch und trägt ihr Symbol", () => {
  assert.match(html, /<html lang="de">/);
  assert.match(html, /rel="icon"[^>]*favicon\.svg/);
  assert.ok(existsSync(join(WURZEL, "Schnellentlueftungsventil", "favicon.svg")));
});

test("Alle Bedienelemente sind da, und es gibt keinen Entlüftungsknopf (das Ventil entlüftet allein durch den Druckunterschied)", () => {
  for (const id of ["druck-eingang", "zeitlupe", "btn-auto", "btn-explode", "kontrast", "btn-theme"]) {
    assert.ok(html.includes(`id="${id}"`), `Bedienelement ${id} fehlt`);
  }
  assert.ok(!html.includes('id="btn-entlueften"'), "ein Entlüftungsknopf passt nicht zu diesem Bauteil");
  // the slider from 0 to 8 bar in steps of half a bar, the slow motion starting at 1/10
  assert.match(html, /id="druck-eingang" min="0" max="8" step="0.5" value="0"/);
  assert.match(html, /id="zeitlupe"[^>]* value="10"/);
  assert.match(html, /id="zeitlupe-wert"[^>]*>1\/10</);
});

test("Die Legende ist vollständig: acht Einträge, ein Knopf je Eintrag, jede Baugruppe gezeichnet, außen zuerst", () => {
  assert.equal(LEGENDE.length, 8);
  assert.deepEqual(LEGENDE.map((e) => e.nr), ["01", "02", "03", "04", "05", "06", "07", "08"]);
  assert.deepEqual(LEGENDE.map((e) => e.piece), ["anschluss2", "anschluss1", "haltering", "schalldaempfer", "oring", "duese", "manschette", "gehaeuse"]);
  assert.equal((html.match(/class="pickbtn"/g) || []).length, LEGENDE.length);
  const gezeichnet = new Set([...html.matchAll(/data-piece="([a-z0-9]+)"/g)].map((m) => m[1]));
  for (const e of LEGENDE) assert.ok(gezeichnet.has(e.piece), `Legendeneintrag "${e.piece}" hat keine Teile in der Zeichnung`);
});

test("Jeder Legendensatz hat zwei bis fünf Sätze", () => {
  for (const e of LEGENDE) {
    const saetze = e.satz.split(/(?<=[.!?])\s+/).filter(Boolean);
    assert.ok(saetze.length >= 2 && saetze.length <= 5, `${e.piece}: ${saetze.length} Sätze`);
  }
});

test("Die Manschette ist als Gummi mit Lippen beschrieben, und was nachgezeichnet oder angenommen ist, steht dabei", () => {
  const satz = LEGENDE.find((e) => e.piece === "manschette").satz;
  assert.match(satz, /Lippen/);
  assert.match(satz, /nachgezeichnet/);
  assert.match(satz, new RegExp(`${komma(M.bandDp)} bar Druckunterschied in ${Math.round(M.schaltzeit * 1000)} ms um \\(angenommen\\)`));
  assert.match(satz, new RegExp(`Hub von ${M.hub} mm ist überhöht`));
});

test("Die Zahlen kommen aus dem Modell: 960 l/min belüften, 1100 l/min entlüften, 2300 l/min bei 6 → 0 bar, nichts in der Mitte", () => {
  assert.equal(durchfluss({ s: 1, p1: absolut(6), p2: absolut(5) }, M).q12, 960);
  assert.equal(durchfluss({ s: -1, p1: absolut(0), p2: absolut(1) }, M).q23, 1100);
  assert.equal(durchfluss({ s: -1, p1: absolut(0), p2: absolut(6) }, M).q23, 2300);
  assert.deepEqual(durchfluss({ s: 0, p1: absolut(3), p2: absolut(3) }, M), { q12: 0, q23: 0 });
  const text = html.match(/<div class="lesetext">[^]*?<\/div>/)[0];
  for (const q of [M.qBel, M.qEnt, M.qEntMax]) assert.ok(text.includes(`${q} l/min`), `${q} l/min fehlt im Text`);
  assert.ok(text.includes(`<strong>${M.qBel * M.qMaxFaktor} l/min</strong>`), "die Begrenzung der Anzeige fehlt im Text");
  assert.match(text, /schreibt dann „\(begrenzt\)“ dazu/);
  // the readout stands in the page without JavaScript: two lines
  const zeilen = anzeigeZeilen(anzeige(neuerZustand(), M));
  for (const z of zeilen) assert.ok(html.includes(z), `Anzeige „${z}“ fehlt`);
  assert.match(zeilen[1], /^Manschette in der Mitte · beide Wege zu · Durchfluss 0\u00a0l\/min$/);
  assert.match(html, /data-readout[^>]*>Eingang 1 0,0 bar/);
});

test("Der Erklärtext hat die Zustandstabelle als echte HTML-Tabelle: drei Fälle, im Modell", () => {
  const tabelle = html.match(/<table class="wahrheit">[^]*?<\/table>/)?.[0];
  assert.ok(tabelle, "keine Tabelle");
  assert.match(tabelle, /<caption>[^<]*im Modell/);
  assert.equal((tabelle.match(/<th scope="col">/g) || []).length, 3);
  assert.match(tabelle, /<th scope="col">Manschette \(im Modell\)<\/th>/);
  const zeilen = [...tabelle.matchAll(/<tr><td>([^<]*)<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)].map((m) => m.slice(1));
  assert.equal(zeilen.length, 3);
  assert.deepEqual(zeilen.map((z) => z[0]), ["p1 &gt; p2", "p1 &lt; p2", "p1 = p2"]);
  assert.match(zeilen[0][1], /^oben, Düse zu/);
  assert.match(zeilen[1][1], /^unten, Eingang 1 zu/);
  assert.equal(zeilen[2][1], "in der Mitte");
  assert.match(zeilen[0][2], /von 1 nach 2/);
  assert.match(zeilen[1][2], /von 2 nach 3, bis p2 den Druck an 1 erreicht hat/);
  assert.match(zeilen[2][2], /beide Wege zu/);
});

test("Der Text sagt die Annahmen und die Abgrenzung: nachgezeichnet, Innen-/Außengewinde angenommen, Zylinder statt Sechskant, 95 dB(A), Verweise", () => {
  assert.match(html, /nachgezeichnet nach diesem Schnittbild/);
  assert.match(html, /welches Ende Innengewinde und welches Außengewinde hat<\/strong>, ist in der Seite <strong>angenommen<\/strong>/);
  assert.match(html, /Sechskant am Zapfen ist in der Zeichnung ein <strong>Zylinder<\/strong>/);
  assert.ok((html.match(/95 dB\(A\)/g) ?? []).length >= 4, "95 dB(A): in der Legende des Schalldämpfers und dreimal im Text");
  assert.match(html, /folgt dem Druck an 1 nach unten/);
  assert.match(html, /entlüftet <strong>nur bis 1 bar<\/strong>/);
  assert.match(html, /direkt am Zylinder<\/strong> eingebaut/);
  for (const ziel of ["Wechselventil", "Drosselrueckschlagventil", "Rueckschlagventil"]) assert.match(html, new RegExp(`href="\\.\\./${ziel}/"`));
  assert.ok(!/Pfeilrichtung/.test(html), "kein Pfeil in der Zeichnung, also keine Pfeilrichtung");
  assert.ok(!/schneller als/.test(html), "der Text behauptet nicht, die Entlüftung sei schneller als eine andere");
  assert.match(html, /ideal dicht/);
});

test("Das Schaltzeichen trägt nur die Ziffern 1, 2 und 3, und die Anschlussbezeichnungen der Zeichnung sind 1 und 2", () => {
  const texte = [...html.matchAll(/<text[^>]*class="sz-text"[^>]*>([^<]*)</g)].map((m) => m[1]).sort();
  assert.deepEqual(texte, ["1", "2", "3"]);
  assert.match(html, /aria-label="Schaltzeichen Schnellentlüftungsventil: /);
  const bez = [...html.matchAll(/<text class="anschluss-bez"[^>]*>([^<]*)</g)].map((m) => m[1]).sort();
  assert.deepEqual(bez, ["1", "2"]);
});

test("Die Teile der Zeichnung: beide Lagen der Drehteile, die drei Räume, der bewegte Körper, die zwei Luftwege", () => {
  for (const marke of ['data-lage="schnitt"', 'data-lage="ganz"', "data-hub", 'data-raum="E"', 'data-raum="A"', 'data-raum="D"', "data-mass", 'data-schnitt="b"', 'data-schnitt="d"', "data-luftlage-hinten"]) {
    assert.ok(html.includes(marke), `${marke} fehlt in der Zeichnung`);
  }
  assert.equal((html.match(/<g data-teil="kugel"/g) || []).length, 1);
  for (const piece of ["gehaeuse", "manschette", "duese", "schalldaempfer", "haltering", "oring", "anschluss1", "anschluss2"]) assert.ok(html.includes(`data-piece="${piece}"`), piece);
  // the two ways of the particles: 1 -> 2 and 2 -> 3, each with a route and a colour side
  assert.match(html, /const BAHNEN = \{"bel":\{"punkte":.*"ent":\{"punkte":/);
  assert.match(html, /const SEITE_VON = \{"bel":"E","ent":"A"\}/);
});

test("Das Gehäuse trägt Maße des Katalogs: 42,5 mm hoch, Achse 2 bei 27 mm, Ø 29 und Ø 33, Schlüsselweite 19 mm", () => {
  const bau = readFileSync(BAU, "utf8");
  assert.match(bau, /const XA = 38, ZP = 27, HOEHE = 42\.5/);
  assert.match(bau, /const R_U = 14\.5, R_O = 16\.5, Z_O = 30/);
  assert.match(bau, /const R_STUMPF = 9\.5, Z_STUMPF = 9\.5/);
});

/** The text a reader sees: no script, no style, no drawing, no markup. */
const sichtbarerText = (seite) => seite.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ");

test("Im Text der Seite steht keine Zahl mit sechs oder mehr Nachkommastellen (Fließkommareste wie 0,010000000000000002)", () => {
  const treffer = sichtbarerText(html).match(/\d+[.,]\d{6,}/g) ?? [];
  assert.deepEqual(treffer, []);
  const legende = LEGENDE.map((e) => e.satz).join(" ").match(/\d+[.,]\d{6,}/g) ?? [];
  assert.deepEqual(legende, []);
});

test("Textkorrekturen der Abschlussprüfung: Schaltzeichen-Satz, 1100 l/min, belegt gegen angenommen, nichts ohne Quelle als Katalog, Zweck, Schreibweise", () => {
  const legende = (nr) => LEGENDE.find((e) => e.nr === nr).satz;
  // 1. the sentence under the symbol says what the symbol draws: free path 1 -> 2, the ball in the branch 2 -> 3
  assert.match(html, /Von 1 nach 2 strömt die Luft frei durch den offenen Sitz links\. Der Zweig von 2 über die Kugel und das Schalldämpfersymbol nach 3 ist durch die Kugel gesperrt/);
  assert.ok(!/solange die Kugel nicht auf ihm liegt/.test(html), "die Kugel liegt im Zweig 2 → 3, nicht auf dem Weg 1 → 2");
  // 2. the catalogue measures at 6 -> 5 bar; the display puts 1100 l/min on 1 bar against the ambient, and says so
  assert.ok(!/je bei 1 bar Druckabfall/.test(html + legende("08")), "der Katalog misst bei 6 → 5 bar, nicht bei 1 bar Druckabfall");
  assert.match(legende("08"), /Normwerte \(6 → 5 bar\)/);
  assert.match(html, new RegExp(`Normwerte \\(6 → 5 bar\\) und ${M.qEntMax} l/min`));
  assert.match(html, new RegExp(`legt den Katalogwert von ${M.qEnt} l/min auf einen Druckabfall von 1 bar gegen die Umgebung \\(p2 = 1 bar Überdruck\\)`));
  // 3. what is proven and what is assumed, as the sources say it
  assert.match(html, /Aus dem Katalog belegt sind die drei Durchflüsse, G1\/4[^.]*95 dB\(A\), die Außenmaße, das Gewicht, die Werkstoffe \(Zink-Druckguss, NBR\) und der Aufbau des Funktionsschnitts/);
  assert.match(html, /Angenommen sind die Innenmaße, der Hub, die Form der Lippen und der Werkstoff des Schalldämpfers/);
  assert.ok(!/Katalog sind nur/.test(html), "zu streng: Gewicht, Werkstoffe und Aufbau sind belegt");
  // 4. nothing without a source stands as fact
  assert.match(legende("03"), /vermutlich[^.]*\(angenommen, ohne Quelle\)/);
  assert.ok(!/ohne ihn würde das poröse Teil/.test(legende("03")));
  assert.ok(!/langer, enger Weg/.test(html), "„eng“ steht in keiner Quelle");
  // 5. the purpose, without a number and without a superlative
  assert.match(sichtbarerText(html), /entlüftet die Kammer des Zylinders schneller und der Kolben fährt dadurch schneller ein oder aus/);
  assert.ok(!/schneller als|schnellste|am schnellsten|jede andere|jedes andere/.test(sichtbarerText(html)), "kein Vergleich und kein Superlativ");
  // 6. spelling
  assert.ok(!/statt dessen/.test(html + LEGENDE.map((e) => e.satz).join(" ")), "„stattdessen“ in einem Wort");
});
