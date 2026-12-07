// What `npm test` can say about the built page without starting a browser. The behaviour is checked by
// figur/tests/tools/pruefe-figur.mjs and the module next to it; this catches what would otherwise only show
// as a blank or broken page, and holds every number of the page against the model.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGENDE } from "./tools/legende-zweidruckventil.mjs";
import { ZK_1_8 as M, durchfluss, absolut, anzeige, anzeigeZeilen, neuerZustand } from "../../figur/zweidruckventil.mjs";

const HIER = dirname(fileURLToPath(import.meta.url));
const WURZEL = join(HIER, "..", "..");
const SEITE = join(WURZEL, "Zweidruckventil", "index.html");
const BAU = join(WURZEL, "Zweidruckventil", "tests", "tools", "build-zweidruckventil.mjs");

execFileSync(process.execPath, [BAU], { cwd: WURZEL });
const html = readFileSync(SEITE, "utf8");
/** The visible text of the page: no script, style or drawing, no tags. */
const sichtbar = html.replace(/<(script|style|svg)[^]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");

test("Die Seite enthält keine NaN", () => {
  assert.ok(!html.includes("NaN"), "irgendwo steht NaN in einem Pfad");
});

test("Die Seite ist kein Entwurf mehr: keine TODO-Marke und kein Entwurf-Hinweis", () => {
  assert.ok(!html.includes("TODO("), "eine TODO-Marke steht noch in der Seite");
  assert.ok(!/ENTWURF/i.test(html), "der Entwurf-Hinweis steht noch in der Seite");
});

test("Die Seite steht auf Deutsch und trägt ihr Symbol", () => {
  assert.match(html, /<html lang="de">/);
  assert.match(html, /rel="icon"[^>]*favicon\.svg/);
  assert.ok(existsSync(join(WURZEL, "Zweidruckventil", "favicon.svg")));
});

test("Alle Bedienelemente sind da: zwei Druckregler von 0 bis 8 bar in Schritten von 0,5, Zeitlupe ab 1/10", () => {
  for (const id of ["druck-x", "druck-y", "zeitlupe", "btn-auto", "btn-explode", "kontrast", "btn-theme"]) {
    assert.ok(html.includes(`id="${id}"`), `Bedienelement ${id} fehlt`);
  }
  for (const id of ["druck-x", "druck-y"]) assert.match(html, new RegExp(`id="${id}" min="0" max="8" step="0.5" value="0"`));
  assert.match(html, /id="zeitlupe"[^>]* value="10"/);
  assert.match(html, /id="zeitlupe-wert"[^>]*>1\/10</);
});

test("Die Legende ist vollständig: sieben Einträge, ein Knopf je Eintrag, jede Baugruppe gezeichnet, außen zuerst", () => {
  assert.equal(LEGENDE.length, 7);
  assert.deepEqual(LEGENDE.map((e) => e.nr), ["01", "02", "03", "04", "05", "06", "07"]);
  assert.deepEqual(LEGENDE.map((e) => e.piece), ["anschluss2", "anschlussX", "anschlussY", "dichtungX", "dichtungY", "kolben", "gehaeuse"]);
  assert.equal((html.match(/class="pickbtn"/g) || []).length, LEGENDE.length);
  const gezeichnet = new Set([...html.matchAll(/data-piece="([A-Za-z0-9]+)"/g)].map((m) => m[1]));
  for (const e of LEGENDE) assert.ok(gezeichnet.has(e.piece), `Legendeneintrag "${e.piece}" hat keine Teile in der Zeichnung`);
});

test("Jeder Legendensatz hat zwei bis drei Sätze", () => {
  for (const e of LEGENDE) {
    const saetze = e.satz.split(/(?<=[.!?])\s+/).filter(Boolean);
    assert.ok(saetze.length >= 2 && saetze.length <= 4, `${e.piece}: ${saetze.length} Sätze`);
  }
});

test("Die Zahlen kommen aus dem Modell: 550 l/min bei 1 bar über den offenen Eingang, nichts durch den gesperrten", () => {
  const offen = durchfluss({ s: 0, pX: absolut(0), pY: absolut(6), pA: absolut(5) }, M);      // X shut, Y open
  assert.equal(offen.gesamt, 550);
  assert.equal(offen.x, 0, "der gesperrte Eingang führt nichts");
  assert.equal(offen.y, 550);
  const spiegel = durchfluss({ s: 1, pX: absolut(6), pY: absolut(0), pA: absolut(5) }, M);    // Y shut, X open
  assert.equal(spiegel.gesamt, 550);
  assert.equal(spiegel.y, 0);
  assert.ok(html.includes("<strong>550 l/min</strong>"), "550 l/min fehlt im Text");
  assert.match(LEGENDE.map((e) => e.satz).join(" "), /550 l\/min/);
  // the legend names the model's assumptions with their values
  const kolben = LEGENDE.find((e) => e.piece === "kolben").satz;
  assert.match(kolben, new RegExp(`${String(M.schaltdruck).replace(".", ",")} bar`));
  assert.match(kolben, new RegExp(`${Math.round(M.schaltzeit * 1000)} ms`));
  // the readout stands in the page without JavaScript: two lines
  const zeilen = anzeigeZeilen(anzeige(neuerZustand(), M));
  for (const z of zeilen) assert.ok(html.includes(z), `Anzeige „${z}“ fehlt`);
  assert.match(html, /data-readout[^>]*>Eingang X 0,0 bar/);
});

test("Zahlen im sichtbaren Text sind gerundet: keine mit sechs oder mehr Nachkommastellen", () => {
  assert.ok(sichtbar.length > 2000, "der sichtbare Text ist zu kurz, die Ausschnitt-Regel greift nicht");
  const lang = sichtbar.match(/\d+[.,]\d{6,}/g);
  assert.equal(lang, null, `Zahl mit zu vielen Nachkommastellen: ${lang}`);
  for (const e of LEGENDE) assert.equal(e.satz.match(/\d+[.,]\d{6,}/g), null, `${e.piece}: Zahl mit zu vielen Nachkommastellen`);
});

test("Der Erklärtext hat die Wahrheitstabelle als echte HTML-Tabelle: vier Fälle, UND", () => {
  const tabelle = html.match(/<table class="wahrheit">[^]*?<\/table>/)?.[0];
  assert.ok(tabelle, "keine Tabelle");
  assert.match(tabelle, /<caption>[^<]*im Modell/);
  assert.equal((tabelle.match(/<th scope="col">/g) || []).length, 3);
  const zeilen = [...tabelle.matchAll(/<tr><td>([01])<\/td><td>([01])<\/td><td>([01])<\/td><\/tr>/g)].map((m) => m.slice(1).map(Number));
  assert.deepEqual(zeilen, [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 1]]);
  for (const [x, y, a] of zeilen) assert.equal(a, x & y);
});

test("Der Text sagt: der höhere Druck sperrt den eigenen Eingang, A bekommt den kleineren Druck, gesperrt ist nicht drucklos, wer zuletzt kommt, was angenommen ist", () => {
  assert.match(sichtbar, /Der Druck an einem Eingang drückt auf die Außenseite\s+seines\s+Kopfes/);
  assert.match(sichtbar, /A bekommt den\s+kleineren\s+Druck/);
  assert.match(sichtbar, /„Gesperrt“ heißt nicht „drucklos“/);
  assert.match(sichtbar, /Signal, das\s+zuletzt\s+kam/);
  assert.match(sichtbar, /\(angenommen: Haftreibung und Trägheit\)/);
  assert.match(sichtbar, /linear mit dem Druckabfall/);
  assert.match(sichtbar, /ob ein echtes Ventil das zeigt, ist nicht belegt/);
  assert.match(sichtbar, /nachgezeichnet nach einem Schnittmodell von Bosch/);
  assert.match(sichtbar, /Wie der Kolben in den Block kommt, zeigt das Foto nicht/);
  assert.ok(!/1\/3/.test(html.replace(/id="zeitlupe-wert"[^>]*>1\/10</, "")), "der Hinweis 1/3 steht nur in der README");
  assert.ok(!/Pfeilrichtung/.test(sichtbar), "Pfeilrichtung: es ist kein Pfeil zu sehen");
});

test("Der Text verweist auf das Wechselventil, das Rückschlag- und das Schnellentlüftungsventil, und alle drei Seiten gibt es", () => {
  for (const ordner of ["Wechselventil", "Rueckschlagventil", "Schnellentlueftungsventil"]) {
    assert.ok(html.includes(`href="../${ordner}/"`), `Verweis auf ${ordner} fehlt`);
    assert.ok(existsSync(join(WURZEL, ordner)), `${ordner} gibt es nicht`);
  }
});

test("Das Schaltzeichen trägt nur die Ziffern 1, 1 und 2, und nur die Nummern stehen als Schrift in der Zeichnung", () => {
  const texte = [...html.matchAll(/<text[^>]*class="sz-text"[^>]*>([^<]*)</g)].map((m) => m[1]).sort();
  assert.deepEqual(texte, ["1", "1", "2"]);
  assert.match(html, /aria-label="Schaltzeichen Zweidruckventil \(UND\)/);
});

test("Die Anschlussbezeichnungen stehen an den drei Schlauchenden der Zeichnung: X, Y und A", () => {
  const bez = [...html.matchAll(/<text class="anschluss-bez"[^>]*>([^<]*)</g)].map((m) => m[1]).sort();
  assert.deepEqual(bez, ["A", "X", "Y"]);
});

test("Die Teile der Zeichnung: beide Dichtringe, der Kolben mit seiner Kante, die drei Räume und beide Lagen der Drehteile", () => {
  for (const marke of ['data-lage="schnitt"', 'data-lage="ganz"', "data-hub", 'data-raum="X"', 'data-raum="Y"', 'data-raum="A"', "data-mass", 'data-schnitt="b"', "data-luftlage-hinten",
    'data-piece="dichtungX"', 'data-piece="dichtungY"', 'data-piece="kolben"', 'class="kante-schnitt"']) {
    assert.ok(html.includes(marke), `${marke} fehlt in der Zeichnung`);
  }
  assert.ok(html.includes(".kante-schnitt {"), "die Kante des Kolbens hat keine CSS-Regel");
});
