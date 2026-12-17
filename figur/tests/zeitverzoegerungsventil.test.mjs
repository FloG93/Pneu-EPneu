// The time delay valve model (Festo VZ and VZO). Every expected number is worked out by hand in the comment next to it.
// Pressures are ABSOLUTE bar, ambient 1, as in ventil.mjs: `b(6)` is the 6 bar gauge pressure of the page's slider.
// Constants used below: reservoir V = 10 000 mm³, switching pressure 1,5 bar gauge (2,5 abs), release pressure 0,5 bar gauge (1,5 abs),
// piston travel 8 ms, 1 l/min = 16 666,7 mm³/s. At 6 bar (7 abs) with the reservoir at ambient the reservoir reaches the switching
// pressure at t = −τ · ln(1 − 1,5 / 6) = 0,287682 τ, with τ = V / G and G the throttle's conductance.
import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { AUSSEN } from "../ventil.mjs";
import * as ZVM from "../zeitverzoegerungsventil.mjs";
import * as VENTIL from "../ventil.mjs";
import * as STROM from "../stromventil.mjs";
import { modulQuelle } from "../seite.mjs";
import { VENTIL_3_2_NC, VENTIL_3_2_NO } from "../schaltzeichen.mjs";
import {
  ZV, ZV_VZ, ZV_VZO, ZV_ARTEN, zvAbsolut, zvNeuerZustand, zvRuhe, zvSchritt, zvDurchfluss, zvOeffnung, zvVerzoegerung, zvRueckstellzeit,
  zvAnzeige, zvAnzeigeZeilen, zvDurchgeschaltet,
} from "../zeitverzoegerungsventil.mjs";

const b = (bar) => AUSSEN + bar;
const nahe = (a, e, tol, was) => assert.ok(Math.abs(a - e) <= tol, `${was ?? ""}: ${a} statt ${e} (±${tol})`);
const rel = (a, e, anteil, was) => assert.ok(Math.abs(a - e) <= anteil * Math.abs(e), `${was ?? ""}: ${a} statt ${e} (±${anteil * 100} %)`);
const LN = Math.log;
const WURZEL = join(import.meta.dirname, "..", "..");

/** Run `sek` seconds in frames of `dt` with the given supply (gauge bar), signal and turns; returns the state. */
function lauf(z, M, sek, { pVers = 6, signal, umdrehungen }, dt = 0.01) {
  const n = Math.round(sek / dt);
  for (let i = 0; i < n; i += 1) zvSchritt(z, M, dt, { pVers: b(pVers), signal, umdrehungen });
  return z;
}
/** Model time from the signal until `bedingung(z)` holds (checked every 1 ms), at most `max` s; Infinity if it never does. */
function bis(z, M, params, bedingung, max = 30, dt = 0.001) {
  for (let t = 0; t < max; t += dt) {
    zvSchritt(z, M, dt, { pVers: b(params.pVers ?? 6), signal: params.signal, umdrehungen: params.umdrehungen });
    if (bedingung(z)) return z.t;
  }
  return Infinity;
}
const nachSignal = (M, pVers, umdr) => zvRuhe(M.bauart, pVers, umdr);

test("Katalogwerte: 90 / 60 l/min, Nennweite 2 mm, 10 cm³ Speicher, Schwelle unter dem Mindestdruck 2,5 bar, 8 ms Hub", () => {
  assert.equal(ZV_VZ.qn, 90);
  assert.equal(ZV_VZO.qn, 60);
  assert.equal(ZV_VZ.nennweite, 2);
  assert.equal(ZV_VZ.volumenS, 10000);   // 10 cm³ in mm³
  assert.equal(ZV_VZ.verzMin, 0.25);
  assert.equal(ZV_VZ.verzMax, 5);
  assert.equal(ZV_VZ.betriebsdruckMin, 2.5);
  assert.equal(ZV_VZ.betriebsdruckMax, 8);
  assert.equal(ZV_VZ.rueckMs, 55);
  assert.equal(ZV_VZO.rueckMs, 50);
  assert.equal(ZV_VZ.schaltzeit, 0.008);
  assert.ok(ZV_VZ.schaltdruck < ZV_VZ.betriebsdruckMin, "sonst schaltete das Ventil beim Mindestdruck nie");
  assert.ok(ZV_VZ.schaltdruck > ZV_VZ.rueckdruck, "Hysterese: erst hoch zum Schalten, dann niedrig zum Zurückstellen");
  assert.equal(ZV.vz, ZV_VZ);
});

test("Die Drossel aus dem Eichpunkt 0,25 s: G = V · 0,28768 / 0,25 = 11 507 mm³/s je bar = 0,6904 l/min je bar", () => {
  // x = 1,5 / 6 = 0,25, −ln(0,75) = 0,287682; 10 000 · 0,287682 / 0,25 = 11 507,3 mm³/s per bar; / 16 666,7 = 0,69044 l/min
  nahe(ZV_VZ.strom.qnDrossel, 0.69044, 1e-4);
  assert.equal(ZV_VZ.strom.qnDrossel, ZV_VZO.strom.qnDrossel, "beide Bauarten haben dasselbe Zeitglied");
  assert.equal(ZV_VZ.strom.umdrehungen, 6);
  assert.equal(ZV_VZ.umdrehungenMin, 0.3);
});

test("Verzögerung: Drossel ganz auf 0,25 s, am Anschlag (0,3 von 6 Umdrehungen = 5 %) 5 s, bei halber Öffnung 0,5 s", () => {
  nahe(zvVerzoegerung(ZV_VZ, 6, b(6)), 0.25, 1e-9);
  // share 0,3 / 6 = 0,05: the conductance falls to a twentieth, so the delay is twenty times longer: 0,25 · 20 = 5 s (a consequence, not a second fit)
  nahe(zvVerzoegerung(ZV_VZ, 0.3, b(6)), 5, 1e-9);
  nahe(zvVerzoegerung(ZV_VZ, 3, b(6)), 0.5, 1e-9);
  nahe(zvVerzoegerung(ZV_VZO, 0.3, b(6)), 5, 1e-9, "das VZO hat dasselbe Zeitglied");
  // below the stop the screw cannot go: the delay stays at 5 s
  nahe(zvVerzoegerung(ZV_VZ, 0, b(6)), 5, 1e-9);
});

test("Verzögerung nach dem Druck: 8 bar kürzer, 2,5 bar (Mindestdruck) länger, unter der Schwelle nie", () => {
  // 8 bar: x = 1,5 / 8 = 0,1875, −ln(0,8125) = 0,207639; 0,25 · 0,207639 / 0,287682 = 0,18045 s
  nahe(zvVerzoegerung(ZV_VZ, 6, b(8)), 0.25 * 0.207639 / 0.287682, 1e-5);
  // 2,5 bar: x = 1,5 / 2,5 = 0,6, −ln(0,4) = 0,916291; 0,25 · 0,916291 / 0,287682 = 0,79628 s; at the stop 20 times that, 15,9 s
  nahe(zvVerzoegerung(ZV_VZ, 6, b(2.5)), 0.79628, 1e-4);
  nahe(zvVerzoegerung(ZV_VZ, 0.3, b(2.5)), 15.9256, 1e-3);
  // at exactly the switching pressure and below it the reservoir never gets there
  assert.equal(zvVerzoegerung(ZV_VZ, 6, b(1.5)), Infinity);
  assert.equal(zvVerzoegerung(ZV_VZ, 6, b(1)), Infinity);
  assert.equal(zvVerzoegerung(ZV_VZ, 6, b(0)), Infinity);
  // a reservoir that has the switching pressure switches at once
  assert.equal(zvVerzoegerung(ZV_VZ, 6, b(6), b(1.5)), 0);
});

test("Zusatzvolumen: +10 cm³ geben am Anschlag +5 s (t ∝ V), bei ganz offener Drossel nur +0,25 s", () => {
  const gross = { ...ZV_VZ, volumenS: ZV_VZ.volumenS + 10000 };
  // at the stop: 5 s → 10 s, +5 s (the catalogue's "ca. 5 s"); fully open: 0,25 s → 0,5 s
  nahe(zvVerzoegerung(gross, 0.3, b(6)) - zvVerzoegerung(ZV_VZ, 0.3, b(6)), 5, 1e-9);
  nahe(zvVerzoegerung(gross, 6, b(6)) - zvVerzoegerung(ZV_VZ, 6, b(6)), 0.25, 1e-9);
});

test("Der Schaltmoment der Simulation stimmt mit der Formel überein: drei Drosselstellungen × zwei Drücke, innerhalb 1 %", () => {
  for (const M of [ZV_VZ, ZV_VZO]) {
    for (const umdr of [6, 2, 0.3]) {
      for (const pVers of [6, 3]) {
        const z = nachSignal(M, pVers, umdr);
        const t = bis(z, M, { pVers, signal: true, umdrehungen: umdr }, (s) => s.pS >= b(1.5), 40, 0.005);
        rel(t, zvVerzoegerung(M, umdr, b(pVers)), 0.01, `${M.bauart} ${umdr} Umdr. ${pVers} bar`);
      }
    }
  }
});

test("Das Ventil schaltet nach der Verzögerung und nicht davor: VZ öffnet 1 → 2, VZO sperrt 1 und entlüftet 2 (gegensinnig)", () => {
  const verz = zvVerzoegerung(ZV_VZ, 3, b(6));        // 0,5 s
  const vz = zvRuhe("vz", 6, 3), vzo = zvRuhe("vzo", 6, 3);
  // rest: VZ shut and vented, VZO open and at supply pressure
  assert.equal(vz.k, 0); assert.equal(vz.p2, AUSSEN); assert.equal(zvDurchgeschaltet(vz), false);
  assert.equal(vzo.k, 0); assert.equal(vzo.p2, b(6)); assert.equal(zvDurchgeschaltet(vzo), true);
  for (const z of [vz, vzo]) lauf(z, ZV[z.bauart], verz * 0.9, { signal: true, umdrehungen: 3 });
  assert.equal(vz.k, 0, "vor der Zeit rührt sich der Kolben nicht"); assert.equal(vzo.k, 0);
  for (const z of [vz, vzo]) lauf(z, ZV[z.bauart], verz * 0.1 + 0.05 + 0.5, { signal: true, umdrehungen: 3 });
  assert.equal(vz.k, 1); assert.equal(vzo.k, 1);
  assert.equal(zvDurchgeschaltet(vz), true); assert.equal(zvDurchgeschaltet(vzo), false);
  nahe(vz.p2, b(6), 1e-3, "VZ: 2 bekommt den Versorgungsdruck");
  nahe(vzo.p2, AUSSEN, 1e-3, "VZO: 2 ist entlüftet");
});

test("Rückstellung: die Feder stellt das VZ in 55 ms zurück, das VZO in 50 ms (Pausendauer des Katalogs)", () => {
  // The reservoir falls from 7 to 1,5 bar abs through the check path: t = τ_frei · ln(6 / 0,5) = τ_frei · 2,4849, plus the piston's 8 ms.
  // VZ: (55 − 8) ms = 47 ms for the reservoir → τ_frei = 18,92 ms; VZO: 42 ms → 16,90 ms. At the slowest throttle the formula gives the catalogue value.
  nahe(zvRueckstellzeit(ZV_VZ, 0.3, b(6)), 0.055, 1e-9);
  nahe(zvRueckstellzeit(ZV_VZO, 0.3, b(6)), 0.050, 1e-9);
  // simulated: steady state with the signal on, then the signal goes
  for (const [M, ms] of [[ZV_VZ, 55], [ZV_VZO, 50]]) {
    const z = { ...zvRuhe(M.bauart, 6, 0.3), signal: true, pS: b(6), k: 1, ziel: 1, p2: M.bauart === "vz" ? b(6) : AUSSEN };
    const t = bis(z, M, { signal: false, umdrehungen: 0.3 }, (s) => s.k === 0, 1, 0.0002);
    nahe(t * 1000, ms, 1.0, `${M.bauart} Rückstellung in ms`);
  }
  // the throttle path runs in parallel to the check lip: at every other setting the return is at most as slow, and not much faster (2,4 % at most)
  for (const umdr of [0.3, 1, 3, 6]) {
    const t = zvRueckstellzeit(ZV_VZ, umdr, b(6));
    assert.ok(t <= 0.055 + 1e-9 && t >= 0.055 * 0.975, `${umdr} Umdr.: ${t}`);
  }
});

test("Ein kurzer Impuls schaltet nichts: 0,5 · Verzögerung füllt den Speicher nur auf 0,8 bar, Kolben und Ausgang bleiben", () => {
  for (const M of [ZV_VZ, ZV_VZO]) {
    const umdr = 0.3;
    const verz = zvVerzoegerung(M, umdr, b(6));               // 5 s
    const z = zvRuhe(M.bauart, 6, umdr);
    const p2Ruhe = z.p2;
    let kMax = 0, pSMax = AUSSEN;
    const dt = 0.01;
    for (let t = 0; t < verz * 0.5 + 2; t += dt) {
      zvSchritt(z, M, dt, { pVers: b(6), signal: t < verz * 0.5, umdrehungen: umdr });
      kMax = Math.max(kMax, z.k);
      pSMax = Math.max(pSMax, z.pS);
    }
    // τ = 5 / 0,287682 = 17,38 s at the stop; after 2,5 s: 6 · (1 − e^(−2,5/17,38)) = 6 · 0,1340 = 0,804 bar above ambient
    nahe(pSMax - AUSSEN, 6 * (1 - Math.exp(-(verz * 0.5) / (verz / -LN(0.75)))), 0.02, "höchster Speicherdruck");
    assert.equal(kMax, 0, `${M.bauart}: der Kolben bewegt sich nicht`);
    assert.equal(z.p2, p2Ruhe, `${M.bauart}: der Ausgang bleibt, wie er war`);
  }
});

test("Nach einem kurzen Impuls und einer Pause ist die nächste Verzögerung dieselbe wie aus der Ruhe (die Lippe lässt nichts Nennenswertes zurück)", () => {
  const M = ZV_VZ, umdr = 0.3;
  const z = zvRuhe("vz", 6, umdr);
  lauf(z, M, 2.5, { signal: true, umdrehungen: umdr });
  lauf(z, M, 0.3, { signal: false, umdrehungen: umdr });
  assert.ok(z.pS - AUSSEN < 0.02, `Rest im Speicher ${z.pS - AUSSEN} bar`);
  const t0 = z.t;
  const t = bis(z, M, { signal: true, umdrehungen: umdr }, (s) => s.pS >= b(1.5), 10, 0.005) - t0;
  rel(t, zvVerzoegerung(M, umdr, b(6)), 0.01, "zweite Verzögerung");
});

test("Hysterese: zwischen Rückstell- und Schaltdruck bleibt der Kolben, wo er ist", () => {
  for (const k0 of [0, 1]) {
    // supply and reservoir both at 1 bar gauge (between 0,5 and 1,5): no flow, the piston keeps its place and its direction
    const z = { ...zvRuhe("vz", 1, 3), signal: true, pS: b(1), k: k0, ziel: k0 };
    lauf(z, ZV_VZ, 0.3, { pVers: 1, signal: true, umdrehungen: 3 });
    assert.equal(z.k, k0);
    nahe(z.pS, b(1), 1e-9);
  }
});

test("Hauptweg: 90 l/min beim VZ und 60 l/min beim VZO bei 1 bar Druckabfall, 2 → 3 ebenso", () => {
  const vz = { ...zvRuhe("vz", 6, 3), k: 1, ziel: 1, p2: b(5) };         // Δp = 7 − 6 = 1 bar across the open 1 → 2
  assert.equal(zvDurchfluss(vz, ZV_VZ).q12, 90);
  const vzo = { ...zvRuhe("vzo", 6, 3), k: 0, p2: b(5) };
  assert.equal(zvDurchfluss(vzo, ZV_VZO).q12, 60);
  // exhaust: 2 at 2 bar abs, ambient 1 bar: Δp = 1 bar through the open 2 → 3 (VZ at rest, VZO actuated)
  assert.equal(zvDurchfluss({ ...zvRuhe("vz", 6, 3), k: 0, p2: b(1) }, ZV_VZ).q23, 90);
  assert.equal(zvDurchfluss({ ...zvRuhe("vzo", 6, 3), k: 1, ziel: 1, p2: b(1) }, ZV_VZO).q23, 60);
});

test("Gesperrte Wege führen nichts, in Ruhe und betätigt, bei jedem Druckunterschied", () => {
  const zeig = (bauart, k, p2) => zvDurchfluss({ ...zvRuhe(bauart, 6, 3), k, ziel: k, p2 }, ZV[bauart]);
  // VZ at rest: 1 → 2 shut, 3 open; VZ actuated: 1 → 2 open, 2 → 3 shut. VZO the other way round.
  assert.equal(zeig("vz", 0, b(0)).q12, 0); assert.equal(zeig("vz", 0, b(3)).q12, 0);
  assert.equal(zeig("vz", 1, b(3)).q23, 0); assert.equal(zeig("vz", 1, b(0)).q23, 0);
  assert.equal(zeig("vzo", 1, b(0)).q12, 0); assert.equal(zeig("vzo", 1, b(3)).q12, 0);
  assert.equal(zeig("vzo", 0, b(3)).q23, 0); assert.equal(zeig("vzo", 0, b(0)).q23, 0);
  assert.deepEqual(zvOeffnung({ k: 0 }, ZV_VZ), { zu: 0, ab: 1 });
  assert.deepEqual(zvOeffnung({ k: 1 }, ZV_VZ), { zu: 1, ab: 0 });
  assert.deepEqual(zvOeffnung({ k: 0 }, ZV_VZO), { zu: 1, ab: 0 });
  assert.deepEqual(zvOeffnung({ k: 1 }, ZV_VZO), { zu: 0, ab: 1 });
});

test("Negative Überdeckung: in der Mitte des Weges sind kurz beide Sitze offen (Katalog), das Leck ist winzig", () => {
  // wegeOffen(0,5, −0,1): both ramps start at 0,5 + (−0,1)/2 = 0,45, so at 0,5 each is (0,5 − 0,45) / 0,55 = 0,0909 open
  const o = zvOeffnung({ k: 0.5 }, ZV_VZ);
  nahe(o.zu, 0.0909, 1e-3); nahe(o.ab, 0.0909, 1e-3);
  // the piston is in this zone for 0,1 · 8 ms = 0,8 ms; the air that goes straight through is a few thousandths of a litre
  const z = { ...zvRuhe("vz", 6, 0.3), signal: true, pS: b(1.5) + 1e-6, k: 0, ziel: 1 };
  let durch = 0;
  for (let i = 0; i < 80; i += 1) {
    zvSchritt(z, ZV_VZ, 0.0002, { pVers: b(6), signal: true, umdrehungen: 0.3 });
    if (z.k > 0.45 && z.k < 0.55) { const q = zvDurchfluss(z, ZV_VZ); durch += Math.min(q.q12, q.q23) * 0.0002 / 60; }
  }
  assert.ok(durch > 0 && durch < 0.005, `Leck ${durch} l`);
  assert.ok(z.p2 <= b(6));
});

test("Zeitschritt-Unabhängigkeit: 1 ms, 10 ms und 100 ms je Bild geben denselben Zustand; ein langes Bild wird gekappt, t zählt die gerechnete Zeit", () => {
  const lauf2 = (dt) => {
    const z = zvRuhe("vz", 6, 6);
    const n = Math.round(0.4 / dt);
    for (let i = 0; i < n; i += 1) zvSchritt(z, ZV_VZ, dt, { pVers: b(6), signal: true, umdrehungen: 6 });
    return z;
  };
  const a = lauf2(0.001), c = lauf2(0.01), d = lauf2(0.1);
  for (const z of [c, d]) {
    nahe(z.pS, a.pS, 1e-9, "pS"); nahe(z.k, a.k, 1e-9, "k"); nahe(z.p2, a.p2, 1e-9, "p2"); nahe(z.t, a.t, 1e-9, "t");
  }
  nahe(a.t, 0.4, 1e-9);
  const z = zvRuhe("vz", 6, 6);
  zvSchritt(z, ZV_VZ, 1, { pVers: b(6), signal: true, umdrehungen: 6 });
  nahe(z.t, 0.1, 1e-12, "ein Bild über 0,1 s wird gekappt und zählt nur 0,1 s");
  zvSchritt(z, ZV_VZ, 0, { pVers: b(6), signal: true, umdrehungen: 6 });
  nahe(z.t, 0.1, 1e-12, "dt = 0 rechnet nichts");
});

test("Der Zapfen folgt dem Regler mit 6 Umdrehungen je Sekunde und springt nicht", () => {
  const z = zvRuhe("vz", 6, 0.3);
  zvSchritt(z, ZV_VZ, 0.1, { pVers: b(6), signal: false, umdrehungen: 6 });
  nahe(z.zapfen, 0.9, 1e-9, "0,3 + 6 · 0,1");
  lauf(z, ZV_VZ, 1, { signal: false, umdrehungen: 6 });
  assert.equal(z.zapfen, 6);
});

test("Anzeige: Druck auf 0,1 bar, Verzögerung auf 0,01 s unter 1 s und auf 0,1 s darüber, Durchfluss ganz, kein Wert mit langem Rest", () => {
  const z = zvRuhe("vz", 6, 6);
  assert.deepEqual(zvAnzeige(z, ZV_VZ, 6), { bauart: "vz", pVers: 6, umdrehungen: 6, verz: 0.25, pS: 0, schwelle: 1.5, durchgeschaltet: false, q: 0 });
  const langsam = zvAnzeige(zvRuhe("vz", 6, 0.3), ZV_VZ, 0.3);
  assert.equal(langsam.verz, 5);
  assert.equal(zvAnzeige(zvRuhe("vz", 6, 0.3), ZV_VZ, 1.7).verz, 0.88);    // 0,25 · 6 / 1,7 = 0,8824 s, shown to 0,01 s below a second
  assert.equal(zvAnzeige(zvRuhe("vz", 1, 0.3), ZV_VZ, 3).verz, null, "bei 1 bar schaltet es nie");
  const vzo = zvAnzeige(zvRuhe("vzo", 6, 6), ZV_VZO, 6);
  assert.equal(vzo.durchgeschaltet, true, "das VZO ist in Ruhe durchgeschaltet");
  const zeilen = zvAnzeigeZeilen(zvAnzeige({ ...z, pS: b(0.34), pVers: b(6.04) }, ZV_VZ, 2.5));
  assert.equal(zeilen.length, 2);
  assert.match(zeilen[0], /^Versorgung 6,0\u00a0bar · Drossel 2,5\u00a0Umdr\. → Verzögerung ≈\u00a00,6\u00a0s$/);
  assert.match(zeilen[1], /^Steuerdruck im Speicher 0,3\u00a0bar \(Schwelle 1,5\u00a0bar\) · Ventil: gesperrt · Durchfluss 0\u00a0l\/min$/);
  assert.match(zvAnzeigeZeilen(langsam.verz === 5 ? { ...langsam, verz: null } : langsam)[0], /nie \(Druck zu niedrig\)/);
  for (const zeile of zeilen) assert.doesNotMatch(zeile, /\d[.,]\d{4,}/);
});

test("Die Wegebeschreibungen des Modells sind die des Schaltzeichens (NC = VZ, NO = VZO)", () => {
  for (const [bauart, art] of [["vz", VENTIL_3_2_NC], ["vzo", VENTIL_3_2_NO]]) {
    const { felder, unten, oben, zufuhr } = art;
    assert.deepEqual(ZV_ARTEN[bauart], { felder, unten, oben, zufuhr });
  }
});

test("Namen: jeder Export beginnt mit zv oder ZV, und mit ventil.mjs und stromventil.mjs in einem Skript gibt es keinen Namen doppelt", () => {
  for (const name of Object.keys(ZVM)) assert.match(name, /^(zv|ZV)/, `${name} könnte mit einem anderen Modell zusammenstoßen`);
  const andere = new Set([...Object.keys(VENTIL), ...Object.keys(STROM)]);
  for (const name of Object.keys(ZVM)) assert.ok(!andere.has(name), `${name} gibt es schon`);
  const quelle = modulQuelle(WURZEL, ["figur/ventil.mjs", "figur/stromventil.mjs", "figur/zeitverzoegerungsventil.mjs"]);
  const namen = [...quelle.matchAll(/^(?:async )?(?:function|const|let|class) +([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  const doppelt = namen.filter((n, i) => namen.indexOf(n) !== i);
  assert.deepEqual(doppelt, [], `doppelte Namen: ${doppelt.join(", ")}`);
  assert.doesNotThrow(() => new Function(quelle), "ein gültiges klassisches Skript");
});

test("Beide Bauarten schalten gegensinnig und gleich schnell: dieselbe Verzögerung, nach der Zeit sind die Ausgänge vertauscht", () => {
  for (const umdr of [6, 1]) nahe(zvVerzoegerung(ZV_VZ, umdr, b(6)), zvVerzoegerung(ZV_VZO, umdr, b(6)), 1e-12);
  const vz = zvRuhe("vz", 6, 6), vzo = zvRuhe("vzo", 6, 6);
  lauf(vz, ZV_VZ, 1, { signal: true, umdrehungen: 6 });
  lauf(vzo, ZV_VZO, 1, { signal: true, umdrehungen: 6 });
  nahe(vz.p2, b(6), 1e-3); nahe(vzo.p2, AUSSEN, 1e-3);
  lauf(vz, ZV_VZ, 1, { signal: false, umdrehungen: 6 });
  lauf(vzo, ZV_VZO, 1, { signal: false, umdrehungen: 6 });
  nahe(vz.p2, AUSSEN, 1e-3); nahe(vzo.p2, b(6), 1e-3);
  assert.equal(vz.k, 0); assert.equal(vzo.k, 0);
});

test("Mindestdruck 2,5 bar: das Ventil schaltet noch (0,80 s bei offener Drossel), unter 1,5 bar nie", () => {
  const z = zvRuhe("vz", 2.5, 6);
  const t = bis(z, ZV_VZ, { pVers: 2.5, signal: true, umdrehungen: 6 }, (s) => s.k >= 1, 5);
  // 0,79628 s for the reservoir plus the piston's 8 ms
  nahe(t, 0.79628 + 0.008, 0.01);
  const kalt = zvRuhe("vz", 1.4, 6);
  lauf(kalt, ZV_VZ, 3, { pVers: 1.4, signal: true, umdrehungen: 6 });
  assert.equal(kalt.k, 0);
  assert.ok(kalt.pS < b(1.4) + 1e-9);
});
