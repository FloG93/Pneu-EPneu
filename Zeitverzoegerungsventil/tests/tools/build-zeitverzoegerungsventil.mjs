// A time delay valve (Zeitverzögerungsventil) as a plate module after the Festo VZ-3-PK-3 and VZO-3-PK-3 (plug-in nipples for hose PK-3 at 12, 1, 2, 3;
// the catalogue shows the module from outside and its function diagram, no section): ONE block, plate and body merged, cut through the middle.
// Dimensions in mm, 1 world unit = 1 mm. Everything inside is REDRAWN after the function diagram and its sizes are ESTIMATES (the figure's README
// says so): from left to right the throttle with the needle screw and its cap, the check valve beside it (a ball), the reservoir with port 6
// (closed with a cap), the control piston with its rod, the seat disc(s) and the return spring, the arrangement of the schematic symbol.
// The piston's travel (HUB) is drawn larger than it is.
//
// The two builds share the housing, the piston, the spring, the screw, the ball and all four ports; they differ in the seat disc(s) only
// (figur/bauarten.mjs): the VZ has one disc on the right of wall A (normally closed), the VZO has two discs outside the two seats (normally
// open). Ports 12, 1, 2, 3 stand in the same places in both, so the page switches between the two without moving a hose.
//
// This script holds geometry and the four data tables; everything a section page shares comes from ../../../figur/. The kit's camera looks
// from +x, +y, +z, so the half that is kept is the one at y <= 0 and its cut face at y = 0 looks at the viewer.
import * as k from "../../../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../../.claude/skills/anatomy/kit/lathe.mjs";
import * as A from "../../../.claude/skills/anatomy/kit/audit.mjs";
import * as VS from "../../../figur/ventilseite.mjs";
import * as SS from "../../../figur/schnittseite.mjs";
import * as BA from "../../../figur/bauarten.mjs";
import { schnittTeile, anschlussPunkt, LEINWAND } from "../../../figur/schnittteile.mjs";
import { ZV, ZV_BAUARTEN, ZV_VZ as M, zvRuhe, zvAnzeige, zvAnzeigeZeilen } from "../../../figur/zeitverzoegerungsventil.mjs";
import { zeitverzoegerungsSymbol, ZEIT_SYMBOL_CSS, ZEIT_SYMBOL_LAUFZEIT, SYMBOL_LAUFZEIT } from "../../../figur/schaltzeichen.mjs";
import { TAU } from "../../../figur/schnitt.mjs";
import { zeichner, ort, MOVE_BASIS } from "../../../figur/zylinderteile.mjs";
import {
  normteile, stummel, federPruefen, FEDER_LAUFZEIT, STECKNIPPEL_PK3 as NIPPEL, EINSTELLSCHRAUBE as SCHRAUBE, SCHUTZKAPPE as KAPPE,
} from "../../../figur/normteile.mjs";
import { LEGENDE } from "./legende-zeitverzoegerungsventil.mjs";

const { ZIEL, WURZEL } = ort(import.meta.url);
const { W, H } = LEINWAND;
const BAUARTEN = BA.bauartenVon(ZV_BAUARTEN);

// --- Dimensions ----------------------------------------------------------
const LAENGE = 84, TIEFE = 13.5, HOEHE = 36;      // the block; the half y in [-13.5, 0] is kept
const ZA = 16;                                    // height of the valve's axis (the chambers' middle)
const R_KAM = 5;                                  // the valve's chambers: Ø 10
const R_PORT = NIPPEL.rPort;                      // the ports' bores: Ø 4,4 (catalogue D1)
const HUB = 2.8;                                  // the piston's travel as drawn (überhöht)
const X_PORT = { 12: 7, 1: 46, 2: 54.4, 3: 62.8 };   // the four ports on the bottom face, the same in both builds
// The valve along x: wall A (between E and M) and wall B (between M and F) are the two seats; a hole in each lets the air by the rod.
const X = { le: [34, 40], loch1: [40, 42], e: [42, 50], lochA: [50, 52], m: [52, 56.8], lochB: [56.8, 58.8], f: [58.8, 66.8], loch2: [66.8, 68.8], re: [68.8, 78.8] };
const R_LOCH = 2.6, R_STANGENLOCH = 1.3;          // the seat holes Ø 5,2, the rod's holes Ø 2,6
// The piston: head in the control chamber, rod through all walls, plate for the spring. Profile of (x, r).
const R_KOLBEN = 4.6, R_STANGE = 1.2, R_FEDERTELLER = 3.2;
const KOLBEN = { kopf: [35, 37], teller: [70.8, 72.3] };
const PROFIL_KOLBEN = [[KOLBEN.kopf[0], R_KOLBEN], [KOLBEN.kopf[1], R_KOLBEN], [KOLBEN.kopf[1], R_STANGE], [KOLBEN.teller[0], R_STANGE], [KOLBEN.teller[0], R_FEDERTELLER], [KOLBEN.teller[1], R_FEDERTELLER]];
// The return spring between the piston's plate and the wall at the end of the right chamber.
const FEDER = { draht: 0.5, windungen: 5, rWindung: 2.6, stueck: 1, laenge: X.re[1] - KOLBEN.teller[1] };
const FEDER_TEXT = federPruefen(FEDER, HUB, 0.5);   // at the full travel it must not go solid
const R_DRAHT = FEDER.draht / 2;
// The seat discs of rubber on the rod: radius 3,6 against the holes' 2,6. At rest they touch the wall they close; actuated they sit HUB further on.
const R_DISC = 3.6, DICKE = 2;
const DISC = {
  vz: [{ name: "vz", x0: X.lochA[1] }],                                    // in M on wall A's right face (x = 52): closes hole A
  vzo: [{ name: "vzoE", x0: X.lochA[0] - HUB - DICKE }, { name: "vzoF", x0: X.f[0] }],   // in E (touches wall A once actuated: closes hole A), and in F on wall B's right face: closes hole B
};
// The throttle: the orifice above duct D, the needle screw on top; the needle's tip enters the orifice. The screw's frame: origin the tip.
const X_NADEL = 16, Z_SPITZE = 18.8;
const Z_NADELBOHRUNG = 21;                        // the needle bore starts above the orifice
// The check valve of the bypass: a ball on the left of the seat hole, pressed by line 12's pressure, lifted by the reservoir's.
const R_KUGEL = 1.5, R_SITZLOCH = 1, Z_KUGEL = 6.25;
const X_KUGEL = 17 - Math.sqrt(R_KUGEL ** 2 - R_SITZLOCH ** 2);   // the ball sits on the seat hole's rim
const X_PORT6 = 26;                               // the reservoir's port 6, closed with a cap
const KAPPE6 = { stopfen: [28, 36], rStopfen: 2.4, kopf: [36, 38], rKopf: 3.4 };
const LOCH = { x: [8, 72], z: 30, r: 2.2 };       // the two mounting holes across the block

// Hoses along each port's axis (downwards), s from the face outward; the nipple's hose starts at `schlauchStart`.
const { rSchlauch: R_SCHLAUCH, rSchlauchInnen: R_SCHLAUCH_INNEN, schlauchLaenge: SCHLAUCH_LAENGE, schlauchStart: S_SCHLAUCH } = NIPPEL;
const ANSCHLUESSE = Object.fromEntries(Object.entries(X_PORT).map(([nr, x]) => [nr, { piece: "nippel", name: `nippel${nr}`, raum: { 12: "Z", 1: "V", 2: "A", 3: "T" }[nr], flaeche: [x, 0, 0], aus: [0, 0, -1] }]));
const punktAn = (nr, s, q = 0) => anschlussPunkt(ANSCHLUESSE[nr], s, q);
// Seen whole (while the module is taken apart) each hose bends towards the viewer, so that its cut end faces us; each a little to its own side.
const BIEGUNG = { 12: -5, 1: -2, 2: 1.5, 3: 4.5 };
const WEGE = Object.fromEntries(Object.keys(ANSCHLUESSE).map((nr) => {
  const p0 = punktAn(nr, S_SCHLAUCH);
  return [nr, stummel(p0, [0, 0, -1], [p0[0] + BIEGUNG[nr], 13, p0[2] - 7], [BIEGUNG[nr] * 0.03, 0.92, -0.35], 4)];
}));

// The extreme points of what is drawn at rest: the block, the cap on top and the cut ends of the four hose stubs.
const Z_KAPPE = Z_SPITZE + KAPPE.s1;
const ENDE_SCHLAUCH = Object.keys(ANSCHLUESSE).map((nr) => punktAn(nr, S_SCHLAUCH + SCHLAUCH_LAENGE));
const P = k.fitProjection(
  [[0, -TIEFE, 0], [LAENGE, -TIEFE, 0], [0, 0, 0], [LAENGE, 0, 0], [0, -TIEFE, HOEHE], [LAENGE, -TIEFE, HOEHE], [0, 0, HOEHE], [LAENGE, 0, HOEHE],
    [X_NADEL - KAPPE.rAussen, 0, Z_KAPPE], [X_NADEL + KAPPE.rAussen, 0, Z_KAPPE],
    ...ENDE_SCHLAUCH.flatMap((q) => [[q[0] - R_SCHLAUCH, q[1], q[2]], [q[0] + R_SCHLAUCH, q[1], q[2]], [q[0], q[1], q[2] - R_SCHLAUCH]])],
  W, H, { pad: 24, azimuth: 38, elevation: 34 },
);

// --- Assemblies ----------------------------------------------------------
// Outside first: the nipples, the caps, the screw, then what sits inside; the housing stays. The seat discs ride beside the piston (they sit on its rod,
// so they leave with a lift of their own, clear of it); the ball leaves towards the viewer through the cut.
const STAGGER = ["nippel", "schutzkappe", "kappe6", "drossel", "kugel", "teller", "feder", "kolben", "gehaeuse"];
// Escape paths in mm along the machine's axes (x along the valve, y towards the viewer, z up).
const MOVE = {
  ...MOVE_BASIS,
  nippel: [0, 12, -30],
  schutzkappe: [0, 6, 40],
  kappe6: [0, 6, 30],
  drossel: [0, 6, 22],
  kugel: [0, 22, 12],
  teller: [0, 34, 20],
  feder: [20, 20, 6],
  kolben: [0, 30, 4],
  gehaeuse: [0, 0, 0],
};

const { R, rec, put, gruppe, bauart } = zeichner({ P, MOVE });
const NT = normteile({ P, rec, put, gruppe });
const ST = schnittTeile({ P, MOVE, R, rec, put, gruppe, NT });
const { L, SV, ring3, schnittFlaeche, zweiLagen } = ST;
const FX = (x0 = 0) => G.frameOf([x0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);          // the valve's axis, s = x
const FS = G.frameOf([X_NADEL, 0, Z_SPITZE], [0, 0, 1], [1, 0, 0], [0, 1, 0]);             // the needle screw's axis, s up from the tip
const FK6 = G.frameOf([X_PORT6, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);                   // port 6's axis, s = z
/** Rubber in a section: black, with a light edge, in light and dark mode alike (it must stand out of the strong blue and the grey of the cut). */
const RUBBER_SCHNITT = "fill:#1a1a1c;stroke:#f2f2ee;stroke-width:2.2;stroke-linejoin:round;paint-order:stroke";

// --- The hollows of the housing: rectangles (x0, x1, z0, z1) in the cut plane ----------------------
// kind "h": horizontal bore (lit from below), "v": vertical bore (lit from the right)
const bohrung = (x, z0, z1, r = R_PORT) => [[x - r, x + r, z0, z1], "v"];
const stangenloch = (xs) => [[xs[0], xs[1], ZA - R_STANGENLOCH, ZA + R_STANGENLOCH], "h"];
const HOHLRAUM = [
  bohrung(X_PORT[12], 0, 11),                                              // port 12's bore, up from the bottom face
  [[4.8, 18.5, 10, 14], "h"],                                              // duct A, from port 12 to the needle
  [[13.5, 18.5, 14, 18], "v"],                                             // duct D, up to the orifice
  [[15, 17, 18, 21], "v"],                                                 // the orifice (Ø 2): the needle's tip stands in it
  [[13.5, 18.5, Z_NADELBOHRUNG, HOEHE], "v"],                              // the needle bore (the screw stands in it)
  [[18.5, 20, 22, 25], "h"],                                               // from the needle bore into the reservoir
  [[20, 32, 10, 26], "h"],                                                 // the reservoir (drawn with the section's depth, not the model's 10 cm³)
  [[32, 34, 14, 18], "h"],                                                 // to the control chamber
  [[...X.le, ZA - R_KAM, ZA + R_KAM], "h"],                                // the control chamber (the piston's head moves in it)
  stangenloch(X.loch1),                                                    // the rod's hole (sealed in the real valve; the seal is not drawn)
  [[...X.e, ZA - R_KAM, ZA + R_KAM], "h"],                                 // chamber E, port 1
  bohrung(X_PORT[1], 0, ZA - R_KAM),
  [[...X.lochA, ZA - R_LOCH, ZA + R_LOCH], "h"],                           // seat A
  [[...X.m, ZA - R_KAM, ZA + R_KAM], "h"],                                 // chamber M, port 2
  bohrung(X_PORT[2], 0, ZA - R_KAM),
  [[...X.lochB, ZA - R_LOCH, ZA + R_LOCH], "h"],                           // seat B
  [[...X.f, ZA - R_KAM, ZA + R_KAM], "h"],                                 // chamber F, port 3
  bohrung(X_PORT[3], 0, ZA - R_KAM),
  stangenloch(X.loch2),
  [[...X.re, ZA - R_KAM, ZA + R_KAM], "h"],                                // the spring chamber, vented
  [[76.9, 78.1, ZA + R_KAM, HOEHE], "v"],                                  // its vent bore
  bohrung(X_PORT6, 26, HOEHE, 2.5),                                        // port 6: up from the reservoir, closed with a cap
  [[22, 25, 7, 10], "v"],                                                  // the bypass: from the reservoir down …
  [[19, 24, 4.5, 8], "h"],                                                 // … along the check valve's right side …
  [[17, 19, Z_KUGEL - R_SITZLOCH, Z_KUGEL + R_SITZLOCH], "h"],             // … through the seat hole …
  [[9.2, 17, 4.5, 8], "h"],                                                // … past the ball into port 12's bore
  ...ST.loecher(LOCH),
];
/** The bores of the cut nipples and hoses outside the block (the air inside them is part of the figure). */
const ENDE_AUSSEN = S_SCHLAUCH + SCHLAUCH_LAENGE;
const AUSSEN_HOHL = Object.fromEntries(Object.entries(X_PORT).map(([nr, x]) => [nr, [[x - R_SCHLAUCH_INNEN, x + R_SCHLAUCH_INNEN, -ENDE_AUSSEN, 0], "v"]]));

// --- Rooms of air: rectangles painted over the hollows, by what is connected ------------------------------
// Z: line 12 up to the orifice (and the bypass's left part); S: reservoir side (above the orifice, reservoir, port 6, control chamber, bypass's right part);
// V: port 1; A: port 2; T: port 3 and the vented spring chamber; HA, HB: the two seat holes, which the page colours by build (they join different rooms).
const RAUM_RECHTECKE = [
  ["Z", [X_PORT[12] - R_PORT, X_PORT[12] + R_PORT, 0, 11]], ["Z", [4.8, 18.5, 10, 14]], ["Z", [13.5, 18.5, 14, 18]], ["Z", [15, 17, 18, 21]], ["Z", [9.2, 17, 4.5, 8]],
  ["S", [13.5, 18.5, Z_NADELBOHRUNG, HOEHE]], ["S", [18.5, 20, 22, 25]], ["S", [20, 32, 10, 26]], ["S", [32, 34, 14, 18]], ["S", [...X.le, ZA - R_KAM, ZA + R_KAM]],
  ["S", [...X.loch1, ZA - R_STANGENLOCH, ZA + R_STANGENLOCH]], ["S", [X_PORT6 - 2.5, X_PORT6 + 2.5, 26, HOEHE]],
  ["S", [22, 25, 7, 10]], ["S", [19, 24, 4.5, 8]], ["S", [17, 19, Z_KUGEL - R_SITZLOCH, Z_KUGEL + R_SITZLOCH]],
  ["V", [...X.e, ZA - R_KAM, ZA + R_KAM]], ["V", [X_PORT[1] - R_PORT, X_PORT[1] + R_PORT, 0, ZA - R_KAM]],
  ["HA", [...X.lochA, ZA - R_LOCH, ZA + R_LOCH]],
  ["A", [...X.m, ZA - R_KAM, ZA + R_KAM]], ["A", [X_PORT[2] - R_PORT, X_PORT[2] + R_PORT, 0, ZA - R_KAM]],
  ["HB", [...X.lochB, ZA - R_LOCH, ZA + R_LOCH]],
  ["T", [...X.f, ZA - R_KAM, ZA + R_KAM]], ["T", [X_PORT[3] - R_PORT, X_PORT[3] + R_PORT, 0, ZA - R_KAM]], ["T", [...X.loch2, ZA - R_STANGENLOCH, ZA + R_STANGENLOCH]],
  ["T", [...X.re, ZA - R_KAM, ZA + R_KAM]], ["T", [76.9, 78.1, ZA + R_KAM, HOEHE]],
];

// --- The housing ---------------------------------------------------------------------------------------
function gehaeuse() {
  ST.gehaeuseBlock({
    laenge: LAENGE, hoehe: HOEHE, tiefe: TIEFE,
    hohlraeume: HOHLRAUM,
    raeume: ST.raumPfade({ rechtecke: RAUM_RECHTECKE, beideSeiten: () => [] }),
    oben: [ST.hohlraumUmriss({ hohlraeume: HOHLRAUM, laenge: LAENGE, hoehe: HOEHE })],
  });
}

// --- Section helpers -----------------------------------------------------------------------------------
/** The closed outline of a body of revolution about the valve's axis, in the cut plane: the upper edge of the (x, r) profile, then the lower edge back. */
const umrissAchse = (profil) => [...profil.map(([x, r]) => [x, 0, ZA + r]), ...profil.slice().reverse().map(([x, r]) => [x, 0, ZA - r])];
/** The same for the vertical screw: (s, r) profile with s up from the tip, the axis at x = X_NADEL. */
const umrissSenkrecht = (profil) => [...profil.map(([s, r]) => [X_NADEL + r, 0, Z_SPITZE + s]), ...profil.slice().reverse().map(([s, r]) => [X_NADEL - r, 0, Z_SPITZE + s])];
const kreis3 = (mx, mz, r) => Array.from({ length: 33 }, (_, i) => [mx + r * Math.cos((i / 32) * TAU), 0, mz + r * Math.sin((i / 32) * TAU)]);

// --- The control piston: head, rod and plate in one piece; it moves with the model (data-hub) ----------------------------
function kolben() {
  gruppe("kolben");
  const F = FX();
  const poly = umrissAchse(PROFIL_KOLBEN);
  const schnitt = [schnittFlaeche(poly, -1, { ton: "k", strich: "mid" }), L(ring3(poly), { tone: "hi" })].join("");
  const ganz = [
    SV(G.solidOf(PROFIL_KOLBEN, F, P), { tone: "mid" }),
    L(G.circleOf(F, KOLBEN.kopf[1], R_KOLBEN - 0.9, P), { tone: "faint" }),
  ].join("");
  put([(KOLBEN.kopf[0] + KOLBEN.teller[1]) / 2, 0, ZA], zweiLagen(schnitt, ganz), [
    rec(A.solid(F, PROFIL_KOLBEN, { name: "kolben.rumpf" })),
  ], { name: "kolben.rumpf", hub: true });
}

// --- The seat disc(s): rubber on the rod; one disc for the VZ, two for the VZO -------------------------------------------
function teller(d) {
  gruppe("teller");
  const F = FX();
  const x0 = d.x0, x1 = d.x0 + DICKE;
  const oben = [[x0, 0, ZA + R_STANGE], [x1, 0, ZA + R_STANGE], [x1, 0, ZA + R_DISC], [x0, 0, ZA + R_DISC]];
  const unten = oben.map(([x, , z]) => [x, 0, 2 * ZA - z]);
  const schnitt = [oben, unten].map((p) => `<path class="iso-shade" data-shade="0" style="${RUBBER_SCHNITT}" d="${ring3(p)}"/>`).join("");
  const ganz = `<g class="gummi">${SV(G.ringBand(x0, x1, R_STANGE, R_DISC, F, P), { tone: "lo" })}</g>`;
  put([(x0 + x1) / 2, 0, ZA], zweiLagen(schnitt, ganz), [
    rec(A.ring(F, x0, x1, R_STANGE, R_DISC, { name: `teller.${d.name}` })),
  ], { name: `teller.${d.name}`, hub: true });
}

// --- The return spring: a whole coil between the piston's plate and the wall (the page compresses it with the travel) -----------------
function feder() {
  gruppe("feder");
  const F = FX();
  const fa = KOLBEN.teller[1] + R_DRAHT, fb = X.re[1] - R_DRAHT;
  put([(fa + fb) / 2, 0, ZA], NT.druckfeder(F, fa, fb, FEDER).join(""), [
    rec(A.ring(F, KOLBEN.teller[1], X.re[1], FEDER.rWindung - R_DRAHT, FEDER.rWindung + R_DRAHT, { name: "feder.wendel" })),
  ], { name: "feder.wendel", feder: [KOLBEN.teller[1], X.re[1]] });
}

// --- The check valve's ball in the bypass ----------------------------------------------------------------------------------
function kugel() {
  gruppe("kugel");
  const rand = kreis3(X_KUGEL, Z_KUGEL, R_KUGEL);
  const schnitt = [schnittFlaeche(rand, -1, { ton: "k", strich: "mid" }), L(ring3(rand), { tone: "hi" })].join("");
  const ganz = SV(G.sphereOf([X_KUGEL, 0, Z_KUGEL], R_KUGEL, P), { tone: "hi" });
  put([X_KUGEL, 0, Z_KUGEL], zweiLagen(schnitt, ganz), [rec(A.ball([X_KUGEL, 0, Z_KUGEL], R_KUGEL, { name: "kugel.kugel" }))], { name: "kugel.kugel" });
}

// --- The needle screw and its protective cap ------------------------------------------------------------------------
const ortSenkrecht = (rng) => [X_NADEL, 0, Z_SPITZE + (rng[0] + rng[1]) / 2];
function schraube() {
  NT.einstellschraube(FS, SCHRAUBE, "drossel", "drossel", ortSenkrecht);
  const poly = umrissSenkrecht([...SCHRAUBE.profil, [SCHRAUBE.bund[0], SCHRAUBE.rBund], [SCHRAUBE.bund[1], SCHRAUBE.rBund], [SCHRAUBE.bund[1], SCHRAUBE.rKopf], [SCHRAUBE.kopf[1], SCHRAUBE.rKopf]]);
  ST.schnittLage("drossel.zapfen", [schnittFlaeche(poly, -1, { ton: "k", strich: "mid" }), L(ring3(poly), { tone: "hi" })].join(""));
}
function schutzkappe() {
  NT.schutzkappe(FS, KAPPE, "schutzkappe", "schutzkappe", ortSenkrecht);
  const z0 = Z_SPITZE + KAPPE.s0, z1 = Z_SPITZE + KAPPE.s1, a = KAPPE.rAussen, i = a - KAPPE.wand, zd = z1 - KAPPE.decke;
  const poly = [[X_NADEL - a, 0, z0], [X_NADEL - a, 0, z1], [X_NADEL + a, 0, z1], [X_NADEL + a, 0, z0], [X_NADEL + i, 0, z0], [X_NADEL + i, 0, zd], [X_NADEL - i, 0, zd], [X_NADEL - i, 0, z0]];
  ST.schnittLage("schutzkappe.wand", [schnittFlaeche(poly, 1, { ton: "b", strich: "mid" }), L(ring3(poly), { tone: "hi" })].join(""));
}

// --- The cap of port 6: a plug in the bore and a head on the housing's top ---------------------------------------------------
function kappe6() {
  gruppe("kappe6");
  const D = KAPPE6;
  const poly = [[X_PORT6 - D.rStopfen, 0, D.stopfen[0]], [X_PORT6 + D.rStopfen, 0, D.stopfen[0]], [X_PORT6 + D.rStopfen, 0, D.kopf[0]], [X_PORT6 + D.rKopf, 0, D.kopf[0]],
    [X_PORT6 + D.rKopf, 0, D.kopf[1]], [X_PORT6 - D.rKopf, 0, D.kopf[1]], [X_PORT6 - D.rKopf, 0, D.kopf[0]], [X_PORT6 - D.rStopfen, 0, D.kopf[0]]];
  const schnitt = [schnittFlaeche(poly, 1, { ton: "b", strich: "mid" }), L(ring3(poly), { tone: "hi" })].join("");
  const ganz = [
    SV(G.disc(D.stopfen[0], D.stopfen[1], D.rStopfen, FK6, P), { tone: "mid" }),
    SV(G.disc(D.kopf[0], D.kopf[1], D.rKopf, FK6, P), { tone: "hi" }),
    L(G.circleOf(FK6, D.kopf[1], D.rKopf - 0.9, P), { tone: "faint" }),
  ].join("");
  put([X_PORT6, 0, (D.stopfen[0] + D.kopf[1]) / 2], zweiLagen(schnitt, ganz), [
    rec(A.disc(FK6, D.stopfen[0], D.stopfen[1], D.rStopfen, { name: "kappe6.stopfen" })),
    rec(A.disc(FK6, D.kopf[0], D.kopf[1], D.rKopf, { name: "kappe6.kopf" })),
  ], { name: "kappe6.stopfen" });
}

// --- Nipples and hoses ----------------------------------------------------------------------------------------------------
const PORTS = Object.entries(ANSCHLUESSE).map(([nr, a]) => ({ nr, gruppe: a.piece, name: a.name, flaeche: a.flaeche, aus: a.aus, raum: a.raum, hohl: AUSSEN_HOHL[nr], schlauchGruppe: a.piece, bezeichnung: nr }));

// --- Compose ----------------------------------------------------------------------------------------------------
gehaeuse();
ST.anschluesse({ ports: PORTS, wege: WEGE, fitting: NIPPEL });
schraube();
schutzkappe();
kappe6();
kugel();
kolben();
for (const b of BAUARTEN) {
  bauart(b);
  for (const d of DISC[b]) teller(d);
}
bauart(null);
feder();

ST.pruefeBaugruppen(LEGENDE, STAGGER);
// The disc's number points at the disc of the build that is shown; the page moves it when the switch is pressed (MITTE.teller).
const TELLER_MITTE = Object.fromEntries(BAUARTEN.map((b) => [b, R.items.find((it) => it.piece === "teller" && it.variante === b).pos]));
const reihe = ["drossel.zapfen", "kugel.kugel", "kolben.rumpf", "teller.vz", "teller.vzoE", "teller.vzoF", "feder.wendel", "schutzkappe.wand", "kappe6.stopfen"]
  .filter((n) => R.items.some((it) => it.name === n));
ST.anordnen({
  hintergrund: "gehaeuse.koerper",
  reihe,
  ganzStuecke: ["nippel"],                          // the other parts carry both layers themselves (a moving part's `data-hub` group hides its layers from `anordnen`)
});
const ANSICHT = ST.ansicht({ W, H, weite: 0.05, bauarten: BAUARTEN, mitte: { teller: TELLER_MITTE[BAUARTEN[0]] } });

const svg = ST.figur({
  W,
  H,
  standard: BAUARTEN[0],
  label:
    "Ein Zeitverzögerungsventil als Plattenmodul im Schnitt durch die Mitte: links die Drossel mit Nadelschraube und Schutzkappe und daneben ein Rückschlagventil mit Kugel, "
    + "in der Mitte der Druckluftspeicher mit dem Anschluss 6, rechts der Steuerkolben mit dem Sitzteller und der Rückstellfeder. Unten sitzen vier Stecknippel für die Anschlüsse 12, 1, 2 und 3. "
    + "Mit einem Schalter wechselt die Zeichnung zwischen der Bauart mit Sperr-Ruhestellung und der mit Durchfluss-Ruhestellung.",
});

// --- The page (Paket B: the picture, the model's state and the automatic signal; air, sliders and texts follow in Paket C) ----------------------
const UMDR = 3;                                    // turns of the needle screw the page starts with
const P_VERS = 6;                                  // bar gauge, the supply
const ANZEIGE = zvAnzeigeZeilen(zvAnzeige(zvRuhe(BAUARTEN[0], P_VERS, UMDR), ZV[BAUARTEN[0]], UMDR)).join("\n");
const MESSPUNKTE = { Z: [11, 12], S: [26, 18], V: [46, ZA], A: [54.4, ZA + 3.5], T: [63, ZA + 3.5] };

const KONSTANTEN = `
const HUB = ${HUB};
const P_VERS = ${P_VERS};
const UMDR = ${UMDR};
const P_VOLL = 6;
const MESSPUNKTE = ${JSON.stringify(MESSPUNKTE)};
const TELLER_MITTE = ${JSON.stringify(Object.fromEntries(Object.entries(TELLER_MITTE).map(([b, p]) => [b, p.map((v) => Math.round(v * 100) / 100)])))};
const GEO = ${JSON.stringify({ LAENGE, HOEHE, HUB, ZA })};`;

const eigenes = `
${FEDER_LAUFZEIT}
// --- the model drives everything -------------------------------------------
let masse = ZV[BAUART_STANDARD];
const zustand = zvRuhe(BAUART_STANDARD, P_VERS, UMDR);
let signal = false;
const hubTeile = Array.from(svg.querySelectorAll("[data-hub]"));

// A variant is a different build: the model stands at rest in it, and the seat disc's number points at the disc this build has.
function seiteBauart(name) {
  masse = ZV[name];
  Object.assign(zustand, zvRuhe(name, P_VERS, UMDR));
  signal = false;
  MITTE.teller = TELLER_MITTE[name];
}
function seiteAutoStart() { signal = true; }
function seiteAutoSchritt() { signal = !signal; }
function seiteBedienung() {}

// The piston, the seat discs and the spring follow the model's travel; they stand home while the module is taken apart.
const hubMarke = (anteil) => (zustand.k * HUB * anteil).toFixed(3);
function hubStellen(anteil) {
  const dx = zustand.k * HUB * anteil;
  const t = Math.abs(dx) > 1e-4 ? translateAlong(P, [dx, 0, 0]) : null;
  for (const el of hubTeile) { if (t) el.setAttribute("transform", t); else el.removeAttribute("transform"); }
  federnVerschieben(dx, "b");
}

// A room's tone follows its pressure: pale blue when it is vented, the strong blue from P_VOLL on, a mixture between.
const rauTon = (F, p) => mische(F.abluft, F.druck, Math.min(1, Math.max(0, (p - AUSSEN) / P_VOLL)));
function zeichneLuft(dm, dt) {
  const F = luftFarben();
  const o = zvOeffnung(zustand, masse);
  const ton = { Z: rauTon(F, signal ? zustand.pVers : AUSSEN), S: rauTon(F, zustand.pS), V: rauTon(F, zustand.pVers), A: rauTon(F, zustand.p2), T: rauTon(F, AUSSEN) };
  // a seat hole carries the tone of the room its air comes from: open, the supply (A) or the outlet (B); shut, the side the disc does not cover
  ton.HA = o.zu > 0.5 || masse.bauart === "vz" ? ton.V : ton.A;
  ton.HB = o.ab > 0.5 || masse.bauart === "vzo" ? ton.A : ton.T;
  setzeRaumFarben(ton);
}

const anzeigeText = () => zvAnzeigeZeilen(zvAnzeige(zustand, masse, UMDR)).join("\\n");
function modellSchritt(dm) {
  zvSchritt(zustand, masse, dm, { pVers: zvAbsolut(P_VERS), signal, umdrehungen: UMDR });
}

// The symbol beside the card: the row of fields slides, the reservoir fills, every part in the tone of its pressure.
const symbolTon = (p) => (p - AUSSEN > 0.5 ? "stark" : "blass");
function zeichneStets() {
  for (const sym of symbole) {
    const art = sym.dataset.bauart;
    if (art !== bauart) continue;
    const o = zvOeffnung(zustand, ZV[art]);
    const p12 = signal ? zustand.pVers : AUSSEN;
    zeitSymbolStellen(sym, {
      anteil: zustand.k, offen: art === "vz" ? { a: o.zu, b: o.ab } : { a: o.ab, b: o.zu },
      fuell: Math.min(1, Math.max(0, (zustand.pS - AUSSEN) / (zustand.pVers - AUSSEN))),
      zufuhr: symbolTon(p12), drossel: symbolTon(p12), rueck: symbolTon(zustand.pS), speicher: symbolTon(zustand.pS), steuer: symbolTon(zustand.pS),
    });
  }
}

bauartStarten();
figurStarten({
  MASSE: ZV,
  geometrie: GEO,
  messpunkte: MESSPUNKTE,
  modell: () => zustand,
  signal: () => signal,
  ${BA.BAUART_HILFEN}
  // a state of the build that is shown, at once: at rest (supply on, no signal) or actuated (reservoir full, piston across)
  stelle(betaetigt) {
    stelleFest();
    Object.assign(zustand, zvRuhe(bauart, P_VERS, UMDR));
    signal = Boolean(betaetigt);
    if (betaetigt) { zustand.pS = zustand.pVers; zustand.k = 1; zustand.ziel = 1; zustand.p2 = bauart === "vz" ? zustand.pVers : AUSSEN; }
    zeichneBedienung();
    zeichneModell(0, 0);
    zeichneStets();
    run();
  },
});
`;

const live = SS.lebendSkript({
  wurzel: WURZEL, P, MOVE, STAGGER, ansicht: ANSICHT, LEGENDE, BAHNEN: {}, SEITE_VON: {}, ANZAHL: {}, VORNE: [],
  SKALA: { tempo: 0.25, tempoMax: 160, bezug: M.qn },
  AUTO_TAKT: 4,                                      // model seconds between two automatic steps (Paket C sets the real cycle)
  raumDeckung: 0.97,
  modelle: ["figur/ventil.mjs", "figur/stromventil.mjs", "figur/zeitverzoegerungsventil.mjs"],
  symbole: [SYMBOL_LAUFZEIT, ZEIT_SYMBOL_LAUFZEIT],
  konstanten: KONSTANTEN,
  eigenes,
  bauarten: { standard: BAUARTEN[0], ids: BAUARTEN, legende: BA.legendeJeBauart(LEGENDE, BAUARTEN) },
});

const ARTEN = [
  { id: "vz", text: "VZ: Sperr-Ruhestellung", titel: "Einschaltverzögert: in Ruhe gesperrt, nach der Zeit durchgeschaltet" },
  { id: "vzo", text: "VZO: Durchfluss-Ruhestellung", titel: "Ausschaltverzögert: in Ruhe durchgeschaltet, nach der Zeit gesperrt" },
];
const LEISTE = SS.leiste(BA.bauartSchalter({ arten: ARTEN, standard: BAUARTEN[0], beschriftung: "Bauart" }), { zeitlupe: 10 });

const INFO = "Entwurf: die Zeichnung des Plattenmoduls. Mit dem Schalter wechselst du die Bauart; ein Klick auf einen Legendeneintrag hebt die Baugruppe hervor.";
const BEIFIGUR = BA.schaltzeichenBauarten({
  svgs: Object.fromEntries(ZV_BAUARTEN.map((b) => [b, zeitverzoegerungsSymbol({ feld: 60, bauart: b }).svg])),
  text: "Entwurf (Text folgt).",
  standard: BAUARTEN[0],
});
const LESETEXT = `<div class="lesetext"><p>Entwurf: Der Erklärtext folgt mit der Seite.</p></div>`;

SS.seiteSchreiben({
  ziel: ZIEL,
  css: `${VS.CSS}\n.kammer { opacity: .97 }\n${ZEIT_SYMBOL_CSS}\n${SS.CSS}\n${SS.GUMMI_CSS}\n${BA.BAUART_CSS}`,
  titel: "Zeitverzögerungsventil – Pneumatik",
  kartenTitel: "Zeitverzögerungsventil",
  // ENTWURF stays until the page is presentable (the guards in pages.yml and the test read it)
  hinweis: "ENTWURF – nicht veröffentlichen (TODO(zeitverzoegerungsventil)) · Bauart wählen, zerlegen",
  anzeige: ANZEIGE,
  schluessel: [
    { mark: "blue", label: "Kräftiges Blau: Druckluft unter Druck" },
    { mark: "dotted", label: "Blasses Blau: drucklos; dazwischen Mischtöne nach dem Druck" },
    { mark: "lit", label: "Sitzteller aus Gummi – schwarz" },
    { mark: "dim", label: "Alle Teile sind durch die Mitte aufgeschnitten; Hub und Maße sind überhöht oder geschätzt" },
  ],
  caption: "Zeitverzögerungsventil als Plattenmodul (Vorbild Festo VZ und VZO) im Schnitt durch die Mitte, das Innere nachgezeichnet nach dem Funktionsschaltbild: Drossel mit Rückschlagventil, Speicher, Steuerkolben, Sitzteller und Feder.",
  svg,
  leiste: LEISTE,
  legende: LEGENDE,
  infoText: INFO,
  lesetext: LESETEXT,
  laufzeit: live,
  buehneLabel: "Zeitverzögerungsventil im Schnitt: Drossel, Speicher, Steuerkolben, Sitzteller, Feder und Baugruppen",
  beiFigur: BEIFIGUR,
});

console.log(FEDER_TEXT);
// The piston at the end of its travel (the model's k = 1), checked with `--apart` (or `--hub` alone). The moving parts shifted by HUB must still clear the
// housing and each other (the spring is compressed, not shifted, so it is left out; the discs must end exactly on the wall they close, not in it).
if (process.argv.includes("--apart") || process.argv.includes("--hub")) {
  for (const it of R.items) if (it.variante) for (const sh of it.shapes) sh.variante = it.variante;
  let summe = 0;
  for (const b of BAUARTEN) {
    const koerper = R.solids.filter((sh) => (!sh.variante || sh.variante === b) && sh.piece !== "feder")
      .map((sh) => ({ ...sh, move: ["kolben", "teller"].includes(sh.piece) ? [HUB, 0, 0] : [0, 0, 0] }));
    const probleme = A.solidClearances(koerper, { state: 1 });
    for (const q of probleme.slice(0, 20)) console.log(`  ${b}: ${q.a ?? q.one ?? ""} × ${q.b ?? q.two ?? ""}  ${JSON.stringify(q).slice(0, 150)}`);
    summe += probleme.length;
  }
  console.log(summe ? `betätigt: ${summe} Durchdringungen` : "betätigt: sauber");
  if (summe) process.exitCode = 1;
}
ST.ende({
  ziel: ZIEL,
  mitte: ANSICHT.MITTE,
  view1: ANSICHT.VIEW1,
  bauarten: BAUARTEN,
  allow: [
    // Parts that stand in a half-cut hole of the housing: the cut face is in front of their back half
    // and behind their front half, so no drawing order is right. The housing is drawn first and its
    // hollows are painted over the cut face, which is what the eye expects.
    ["gehaeuse.koerper", "kolben.*"], ["gehaeuse.koerper", "teller.*"], ["gehaeuse.koerper", "feder.*"], ["gehaeuse.koerper", "kugel.*"],
    ["gehaeuse.koerper", "drossel.*"], ["gehaeuse.koerper", "kappe6.*"], ["gehaeuse.koerper", "nippel*"], ["gehaeuse.koerper", "leitung.*"],
    ["kolben.*", "teller.*"],
  ],
  crowd: [],
  // The section of a whole nipple with its hose stub hangs on the nipple's first item.
  cover: ["nippel12.gewinde", "nippel1.gewinde", "nippel2.gewinde", "nippel3.gewinde", "drossel.zapfen", "schutzkappe.wand"],
});
