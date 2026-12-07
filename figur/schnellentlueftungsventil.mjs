// The air model of a quick exhaust valve (Schnellentlüftungsventil) with a silencer, after the
// Festo SEU-1/4: input 1 at the bottom, output 2 at the side, exhaust 3 at the top. A cuff
// (Manschette) of rubber sits between the seat of 1 and the nozzle of 3. Pressure at 1 above
// the pressure at 2 lifts it against the nozzle: 3 is shut, the air flows past the lips to 2.
// Pressure at 2 above the pressure at 1 presses it onto the seat of 1: 1 is shut, the air of
// 2 leaves through the nozzle and the silencer straight to ambient. Equal pressures leave it
// in the middle, both ways shut. Pure functions, no drawing. The page and its tests compute
// with this, so the figure can never disagree about the numbers it shows.
//
// Units: mm³ (volume behind 2), bar, standard litres per minute (l/min), s, mm.
// Origin of every constant: "Katalog" = Festo data sheet 6753 (SEU-1/4) and the catalogue
// SE/SEU, "abgeleitet" = computed from catalogue values, "Annahme" = assumed.
//
// Conventions, stated once:
// - Pressures (`p1`, `p2`) are ABSOLUTE bar, ambient = AUSSEN = 1 (as in ventil.mjs). The
//   page's slider shows gauge pressure; `absolut(bar)` converts. `p1` in the state is the
//   pressure of the input line as last given to `schritt` (the line is held by its source),
//   `p2` is the volume behind output 2 (hose and consumer).
// - `s` is the position of the cuff, -1 … +1: +1 = up at the nozzle (3 shut, 1 -> 2 open),
//   -1 = down on the seat (1 shut, 2 -> 3 open), 0 = in the middle (both ways shut). The
//   opening of 1 -> 2 is `max(0, s)`, that of 2 -> 3 is `max(0, -s)`.
// - There is no dead zone for friction: the cuff follows the pressure difference
//   continuously, so that p2 follows p1 down to the last tenth of a millibar (a dead zone of
//   0,05 bar would leave the display at 0,1 bar with 1 at 0 bar).
// - Both ways carry nothing against their direction and nothing while shut: the flows
//   `q12` and `q23` are never negative.
// No top-level name here may clash with one in pneumatik.mjs, ventil.mjs, stromventil.mjs,
// wechselventil.mjs or rueckschlagventil.mjs: pages inline model files into one classic
// script. This file needs `AUSSEN` and `kammerSchritt` from ventil.mjs; pages inline that
// file first.
import { AUSSEN, kammerSchritt } from "./ventil.mjs";

export const SEU_1_4 = {
  qBel: 960,             // l/min, 1 -> 2 at bezugsDp, cuff fully up – Katalog (data sheet 6753: 6 -> 5 bar)
  qEnt: 1100,            // l/min, 2 -> 3 at bezugsDp, cuff fully down – Katalog (6 -> 5 bar)
  qEntMax: 2300,         // l/min, exhaust 6 -> 0 bar – Katalog (the nozzle chokes: the flow is capped at this value)
  bezugsDp: 1,           // bar, pressure drop of the catalogue flows – Katalog (6 -> 5 bar)
  qMaxFaktor: 2,         // the flow 1 -> 2 is capped at this multiple of qBel (a real valve chokes) – Annahme
  bandDp: 0.3,           // bar, pressure difference of the full stroke; below it the cuff stands proportionally – Annahme
  schaltzeit: 0.008,     // s, travel from the seat of 1 to the nozzle of 3 and back – Annahme
  volumen2: 200000,      // mm³ = 200 cm³, cylinder Ø50 × 100 mm (196 cm³) and hose behind output 2 – Annahme
  hub: 3,                // mm, travel of the cuff in the drawing (exaggerated) – Annahme
};

const schnellLminMm3s = 1e6 / 60;   // 1 l/min in mm³/s (abgeleitet)
const schnellSprungMax = 0.1;       // s, a longer frame is cut, not integrated
const schnellTeilH = 0.0005;        // s, fixed sub-step: the time constant of the volume is
                                    // V / (qEnt in mm³/s per bar) = 200000 / 18.3e6 = 11 ms at most (abgeleitet)

/** Gauge pressure of the page's slider → absolute pressure of the model. */
export function absolut(bar) {
  return AUSSEN + bar;
}

/** Fresh state: cuff in the middle, everything at ambient. */
export function neuerZustand() {
  return { s: 0, p1: AUSSEN, p2: AUSSEN };
}

/**
 * The position the pressure difference `dp` = p1 - p2 asks for: `dp / bandDp`, limited to -1 … +1
 * (Annahme: the cuff stands proportionally within the band and fully over it). Zero for dp = 0.
 */
export function sollLage(dp, masse = SEU_1_4) {
  const x = dp / masse.bandDp;
  return (x > 1 ? 1 : x < -1 ? -1 : x) + 0;
}

/**
 * Flows in l/min: `q12` = supply 1 -> 2 (linear in the pressure drop and equal to the catalogue
 * value at `bezugsDp` with the cuff fully up, capped at `qMaxFaktor · qBel`), `q23` = exhaust
 * 2 -> 3 (linear in p2 against ambient, equal to the catalogue value at `bezugsDp` with the cuff
 * fully down, capped at the catalogue value `qEntMax` of 6 -> 0 bar). Both Annahme between the
 * catalogue points. A way carries only with its opening and only in its direction.
 */
export function durchfluss(z, masse = SEU_1_4) {
  const dp12 = z.p1 - z.p2;
  const dp23 = z.p2 - AUSSEN;
  const q12 = z.s > 0 && dp12 > 0
    ? Math.min((masse.qBel * z.s * dp12) / masse.bezugsDp, masse.qBel * masse.qMaxFaktor)
    : 0;
  const q23 = z.s < 0 && dp23 > 0
    ? Math.min((masse.qEnt * -z.s * dp23) / masse.bezugsDp, masse.qEntMax)
    : 0;
  return { q12: q12 + 0, q23: q23 + 0 };
}

/**
 * Advance the state by `dt` seconds with the input line pressure `p1` (absolute). The cuff runs
 * towards the position the pressure difference asks for (`sollLage`) at the rate of the full
 * stroke (2 units) per `schaltzeit`. Output 2 is filled through 1 -> 2 and drained through
 * 2 -> 3 to ambient. Fixed sub-steps, any frame rate gives the same motion. Mutates and returns `z`.
 */
export function schritt(z, masse, dt, { p1 }) {
  z.p1 = p1;
  const gesamt = dt > 0 ? Math.min(dt, schnellSprungMax) : 0;
  const teile = Math.max(1, Math.ceil(gesamt / schnellTeilH - 1e-9));
  const h = gesamt / teile;
  for (let i = 0; i < teile; i += 1) schnellTeilschritt(z, masse, h);
  return z;
}

function schnellTeilschritt(z, masse, h) {
  const ziel = sollLage(z.p1 - z.p2, masse);
  const weg = (2 * h) / masse.schaltzeit;
  z.s = Math.abs(ziel - z.s) <= weg + 1e-9 ? ziel : z.s + Math.sign(ziel - z.s) * weg;
  const q = durchfluss(z, masse);
  const netto = (q.q12 - q.q23) * schnellLminMm3s;   // mm³/s into the volume
  z.p2 = kammerSchritt(z.p2, netto, 0, masse.volumen2, h, Math.max(z.p1, z.p2));
}

/**
 * "oben" (from +0,98), "unten" (from -0,98), "mitte" (under 0,1: a tenth of the travel), else "unterwegs": what the readout calls the cuff.
 * The cuff approaches the middle only slowly (the pressure difference that holds it shrinks as the pressures meet), so after a hold of
 * a few tenths of a second it still stands a few hundredths off the middle; that counts as the middle, as the drawing shows it.
 */
export function manschettenZustand(z) {
  return z.s >= 0.98 ? "oben" : z.s <= -0.98 ? "unten" : Math.abs(z.s) < 0.1 ? "mitte" : "unterwegs";
}

const schnellBar = (x) => Math.round(x * 10) / 10 + 0;

/** Rounded values for the card's readout: gauge bar to 0,1 (the drop may be negative), flow to whole l/min. */
export function anzeige(z, masse = SEU_1_4) {
  const q = durchfluss(z, masse);
  // a flow under 1 l/min is not shown (the cuff creeps towards the middle, the last tenths of a litre are no flow worth naming)
  const lmin = (x) => (x < 1 ? 0 : Math.round(x));
  return {
    p1: Math.max(0, schnellBar(z.p1 - AUSSEN)),
    p2: Math.max(0, schnellBar(z.p2 - AUSSEN)),
    dp: schnellBar(z.p1 - z.p2),
    manschette: manschettenZustand(z),
    q12: lmin(q.q12),
    q23: lmin(q.q23),
    q: lmin(q.q12) + lmin(q.q23),
    // only the supply is capped by the model's choice; the exhaust cap is the catalogue value and is not called a cap
    begrenzt: q.q12 >= masse.qBel * masse.qMaxFaktor,
  };
}

/**
 * The readout in two lines (German decimal comma, a proper minus), built once for build and page. A number and its unit are joined
 * by a no-break space, so that a line that wraps on a phone never leaves "bar" alone.
 */
export function anzeigeZeilen(a) {
  const bar = (x) => (x < 0 ? "−" : "") + Math.abs(x).toFixed(1).replace(".", ",") + " bar";
  const wort = a.manschette === "mitte" ? "in der Mitte" : a.manschette;
  const weg = a.q12 > 0 ? "Belüften 1 → 2" : a.q23 > 0 ? "Entlüften 2 → 3" : "beide Wege zu";
  return [
    `Eingang 1 ${bar(a.p1)} · Ausgang 2 ${bar(a.p2)} · Δp ${bar(a.dp)}`,
    `Manschette ${wort} · ${weg} · Durchfluss ${a.q} l/min${a.begrenzt ? " (begrenzt)" : ""}`,
  ];
}
