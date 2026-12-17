// What `npm test` can say about the built page without starting a browser. The behaviour is checked by
// figur/tests/tools/pruefe-figur.mjs and the module next to it; this catches what would otherwise only show
// as a blank or broken page, and holds every number of the page against the model.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGENDE } from "./tools/legende-zeitverzoegerungsventil.mjs";
import { ZV, ZV_VZ as M, zvAbsolut, zvAnzeige, zvAnzeigeZeilen, zvRuhe, zvVerzoegerung, zvRueckstellzeit } from "../../figur/zeitverzoegerungsventil.mjs";

const HIER = dirname(fileURLToPath(import.meta.url));
const WURZEL = join(HIER, "..", "..");
const SEITE = join(WURZEL, "Zeitverzoegerungsventil", "index.html");
const BAU = join(WURZEL, "Zeitverzoegerungsventil", "tests", "tools", "build-zeitverzoegerungsventil.mjs");

execFileSync(process.execPath, [BAU], { cwd: WURZEL });
const html = readFileSync(SEITE, "utf8");
/** The visible text of the page: no script, style or drawing, no tags; one space between words. */
const sichtbar = html.replace(/<(script|style|svg)[^]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ");
const komma = (x, n = 2) => x.toFixed(n).replace(".", ",");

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
  assert.ok(existsSync(join(WURZEL, "Zeitverzoegerungsventil", "favicon.svg")));
});

test("Alle Bedienelemente sind da: Drossel, Versorgung, Signal, Impuls, Bauart, Automatik, Zeitlupe", () => {
  for (const id of ["umdr", "p-vers", "btn-signal", "btn-impuls", "zeitlupe", "btn-auto", "btn-explode", "kontrast", "btn-theme"]) {
    assert.ok(html.includes(`id="${id}"`), `Bedienelement ${id} fehlt`);
  }
  assert.match(html, new RegExp(`id="umdr" min="${M.umdrehungenMin}" max="${M.strom.umdrehungen}" step="0.1" value="3"`));
  assert.match(html, /id="p-vers" min="0" max="8" step="0.5" value="6"/);
  assert.match(html, /data-bauart="vz"/);
  assert.match(html, /data-bauart="vzo"/);
  // the page starts in real time: seconds are what it is about
  assert.match(html, /id="zeitlupe"[^>]* value="1"/);
});

test("Die Legende ist vollständig: neun Einträge, ein Knopf je Eintrag, jede Baugruppe gezeichnet, die Nippel unter einer Nummer", () => {
  assert.equal(LEGENDE.length, 9);
  assert.deepEqual(LEGENDE.map((e) => e.nr), ["01", "02", "03", "04", "05", "06", "07", "08", "09"]);
  assert.deepEqual(LEGENDE.map((e) => e.piece), ["nippel", "schutzkappe", "kappe6", "drossel", "kugel", "teller", "kolben", "feder", "gehaeuse"]);
  assert.equal((html.match(/class="pickbtn"/g) || []).length, LEGENDE.length);
  const gezeichnet = new Set([...html.matchAll(/data-piece="([A-Za-z0-9]+)"/g)].map((m) => m[1]));
  for (const e of LEGENDE) assert.ok(gezeichnet.has(e.piece), `Legendeneintrag "${e.piece}" hat keine Teile in der Zeichnung`);
  assert.match(LEGENDE[0].satz, /bilden eine Baugruppe und tragen eine Nummer/, "die Regel „vier Nippel, eine Nummer“ steht in der Legende");
  // the seat disc is one in the VZ build and two in the VZO build: both are drawn, each in its own variant
  assert.ok(html.includes('data-variante="vz"') && html.includes('data-variante="vzo"'));
  assert.ok(LEGENDE.find((e) => e.piece === "teller").bauart.vzo, "der Sitzteller hat für das VZO einen eigenen Text");
});

test("Jeder Legendensatz hat zwei bis fünf Sätze", () => {
  for (const e of [...LEGENDE, ...LEGENDE.filter((x) => x.bauart).flatMap((x) => Object.values(x.bauart))]) {
    const saetze = e.satz.split(/(?<=[.!?])\s+/).filter(Boolean);
    assert.ok(saetze.length >= 2 && saetze.length <= 5, `${e.piece ?? e.name}: ${saetze.length} Sätze`);
  }
});

test("Die Zahlen kommen aus dem Modell: Verzögerung, Rückstellung, Schwelle und Anzeige", () => {
  const u = 3, p = 6;
  const verz = zvVerzoegerung(M, u, zvAbsolut(p));
  assert.ok(verz > 0.3 && verz < 0.8, `die Verzögerung bei 3 Umdrehungen und 6 bar liegt bei ${verz}`);
  assert.ok(html.includes(`t = ${komma(verz)} s`), "die Verzögerung der Startstellung fehlt im Text");
  assert.ok(html.includes(`bei 6 bar ${komma(verz)} Sekunden`) , "6 bar fehlt im Text");
  assert.ok(sichtbar.includes(`bei 3 bar ${komma(zvVerzoegerung(M, u, zvAbsolut(3)), 2)} Sekunden`) || sichtbar.includes(`bei 3 bar ${komma(zvVerzoegerung(M, u, zvAbsolut(3)), 1)} Sekunden`), "3 bar fehlt im Text");
  // the catalogue's pauses for the return, per build
  assert.equal(ZV.vz.rueckMs, 55);
  assert.equal(ZV.vzo.rueckMs, 50);
  for (const b of ["vz", "vzo"]) assert.ok(zvRueckstellzeit(ZV[b], 0.3, zvAbsolut(6)) <= ZV[b].rueckMs / 1000 + 1e-9, `${b}: die Rückstellung braucht länger als die Pause des Katalogs`);
  assert.match(sichtbar, new RegExp(`${komma(M.schaltdruck, 1)} bar Überdruck, angenommen`));
  // the readout stands in the page without JavaScript: two lines
  const zeilen = zvAnzeigeZeilen(zvAnzeige(zvRuhe("vz", p, u), M, u));
  for (const z of zeilen) assert.ok(html.includes(z), `Anzeige „${z}“ fehlt`);
});

test("Zahlen im sichtbaren Text sind gerundet: keine mit sechs oder mehr Nachkommastellen", () => {
  assert.ok(sichtbar.length > 2000, "der sichtbare Text ist zu kurz, die Ausschnitt-Regel greift nicht");
  const lang = sichtbar.match(/\d+[.,]\d{6,}/g);
  assert.equal(lang, null, `Zahl mit zu vielen Nachkommastellen: ${lang}`);
  for (const e of LEGENDE) assert.equal(e.satz.match(/\d+[.,]\d{6,}/g), null, `${e.piece}: Zahl mit zu vielen Nachkommastellen`);
});

test("Der Erklärtext hat die Zeittabelle als echte HTML-Tabelle: fünf Fälle, zwei Bauarten, gegensätzlich", () => {
  const tabelle = html.match(/<table class="wahrheit">[^]*?<\/table>/)?.[0];
  assert.ok(tabelle, "keine Tabelle");
  assert.match(tabelle, /<caption>[^<]*im Modell/);
  assert.equal((tabelle.match(/<th scope="col">/g) || []).length, 3);
  const zeilen = [...tabelle.matchAll(/<tr><td>([^<]*)<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)].map((m) => m.slice(1));
  assert.equal(zeilen.length, 5);
  // in steady states the two builds are opposite: the one has an output under pressure where the other has none
  for (const [, vz, vzo] of zeilen.slice(0, 3)) assert.notEqual(vz.startsWith("unter Druck"), vzo.startsWith("unter Druck"), `${vz} / ${vzo} sind nicht gegensätzlich`);
  assert.match(zeilen[4][0], /kürzer als t/);
  assert.match(zeilen[4][1], /nichts schaltet/);
});

test("Der Text sagt: nachgezeichnet nach dem Funktionsschaltbild, ausschaltverzögert ist anders gemeint, was angenommen und was Katalog ist", () => {
  assert.match(sichtbar, /nachgezeichnet nach dem Funktionsschaltbild, nicht nach dem Innenaufbau des Festo-Ventils/);
  assert.match(sichtbar, /Es ist nicht die Ausschaltverzögerung aus dem Lehrbuch/);
  assert.match(sichtbar, /Ein zu kurzes Signal schaltet nichts/);
  assert.match(sichtbar, /Wiederholgenauigkeit von ±0,5 Sekunden/);
  assert.match(sichtbar, /Dichtungen an der Kolbenstange sind in der Zeichnung weggelassen/);
  assert.match(sichtbar, /Aus dem Katalog/);
  assert.ok(!/Pfeilrichtung/.test(sichtbar), "Pfeilrichtung: es ist kein Pfeil zu sehen");
});

test("Der Text verweist auf das Drosselrückschlagventil, das 3/2-Wegeventil und das Rückschlagventil, und alle drei Seiten gibt es", () => {
  for (const ordner of ["Drosselrueckschlagventil", "Wegeventil-3-2", "Rueckschlagventil"]) {
    assert.ok(html.includes(`href="../${ordner}/"`), `Verweis auf ${ordner} fehlt`);
    assert.ok(existsSync(join(WURZEL, ordner)), `${ordner} gibt es nicht`);
  }
});

test("Die Schaltzeichen tragen die Anschlussziffern, und nur Nummern und Anschlussbezeichnungen stehen als Schrift in der Zeichnung", () => {
  const texte = [...html.matchAll(/<text[^>]*class="sz-text"[^>]*>([^<]*)</g)].map((m) => m[1]);
  for (const z of ["1", "2", "3", "12", "6"]) assert.ok(texte.includes(z), `Ziffer ${z} fehlt im Schaltzeichen`);
  assert.match(html, /aria-label="Schaltzeichen Zeitverzögerungsventil VZ, einschaltverzögert/);
  assert.match(html, /aria-label="Schaltzeichen Zeitverzögerungsventil VZO, ausschaltverzögert/);
  const bez = [...html.matchAll(/<text class="anschluss-bez"[^>]*>([^<]*)</g)].map((m) => m[1]).sort();
  assert.deepEqual(bez, ["1", "12", "2", "3"]);
});

test("Die Teile der Zeichnung: Speicher, bewegte Teile in beiden Lagen, die Räume", () => {
  for (const marke of ['data-lage="schnitt"', 'data-lage="ganz"', 'data-hub="drossel"', 'data-hub="kugel"', 'data-raum="Z"', 'data-raum="S"', 'data-raum="V"', 'data-raum="A"',
    'data-raum="T"']) {
    assert.ok(html.includes(marke), `${marke} fehlt in der Zeichnung`);
  }
  // the piston and the three seat discs (one for the VZ, two for the VZO) travel with the piston
  assert.equal((html.match(/<g data-hub>/g) || []).length, 4);
});
