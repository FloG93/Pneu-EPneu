// The dual pressure valve model (Zweidruckventil, AND element). Every expected number is
// worked out by hand in the comment next to it. Pressures are ABSOLUTE bar, ambient 1,
// as in ventil.mjs: `b(6)` is the 6 bar gauge pressure of the page's slider.
// Constants used below: qn 550 l/min at 1 bar, chamber 50 cm³, so the chamber's time
// constant with a fully open input is V / (qn in mm³/s per bar) = 50000 / 9,17e6 = 5,45 ms;
// the piston needs 8 ms from one seat to the other.
import test from "node:test";
import assert from "node:assert/strict";
import { AUSSEN } from "../ventil.mjs";
import {
  ZK_1_8 as M, neuerZustand, schritt, durchfluss, anzeige, anzeigeZeilen, sperrSeite, absolut,
} from "../zweidruckventil.mjs";

const b = (bar) => AUSSEN + bar;
const nahe = (a, e, tol, was) => assert.ok(Math.abs(a - e) <= tol, `${was ?? ""}: ${a} statt ${e} (±${tol})`);

/** Run `sek` seconds in steps of `h` with the inputs held; returns the state. */
function lauf(z, sek, pX, pY, h = 0.001) {
  const n = Math.round(sek / h);
  for (let i = 0; i < n; i += 1) schritt(z, M, h, { pX, pY });
  return z;
}
const zustand = (s, pX, pY, pA) => ({ s, pX, pY, pA });

test("Katalogwerte: 550 l/min bei 1 bar, 4,5 mm Nennweite, 8 ms, 0,05 bar, 4 mm Hub", () => {
  assert.equal(M.qn, 550);
  assert.equal(M.bezugsDp, 1);
  assert.equal(M.nennweite, 4.5);
  assert.equal(M.schaltzeit, 0.008);
  assert.equal(M.schaltdruck, 0.05);
  assert.equal(M.volumen2, 50000);   // 50 cm³ in mm³
  assert.equal(M.hub, 4);
});

test("Startzustand: Kolben sperrt X (s = 0), alles drucklos; absolut(6) = 7", () => {
  assert.deepEqual(neuerZustand(), { s: 0, pX: AUSSEN, pY: AUSSEN, pA: AUSSEN });
  assert.equal(absolut(6), 7);
});

test("beide drucklos: A bleibt 0 bar, der Kolben bleibt in jeder Lage", () => {
  const z = lauf(neuerZustand(), 0.5, b(0), b(0));
  assert.equal(z.pA, AUSSEN);
  assert.equal(z.s, 0);
  const y = lauf(zustand(1, b(0), b(0), b(0)), 0.5, b(0), b(0));
  assert.equal(y.s, 1);
  assert.equal(y.pA, AUSSEN);
});

test("nur X 6 bar: Kolben sperrt X, Y ist offen und drucklos, A bleibt 0 bar (nur ein Signal)", () => {
  const z = lauf(neuerZustand(), 0.5, b(6), b(0));
  assert.equal(z.s, 0);
  assert.equal(sperrSeite(z), "X");
  // the open input Y has 1 bar abs, A has 1 bar abs: no drop, no flow, nothing arrives at A
  assert.equal(z.pA, AUSSEN);
  assert.equal(durchfluss(z, M).gesamt, 0);
  // the same from the other position: the higher pressure at X drives the piston to X in 8 ms
  const y = zustand(1, b(0), b(0), b(0));
  schritt(y, M, 0.008, { pX: b(6), pY: b(0) });
  assert.equal(y.s, 0);
  // X is still open while its head closes: a puff reaches A (see the test of the leak below), then A
  // vents through the open Y; after 0,5 s (92 time constants) nothing is left
  lauf(y, 0.5, b(6), b(0));
  nahe(y.pA, AUSSEN, 1e-6, "pA");
});

test("nur Y 6 bar: Kolben sperrt Y (s = 1) innerhalb 8 ms, X ist offen und drucklos, A endet bei 0 bar", () => {
  // 8 ms is the whole travel; 16 sub-steps of 0,5 ms, each 1/16 of the way (exact in binary)
  const z = neuerZustand();
  schritt(z, M, 0.008, { pX: b(0), pY: b(6) });
  assert.equal(z.s, 1);
  assert.equal(sperrSeite(z), "Y");
  lauf(z, 0.5, b(0), b(6));
  nahe(z.pA, AUSSEN, 1e-6, "pA");
  assert.equal(durchfluss(z, M).y, 0);
  assert.ok(Math.abs(durchfluss(z, M).gesamt) < 1e-3, "kein Durchfluss mehr");
});

test("Aus der Ruhelage (Y offen) dauert es 8 ms, bis Y zu ist: A bekommt einen kurzen Stoß, der durch X wieder abfließt", () => {
  // The first 0,5 ms: s = 1/16, Y still open by 15/16, drop 6 bar: dpA = 6 · 0,9375 · 0,5 ms / 5,45 ms = 0,5 bar.
  // A therefore rises above 0,5 bar at once, but never above the 6 bar of the line. The page names this leak.
  const z = neuerZustand();
  schritt(z, M, 0.0005, { pX: b(0), pY: b(6) });
  assert.ok(z.pA - AUSSEN > 0.45 && z.pA - AUSSEN < 0.52, `pA = ${z.pA - AUSSEN} bar nach 0,5 ms`);
  let hoch = z.pA;
  for (let i = 0; i < 200; i += 1) {
    schritt(z, M, 0.0005, { pX: b(0), pY: b(6) });
    hoch = Math.max(hoch, z.pA);
  }
  assert.ok(hoch - AUSSEN > 0.5 && hoch <= b(6), `Spitze ${hoch - AUSSEN} bar`);
  assert.equal(z.s, 1);
  nahe(z.pA, AUSSEN, 1e-3, "pA nach 100 ms");
});

test("beide 6 bar, X zuerst: Kolben bleibt an X, Y ist offen, A = pY = 6 bar (zuletzt kommt durch)", () => {
  const z = lauf(neuerZustand(), 0.05, b(6), b(0));
  assert.equal(z.pA, AUSSEN);
  lauf(z, 1, b(6), b(6));
  // equal pressures: the difference is below 0,05 bar, the piston stays where it is
  assert.equal(z.s, 0);
  assert.equal(sperrSeite(z), "X");
  // after 1 s = 183 time constants, A has the pressure of Y
  nahe(z.pA, b(6), 1e-6, "pA");
});

test("beide 6 bar, Y zuerst: Kolben bleibt an Y, X ist offen, A = pX = 6 bar", () => {
  const z = lauf(zustand(1, b(0), b(0), b(0)), 0.05, b(0), b(6));   // the piston already rests at Y
  assert.equal(z.s, 1);
  assert.equal(z.pA, AUSSEN);
  lauf(z, 1, b(6), b(6));
  assert.equal(z.s, 1);
  assert.equal(sperrSeite(z), "Y");
  nahe(z.pA, b(6), 1e-6, "pA");
});

test("verschiedene Drücke: A bekommt den kleineren (X 6 / Y 3 → 3 bar, X 3 / Y 6 → 3 bar)", () => {
  const a = lauf(zustand(1, b(0), b(0), b(0)), 0.3, b(6), b(3));
  assert.equal(a.s, 0);                              // the higher pressure (X) shuts X
  nahe(a.pA, b(3), 1e-6, "pA X 6 / Y 3");
  const c = lauf(zustand(0, b(0), b(0), b(0)), 0.3, b(3), b(6));
  assert.equal(c.s, 1);                              // the higher pressure (Y) shuts Y
  nahe(c.pA, b(3), 1e-6, "pA X 3 / Y 6");
});

test("Der höhere Druck sperrt den eigenen Eingang und bestimmt die Lage; bei Gleichheit bleibt sie", () => {
  const z = neuerZustand();
  const folge = [[6, 0, 0], [6, 6, 0], [0, 6, 1], [0, 0, 1], [0, 6, 1], [3, 6, 1], [3, 0, 0], [0, 0, 0]];
  for (const [x, y, s] of folge) {
    lauf(z, 0.1, b(x), b(y));
    assert.equal(z.s, s, `X ${x} / Y ${y}`);
  }
});

test("Δp unter 0,05 bar: kein Wechsel; darüber: Wechsel", () => {
  // Y higher by 0,04 bar would not move a piston resting at X; X higher by 0,04 would not move one at Y
  const z = lauf(zustand(0, b(0), b(0), b(0)), 0.1, b(3), b(3) + 0.04);
  assert.equal(z.s, 0);
  const y = lauf(zustand(1, b(0), b(0), b(0)), 0.1, b(3) + 0.04, b(3));
  assert.equal(y.s, 1);
  // 0,06 bar: it goes
  assert.equal(lauf(zustand(0, b(0), b(0), b(0)), 0.1, b(3), b(3) + 0.06).s, 1);
  assert.equal(lauf(zustand(1, b(0), b(0), b(0)), 0.1, b(3) + 0.06, b(3)).s, 0);
});

test("Der Kolben kommt nie zwischen den Sitzen zur Ruhe, auch wenn der Druckunterschied unterwegs verschwindet", () => {
  const z = zustand(0, b(0), b(0), b(0));
  schritt(z, M, 0.002, { pX: b(0), pY: b(6) });      // 2 ms of 8 ms: s = 0,25
  nahe(z.s, 0.25, 1e-9);
  lauf(z, 0.1, b(6), b(6));                            // the difference is gone: the piston finishes its way
  assert.ok(z.s === 0 || z.s === 1, `Kolben bei ${z.s}`);
  assert.equal(z.s, 0);                                // 0,25 is nearer to the seat it came from
});

test("A fällt, wenn der höhere Eingang wegfällt: X 6 und Y 6, dann X aus → A entlüftet über X auf 0", () => {
  const z = lauf(zustand(0, b(0), b(0), b(0)), 0.1, b(6), b(0));
  lauf(z, 0.2, b(6), b(6));
  nahe(z.pA, b(6), 1e-6);
  assert.equal(z.s, 0);
  schritt(z, M, 0.0005, { pX: b(0), pY: b(6) });
  assert.ok(z.s > 0, "der Kolben läuft zu Y");
  lauf(z, 0.2, b(0), b(6));
  assert.equal(z.s, 1);
  assert.ok(z.pA - AUSSEN < 1e-6, `pA = ${z.pA - AUSSEN} bar Überdruck`);
});

test("Entlüften: nur X an, A voll, Y offen: A fällt in 50 ms unter 0,1 bar, nie wieder steigend", () => {
  const z = zustand(0, b(6), b(0), b(6));              // piston at X (shut), A at 6 bar
  nahe(durchfluss(z, M).y, 550 * (1 - 7), 1e-9, "Rückströmen durch Y");
  let letzt = z.pA;
  // 50 ms are 9,2 time constants of 5,45 ms: 6 bar · e^-9,2 = 0,6 mbar (Euler a bit less steep: 0,4 mbar)
  for (let i = 0; i < 50; i += 1) {
    schritt(z, M, 0.001, { pX: b(6), pY: b(0) });
    assert.ok(z.pA <= letzt + 1e-12, "pA steigt wieder");
    letzt = z.pA;
  }
  assert.ok(z.pA - AUSSEN < 0.1, `pA = ${z.pA - AUSSEN} bar Überdruck`);
  assert.ok(z.pA >= AUSSEN);
  assert.equal(z.s, 0);
});

test("Steigt der höhere Druck so, dass die Lage umschlägt, leckt A kurz über den kleineren Druck (und kehrt zurück)", () => {
  // X 6 and Y 6, A at 6 bar, piston at X. Y jumps to 8 bar: Y is now higher and shuts itself in 8 ms.
  // While it closes, Y is still open: with a drop of 2 bar it fills A faster than 0,1 bar per ms
  // (550 l/min · 0,75 · 2 bar = 8,25 l/s·bar... = 0,33 bar/ms in the first ms), so A rises above 6 bar,
  // but never above the supply of 8 bar.
  const z = lauf(zustand(0, b(0), b(0), b(0)), 0.3, b(6), b(6));
  nahe(z.pA, b(6), 1e-6);
  let hoch = z.pA;
  for (let i = 0; i < 400; i += 1) {                   // 200 ms of 0,5 ms steps
    schritt(z, M, 0.0005, { pX: b(6), pY: b(8) });
    hoch = Math.max(hoch, z.pA);
    if (i === 40) assert.ok(z.pA - b(6) > 0.01, "A liegt über dem kleineren Druck");
  }
  assert.ok(hoch > b(6) + 0.1, `Spitze ${hoch - AUSSEN} bar`);
  assert.ok(hoch <= b(8) + 1e-12, `Spitze ${hoch - AUSSEN} bar über der Quelle`);
  assert.equal(z.s, 1);
  // Y is shut now, X (6 bar) is open: A flows back out through X down to 6 bar
  nahe(z.pA, b(6), 1e-3, "pA nach der Rückströmung");
});

test("A bleibt immer zwischen Umgebung und dem höchsten je gegebenen Eingangsdruck", () => {
  const z = neuerZustand();
  const folge = [[6, 0], [6, 6], [0, 6], [0, 0], [0, 6], [3, 6], [3, 0], [0, 0], [8, 3], [3, 8]];
  for (const [x, y] of folge) {
    for (let i = 0; i < 100; i += 1) {
      schritt(z, M, 0.001, { pX: b(x), pY: b(y) });
      assert.ok(z.pA >= AUSSEN - 1e-12 && z.pA <= b(8) + 1e-12, `${x}/${y}: ${z.pA}`);
      assert.ok(z.s >= 0 && z.s <= 1);
    }
  }
});

test("Die acht Schritte der Automatik: A = 0, 6, 0, 0, 0, 3, 0, 0 bar und der Kolben sperrt X, X, Y, Y, Y, Y, X, X", () => {
  const z = neuerZustand();
  const schritte = [
    [6, 0, 0, "X"],   // only X: Y open and without pressure, A stays 0
    [6, 6, 6, "X"],   // Y comes last: it gets through, A = pY = 6
    [0, 6, 0, "Y"],   // X off: Y higher, piston runs to Y, A vents through X
    [0, 0, 0, "Y"],
    [0, 6, 0, "Y"],   // only Y: X open and without pressure
    [3, 6, 3, "Y"],   // Y first, X joins with 3: A = the smaller pressure
    [3, 0, 0, "X"],   // Y off: X higher, A vents through Y
    [0, 0, 0, "X"],
  ];
  schritte.forEach(([x, y, a, sperrt], i) => {
    lauf(z, 3, b(x), b(y));
    nahe(z.pA, b(a), 1e-6, `Schritt ${i + 1}: pA`);
    assert.equal(sperrSeite(z), sperrt === "Y" ? "Y" : "X", `Schritt ${i + 1}: Sperrseite`);
    assert.equal(anzeige(z, M).sperrt, sperrt);
  });
});

test("gesperrter Eingang: Durchfluss 0 dorthin, auch bei großem Druckgefälle", () => {
  // piston at X (s = 0) shuts X, whatever the pressures are
  const a = durchfluss(zustand(0, b(8), b(6), b(3)), M);
  assert.equal(a.x, 0);
  assert.equal(a.y, 550 * 3);                          // open Y: 6 − 3 = 3 bar drop
  // piston at Y shuts Y; X open, 2 bar drop
  const c = durchfluss(zustand(1, b(5), b(8), b(3)), M);
  assert.equal(c.y, 0);
  assert.equal(c.x, 550 * 2);
  assert.equal(c.gesamt, 1100);
});

test("Normwert: Δp 1 bar über den offenen Eingang → 550 l/min, linear in Δp", () => {
  const q = durchfluss(zustand(0, b(6), b(6), b(5)), M);
  assert.equal(q.y, 550);
  assert.equal(q.x, 0);
  assert.equal(q.gesamt, 550);
  assert.equal(durchfluss(zustand(0, b(6), b(6), b(5.5)), M).gesamt, 275);
  // half open (s = 0,5): half the flow through each side, both sides carry
  const m = durchfluss(zustand(0.5, b(6), b(6), b(5)), M);
  assert.equal(m.x, 275);
  assert.equal(m.y, 275);
});

test("Rückströmen aus A hat negatives Vorzeichen und zählt in gesamt", () => {
  // X is shut, Y is open and drucklos, A at 1 bar gauge (2 abs): A drains through Y
  const q = durchfluss(zustand(0, b(6), b(0), b(1)), M);
  assert.equal(q.x, 0);
  assert.equal(q.y, -550);
  assert.equal(q.gesamt, -550);
});

test("Ein Eingang, zu dem der Kolben unterwegs ist, entlüftet A nicht", () => {
  // s = 0,5, X at 6 bar, Y drucklos: the piston runs to X, so X is the closing input. A at 7 bar is above X
  // (drop −1 bar), yet nothing flows back through X; the open side Y takes 0,5 · 550 · (1 − 8) = −1925 l/min
  const q = durchfluss(zustand(0.5, b(6), b(0), b(7)), M);
  assert.equal(q.x, 0);
  assert.equal(q.y, -1925);
  assert.equal(q.gesamt, -1925);
});

test("Schritt ist vom Bildtakt weitgehend unabhängig", () => {
  const a = lauf(zustand(0, b(6), b(0), b(6)), 0.02, b(6), b(0), 1 / 60);
  const c = lauf(zustand(0, b(6), b(0), b(6)), 0.02, b(6), b(0), 1 / 120);
  nahe(a.pA, c.pA, 0.05, "pA bei 60 und 120 Hz");
  assert.ok(a.pA < b(6) - 1, "A fällt in 20 ms deutlich");
  const d = lauf(neuerZustand(), 0.02, b(0), b(6), 1 / 60);
  const e = lauf(neuerZustand(), 0.02, b(0), b(6), 1 / 120);
  assert.equal(d.s, e.s);
  // a huge dt is cut, not exploded
  const z = zustand(0, b(6), b(6), b(0));
  schritt(z, M, 5, { pX: b(6), pY: b(6) });
  assert.ok(Number.isFinite(z.pA) && z.pA <= b(6) + 1e-12);
});

test("sperrSeite: X, Y oder keiner, solange der Kolben unterwegs ist", () => {
  assert.equal(sperrSeite(zustand(0, 1, 1, 1)), "X");
  assert.equal(sperrSeite(zustand(1, 1, 1, 1)), "Y");
  assert.equal(sperrSeite(zustand(0.5, 1, 1, 1)), null);
});

test("anzeige rundet: Überdruck auf 0,1 bar, Durchfluss auf ganze l/min", () => {
  const z = zustand(1, b(6), b(0), b(5.96));
  const a = anzeige(z, M);
  // piston at Y shuts Y; X open, drop 7 − 6,96 = 0,04 bar: 550 · 0,04 = 22 l/min
  assert.deepEqual(a, { pX: 6, pY: 0, pA: 6, sperrt: "Y", x: 22, y: 0, gesamt: 22 });
  assert.ok(Number.isInteger(a.x) && Number.isInteger(a.gesamt));
  const v = anzeige(zustand(0, b(6), b(0), b(0.04)), M);
  // Y open, drop 1 − 1,04 = −0,04 bar: −22 l/min
  assert.equal(v.gesamt, -22);
  assert.equal(v.pA, 0);
});

test("anzeigeZeilen: zwei Zeilen, deutsches Komma, Zahl und Einheit mit geschütztem Leerzeichen, nennt den gesperrten Eingang", () => {
  const z = zustand(1, b(6), b(0), b(6));
  assert.deepEqual(anzeigeZeilen(anzeige(z, M)), [
    "Eingang X 6,0 bar · Eingang Y 0,0 bar · Ausgang A 6,0 bar",
    "Kolben sperrt: Y · Durchfluss 0 l/min",
  ]);
  const y = zustand(0, b(8), b(6.5), b(5));
  // piston at X, Y open, drop 7,5 − 6 = 1,5 bar → 825 l/min
  assert.deepEqual(anzeigeZeilen(anzeige(y, M)), [
    "Eingang X 8,0 bar · Eingang Y 6,5 bar · Ausgang A 5,0 bar",
    "Kolben sperrt: X · Durchfluss 825 l/min",
  ]);
  const w = zustand(0.4, b(0), b(0), b(0));
  assert.match(anzeigeZeilen(anzeige(w, M))[1], /^Kolben sperrt: – · /);
  // venting: the sign shows as a proper minus
  const v = zustand(0, b(0), b(0), b(1));
  assert.match(anzeigeZeilen(anzeige(v, M))[1], /Durchfluss −550 l\/min$/);
});
