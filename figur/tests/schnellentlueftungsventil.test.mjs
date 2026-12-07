// The quick exhaust valve model (Festo SEU-1/4 data). Every expected number is worked out by hand in the comment next to it.
// Pressures are ABSOLUTE bar, ambient 1, as in ventil.mjs: `b(6)` is the 6 bar gauge pressure of the page's slider.
// State: s = +1 cuff up (3 shut, 1 -> 2 free), -1 cuff down on the seat of 1 (1 shut, 2 -> 3 free), 0 in the middle (both shut).
import test from "node:test";
import assert from "node:assert/strict";
import { AUSSEN } from "../ventil.mjs";
import {
  SEU_1_4 as M, neuerZustand, schritt, sollLage, durchfluss, manschettenZustand, anzeige, anzeigeZeilen, absolut,
} from "../schnellentlueftungsventil.mjs";

const b = (bar) => AUSSEN + bar;
const nahe = (a, e, tol, was) => assert.ok(Math.abs(a - e) <= tol, `${was ?? ""}: ${a} statt ${e} (±${tol})`);

/** Run `sek` seconds in steps of `h` with the input held; returns the state. */
function lauf(z, sek, p1, h = 0.001) {
  const n = Math.round(sek / h);
  for (let i = 0; i < n; i += 1) schritt(z, M, h, { p1 });
  return z;
}
const zustand = (s, p1, p2) => ({ s, p1, p2 });

test("Katalogwerte und Annahmen: 960 / 1100 / 2300 l/min, Band 0,3 bar, 8 ms, 200 cm³, 3 mm", () => {
  assert.equal(M.qBel, 960);             // Festo 6753: Belüftung 6 -> 5 bar
  assert.equal(M.qEnt, 1100);            // Festo 6753: Entlüftung 6 -> 5 bar
  assert.equal(M.qEntMax, 2300);         // Festo 6753: Entlüftung 6 -> 0 bar
  assert.equal(M.bezugsDp, 1);
  assert.equal(M.bandDp, 0.3);
  assert.equal(M.schaltzeit, 0.008);
  assert.equal(M.volumen2, 200000);      // 200 cm³ in mm³
  assert.equal(M.hub, 3);
  assert.equal(M.qMaxFaktor, 2);
});

test("Startzustand: Manschette in der Mitte, alles drucklos; absolut(6) = 7", () => {
  assert.deepEqual(neuerZustand(), { s: 0, p1: AUSSEN, p2: AUSSEN });
  assert.equal(absolut(6), 7);
});

test("sollLage: Δp / 0,3 bar, begrenzt auf −1 … 1, bei Δp = 0 genau 0", () => {
  assert.equal(sollLage(0, M), 0);
  assert.ok(Object.is(sollLage(0, M), 0), "kein negatives Null");
  nahe(sollLage(0.15, M), 0.5, 1e-12);       // 0,15 / 0,3
  nahe(sollLage(-0.15, M), -0.5, 1e-12);
  assert.equal(sollLage(0.3, M), 1);
  assert.equal(sollLage(5, M), 1);
  assert.equal(sollLage(-0.3, M), -1);
  assert.equal(sollLage(-5, M), -1);
});

test("Belüften: 960 l/min bei Δp = 1 bar, linear im Druckabfall und in der Öffnung", () => {
  assert.equal(durchfluss(zustand(1, b(6), b(5)), M).q12, 960);          // the catalogue point
  assert.equal(durchfluss(zustand(1, b(6), b(5.5)), M).q12, 480);        // half the drop, half the flow
  nahe(durchfluss(zustand(0.5, b(6), b(5.7)), M).q12, 144, 1e-9);        // 960 · 0,5 (opening) · 0,3 bar
  assert.equal(durchfluss(zustand(1, b(6), b(5)), M).q23, 0);            // the vent is shut
});

test("Belüften: bei großem Druckabfall auf das Doppelte des Katalogwertes begrenzt (1920 l/min)", () => {
  assert.equal(durchfluss(zustand(1, b(2), b(0)), M).q12, 1920);         // 960 · 2 bar = 1920: the cap is reached at Δp = 2 bar
  assert.equal(durchfluss(zustand(1, b(6), b(0)), M).q12, 1920);         // 5760 linear, capped
  assert.equal(durchfluss(zustand(1, b(1.5), b(0)), M).q12, 1440);       // 960 · 1,5, below the cap
});

test("Entlüften: 1100 l/min bei Δp = 1 bar, 2300 l/min bei 6 → 0 bar (Katalogwert, gedeckelt)", () => {
  assert.equal(durchfluss(zustand(-1, b(0), b(1)), M).q23, 1100);        // p2 = 1 bar gauge against ambient
  assert.equal(durchfluss(zustand(-1, b(0), b(0.5)), M).q23, 550);
  assert.equal(durchfluss(zustand(-1, b(0), b(2)), M).q23, 2200);        // 1100 · 2, still below 2300
  assert.equal(durchfluss(zustand(-1, b(0), b(2.2)), M).q23, 2300);      // 2420 linear: capped at the catalogue value
  assert.equal(durchfluss(zustand(-1, b(0), b(6)), M).q23, 2300);        // 6 -> 0 bar: 2300 l/min (Festo 6753)
  assert.equal(durchfluss(zustand(-1, b(0), b(1)), M).q12, 0);           // the supply is shut
  // the exhaust leaves to AMBIENT, not to p1: the drop is p2 - ambient even with some pressure at 1
  assert.equal(durchfluss(zustand(-1, b(1), b(2)), M).q23, 2200);
});

test("Kein Durchfluss in der Mitte, in der Gegenrichtung und bei gesperrtem Weg, nie negativ", () => {
  for (const [p1, p2] of [[b(6), b(0)], [b(0), b(6)], [b(3), b(3)]]) {
    const q = durchfluss(zustand(0, p1, p2), M);
    assert.ok(Object.is(q.q12, 0) && Object.is(q.q23, 0), `Mitte ${p1}/${p2}`);
  }
  // cuff up but the pressure at 2 is higher (the cuff has not fallen yet): nothing flows back to 1, the vent is shut
  const a = durchfluss(zustand(1, b(2), b(5)), M);
  assert.ok(Object.is(a.q12, 0) && Object.is(a.q23, 0));
  // cuff down but 2 is at ambient: nothing to vent; the supply seat is shut even with 6 bar at 1
  const c = durchfluss(zustand(-1, b(6), b(0)), M);
  assert.ok(Object.is(c.q12, 0) && Object.is(c.q23, 0));
  assert.ok(Object.is(durchfluss(zustand(1, b(0), b(0)), M).q12, 0), "kein negatives Null");
});

test("manschettenZustand: oben ab 0,98, unten ab −0,98, Mitte unter 0,1, dazwischen unterwegs", () => {
  assert.equal(manschettenZustand(zustand(1, 1, 1)), "oben");
  assert.equal(manschettenZustand(zustand(0.981, 1, 1)), "oben");
  assert.equal(manschettenZustand(zustand(-1, 1, 1)), "unten");
  assert.equal(manschettenZustand(zustand(-0.981, 1, 1)), "unten");
  assert.equal(manschettenZustand(zustand(0, 1, 1)), "mitte");
  assert.equal(manschettenZustand(zustand(0.099, 1, 1)), "mitte");
  assert.equal(manschettenZustand(zustand(-0.099, 1, 1)), "mitte");
  assert.equal(manschettenZustand(zustand(0.11, 1, 1)), "unterwegs");
  assert.equal(manschettenZustand(zustand(-0.11, 1, 1)), "unterwegs");
  assert.equal(manschettenZustand(zustand(0.5, 1, 1)), "unterwegs");
  assert.equal(manschettenZustand(zustand(-0.5, 1, 1)), "unterwegs");
});

test("Die Manschette läuft in 8 ms von unten nach oben (in 4 ms von der Mitte), nach 2 ms ein Viertel des Weges", () => {
  // rate: the whole way −1 … +1 is 2 units in 8 ms = 250 per s. p2 is at ambient, so nothing vents while it runs.
  const z = zustand(-1, b(6), b(0));
  schritt(z, M, 0.002, { p1: b(6) });
  nahe(z.s, -0.5, 1e-9, "s nach 2 ms");      // −1 + 250 · 0,002
  schritt(z, M, 0.002, { p1: b(6) });
  nahe(z.s, 0, 1e-9, "s nach 4 ms");
  schritt(z, M, 0.004, { p1: b(6) });
  assert.equal(z.s, 1);                       // 8 ms: at the top, exactly
});

test("Eingang 1 auf 6 bar: Manschette oben, Ausgang 2 füllt sich auf p1; die Manschette sinkt mit dem Druckunterschied zurück in die Mitte", () => {
  const z = lauf(neuerZustand(), 0.05, b(6));
  assert.ok(z.s > 0.3, `s = ${z.s}`);         // still pressed up by a drop of more than 0,3 bar... or on its way down
  // time constant at full opening: V / (960 l/min in mm³/s per bar) = 200000 / 16e6 = 12,5 ms; down to Δp = 0,3 bar it takes
  // 12,5 ms · ln(5,7 / 0,3) ≈ 37 ms; below that s = Δp / 0,3 and the tail is 1/Δp = 1/0,3 + 80 / 0,3 · t:
  // after 1 s Δp = 1 / (3,33 + 266,7) = 0,0037 bar
  lauf(z, 0.95, b(6));
  nahe(z.p2, b(6), 0.005, "p2 nach 1 s");
  assert.ok(z.p2 <= b(6) + 1e-12, "p2 überholt p1 nicht");
  assert.equal(manschettenZustand(z), "mitte");   // Δp 0,0037 bar -> s = 0,012
  assert.ok(z.s > 0, "die Manschette liegt nicht unten");
});

test("Eingang 1 auf 0: Ausgang 2 entlüftet bis auf Umgebung (Restdruck unter 0,01 bar nach 1 s), die Manschette sitzt zuerst unten", () => {
  const z = zustand(0, b(0), b(6));
  schritt(z, M, 0.008, { p1: b(0) });
  assert.equal(z.s, -1);                      // Δp = −6 bar: down within 4 ms
  assert.equal(manschettenZustand(z), "unten");
  assert.ok(z.p2 < b(6), "es entlüftet schon");
  // flow capped at 2300 l/min = 191,7 bar/s on 200 cm³ until p2 = 3,09 bar (1100 · 2,09 = 2300), then 91,7 per s and bar;
  // below Δp = 0,3 bar (s = Δp / 0,3) the tail is 1/x = 1/0,3 + 305,6 · t: after 1 s x = 1 / 309 = 0,0032 bar
  lauf(z, 1, b(0));
  nahe(z.p2, AUSSEN, 0.01, "p2 nach 1 s");
  assert.ok(z.p2 >= AUSSEN - 1e-12, "p2 unter Umgebung");
});

test("Eingang 1 auf 1 bar, Ausgang 2 hat 6: p2 folgt p1 nach unten und bleibt dort, nicht auf 0", () => {
  const z = zustand(0, b(1), b(6));
  lauf(z, 0.5, b(1));
  nahe(z.p2, b(1), 0.01, "p2 nach 0,5 s");
  let tief = z.p2;
  for (let i = 0; i < 2000; i += 1) {         // another 2 s: it stays
    schritt(z, M, 0.001, { p1: b(1) });
    tief = Math.min(tief, z.p2);
  }
  nahe(z.p2, b(1), 0.005, "p2 nach 2,5 s");
  assert.ok(tief >= b(1) - 0.05, `p2 fiel bis ${tief}`);   // the cuff lags a little, the undershoot is refilled through 1
  assert.ok(z.p2 > AUSSEN + 0.9, "nicht auf 0 bar");
});

test("p1 = p2: die Manschette geht in die Mitte, beide Wege zu, nichts ändert sich", () => {
  for (const s0 of [1, 0.7, 0.3]) {   // from below the cuff vents on its way up: that is the test below
    const z = zustand(s0, b(3), b(3));
    lauf(z, 0.05, b(3));
    assert.equal(z.s, 0, `von ${s0}`);
    assert.equal(manschettenZustand(z), "mitte");
    assert.equal(z.p2, b(3));
    const q = durchfluss(z, M);
    assert.ok(Object.is(q.q12, 0) && Object.is(q.q23, 0));
  }
});

test("Der Druck steigt am Eingang auf p2, während die Manschette unten sitzt: p2 leckt kurz, dann füllt es sich wieder", () => {
  // 6 bar at 2, the cuff is down (1 was at 0), then 1 jumps to 6 bar: Δp = 0 asks for the middle, the cuff runs up in 4 ms and
  // vents while it passes (2300 l/min = 191,7 bar/s while |s| > 0,35, then 1100 · |s| · 6 bar): about 0,6 bar are lost.
  // Afterwards p1 is above p2 and 1 -> 2 fills it again. Nothing in the real valve is more precise than "a little" here.
  const z = zustand(-1, b(6), b(6));
  let tief = z.p2;
  for (let i = 0; i < 40; i += 1) {           // 20 ms
    schritt(z, M, 0.0005, { p1: b(6) });
    tief = Math.min(tief, z.p2);
  }
  const verlust = b(6) - tief;
  assert.ok(verlust > 0.2 && verlust < 0.8, `Verlust ${verlust} bar`);
  lauf(z, 1, b(6));
  nahe(z.p2, b(6), 0.005, "p2 nach 1 s");
});

test("p2 bleibt immer zwischen Umgebung und dem höchsten je gegebenen Eingangsdruck, s zwischen −1 und 1", () => {
  const z = neuerZustand();
  const folge = [6, 0, 3, 1, 8, 0, 2, 0];
  for (const bar of folge) {
    for (let i = 0; i < 300; i += 1) {
      schritt(z, M, 0.001, { p1: b(bar) });
      assert.ok(z.p2 >= AUSSEN - 1e-12 && z.p2 <= b(8) + 1e-12, `${bar}: ${z.p2}`);
      assert.ok(z.s >= -1 && z.s <= 1);
    }
  }
});

test("Schritt ist vom Bildtakt weitgehend unabhängig, ein riesiges dt wird gekürzt statt explodiert", () => {
  const a = lauf(neuerZustand(), 0.02, b(6), 1 / 60);
  const c = lauf(neuerZustand(), 0.02, b(6), 1 / 120);
  nahe(a.p2, c.p2, 0.05, "p2 bei 60 und 120 Hz");
  nahe(a.s, c.s, 0.05, "s bei 60 und 120 Hz");
  const e = lauf(zustand(0, b(0), b(6)), 0.02, b(0), 1 / 60);
  const f = lauf(zustand(0, b(0), b(6)), 0.02, b(0), 1 / 120);
  nahe(e.p2, f.p2, 0.05, "p2 beim Entlüften");
  const z = neuerZustand();
  schritt(z, M, 5, { p1: b(6) });
  assert.ok(Number.isFinite(z.p2) && z.p2 <= b(6) + 1e-12);
});

test("anzeige rundet: Überdruck und Δp auf 0,1 bar, Durchfluss auf ganze l/min", () => {
  // up, p1 6,04 / p2 5,04 bar gauge: Δp 1,0 bar -> 960; the readout rounds the pressures to 6,0 and 5,0
  const a = anzeige(zustand(1, b(6.04), b(5.04)), M);
  assert.deepEqual(a, { p1: 6, p2: 5, dp: 1, manschette: "oben", q12: 960, q23: 0, q: 960, begrenzt: false });
  // a drop of 0,04 bar at s = 0,4: 960 · 0,4 · 0,04 = 15,36 -> 15
  assert.equal(anzeige(zustand(0.4, b(3.04), b(3)), M).q, 15);
  assert.ok(Number.isInteger(a.q));
  // venting to ambient shows 0,0 and never a negative gauge pressure
  assert.equal(anzeige(zustand(-1, AUSSEN, AUSSEN - 0.0004), M).p2, 0);
  // the cap of the supply is reported, the catalogue value of the exhaust is not a cap of the display
  const k = anzeige(zustand(1, b(6), b(0)), M);
  assert.equal(k.q, 1920);
  assert.equal(k.begrenzt, true);
  const e = anzeige(zustand(-1, b(0), b(6)), M);
  assert.equal(e.q, 2300);
  assert.equal(e.begrenzt, false);
});

test("anzeigeZeilen: zwei Zeilen, deutsches Komma, echtes Minus, feste Leerzeichen, nennt Belüften, Entlüften und Mitte", () => {
  assert.deepEqual(anzeigeZeilen(anzeige(zustand(1, b(6), b(5)), M)), [
    "Eingang 1 6,0 bar · Ausgang 2 5,0 bar · Δp 1,0 bar",
    "Manschette oben · Belüften 1 → 2 · Durchfluss 960 l/min",
  ]);
  assert.deepEqual(anzeigeZeilen(anzeige(zustand(-1, b(0), b(1)), M)), [
    "Eingang 1 0,0 bar · Ausgang 2 1,0 bar · Δp −1,0 bar",
    "Manschette unten · Entlüften 2 → 3 · Durchfluss 1100 l/min",
  ]);
  assert.deepEqual(anzeigeZeilen(anzeige(zustand(0, b(3), b(3)), M)), [
    "Eingang 1 3,0 bar · Ausgang 2 3,0 bar · Δp 0,0 bar",
    "Manschette in der Mitte · beide Wege zu · Durchfluss 0 l/min",
  ]);
  // 6 -> 0 bar venting is the catalogue value, not "begrenzt"; the supply cap is
  assert.match(anzeigeZeilen(anzeige(zustand(-1, b(0), b(6)), M))[1], /^Manschette unten · Entlüften 2 → 3 · Durchfluss 2300 l\/min$/);
  assert.match(anzeigeZeilen(anzeige(zustand(1, b(6), b(0)), M))[1], /^Manschette oben · Belüften 1 → 2 · Durchfluss 1920 l\/min \(begrenzt\)$/);
  // on its way: the word says so, the direction comes from the flow
  assert.match(anzeigeZeilen(anzeige(zustand(0.5, b(6), b(5.7)), M))[1], /^Manschette unterwegs · Belüften 1 → 2 · Durchfluss 144 l\/min$/);
  // no ten-decimal remainders in any number shown
  for (const z of [zustand(0.3, b(2.1234567), b(1.0000001)), zustand(-0.7, b(0.1 * 3), b(2.3000000004))]) {
    for (const zeile of anzeigeZeilen(anzeige(z, M))) assert.doesNotMatch(zeile, /\d[.,]\d{3,}/);
  }
});

test("Der Halt am Ende eines Automatik-Schritts (0,3 s nach dem Sprung) heißt „in der Mitte“ und zeigt keinen Durchfluss", () => {
  // after 0,3 s the drop is Δp = 1 / (1 / 6 + 80 / 0,3 · 0,3) ≈ 0,0125 bar, so s = 0,042: under 0,1, the middle; the flow
  // 960 · 0,042 · 0,0125 = 0,5 l/min is under 1 l/min and not shown, so no way is named
  const z = lauf(neuerZustand(), 0.3, b(6));
  assert.ok(z.s > 0.02 && z.s < 0.1, `s = ${z.s}`);
  assert.equal(manschettenZustand(z), "mitte");
  assert.equal(anzeigeZeilen(anzeige(z, M))[1], "Manschette in der Mitte · beide Wege zu · Durchfluss 0 l/min");
  // the same down: 6 bar in 2, 1 at 0 bar, after 0,3 s
  const e = lauf(zustand(0, b(0), b(6)), 0.3, b(0));
  assert.ok(e.s < -0.02 && e.s > -0.1, `s = ${e.s}`);
  assert.equal(anzeigeZeilen(anzeige(e, M))[1], "Manschette in der Mitte · beide Wege zu · Durchfluss 0 l/min");
});

test("anzeige: ein Durchfluss unter 1 l/min steht als 0, ab 1 l/min als ganze Zahl", () => {
  assert.equal(anzeige(zustand(0.04, b(6), b(5.9875)), M).q12, 0);        // 960 · 0,04 · 0,0125 = 0,48 l/min
  assert.equal(anzeige(zustand(1, b(6), b(5.999)), M).q12, 0);            // 960 · 1 · 0,001 = 0,96 l/min
  assert.equal(anzeige(zustand(1, b(6), b(5.998)), M).q12, 2);            // 960 · 1 · 0,002 = 1,92 l/min
});
