// The air model of a time delay valve (Zeitverzögerungsventil) as Festo builds it (VZ and VZO, M5 plate module):
// a pneumatically piloted 3/2 poppet valve with a spring return, and in front of its pilot a time element: signal 12 fills a small
// reservoir (port 6, 10 cm³) through an adjustable throttle, and only when the reservoir's pressure has reached the piston's
// switching pressure does the 3/2 part switch. A check valve parallel to the throttle lets the reservoir empty at once when
// the signal goes (the spring then returns the piston). Pure functions, no drawing. The page and its tests compute with this,
// so the figure can never disagree about the numbers it shows.
//
// Nothing new is invented here: the throttle and the check lip are `stromventil.mjs` (flow of both paths, the pin and the lip
// following), the volumes and the openings of the 3/2 part are `ventil.mjs` (`kammerSchritt`, `wegeOffen`, `ventilWege`). This file
// only sets them in series: line 12 → throttle/check → reservoir → piston → 3/2 part → output 2.
//
// Units: mm³, bar, standard litres per minute (l/min), s, turns of the adjusting screw.
// Origin of every constant: "Katalog" = Festo catalogue VZ/VZO 2025/01 and data sheets 5755 (VZ-3-PK-3), 5754 (VZO-3-PK-3),
// "abgeleitet" = computed from catalogue values (the comment says how), "Annahme" = assumed.
//
// Conventions, stated once:
// - Pressures are ABSOLUTE bar, ambient = AUSSEN = 1 (as in ventil.mjs); `zvAbsolut(bar)` converts the sliders' gauge pressure. Switching
//   and release pressure of the piston are given as gauge pressure in the constants and turned into absolute ones where used.
// - `pVers` is the supply: port 1 is at `pVers` always, line 12 is at `pVers` while `signal` is on and at ambient while it is off.
// - `pS` is the reservoir (and the pilot chamber behind it), `k` the piston 0…1: 0 = rest (the spring's side), 1 = actuated. `ziel` is
//   where it is heading (0 or 1): between release and switching pressure the piston keeps its direction (hysteresis).
// - VZ (Sperr-Ruhestellung, "einschaltverzögert"): rest 1 shut, 2 vented through 3; actuated 1 → 2 open, 3 shut.
//   VZO (Durchfluss-Ruhestellung, "ausschaltverzögert"): rest 1 → 2 open, 3 shut; actuated 1 shut, 2 vented through 3.
// - Flow signs: `zvDurchfluss`: `q12` positive from 1 into 2, `q23` positive from 2 out to 3, `qS` positive from line 12 into the reservoir.
// - The delay is the time from the signal until `pS` reaches the switching pressure (the piston then starts to move and arrives after `schaltzeit`).
// No top-level name here may clash with one in pneumatik.mjs, ventil.mjs or stromventil.mjs: pages inline model files into one
// classic script, and a second `function` of the same name there silently replaces the first. Every name here starts with `zv` or `ZV`.
// This file needs `AUSSEN`, `kammerSchritt`, `wegeOffen`, `ventilWege`, `ventilFeldOffen` from ventil.mjs and `GRA_1_4`,
// `durchfluss`, `schritt`, `DROSSELRICHTUNG`, `FREIE_RICHTUNG` from stromventil.mjs; pages inline those files first.
import { AUSSEN, kammerSchritt, wegeOffen, ventilWege, ventilFeldOffen } from "./ventil.mjs";
import { GRA_1_4, durchfluss, schritt, DROSSELRICHTUNG, FREIE_RICHTUNG } from "./stromventil.mjs";

const zvLminMm3s = 1e6 / 60;   // 1 l/min in mm³/s (abgeleitet)
const zvSprungMax = 0.1;       // s, a longer frame is cut, not integrated
const zvTeilH = 0.0002;        // s, fixed sub-step: the fastest time constant is the reservoir's emptying, 10 000 / (27 l/min per bar · 16 667) = 22 ms,
                               // so 0,2 ms keeps the explicit step's error under 0,5 % (abgeleitet)

/** The path description of the 3/2 part (the symbol is drawn from the same two, see schaltzeichen.mjs): field 0 actuated, field 1 rest. */
export const ZV_ARTEN = {
  vz: { felder: [[[1, 2]], [[2, 3]]], unten: [1, 3], oben: [2], zufuhr: 1 },
  vzo: { felder: [[[2, 3]], [[1, 2]]], unten: [1, 3], oben: [2], zufuhr: 1 },
};
export const ZV_BAUARTEN = ["vz", "vzo"];

// What both builds share (Katalog unless noted).
const ZV_GEMEINSAM = {
  nennweite: 2,              // mm – Katalog
  bezugsDp: 1,               // bar, pressure drop of the catalogue flow – Annahme (norm condition; the catalogue names the flow, not the drop)
  volumenS: 10000,           // mm³ = 10 cm³, the reservoir – abgeleitet: "+10 cm³ ≈ +5 s" at the longest delay of 5 s means the 5 s belong to about 10 cm³ (t ∝ V)
  volumen2: 50000,           // mm³ = 50 cm³, hose and consumer behind output 2 – Annahme
  schaltdruck: 1.5,          // bar gauge, the piston switches from this pressure on – Annahme (it must lie below the minimum 2,5 bar of the catalogue)
  rueckdruck: 0.5,           // bar gauge, the spring returns the piston below this – Annahme
  schaltzeit: 0.008,         // s, travel of the piston from one end to the other – Annahme
  ueberdeckung: -0.1,        // negative overlap: for a moment both seats are open while the piston crosses – Katalog ("negative Überdeckung"), the size is Annahme
  betriebsdruckMin: 2.5,     // bar gauge – Katalog
  betriebsdruckMax: 8,       // bar gauge – Katalog
  verzMin: 0.25,             // s, shortest delay, throttle fully open at the reference pressure – Katalog
  verzMax: 5,                // s, longest delay, throttle at its stop – Katalog
  bezugsdruck: 6,            // bar gauge at which the catalogue's delays and reset times are meant – Annahme
  umdrehungenMin: 0.3,       // turns, the stop of the adjusting screw: opening share 0,3 / 6 = 0,05 = verzMin / verzMax – abgeleitet
};

const zvLn = Math.log;

/**
 * One build's table. `qn` is the catalogue's normal nominal flow of the main path, `rueckMs` the pause the catalogue asks for the
 * return. The throttle and check constants are the `stromventil.mjs` ones, set so that the catalogue's points are met:
 *   - throttle, fully open: delay `verzMin` at the reference pressure. With the reservoir at ambient, p(t) = pVers − (pVers − 1)·e^(−t/τ),
 *     it reaches the switching pressure at t = −τ·ln(1 − (pSchalt − 1)/(pVers − 1)); at 6 bar that is −τ·ln(0,75) = 0,28768 τ. τ = V / G
 *     with G the throttle's conductance, so G = V · 0,28768 / verzMin = 10 000 · 0,28768 / 0,25 = 11 507 mm³/s per bar = 0,6904 l/min per bar.
 *     That is `qnDrossel` (at bezugsDp 1 bar). At the stop (share 0,05) the delay is 0,25 / 0,05 = 5 s: the second catalogue point follows.
 *   - check path: the whole return (pilot chamber empty to the release pressure, then the piston's travel) takes `rueckMs` at the slowest
 *     throttle setting: the reservoir (V = 10 000 mm³) falls from 7 to 1,5 bar abs in t = τ_frei · ln((7 − 1) / (1,5 − 1)) = τ_frei · 2,4849, and
 *     t = rueckMs − schaltzeit = 47 ms (VZ), 42 ms (VZO), so the total conductance is K = V · ln 12 · 60 / (1e6 · t) = 31,7 (VZ) l/min per bar; `durchfluss`
 *     adds the throttle path (`qnDrossel` · share) to the check path (`qnFrei − qnDrossel`), so `qnFrei` is K plus the throttle's missing part.
 *   - the lip folds at the slightest pressure (0,005 bar, Annahme), so that it stays wide open while the reservoir empties; with the
 *     catalogue-like 0,1 bar of the throttle check valve a rest of 0,1 bar would stay behind and shorten the next delay by 6 %.
 */
function zvMasse(bauart, qn, rueckMs) {
  const g = ZV_GEMEINSAM;
  const x = (g.schaltdruck) / g.bezugsdruck;                            // (pSchalt − 1) / (pVers − 1) at the reference pressure
  const qnDrossel = (g.volumenS * -zvLn(1 - x) * 60) / (g.verzMin * 1e6);        // l/min at bezugsDp = 1 bar
  const anteilMin = g.umdrehungenMin / GRA_1_4.umdrehungen;
  const tFrei = rueckMs / 1000 - g.schaltzeit;                          // s until the reservoir is below the release pressure
  const leitFrei = (g.volumenS * zvLn(g.bezugsdruck / g.rueckdruck) * 60) / (tFrei * 1e6);   // l/min per bar, total free conductance at the slowest throttle
  const qnFrei = leitFrei * g.bezugsDp + qnDrossel * (1 - anteilMin);  // the throttle path runs in parallel (durchfluss: drossel + (qnFrei − qnDrossel))
  return {
    bauart, art: ZV_ARTEN[bauart], qn, rueckMs, ...g,
    strom: { ...GRA_1_4, qnDrossel, qnFrei, bezugsDp: g.bezugsDp, oeffnungsdruck: 0.005, lippeRampe: 0.002, zapfenTempo: 6 },
  };
}

/** The VZ (Katalog: 90 l/min, return pause ≥ 55 ms) and the VZO (60 l/min, ≥ 50 ms). */
export const ZV_VZ = zvMasse("vz", 90, 55);
export const ZV_VZO = zvMasse("vzo", 60, 50);
export const ZV = { vz: ZV_VZ, vzo: ZV_VZO };

/** Gauge pressure of the page's slider → absolute pressure of the model. */
export function zvAbsolut(bar) {
  return AUSSEN + bar;
}

const zvBegrenze = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

/** Fresh state of build `bauart`: no supply, no signal, piston at rest, everything at ambient, pin at `umdrehungen`. */
export function zvNeuerZustand(bauart = "vz", umdrehungen = GRA_1_4.umdrehungen / 2) {
  return { bauart, pVers: AUSSEN, signal: false, pS: AUSSEN, k: 0, ziel: 0, p2: AUSSEN, t: 0, zapfen: umdrehungen, lippe: 0 };
}

/** The state at rest with the supply on (`pVersBar` gauge) and no signal: VZ has 2 vented, VZO has 2 at supply pressure. */
export function zvRuhe(bauart, pVersBar, umdrehungen) {
  const z = zvNeuerZustand(bauart, umdrehungen);
  z.pVers = zvAbsolut(pVersBar);
  z.p2 = bauart === "vzo" ? z.pVers : AUSSEN;
  return z;
}

/** How far the paths of the 3/2 part are open, 0…1, from the piston's position and the build's path description. */
export function zvOeffnung(z, masse) {
  const o = wegeOffen(z.k, masse.ueberdeckung);
  const w = ventilWege(masse.art)[2];
  const summe = (felder) => zvBegrenze(felder.reduce((s, i) => s + ventilFeldOffen(o, i), 0), 0, 1);
  return { zu: summe(w.zu), ab: summe(w.ab) };
}

/** True while the 1 → 2 path is the open one (the readout says "durchgeschaltet"): VZ with the piston across, VZO with it at rest. */
export const zvDurchgeschaltet = (z) => (z.bauart === "vz" ? z.k > 0.5 : z.k < 0.5);

/** Line 12's pressure: the supply while the signal is on, ambient otherwise. */
const zvP12 = (z) => (z.signal ? z.pVers : AUSSEN);

/**
 * Flow in l/min: `q12` main path 1 → 2, `q23` 2 → 3, `qS` from line 12 into the reservoir (negative: out of it). The reservoir's flow is
 * the throttle's while line 12 is higher, the throttle's and the check lip's (free direction) while it is lower: `stromventil.durchfluss`.
 */
export function zvDurchfluss(z, masse) {
  const o = zvOeffnung(z, masse);
  const dp12 = z.pVers - z.p2;
  const dp = zvP12(z) - z.pS;
  const qS = dp >= 0
    ? durchfluss(DROSSELRICHTUNG, z.zapfen, dp, masse.strom).gesamt
    : -durchfluss(FREIE_RICHTUNG, z.zapfen, -dp, masse.strom).gesamt;
  return {
    q12: (masse.qn * o.zu * dp12) / masse.bezugsDp + 0,
    q23: (masse.qn * o.ab * (z.p2 - AUSSEN)) / masse.bezugsDp + 0,
    qS: qS + 0,
  };
}

/**
 * Seconds from the signal until the reservoir reaches the switching pressure, from a start pressure `pS0` (absolute, default ambient):
 * t = −τ · ln(1 − (pSchalt − pS0) / (pVers − pS0)), τ = V / G, G the throttle's conductance at `umdrehungen`. Infinity when the supply does
 * not reach the switching pressure, 0 when the reservoir already has it. The readout and the tests use this one formula.
 */
export function zvVerzoegerung(masse, umdrehungen, pVers, pS0 = AUSSEN) {
  const pSchalt = AUSSEN + masse.schaltdruck;
  if (pS0 >= pSchalt) return 0;
  const x = (pSchalt - pS0) / (pVers - pS0);
  if (!(x < 1)) return Infinity;
  const u = zvBegrenze(umdrehungen, masse.umdrehungenMin, masse.strom.umdrehungen);
  const leit = (durchfluss(DROSSELRICHTUNG, u, masse.bezugsDp, masse.strom).gesamt / masse.bezugsDp) * zvLminMm3s;   // mm³/s per bar
  const tau = masse.volumenS / leit;
  return -tau * zvLn(1 - x);
}

/**
 * Seconds from the signal's end until the piston is back at rest, from a reservoir at the supply pressure `pVers` (absolute): the
 * reservoir empties through the check lip and the throttle to the release pressure (t = τ_frei · ln((pVers − 1) / (pRück − 1))), then the piston
 * travels for `schaltzeit`. At the slowest throttle and 6 bar this is `rueckMs`.
 */
export function zvRueckstellzeit(masse, umdrehungen, pVers) {
  const u = zvBegrenze(umdrehungen, masse.umdrehungenMin, masse.strom.umdrehungen);
  const pRueck = AUSSEN + masse.rueckdruck;
  const leit = (durchfluss(FREIE_RICHTUNG, u, masse.bezugsDp, masse.strom).gesamt / masse.bezugsDp) * zvLminMm3s;
  if (pVers <= pRueck) return masse.schaltzeit;
  return (masse.volumenS / leit) * zvLn((pVers - AUSSEN) / (pRueck - AUSSEN)) + masse.schaltzeit;
}

/**
 * Advance the state by `dt` seconds with the supply `pVers` (absolute), the signal on line 12 and the throttle setting `umdrehungen` (turns).
 * Fixed sub-steps, so any frame rate gives the same motion; a frame longer than `zvSprungMax` is cut, and `t` counts the time that was
 * integrated. Mutates and returns `z`.
 */
export function zvSchritt(z, masse, dt, { pVers, signal, umdrehungen }) {
  z.pVers = pVers;
  z.signal = Boolean(signal);
  const gesamt = dt > 0 ? Math.min(dt, zvSprungMax) : 0;
  const teile = Math.max(1, Math.ceil(gesamt / zvTeilH - 1e-9));
  const h = gesamt / teile;
  const soll = zvBegrenze(umdrehungen, masse.umdrehungenMin, masse.strom.umdrehungen);
  const pSchalt = AUSSEN + masse.schaltdruck, pRueck = AUSSEN + masse.rueckdruck;
  const p12 = zvP12(z);
  for (let i = 0; i < teile && gesamt > 0; i += 1) {
    // the pin follows the slider and the lip the pressure across it (stromventil.schritt); the lip's drawing is all it adds
    schritt(z, masse.strom, h, { richtung: p12 >= z.pS ? DROSSELRICHTUNG : FREIE_RICHTUNG, umdrehungen: soll, dpBar: z.pS - p12 });
    const q = zvDurchfluss(z, masse);
    z.pS = kammerSchritt(z.pS, q.qS * zvLminMm3s, 0, masse.volumenS, h, Math.max(p12, z.pS));
    if (z.pS >= pSchalt) z.ziel = 1;
    else if (z.pS <= pRueck) z.ziel = 0;
    const weg = h / masse.schaltzeit;
    z.k = Math.abs(z.ziel - z.k) <= weg + 1e-9 ? z.ziel : z.k + Math.sign(z.ziel - z.k) * weg;
    const q2 = zvDurchfluss(z, masse);
    z.p2 = kammerSchritt(z.p2, (q2.q12 - q2.q23) * zvLminMm3s, 0, masse.volumen2, h, Math.max(z.pVers, z.p2));
  }
  z.t += gesamt;
  return z;
}

/** Seconds, rounded for the readout: two decimals below 1 s, one above. */
const zvSek = (x) => (x < 1 ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10);
const zvBar = (x) => Math.max(0, Math.round(x * 10) / 10);

/**
 * Rounded values for the card's readout: gauge bar to 0,1, the delay of the throttle setting `umdrehungen` at this supply (from a reservoir
 * at ambient), flow to whole l/min. `verz` is `null` when the supply does not reach the switching pressure.
 */
export function zvAnzeige(z, masse, umdrehungen) {
  const q = zvDurchfluss(z, masse);
  const verz = zvVerzoegerung(masse, umdrehungen, z.pVers);
  return {
    bauart: z.bauart,
    pVers: zvBar(z.pVers - AUSSEN),
    umdrehungen: Math.round(zvBegrenze(umdrehungen, masse.umdrehungenMin, masse.strom.umdrehungen) * 10) / 10,
    verz: Number.isFinite(verz) ? zvSek(verz) : null,
    pS: zvBar(z.pS - AUSSEN),
    schwelle: zvBar(masse.schaltdruck),
    durchgeschaltet: zvDurchgeschaltet(z),
    q: Math.round(q.q12) + 0,
  };
}

/**
 * The readout in two lines (German decimal comma), built once for build and page. A number and its unit are joined by a no-break space, so
 * that a line that wraps on a phone never leaves "bar" alone.
 */
export function zvAnzeigeZeilen(a) {
  const zahl = (x, n = 1) => x.toFixed(n).replace(".", ",");
  const bar = (x) => `${zahl(x)}\u00a0bar`;
  const verz = a.verz === null ? "nie (Druck zu niedrig)" : `≈\u00a0${String(a.verz).replace(".", ",")}\u00a0s`;
  return [
    `Versorgung ${bar(a.pVers)} · Drossel ${zahl(a.umdrehungen)}\u00a0Umdr. → Verzögerung ${verz}`,
    `Steuerdruck im Speicher ${bar(a.pS)} (Schwelle ${bar(a.schwelle)}) · Ventil: ${a.durchgeschaltet ? "durchgeschaltet" : "gesperrt"} · Durchfluss ${a.q}\u00a0l/min`,
  ];
}
