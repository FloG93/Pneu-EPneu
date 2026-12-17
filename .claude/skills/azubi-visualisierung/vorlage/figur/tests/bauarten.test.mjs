// Two variants of one part on one page: what the build script and the live script share. The behaviour in the browser (the
// switch, the legend's texts, the hidden parts) is measured by the pages' own browser modules through figur/tests/tools/pruefe-schnitt.mjs;
// here are the pure helpers, the build's treatment of the variants and the script text that would otherwise show only as a blank page.
import test from "node:test";
import assert from "node:assert/strict";
import * as k from "../../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as A from "../../.claude/skills/anatomy/kit/audit.mjs";
import * as EX from "../explode.mjs";
import * as LEG from "../legende.mjs";
import * as LU from "../luft.mjs";
import { LAUFZEIT as BEDIENUNG } from "../bedienung.mjs";
import { ZEITLUPE_LAUFZEIT } from "../seite.mjs";
import { zeichner } from "../zylinderteile.mjs";
import { normteile } from "../normteile.mjs";
import { schnittTeile } from "../schnittteile.mjs";
import { LAUFZEIT as SCHNITT_LAUFZEIT, lebendSkript } from "../schnittseite.mjs";
import {
  bauartenVon, variantenAttribute, ankerAllerBauarten, nummernSichtbar, endeJeBauart, bauartSchalter, schaltzeichenBauarten,
  legendeJeBauart, bauartKonstanten, BAUART_CSS, BAUART_HILFEN, LAUFZEIT,
} from "../bauarten.mjs";

const P = k.fitProjection([[0, -20, 0], [100, 20, 70]], 900, 800, { pad: 40, azimuth: 38, elevation: 34 });
const MOVE = { grund: [0, 0, 0], luft: [0, 0, 0], gehaeuse: [0, 0, 0], kolben: [0, 0, 0], teller: [-50, 0, 0], leitung: [0, 20, 0] };

function neu() {
  const z = zeichner({ P, MOVE });
  const NT = normteile({ P, rec: z.rec, put: z.put, gruppe: z.gruppe });
  return { ...z, NT, ST: schnittTeile({ P, MOVE, R: z.R, rec: z.rec, put: z.put, gruppe: z.gruppe, NT }) };
}
const kiste = (rec, x0, x1, name = "k") => rec(A.box([x0, -8, 0], [x1, 0, 10], { name }));

test("Welche Bauarten gezeichnet werden: alle, oder die eine, die --nur= nennt; eine fremde ist ein Fehler", () => {
  assert.deepEqual(bauartenVon(["vz", "vzo"], ["node", "build.mjs"]), ["vz", "vzo"]);
  assert.deepEqual(bauartenVon(["vz", "vzo"], ["node", "build.mjs", "--audit", "--nur=vzo"]), ["vzo"]);
  assert.throws(() => bauartenVon(["vz", "vzo"], ["--nur=xx"]), /keine Bauart dieser Seite \(vz, vzo\)/);
});

test("Attribute einer Gruppe: ohne Bauart nichts, mit Bauart die Kennung, und verborgen, wenn es nicht die Startbauart ist", () => {
  assert.equal(variantenAttribute({}, "vz"), "");
  assert.equal(variantenAttribute({ variante: "vz" }, "vz"), ' data-variante="vz"');
  assert.equal(variantenAttribute({ variante: "vzo" }, "vz"), ' data-variante="vzo" hidden=""');
  assert.equal(variantenAttribute({ variante: "vzo" }), ' data-variante="vzo"', "ohne Startbauart bleibt alles sichtbar");
});

test("Der Zeichner: bauart() ordnet die folgenden Teile einer Bauart zu, bauart(null) beendet es; benannte Bewegung", () => {
  const { R, put, gruppe, bauart } = neu();
  gruppe("gehaeuse");
  put([0, 0, 0], "<g/>", [], { name: "gehaeuse.a" });
  gruppe("teller");
  bauart("vz");
  put([0, 0, 0], "<g/>", [], { name: "teller.vz" });
  put([0, 0, 0], "<g/>", [], { name: "teller.beweglich", hub: "teller" });
  put([0, 0, 0], "<g/>", [], { name: "teller.kolben", hub: true });
  bauart(null);
  put([0, 0, 0], "<g/>", [], { name: "teller.gemeinsam" });
  const von = (n) => R.items.find((it) => it.name === n);
  assert.equal(von("gehaeuse.a").variante, undefined);
  assert.equal(von("teller.vz").variante, "vz");
  assert.equal(von("teller.gemeinsam").variante, undefined, "nach bauart(null) wieder ohne Bauart");
  assert.equal(von("teller.beweglich").svg, '<g data-hub="teller"><g/></g>');
  assert.equal(von("teller.kolben").svg, "<g data-hub><g/></g>", "hub: true bleibt wie es war");
});

test("Die Zeichnung: ein Teil einer Bauart trägt sie, nur die Startbauart ist zu sehen, gemeinsame Teile bleiben ohne Kennung", () => {
  const { ST, put, gruppe, bauart } = neu();
  gruppe("gehaeuse");
  put([50, 0, 10], "<g class=\"g\"/>", [], { name: "gehaeuse.koerper" });
  gruppe("teller");
  bauart("vz"); put([50, 0, 20], "<g class=\"a\"/>", [], { name: "teller.vz" });
  bauart("vzo"); put([50, 0, 20], "<g class=\"b\"/>", [], { name: "teller.vzo" });
  bauart(null);
  const svg = ST.figur({ W: 900, H: 800, label: "Ein Test", standard: "vz" });
  assert.match(svg, /<g data-g="gehaeuse" data-piece="gehaeuse"><g class="g"\/><\/g>/);
  assert.match(svg, /<g data-g="teller" data-piece="teller" data-variante="vz"><g class="a"\/><\/g>/);
  assert.match(svg, /<g data-g="teller" data-piece="teller" data-variante="vzo" hidden=""><g class="b"\/><\/g>/);
  // without bauarten the drawing is the one every page had
  assert.doesNotMatch(neu().ST.figur({ W: 900, H: 800, label: "x" }), /data-variante/);
});

test("Anordnen: zwischen Teilen zweier Bauarten wird keine Reihenfolge verlangt, zwischen Teil und gemeinsamem Teil schon", () => {
  const { ST, R, put, gruppe, rec, bauart } = neu();
  gruppe("gehaeuse");
  put([50, -4, 5], "<g/>", [kiste(rec, 40, 60)], { name: "gehaeuse.koerper" });
  gruppe("teller");
  bauart("vz"); put([50, -4, 5], "<g/>", [kiste(rec, 45, 55)], { name: "teller.vz" });
  // the second one stands a little deeper and to the side, so that without the rule the two would be asked for an order
  bauart("vzo"); put([51, -3, 5], "<g/>", [rec(A.box([46, -6, 0], [56, 0, 10], { name: "k" }))], { name: "teller.vzo" });
  bauart(null);
  ST.anordnen({ hintergrund: "gehaeuse.koerper", reihe: [] });
  const nr = (n) => R.items.findIndex((it) => it.name === n);
  const paare = R.settled.overlaps.pairs.map((p) => [R.settled.items[p.a].name, R.settled.items[p.b].name]);
  assert.ok(!paare.some((p) => p.includes("teller.vz") && p.includes("teller.vzo")), `Paar der beiden Bauarten: ${JSON.stringify(paare)}`);
  assert.ok(paare.some((p) => p.includes("gehaeuse.koerper") && p.includes("teller.vz")), "das Gehäuse wird gegen jede Bauart geordnet");
  assert.ok(nr("gehaeuse.koerper") < nr("teller.vz") && nr("gehaeuse.koerper") < nr("teller.vzo"));
});

test("Nummern: ein Halt zählt, wenn jede Bauart ihn zeigt – ein Teil nur einer Bauart zählt nicht, ein Zwilling am selben Ort schon", () => {
  const { R, put, gruppe, bauart } = neu();
  gruppe("gehaeuse");
  put([10, 0, 0], "<g/>", [], { name: "gehaeuse.koerper" });
  gruppe("teller");
  bauart("vz"); put([50, 0, 5], "<g/>", [], { name: "teller.vz" }); put([70, 0, 5], "<g/>", [], { name: "teller.vz2" });
  bauart("vzo"); put([50, 0, 5], "<g/>", [], { name: "teller.vzo" }); put([75, 0, 5], "<g/>", [], { name: "teller.vzo2" });
  bauart(null);
  const anker = ankerAllerBauarten(R, ["vz", "vzo"]);
  const von = (n) => R.items.find((it) => it.name === n);
  assert.equal(anker(von("gehaeuse.koerper")), true, "ohne Bauart: in allen sichtbar");
  assert.equal(anker(von("teller.vz")), true, "Zwilling am selben Ort in der anderen Bauart");
  assert.equal(anker(von("teller.vz2")), false, "nur in der Bauart vz");
  assert.equal(anker(von("teller.vzo2")), false, "nur in der Bauart vzo");
  assert.doesNotThrow(() => nummernSichtbar(R, { gehaeuse: [10, 0, 0], teller: [50, 0, 5] }, ["vz", "vzo"]));
  assert.throws(() => nummernSichtbar(R, { teller: [70, 0, 5] }, ["vz", "vzo"]), /Nummer teller: in der Bauart vzo hängt sie an keinem sichtbaren Teil/);
  assert.doesNotThrow(() => nummernSichtbar(R, { teller: [70, 0, 5] }, ["vz", "vzo"], ["teller"]), "von Hand gesetzte Nummern misst der Browser");
});

test("Die Ansicht mit Bauarten: ein Halt nur einer Bauart wird nicht gewählt; ohne Zwilling fällt sie nicht still durch", () => {
  const { ST, put, gruppe, bauart } = neu();
  gruppe("teller");
  bauart("vz"); put([40, 0, 5], "<g/>", [], { name: "teller.vz" });
  bauart("vzo"); put([40, 0, 5], "<g/>", [], { name: "teller.vzo" });
  put([60, 0, 5], "<g/>", [], { name: "teller.vzo2" });
  bauart(null);
  const a = ST.ansicht({ W: 900, H: 800, bauarten: ["vz", "vzo"] });
  assert.deepEqual(a.MITTE.teller, [40, 0, 5], "der Zwilling trägt die Nummer, nicht das Teil nur der Bauart vzo");
  const { ST: ST2, put: put2, gruppe: gruppe2, bauart: bauart2 } = neu();
  gruppe2("teller");
  bauart2("vz"); put2([40, 0, 5], "<g/>", [], { name: "teller.vz" });
  bauart2("vzo"); put2([60, 0, 5], "<g/>", [], { name: "teller.vzo" });
  assert.throws(() => ST2.ansicht({ W: 900, H: 800, bauarten: ["vz", "vzo"] }), /Nummer teller: in der Bauart/);
});

// The checks run over one variant at a time: a part of vzo that stands in the housing fails vzo only, and vz stays clean.
// The part moves 50 mm to the left when the valve is taken apart: vz ends clear of the housing (x 25 … 35), vzo clean at 65 … 75,
// vzo wrong at 45 … 55, inside the housing (x 40 … 60).
function pruefung(vzoImGehaeuse) {
  const { ST, R, put, gruppe, rec, bauart } = neu();
  gruppe("gehaeuse");
  put([50, -4, 5], "<g/>", [kiste(rec, 40, 60, "gehaeuse.k")], { name: "gehaeuse.koerper" });
  gruppe("teller");
  bauart("vz"); put([80, -4, 5], "<g/>", [kiste(rec, 75, 85, "teller.vz")], { name: "teller.vz" });
  bauart("vzo"); put([vzoImGehaeuse ? 100 : 120, -4, 5], "<g/>", [kiste(rec, vzoImGehaeuse ? 95 : 115, vzoImGehaeuse ? 105 : 125, "teller.vzo")], { name: "teller.vzo" });
  bauart(null);
  ST.anordnen({ hintergrund: "gehaeuse.koerper", reihe: [] });
  return { ST, R };
}
function ausgabe(fn) {
  const zeilen = [];
  const log = console.log;
  console.log = (...a) => zeilen.push(a.join(" "));
  const exit = process.exitCode;
  try { fn(); } finally { console.log = log; }
  const gesetzt = process.exitCode;
  process.exitCode = exit;
  return { text: zeilen.join("\n"), exitCode: gesetzt };
}

test("Zerlegt geprüft wird je Bauart: ein Teil der Bauart vzo im Gehäuse fällt nur dort auf", () => {
  const sauber = pruefung(false);
  const r1 = ausgabe(() => endeJeBauart({ R: sauber.R, P, MOVE, bauarten: ["vz", "vzo"], view1: [0, 0, 900, 800], allow: [], crowd: [], cover: [], argv: ["--apart"] }));
  assert.match(r1.text, /Bauart vz: sauber/);
  assert.match(r1.text, /Bauart vzo: sauber/);
  assert.match(r1.text, /^auseinandergefahren: sauber$/m);
  const falsch = pruefung(true);
  const r2 = ausgabe(() => endeJeBauart({ R: falsch.R, P, MOVE, bauarten: ["vz", "vzo"], view1: [0, 0, 900, 800], allow: [], crowd: [], cover: [], argv: ["--apart"] }));
  assert.match(r2.text, /Bauart vz: sauber/, "die andere Bauart bleibt sauber");
  assert.match(r2.text, /Bauart vzo: \d+ Durchdringungen/);
  assert.match(r2.text, /^auseinandergefahren: \d+ Durchdringungen$/m);
  assert.equal(r2.exitCode, 1);
  assert.notEqual(r1.exitCode, 1);
});

test("Der Audit läuft je Bauart und schreibt ein Urteil mit den Worten ohne Bauarten", () => {
  const { R } = pruefung(false);
  const r = ausgabe(() => endeJeBauart({ R, P, MOVE, bauarten: ["vz", "vzo"], view1: [0, 0, 900, 800], allow: [], crowd: [], cover: [], argv: ["--audit"] }));
  assert.match(r.text, /── Bauart vz ──/);
  assert.match(r.text, /── Bauart vzo ──/);
  assert.equal(r.text.split("\n").filter((l) => /^audit (passed|failed)/.test(l)).length, 1, "genau ein Urteil");
});

test("Die Schalter und Blöcke: ein Knopf je Bauart, die Startbauart gedrückt, die andere Zeichnung verborgen", () => {
  const html = bauartSchalter({ arten: [{ id: "vz", text: "Sperr-Ruhestellung", titel: "VZ" }, { id: "vzo", text: "Durchfluss-Ruhestellung" }], standard: "vz" });
  assert.match(html, /data-bauart="vz" aria-pressed="true" title="VZ">Sperr-Ruhestellung<\/button>/);
  assert.match(html, /data-bauart="vzo" aria-pressed="false">Durchfluss-Ruhestellung<\/button>/);
  assert.match(html, /role="group" aria-label="Bauart"/);
  const block = schaltzeichenBauarten({ svgs: { vz: "<svg>1</svg>", vzo: "<svg>2</svg>" }, text: { vz: "Text 1", vzo: "Text 2" }, standard: "vz" });
  assert.match(block, /<div class="beifigur-symbol" data-variante="vz"><svg>1<\/svg><\/div><div class="beifigur-symbol" data-variante="vzo" hidden=""><svg>2<\/svg><\/div>/);
  assert.match(block, /<p class="beifigur-text" data-variante="vzo" hidden="">Text 2<\/p>/);
  assert.match(schaltzeichenBauarten({ svgs: { vz: "<svg/>", vzo: "<svg/>" }, text: "Gleich", standard: "vzo" }), /data-variante="vz" hidden="">Gleich/);
});

test("Die Legende je Bauart: nur Einträge, die abweichen; die Startbauart behält den eigenen Text, damit das Zurückschalten ihn wiederfindet", () => {
  const eintraege = [
    { piece: "a", nr: "01", name: "Teil A", satz: "Gleich." },
    { piece: "b", nr: "02", name: "Sitz", satz: "In Ruhe zu.", bauart: { vzo: { name: "Sitz 3", satz: "In Ruhe offen." } } },
  ];
  const t = legendeJeBauart(eintraege, ["vz", "vzo"]);
  assert.deepEqual(Object.keys(t.vz), ["b"]);
  assert.deepEqual(t.vz.b, { nr: "02", name: "Sitz", satz: "In Ruhe zu." });
  assert.deepEqual(t.vzo.b, { nr: "02", name: "Sitz 3", satz: "In Ruhe offen." });
  assert.equal(LEG.tabelle(eintraege).b.satz, "In Ruhe zu.", "die Tabelle der Seite bleibt die der Startbauart");
});

test("Die Laufzeit steht ohne Backtick im klassischen Skript, mit dem Rest der Seite ohne doppelte Namen", () => {
  assert.ok(!LAUFZEIT.includes("`"));
  assert.ok(!BAUART_CSS.includes("`") && !BAUART_HILFEN.includes("`"));
  const konstanten = bauartKonstanten({ standard: "vz", ids: ["vz", "vzo"], legende: { vz: {}, vzo: {} } });
  assert.doesNotThrow(() => new Function(konstanten + LAUFZEIT));
  const alles = [EX.LAUFZEIT, LEG.LAUFZEIT, EX.ABLAUF, LU.LAUFZEIT, BEDIENUNG, ZEITLUPE_LAUFZEIT, SCHNITT_LAUFZEIT, konstanten, LAUFZEIT].join("\n");
  assert.doesNotThrow(() => new Function(alles), "Namen doppelt oder Skript ungültig");
  for (const haken of ["seiteBauart(name)", "seiteAutoStart", "zeichneModell(0)", "zeichneStets()", "run()"]) assert.ok(LAUFZEIT.includes(haken), `${haken} fehlt`);
  for (const name of ["function bauartSetzen", "function zeigeBauart", "function bauartStarten", "let bauart ="]) assert.ok(LAUFZEIT.includes(name), `${name} fehlt`);
});

const ANSICHT = { KEYS: [1], LIFT: { a: 0.5 }, VIEW0: [0, 0, 900, 800], VIEW1: [0, 0, 900, 800], MITTE: { a: [1, 2, 3] } };
const SKRIPT = {
  wurzel: new URL("../..", import.meta.url).pathname, P: { s: 1 }, MOVE: { a: [0, 0, 1] }, STAGGER: ["a"], ansicht: ANSICHT,
  LEGENDE: [{ piece: "a", nr: "01", name: "A", satz: "Ein Satz." }], BAHNEN: { x: { punkte: [[0, 0], [1, 1]], laenge: [0, 1.4], gesamt: 1.4 } },
  SEITE_VON: { x: "s1" }, ANZAHL: { x: 3 }, VORNE: ["x"], SKALA: { tempo: 0.25, tempoMax: 160, bezug: 420 }, AUTO_TAKT: 3, modelle: [], eigenes: "const meins = 1;",
};

test("Das Skript einer Seite mit Bauarten: die Konstanten vor den Elementen, die Laufzeit nach der der Figur; ohne Bauarten wie zuvor", () => {
  const ohne = lebendSkript(SKRIPT);
  assert.ok(!ohne.includes("BAUART") && !ohne.includes("bauart"), "eine Seite ohne Bauarten bekommt nichts davon");
  const mit = lebendSkript({ ...SKRIPT, bauarten: { standard: "vz", ids: ["vz", "vzo"], legende: { vz: {}, vzo: {} } } });
  const ort = (s) => mit.indexOf(s);
  assert.ok(ort("const BAUARTEN") > 0 && ort("const BAUARTEN") < ort("const stage"), "Konstanten vor den Elementen");
  assert.ok(ort("function figurStarten") < ort("function bauartSetzen") && ort("function bauartSetzen") < ort("const meins"), "nach der Laufzeit der Figur, vor der Seite");
  assert.doesNotThrow(() => new Function(mit.replace(/^import .*$/gm, "")), "ein gültiges Skript");
});

test("Laufzeit: nur Knöpfe schalten die Bauart, nicht das Schaltzeichen, das selbst data-bauart trägt", async () => {
  const { zeitverzoegerungsSymbol } = await import("../schaltzeichen.mjs");
  assert.match(zeitverzoegerungsSymbol({ bauart: "vzo" }).svg, /<svg[^>]* data-bauart="vzo"/, "das Symbol nennt seine Bauart");
  assert.match(LAUFZEIT, /querySelectorAll\("button\[data-bauart\]"\)/);
  assert.doesNotMatch(LAUFZEIT, /querySelectorAll\("\[data-bauart\]"\)/, "sonst bekäme das Symbol einen Klick und aria-pressed");
});
