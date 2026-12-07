// The air model of a dual pressure valve (Zweidruckventil, AND element) as Festo builds
// it (ZK-1/8-B): a dumbbell piston with a head and a rubber ring at each end of a short
// neck, two inputs (X and Y, both "1" in the symbol) at the ends of a through bore and
// one output A ("2") in the middle of the neck. The HIGHER pressure presses its OWN head
// onto the neck end and shuts its own input; the LOWER input stays open and passes its
// air to A. So A gets the smaller of the two pressures, and with only one signal the
// open input has no pressure: A stays vented through it. Pure functions, no drawing.
// The page and its tests compute with this, so the figure can never disagree about the
// numbers it shows. It is the counterpart of wechselventil.mjs (same block, same
// controls, the selection reversed).
//
// Units: mm³ (chamber), bar, standard litres per minute (l/min), s.
// Origin of every constant: "Katalog" = Festo data sheet 6680 (ZK-1/8-B),
// "abgeleitet" = computed from catalogue values, "Annahme" = assumed.
//
// Conventions, stated once:
// - Pressures (`pX`, `pY`, `pA`) are ABSOLUTE bar, ambient = AUSSEN = 1 (as in
//   ventil.mjs). The page's sliders show gauge pressure; `absolut(bar)` converts.
//   `pX`/`pY` in the state are the pressures of the two input lines as last given to
//   `schritt` (the lines are held by their sources), `pA` is the chamber and the
//   volume behind output A.
// - `s` is the position of the piston, 0…1: 0 = head X on its seat (X shut), 1 = head Y
//   on its seat (Y shut). The opening of input X is `s`, that of input Y `1 − s`.
// - Flow signs: positive = from an input into the chamber, negative = from the chamber
//   back out through that input (venting).
// No top-level name here may clash with one in pneumatik.mjs, ventil.mjs or
// stromventil.mjs: pages inline model files into one classic script (free names carry
// the prefix `zdv`). This file needs `AUSSEN` and `kammerSchritt` from ventil.mjs;
// pages inline that file first.
import { AUSSEN, kammerSchritt } from "./ventil.mjs";

export const ZK_1_8 = {
  qn: 550,               // l/min at bezugsDp, input fully open – Katalog (Festo 6680, normal nominal flow)
  bezugsDp: 1,           // bar, pressure drop of the catalogue flow – Annahme (norm condition; the data sheet names the flow but not the drop)
  nennweite: 4.5,        // mm, seat bore in the neck – Katalog
  schaltdruck: 0.05,     // bar, the piston only changes seat above this pressure difference – Annahme (stiction, inertia)
  schaltzeit: 0.008,     // s, travel from one seat to the other – Annahme
  volumen2: 50000,       // mm³ = 50 cm³, hose and consumer behind output A – Annahme
  hub: 4,                // mm, travel of the piston between the seats (drawing, exaggerated) – Annahme
};

const zdvLminMm3s = 1e6 / 60;   // 1 l/min in mm³/s (abgeleitet)
const zdvSprungMax = 0.1;       // s, a longer frame is cut, not integrated
const zdvTeilH = 0.0005;        // s, fixed sub-step: the chamber's time constant is
                                // V / (qn in mm³/s per bar) = 50000 / 9,17e6 = 5,5 ms (abgeleitet)

/** Gauge pressure of the page's slider → absolute pressure of the model. */
export function absolut(bar) {
  return AUSSEN + bar;
}

/** Fresh state: piston on the X seat (shuts X), everything at ambient. */
export function neuerZustand() {
  return { s: 0, pX: AUSSEN, pY: AUSSEN, pA: AUSSEN };
}

/** "X" / "Y" while the piston sits on a seat (that input is shut), `null` while it is on its way. */
export function sperrSeite(z) {
  return z.s <= 0 ? "X" : z.s >= 1 ? "Y" : null;
}

/**
 * Flow through both inputs in l/min, linear in the pressure drop and equal to the
 * catalogue value at `bezugsDp` (Annahme: the catalogue gives only this one point).
 * A shut seat carries nothing. An input whose head is closing (its line is higher than
 * the other by more than `schaltdruck`, so the piston runs to its seat) does not take
 * air out of the chamber either: the stream would pull the head onto the seat (Annahme).
 */
export function durchfluss(z, masse = ZK_1_8) {
  const unterschied = z.pX - z.pY;
  const x = zdvSeite(z.s, z.pX, z.pA, unterschied > masse.schaltdruck, masse);
  const y = zdvSeite(1 - z.s, z.pY, z.pA, unterschied < -masse.schaltdruck, masse);
  return { x, y, gesamt: x + y };
}

function zdvSeite(oeffnung, pEingang, pA, schliesst, masse) {
  const dp = pEingang - pA;
  if (dp < 0 && schliesst) return 0;
  // + 0 turns a negative zero into 0 and leaves a broken input broken, so that a test sees it
  return (masse.qn * oeffnung * dp) / masse.bezugsDp + 0;
}

/**
 * Advance the state by `dt` seconds with the input line pressures `pX`, `pY` (absolute).
 * The piston runs to the seat of the higher input when the difference exceeds
 * `schaltdruck`; below it, it stays where it is (whoever came first keeps its seat shut,
 * the later one gets through). A piston in flight whose difference has vanished finishes
 * its way to the nearer seat. The chamber follows through `kammerSchritt`. Fixed
 * sub-steps, any frame rate gives the same motion. Mutates and returns `z`.
 */
export function schritt(z, masse, dt, { pX, pY }) {
  z.pX = pX;
  z.pY = pY;
  const gesamt = dt > 0 ? Math.min(dt, zdvSprungMax) : 0;
  const teile = Math.max(1, Math.ceil(gesamt / zdvTeilH - 1e-9));
  const h = gesamt / teile;
  for (let i = 0; i < teile; i += 1) zdvTeilschritt(z, masse, h);
  return z;
}

function zdvTeilschritt(z, masse, h) {
  const unterschied = z.pX - z.pY;
  let ziel = null;
  if (unterschied > masse.schaltdruck) ziel = 0;
  else if (unterschied < -masse.schaltdruck) ziel = 1;
  else if (z.s > 0 && z.s < 1) ziel = z.s >= 0.5 ? 1 : 0;
  if (ziel !== null) {
    const weg = h / masse.schaltzeit;
    z.s = Math.abs(ziel - z.s) <= weg + 1e-9 ? ziel : z.s + Math.sign(ziel - z.s) * weg;
  }
  const q = durchfluss(z, masse).gesamt * zdvLminMm3s;   // mm³/s
  z.pA = kammerSchritt(z.pA, q, 0, masse.volumen2, h, Math.max(z.pX, z.pY, z.pA));
}

const zdvBar = (x) => Math.max(0, Math.round(x * 10) / 10);

/** Rounded values for the card's readout: gauge bar to 0,1, flow to whole l/min. */
export function anzeige(z, masse = ZK_1_8) {
  const q = durchfluss(z, masse);
  return {
    pX: zdvBar(z.pX - AUSSEN),
    pY: zdvBar(z.pY - AUSSEN),
    pA: zdvBar(z.pA - AUSSEN),
    sperrt: sperrSeite(z),
    x: Math.round(q.x) + 0,
    y: Math.round(q.y) + 0,
    gesamt: Math.round(q.gesamt) + 0,
  };
}

/**
 * The readout in two lines (German decimal comma, a proper minus), built once for build and page. A number and its unit are joined
 * by a no-break space, so that a line that wraps on a phone never leaves "bar" alone.
 */
export function anzeigeZeilen(a) {
  const bar = (x) => x.toFixed(1).replace(".", ",") + " bar";
  const q = a.gesamt < 0 ? `−${-a.gesamt}` : String(a.gesamt);
  return [
    `Eingang X ${bar(a.pX)} · Eingang Y ${bar(a.pY)} · Ausgang A ${bar(a.pA)}`,
    `Kolben sperrt: ${a.sperrt ?? "–"} · Durchfluss ${q} l/min`,
  ];
}
