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
import * as LU from "../../../figur/luft.mjs";
import { durchfluss, DROSSELRICHTUNG } from "../../../figur/stromventil.mjs";
import { schieber, knopf, komma } from "../../../figur/seite.mjs";
import { schnittTeile, anschlussPunkt, LEINWAND } from "../../../figur/schnittteile.mjs";
import { ZV, ZV_BAUARTEN, ZV_VZ as M, zvRuhe, zvAnzeige, zvAnzeigeZeilen, zvVerzoegerung, zvRueckstellzeit, zvAbsolut } from "../../../figur/zeitverzoegerungsventil.mjs";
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
const R_BLENDE = 1.35;                            // the orifice Ø 2,7: the needle's tip leaves a gap all round, wide enough for the air's way in the cut
const HUB_NADEL = 1.0;                            // the screw's travel from "stop" (shut) to "open" as drawn (überhöht); a turn of the model is 1/5,7 of it
const Z_NADELBOHRUNG = 21;                        // the needle bore starts above the orifice
// The check valve of the bypass: a ball on the left of the seat hole, pressed by line 12's pressure, lifted by the reservoir's.
const R_KUGEL = 1.5, R_SITZLOCH = 1, Z_KUGEL = 6.25;
const HUB_KUGEL = 1.2;                            // how far the ball lifts off its seat to the left (überhöht)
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
const HOHL_LUFT = [
  bohrung(X_PORT[12], 0, 11),                                              // port 12's bore, up from the bottom face
  [[4.8, 18.5, 10, 14], "h"],                                              // duct A, from port 12 to the needle
  [[13.5, 18.5, 14, 18], "v"],                                             // duct D, up to the orifice
  [[X_NADEL - R_BLENDE, X_NADEL + R_BLENDE, 18, 21], "v"],                 // the orifice: the needle's tip stands in it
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
  [[9.2, 17, 4.5, 9], "h"],                                                // … past the ball (it lifts) into port 12's bore
];
const HOHLRAUM = [...HOHL_LUFT, ...ST.loecher(LOCH)];
/** The bores of the cut nipples and hoses outside the block (the air inside them is part of the figure). */
const ENDE_AUSSEN = S_SCHLAUCH + SCHLAUCH_LAENGE;
const AUSSEN_HOHL = Object.fromEntries(Object.entries(X_PORT).map(([nr, x]) => [nr, [[x - R_SCHLAUCH_INNEN, x + R_SCHLAUCH_INNEN, -ENDE_AUSSEN, 0], "v"]]));

// --- Rooms of air: rectangles painted over the hollows, by what is connected ------------------------------
// Z: line 12 up to the orifice (and the bypass's left part); S: reservoir side (above the orifice, reservoir, port 6, control chamber, bypass's right part);
// V: port 1; A: port 2; T: port 3 and the vented spring chamber; HA, HB: the two seat holes, which the page colours by build (they join different rooms).
const RAUM_RECHTECKE = [
  ["Z", [X_PORT[12] - R_PORT, X_PORT[12] + R_PORT, 0, 11]], ["Z", [4.8, 18.5, 10, 14]], ["Z", [13.5, 18.5, 14, 18]], ["Z", [X_NADEL - R_BLENDE, X_NADEL + R_BLENDE, 18, 21]], ["Z", [9.2, 17, 4.5, 9]],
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
  put([X_KUGEL, 0, Z_KUGEL], zweiLagen(schnitt, ganz), [rec(A.ball([X_KUGEL, 0, Z_KUGEL], R_KUGEL, { name: "kugel.kugel" }))], { name: "kugel.kugel", hub: "kugel" });
}

// --- The needle screw and its protective cap ------------------------------------------------------------------------
const ortSenkrecht = (rng) => [X_NADEL, 0, Z_SPITZE + (rng[0] + rng[1]) / 2];
function schraube() {
  NT.einstellschraube(FS, SCHRAUBE, "drossel", "drossel", ortSenkrecht, { hub: "drossel" });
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

// --- Air: the ways the particles take, in the cut plane ----------------------------------------------------------------------------------
// Four routes, each carrying the flow of the model's own channel (figur/zeitverzoegerungsventil.mjs `zvDurchfluss`):
//   drossel  line 12 → up to the orifice, past the needle's tip (the gap is on its right in the cut), into the reservoir: THROTTLED, few particles, slow
//   frei     reservoir → down to the check valve → through the seat hole past the lifted ball → back to port 12: FREE, many particles, fast
//   zu       port 1 → chamber E → seat A → chamber M → port 2 (flows while the 1 → 2 path is open)
//   ab       port 2 → chamber M → seat B → chamber F → port 3 (flows while 2 vents)
// The routes run through free air only: below the rod (the rod would stand in the way in the cut), right of the needle, past the lifted ball.
const E_AUS = (nr) => punktAn(nr, ENDE_AUSSEN - 1);
const ZN = 3.8;                                    // above the plug-in nipples' stubs (they reach z 3,2): the air turns onto the port's axis there and runs down through the stub's bore
// Where the main streams run up and down: in every build, in every piston position in which the stream flows, the seat discs stand clear of these
// columns (the disc on the rod covers x0 + HUB·k … x0 + 2 + HUB·k above z 12,4): E's column right of the VZO disc, M's columns left of the VZ disc
// (zu) and right of it (ab), F's column left of the VZO disc; the way to port 3 runs under the discs.
const X_ZU_E = 49.2, X_ZU_M = 52.7, X_AB_M = 56.1, X_AB_F = 59.2, ZU_F = 11.7;
const ZR = 14.1;                                   // the height of the air's way through a seat hole: below the rod (z 14,8 … 17,2) in the hole (z 13,4 … 18,6)
const X_SPALT = X_NADEL + R_BLENDE - 0.2;          // the gap between the needle's tip and the orifice's right wall
const ROUTEN = {
  drossel: [E_AUS(12), [X_PORT[12], 0, 12], [X_SPALT, 0, 12], [X_SPALT, 0, 21], [17.95, 0, 21.8], [17.95, 0, 23.5], [19.25, 0, 23.5], [24, 0, 23.5]],
  frei: [[23.5, 0, 14], [23.5, 0, 7], [17, 0, 7], [16.5, 0, 8.2], [8, 0, 8.2], [X_PORT[12], 0, 7], E_AUS(12)],
  zu: [E_AUS(1), [X_PORT[1], 0, 11.4], [X_ZU_E, 0, 12], [X_ZU_E, 0, ZR], [X_ZU_M, 0, ZR], [X_ZU_M, 0, ZN], [X_PORT[2], 0, ZN], [X_PORT[2], 0, 0.5], E_AUS(2)],
  ab: [E_AUS(2), [X_PORT[2], 0, 0.5], [X_PORT[2], 0, ZN], [X_AB_M, 0, ZN], [X_AB_M, 0, ZR], [X_AB_F, 0, ZR], [X_AB_F, 0, ZU_F], [X_PORT[3], 0, ZU_F], [X_PORT[3], 0, ZN], [X_PORT[3], 0, 0.5], E_AUS(3)],
};
const BAHNEN = Object.fromEntries(Object.entries(ROUTEN).map(([name, punkte]) => [name, LU.bahn(punkte, P, k.iso)]));
// particles per screen unit of the route: the throttled air is sparse, the free and the main flows are dense
const DICHTE = { drossel: 1 / 70, frei: 1 / 22, zu: 1 / 22, ab: 1 / 22 };
const ANZAHL = Object.fromEntries(Object.entries(BAHNEN).map(([name, b]) => [name, Math.max(4, Math.round(b.gesamt * DICHTE[name]))]));
// Where there is air, in mm in the cut plane (x0, x1, z0, z1): what the particles may run through. The browser test reads it.
const LUFTWEGE = [...HOHL_LUFT.map(([r]) => r), ...Object.values(AUSSEN_HOHL).map(([r]) => r)];

// --- The page ------------------------------------------------------------------------------------------------------------
const UMDR = 3;                                    // turns of the needle screw the page starts with
const P_VERS = 6;                                  // bar gauge, the supply the page starts with
const P_MAX = 8;                                   // bar: the slider's top (catalogue: 2,5 … 8 bar; below 2,5 bar the valve does not switch, the page shows that)
const P_VOLL = 6;                                  // bar: from here on a room shows the full strong blue
const UMD_MIN = M.umdrehungenMin, UMD_MAX = M.strom.umdrehungen;
const ANZEIGE = zvAnzeigeZeilen(zvAnzeige(zvRuhe(BAUARTEN[0], P_VERS, UMDR), ZV[BAUARTEN[0]], UMDR)).join("\n");
// A drawing aid: how fast a stream's particles run (in l/min of the picture's own scale, the page's SKALA turns it into px/s) and the real flow
// at which they run at full speed. The throttled air is a few litres per minute: its particles creep.
const BILD_TEMPO = { drossel: 240, frei: 240, zu: 400, ab: 400 };
const Q_DROSSEL_VOLL = durchfluss(DROSSELRICHTUNG, UMD_MAX, 5, M.strom).gesamt;   // l/min through the open throttle at 5 bar drop: the full speed of the throttled stream
const MESSPUNKTE = { Z: [11, 12], S: [26, 18], V: [43.2, ZA + 3], A: [54.4, ZA + 3.5], T: [65.6, ZA + 3.5] };

const KONSTANTEN = `
const HUB = ${HUB};
const HUB_NADEL = ${HUB_NADEL};
const HUB_KUGEL = ${HUB_KUGEL};
const P_VERS = ${P_VERS};
const UMDR = ${UMDR};
const UMD_MIN = ${UMD_MIN};
const UMD_MAX = ${UMD_MAX};
const P_VOLL = ${P_VOLL};
const NACHLEUCHTEN = 0.5;   // s: a stream that has fallen silent fades out in this time, so that the short filling of the 50 cm³ and the 55 ms of the return can be seen
const BILD_TEMPO = ${JSON.stringify(BILD_TEMPO)};
const Q_DROSSEL_VOLL = ${Q_DROSSEL_VOLL};
const MESSPUNKTE = ${JSON.stringify(MESSPUNKTE)};
const LUFTWEGE = ${JSON.stringify(LUFTWEGE)};
const TELLER_MITTE = ${JSON.stringify(Object.fromEntries(Object.entries(TELLER_MITTE).map(([b, p]) => [b, p.map((v) => Math.round(v * 100) / 100)])))};
const GEO = ${JSON.stringify({ LAENGE, HOEHE, HUB, ZA, HUB_NADEL, HUB_KUGEL })};`;

const eigenes = `
${FEDER_LAUFZEIT}
// --- the model drives everything -------------------------------------------
let masse = ZV[BAUART_STANDARD];
const zustand = zvRuhe(BAUART_STANDARD, P_VERS, UMDR);
let signal = false;                    // line 12
let wunschP = P_VERS;                  // bar gauge, what the slider says
let wunschU = UMDR;                    // turns of the needle screw, what the slider says
const hubTeile = Array.from(svg.querySelectorAll("[data-hub]"));
const reglerU = document.getElementById("umdr");
const reglerP = document.getElementById("p-vers");
const wertU = document.getElementById("umdr-wert");
const wertP = document.getElementById("p-vers-wert");
const knopfSignal = document.getElementById("btn-signal");
const knopfImpuls = document.getElementById("btn-impuls");

// The delay of the setting that stands now, in model seconds (Infinity: the supply does not reach the switching pressure).
const verzSek = () => zvVerzoegerung(masse, wunschU, zvAbsolut(wunschP));
const impulsDauer = () => 0.5 * (Number.isFinite(verzSek()) ? verzSek() : 1);

// --- the signal button: held, or one short pulse (figur/bedienung.mjs); all on model time ---
const sig = bedienungSignale({
  namen: ["12"],
  get impuls() { return impulsDauer(); },
  autoTakt: 1e9,
  autoAn: false,
  erster: "12",
  haltenModus: () => true,
  setzeSignal: (n, an) => { if (an) stoppeAuto(); signal = an; },
  autoSchritt: () => {},
  autoEnde: () => {},
  autoAnzeige: () => {},
  geaendert: () => { angehalten = false; zeichneBedienung(); run(); },
});
sig.knopf(knopfSignal, "12");
knopfImpuls.addEventListener("click", () => { stoppeAuto(); sig.impuls("12"); bedient(false); });
// Switching the automatic cycle off leaves the signal as the hand has it.
knopfAuto.addEventListener("click", () => { if (!bed.auto) signal = sig.gehalten["12"] || sig.impulse["12"] > 0; });

// --- the automatic cycle: four steps, each as long as the model needs (never a fixed time) ---
// 0: signal on, the valve switches after the delay, then it holds; 1: signal off, the return; 2: a pulse of half the delay: nothing switches; 3: a pause.
const AUTO_MIN = 3, AUTO_HALTEN = 1.5, AUTO_RESERVE = 0.5;     // model seconds
let autoNr = 0;
let autoRest = 0;
let autoImpuls = 0;
function autoBeginn(nr) {
  autoNr = nr;
  const v = verzSek();
  const verz = Number.isFinite(v) ? v : 0;
  if (nr === 0) { signal = true; autoRest = Math.max(AUTO_MIN, verz + AUTO_HALTEN + AUTO_RESERVE); }
  else if (nr === 1) { signal = false; autoRest = Math.max(AUTO_MIN, zvRueckstellzeit(masse, wunschU, zustand.pVers) + AUTO_HALTEN + AUTO_RESERVE); }
  else if (nr === 2) { signal = true; autoImpuls = 0.5 * (verz || 1); autoRest = Math.max(AUTO_MIN, autoImpuls + AUTO_HALTEN + AUTO_RESERVE); }
  else { signal = false; autoRest = AUTO_HALTEN; }
}
function autoTakt(dm) {
  if (!bed.auto) return;
  if (autoNr === 2 && autoImpuls > 0) { autoImpuls -= dm; if (autoImpuls <= 0) signal = false; }
  autoRest -= dm;
  if (autoRest <= 0) autoBeginn((autoNr + 1) % 4);
}
function seiteAutoStart() { autoBeginn(0); }
function seiteAutoSchritt() {}

// A variant is a different build: the model stands at rest in it, and the seat disc's number points at the disc this build has.
function seiteBauart(name) {
  masse = ZV[name];
  Object.assign(zustand, zvRuhe(name, wunschP, wunschU));
  signal = false;
  sig.zuruecksetzen();
  nullGlanz();
  MITTE.teller = TELLER_MITTE[name];
}

function seiteBedienung() {
  if (reglerU.value !== String(wunschU)) reglerU.value = String(wunschU);
  if (reglerP.value !== String(wunschP)) reglerP.value = String(wunschP);
  const v = verzSek();
  wertU.textContent = komma(wunschU.toFixed(1)) + " Umdr. · " + (Number.isFinite(v) ? "≈ " + komma(zvSek(v)) + " s" : "nie");
  wertP.textContent = komma(wunschP.toFixed(1)) + " bar";
  knopfSignal.setAttribute("aria-pressed", String(signal));
}
reglerU.addEventListener("input", () => { wunschU = reglerU.valueAsNumber; bedient(false); });
reglerP.addEventListener("input", () => { wunschP = reglerP.valueAsNumber; bedient(false); });

// The piston with its discs, the screw and the ball follow the model; they stand home while the module is taken apart.
// The screw rises with the turns (more open), the ball lifts to the left with the lip's opening, the piston goes right with k.
const nadelAnteil = () => (Math.min(UMD_MAX, Math.max(UMD_MIN, zustand.zapfen)) - UMD_MIN) / (UMD_MAX - UMD_MIN);
const hubMarke = (anteil) => [zustand.k * HUB, nadelAnteil() * HUB_NADEL, zustand.lippe * HUB_KUGEL].map((v) => (v * anteil).toFixed(3)).join("/");
function hubStellen(anteil) {
  const dx = zustand.k * HUB * anteil;
  for (const el of hubTeile) {
    const d = el.dataset.hub === "drossel" ? [0, 0, nadelAnteil() * HUB_NADEL * anteil]
      : el.dataset.hub === "kugel" ? [-zustand.lippe * HUB_KUGEL * anteil, 0, 0] : [dx, 0, 0];
    const t = Math.hypot(d[0], d[2]) > 1e-4 ? translateAlong(P, d) : null;
    if (t) el.setAttribute("transform", t); else el.removeAttribute("transform");
  }
  federnVerschieben(dx, "b");
}

// A room's tone follows its pressure: pale blue when it is vented, the strong blue from P_VOLL on, a mixture between.
const rauTon = (F, p) => mische(F.abluft, F.druck, Math.min(1, Math.max(0, (p - AUSSEN) / P_VOLL)));
// A stream is shown by the model's flow in its channel; when the flow has died away the picture lets it fade out in NACHLEUCHTEN.
const KANAL = ["drossel", "frei", "zu", "ab"];
const glanz = { drossel: 0, frei: 0, zu: 0, ab: 0 };       // 0…1, the share of the full speed
const spitze = { drossel: 0, frei: 0, zu: 0, ab: 0 };      // l/min, the largest flow of the frame's slices
const nullGlanz = () => { for (const c of KANAL) { glanz[c] = 0; spitze[c] = 0; } };
const kanalFluss = (q) => ({ drossel: Math.max(0, q.qS), frei: Math.max(0, -q.qS), zu: Math.max(0, q.q12), ab: Math.max(0, q.q23) });
const kanalVoll = () => ({ drossel: Q_DROSSEL_VOLL, frei: masse.strom.qnFrei, zu: 2 * masse.qn, ab: 2 * masse.qn });
function merkeSpitze(q) {
  const f = kanalFluss(q);
  for (const c of KANAL) if (f[c] > spitze[c]) spitze[c] = f[c];
}
function zeichneLuft(dm, dt) {
  const F = luftFarben();
  const o = zvOeffnung(zustand, masse);
  const voll = kanalVoll();
  merkeSpitze(zvDurchfluss(zustand, masse));
  const strecke = {};
  for (const c of KANAL) {
    const abgeklungen = Math.max(0, glanz[c] - dt / NACHLEUCHTEN);
    const u = Math.min(1, spitze[c] / voll[c]);
    glanz[c] = u > 0 && u >= abgeklungen ? u : abgeklungen;
    spitze[c] = 0;
    // a stream through a seat the disc has shut stops at once: the air cannot be in the rubber's place
    if ((c === "zu" && o.zu < 0.02) || (c === "ab" && o.ab < 0.02)) glanz[c] = 0;
    strecke[c] = BILD_TEMPO[c] * glanz[c];
  }
  const ton = { Z: rauTon(F, signal ? zustand.pVers : AUSSEN), S: rauTon(F, zustand.pS), V: rauTon(F, zustand.pVers), A: rauTon(F, zustand.p2), T: rauTon(F, AUSSEN) };
  // a seat hole carries the tone of the room its air comes from: open, the supply (A) or the outlet (B); shut, the side the disc does not cover
  ton.HA = o.zu > 0.5 || masse.bauart === "vz" ? ton.V : ton.A;
  ton.HB = o.ab > 0.5 || masse.bauart === "vzo" ? ton.A : ton.T;
  setzeRaumFarben(ton);
  luftStroeme(dt, ton, strecke);
}

const anzeigeText = () => zvAnzeigeZeilen(zvAnzeige(zustand, masse, wunschU)).join("\\n");
function modellSchritt(dm) {
  sig.takt(dm);
  autoTakt(dm);
  const teile = 8;
  for (let i = 0; i < teile; i += 1) {
    zvSchritt(zustand, masse, dm / teile, { pVers: zvAbsolut(wunschP), signal, umdrehungen: wunschU });
    merkeSpitze(zvDurchfluss(zustand, masse));
  }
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
  luftwege: LUFTWEGE,
  messpunkte: MESSPUNKTE,
  bahn: (name) => stroeme[name].bahn,${SS.BILD_HILFEN}
  ${BA.BAUART_HILFEN}
  modell: () => zustand,
  signal: () => signal,
  wunsch: () => ({ pVers: wunschP, umdr: wunschU }),
  zeitlupe: () => zeitlupe,
  halt: () => { angehalten = true; },
  // a state at once, the drawing settled (no particles): supply and throttle as given, no signal ("ruhe"), the signal on with the reservoir full and
  // the piston across ("betaetigt"), or the signal as given and the reservoir at 'pS' bar (gauge)
  stelle(o = {}) {
    stelleFest();
    wunschP = o.pVers ?? P_VERS;
    wunschU = o.umdr ?? UMDR;
    Object.assign(zustand, zvRuhe(bauart, wunschP, wunschU));
    sig.zuruecksetzen();
    signal = Boolean(o.signal || o.betaetigt);
    zustand.signal = signal;
    if (o.betaetigt) { zustand.pS = zustand.pVers; zustand.k = 1; zustand.ziel = 1; zustand.p2 = bauart === "vz" ? zustand.pVers : AUSSEN; }
    else if (o.pS !== undefined) zustand.pS = zvAbsolut(o.pS);
    nullGlanz();
    zeichneBedienung();
    zeichneModell(0, 0);
    zeichneStets();
    run();
  },
  // the same as the controls do: the cycle stops, the values change and the model runs on
  schalte(o = {}) {
    stoppeAuto();
    sig.zuruecksetzen();
    if (o.pVers !== undefined) wunschP = o.pVers;
    if (o.umdr !== undefined) wunschU = o.umdr;
    if (o.signal !== undefined) signal = o.signal;
    bedient(false);
  },
});
`;

const live = SS.lebendSkript({
  wurzel: WURZEL, P, MOVE, STAGGER, ansicht: ANSICHT, LEGENDE, BAHNEN,
  SEITE_VON: { drossel: "Z", frei: "S", zu: "V", ab: "A" },
  ANZAHL,
  VORNE: Object.keys(BAHNEN),                        // the streams run in front of everything: the fittings' bores are painted over the housing
  SKALA: { tempo: 0.25, tempoMax: 160, bezug: M.qn },
  AUTO_TAKT: 1e9,                                    // the page's own cycle (`autoTakt`) counts model seconds per step; the shared clock never fires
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
const reglerEin = (id, text, o) => SS.regler(schieber(id, text, { stellen: 1, ...o }));
const LEISTE = SS.leiste(
  BA.bauartSchalter({ arten: ARTEN, standard: BAUARTEN[0], beschriftung: "Bauart" })
  + reglerEin("umdr", "Drossel", { min: UMD_MIN, max: UMD_MAX, step: 0.1, wert: UMDR, einheit: " Umdr.", beschreibung: "Einstellschraube der Drossel in Umdrehungen: mehr Umdrehungen, schnellere Füllung, kürzere Verzögerung" })
  + reglerEin("p-vers", "Versorgung", { min: 0, max: P_MAX, step: 0.5, wert: P_VERS, einheit: " bar", beschreibung: "Versorgungsdruck an Anschluss 1 und 12 in bar" })
  + knopf("btn-signal", "Signal 12 halten", { titel: "Gedrückt halten: Druckluft liegt an Anschluss 12" })
  + knopf("btn-impuls", "Kurzer Impuls", { titel: "Ein Signal von halber Verzögerungszeit: der Speicher füllt sich, aber nichts schaltet" }),
  { zeitlupe: 1 });

// --- The numbers of the prose: all from the model ----------------------------------------------------------------------
const rund = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const VERZ_AB = rund(zvVerzoegerung(M, UMDR, zvAbsolut(P_VERS)));          // the page's start setting, 6 bar
const VERZ_3BAR = rund(zvVerzoegerung(M, UMDR, zvAbsolut(3)), 1);          // the same throttle at 3 bar
const VERZ_VOLL = rund(zvVerzoegerung(M, UMD_MAX, zvAbsolut(6)));          // throttle fully open, 6 bar: the catalogue's 0,25 s
const VERZ_ZU = rund(zvVerzoegerung(M, UMD_MIN, zvAbsolut(6)), 1);         // throttle at its stop, 6 bar: the catalogue's 5 s
const RUECK_MS = Math.round(zvRueckstellzeit(M, UMD_MIN, zvAbsolut(6)) * 1000);
const MS_SCHALT = Math.round(M.schaltzeit * 1000);
const k1 = (x) => komma(x, 1), k2 = (x) => komma(x, 2);

const INFO = "Drücke „Signal 12 halten“ und sieh zu, wie sich der Speicher langsam füllt: Erst über der Schaltschwelle schaltet der Kolben. Mit der Drossel und dem Versorgungsdruck änderst du die Zeit, "
  + "mit dem Schalter die Bauart. Das kräftige Blau steht unter Druck, das blasse ist drucklos. Ein Klick auf einen Legendeneintrag hebt die Baugruppe hervor.";
const BEIFIGUR = BA.schaltzeichenBauarten({
  svgs: Object.fromEntries(ZV_BAUARTEN.map((b) => [b, zeitverzoegerungsSymbol({ feld: 60, bauart: b }).svg])),
  text: "Von links nach rechts: Anschluss 12 führt über eine einstellbare Drossel mit einem Rückschlagventil daneben in den Speicher (Anschluss 6); der Speicher steuert über das Dreieck das 3/2-Ventil an. "
    + "Das Rückschlagventil lässt Luft nur aus dem Speicher zurück nach 12 und sperrt in der Gegenrichtung. Ganz rechts liegt die Feder; Anschluss 1 ist unten links, 3 unten rechts, 2 oben. "
    + "Beim VZ ist in Ruhe 2 mit 3 verbunden, beim VZO 1 mit 2. Das Symbol folgt dem Zustand der Zeichnung: der Speicher füllt sich, das Schieberfeld rutscht.",
  standard: BAUARTEN[0],
});

const LESETEXT = `<div class="lesetext">
<h2>Was man sieht</h2>
<p>Das Zeitverzögerungsventil ist als Plattenmodul durch seine Mitte aufgeschnitten, <strong>nachgezeichnet nach dem Funktionsschaltbild, nicht nach dem Innenaufbau des Festo-Ventils</strong>: Einen Schnitt des echten Ventils gibt es nicht, der Katalog zeigt das Modul von außen (Vorbild: Festo VZ-3-PK-3 und VZO-3-PK-3).
Unten sitzen vier <strong>Stecknippel</strong> für Schlauch mit 3 mm Innendurchmesser: <strong>12</strong> für das Signal, <strong>1</strong> für die Versorgung, <strong>2</strong> für den Ausgang und <strong>3</strong> für die Abluft.
Links sitzt die <strong>Drossel</strong>: Die Nadelspitze der Einstellschraube steckt in einer kleinen Öffnung. Daneben liegt ein <strong>Rückschlagventil</strong> (hier eine Kugel), das den Weg zurück aus dem Speicher frei macht.
In der Mitte liegt der <strong>Speicher</strong> mit dem Anschluss <strong>6</strong> (ab Werk verschlossen); rechts davon sitzt der <strong>Steuerkolben</strong> mit seiner Stange, den <strong>Sitztellern</strong> aus Gummi und der <strong>Rückstellfeder</strong>.
Block und Anschlüsse haben die Maße des Katalogs, alles im Inneren ist geschätzt; die Wege des Kolbens, der Nadel und der Kugel sind größer gezeichnet, als sie sind.</p>

<h2>Wie das Ventil Zeit macht</h2>
<p>Das Signal an <strong>12</strong> schaltet das Ventil nicht gleich, sondern füllt erst den kleinen <strong>Speicher</strong> (im Modell ${k1(M.volumenS / 1000)} Kubikzentimeter) durch die enge <strong>Drossel</strong>. Je weiter die Schraube herausgedreht ist, desto schneller steigt der Druck im Speicher.
Der Kolben schaltet erst, wenn der Druck dort die <strong>Schaltschwelle</strong> erreicht (im Modell ${k1(M.schaltdruck)} bar Überdruck, angenommen): Die <strong>Verzögerungszeit</strong> ist die Zeit, die der Speicher dafür braucht. Mit dem Regler stellst du sie zwischen ${k2(M.verzMin)} und ${komma(M.verzMax, 0)} Sekunden ein (Katalog, bei 6 bar); die Anzeige nennt sie für deine Einstellung.
Fällt das Signal weg, hebt der Druck im Speicher die Kugel des <strong>Rückschlagventils</strong> ab und die Luft entweicht frei nach 12: Die Rückstellung dauert nur etwa ${RUECK_MS} Millisekunden (Katalog: mindestens 55 Millisekunden Pause beim VZ, 50 beim VZO). Danach drückt die Feder den Kolben zurück.
Ein <strong>zu kurzes Signal</strong> schaltet nichts: Läuft der Speicher leer, bevor er die Schwelle erreicht hat, ist alles wie vorher. Mit „Kurzer Impuls“ probierst du das aus: Der Impuls dauert halb so lange wie die Verzögerung.
Mit einem <strong>höheren Versorgungsdruck</strong> erreicht der Speicher die Schwelle früher: Dieselbe Drossel braucht bei 6 bar ${k2(VERZ_AB)} Sekunden, bei 3 bar ${k2(VERZ_3BAR)} Sekunden (im Modell). Unter etwa ${k1(M.schaltdruck)} bar schaltet das Ventil nie; der Katalog verlangt mindestens ${k1(M.betriebsdruckMin)} bar.</p>

<h2>Zwei Bauarten: Sperr- und Durchfluss-Ruhestellung</h2>
<p>Das Zeitglied ist bei beiden gleich, nur das 3/2-Ventil dahinter ist anders (Schalter „Bauart“ oben). Beim <strong>VZ</strong> ist das Ventil in Ruhe <strong>gesperrt</strong>: 1 ist zu, 2 ist über 3 entlüftet. Nach der Verzögerung schaltet es durch, 1 gibt 2 frei. Festo nennt das „einschaltverzögert“.
Beim <strong>VZO</strong> ist es in Ruhe <strong>durchgeschaltet</strong>: 1 gibt 2 frei. Nach der Verzögerung sperrt es 1 und entlüftet 2 über 3. Festo nennt das „ausschaltverzögert“. Aufgepasst: Gemeint ist, dass der Ausgang <em>nach der Zeit</em> abschaltet, <em>nachdem Signal 12 anliegt</em>. Es ist <strong>nicht</strong> die Ausschaltverzögerung aus dem Lehrbuch, bei der der Ausgang erst eine Zeit <em>nach dem Wegnehmen</em> des Signals ausgeht.</p>
<table class="wahrheit">
<caption>Zustand des Ausgangs 2 (t ist die Verzögerungszeit der Einstellung; im Modell)</caption>
<thead><tr><th scope="col">Signal an 12</th><th scope="col">VZ (Sperr-Ruhestellung)</th><th scope="col">VZO (Durchfluss-Ruhestellung)</th></tr></thead>
<tbody>
<tr><td>kein Signal, in Ruhe</td><td>drucklos</td><td>unter Druck</td></tr>
<tr><td>liegt an, die Zeit t ist noch nicht um</td><td>drucklos</td><td>unter Druck</td></tr>
<tr><td>liegt an, länger als t</td><td>unter Druck</td><td>drucklos</td></tr>
<tr><td>fällt weg: Rückstellung in etwa ${RUECK_MS} ms</td><td>drucklos</td><td>unter Druck</td></tr>
<tr><td>liegt kürzer als t an</td><td>drucklos (nichts schaltet)</td><td>unter Druck (nichts schaltet)</td></tr>
</tbody>
</table>
<p>Die Automatik spielt vier Schritte durch: Signal an, bis das Ventil geschaltet hat; Signal aus, Rückstellung; ein kurzer Impuls, bei dem nichts schaltet; eine Pause. Jeder Schritt dauert so lange, wie das Modell ihn braucht, mindestens ${komma(3, 0)} Sekunden Modellzeit.
Die Zeitlupe (bis 1/50) macht die Rückstellung sichtbar: Beim Wegfall des Signals hebt die Kugel kurz ab und der Speicher entleert sich frei, während er sich über die Drossel nur langsam gefüllt hat.</p>

<h2>Wozu das gut ist</h2>
<p>Zeitglieder verzögern ein Signal, ohne Elektrik: eine Spannvorrichtung, die erst nach einer Wartezeit lösen soll, ein Zylinder, der am Ende kurz stehen bleibt, ein Signal, das erst nach einer gesicherten Zeit weitergeht. Das Ventil bündelt dafür drei Bauteile, die du einzeln kennst: ein <a href="../Drosselrueckschlagventil/">Drosselrückschlagventil</a> (die Drossel mit dem Rückschlagventil daneben), einen Speicher und ein pneumatisch angesteuertes <a href="../Wegeventil-3-2/">3/2-Wegeventil</a> mit Feder. Wie das einzelne <a href="../Rueckschlagventil/">Rückschlagventil</a> sperrt, zeigt seine eigene Seite.</p>
<p class="formel">
Zeit bis zum Schalten: Verzögerung <strong>t = −τ · ln(1 − (p<sub>Schalt</sub> − 1) / (p<sub>Vers</sub> − 1))</strong> mit τ = Speichervolumen / Leitwert der Drossel (Drücke absolut in bar), im Modell<br>
mit den Reglern der Startstellung (${k1(UMDR)} Umdrehungen, ${komma(P_VERS, 0)} bar): <strong>t = ${k2(VERZ_AB)} s</strong>
</p>
<p class="hinweis">Aus dem Katalog (Festo 2025/01, Datenblätter 5755 und 5754) stammen: die einstellbare Verzögerung von ${k2(M.verzMin)} bis ${komma(M.verzMax, 0)} Sekunden, die Pausen von 55 Millisekunden (VZ) und 50 Millisekunden (VZO) für die Rückstellung, der Normalnenndurchfluss von ${M.qn} (VZ) und ${ZV.vzo.qn} Litern pro Minute (VZO), der Betriebsdruck von ${k1(M.betriebsdruckMin)} bis ${komma(M.betriebsdruckMax, 0)} bar, der Anschluss für Schlauch PK-3, die Maße des Moduls, das Zink-Druckguss-Gehäuse, die Rückstellfeder und „zehn Kubikzentimeter mehr Volumen an Anschluss 6 verlängern die Zeit um etwa fünf Sekunden“.
Alles andere ist angenommen: die Schaltschwelle (${k1(M.schaltdruck)} bar), der Rückstelldruck (${k1(M.rueckdruck)} bar), das Speichervolumen von ${k1(M.volumenS / 1000)} Kubikzentimetern (daraus abgeleitet), die ${komma(M.volumen2 / 1000, 0)} Kubikzentimeter hinter dem Ausgang, die Schaltzeit des Kolbens von ${MS_SCHALT} Millisekunden, die lineare Wirkung der Umdrehungen auf den Öffnungsquerschnitt und der Durchfluss des Hauptwegs, der im Modell linear mit dem Druckabfall wächst.
Nicht gezeigt wird die Wiederholgenauigkeit von ±0,5 Sekunden. Der Katalogwert für die Verzögerung gilt bei 6 bar; bei anderen Drücken und Stellungen rechnet das Modell. Die Dichtungen an der Kolbenstange sind in der Zeichnung weggelassen. Die Teilchen zeigen den Weg der Luft: wenige, langsame in der Drossel, viele, schnelle im Rückschlagventil und im Hauptweg; die kurzen Strömungen leuchten ${komma(0.5, 1)} Sekunden nach.</p>
<a class="zurueck" href="../">← Zurück zur Übersicht</a>
</div>`;

SS.seiteSchreiben({
  ziel: ZIEL,
  css: `${VS.CSS}\n.kammer { opacity: .97 }\n${ZEIT_SYMBOL_CSS}\n${SS.CSS}\n${SS.GUMMI_CSS}\n${SS.TABELLE_CSS}\n${BA.BAUART_CSS}`,
  titel: "Zeitverzögerungsventil – Pneumatik",
  kartenTitel: "Zeitverzögerungsventil",
  hinweis: "Signal halten, zerlegen",
  anzeige: ANZEIGE,
  schluessel: [
    { mark: "blue", label: "Kräftiges Blau: Druckluft unter Druck" },
    { mark: "dotted", label: "Blasses Blau: drucklos; dazwischen Mischtöne nach dem Druck" },
    { mark: "lit", label: "Sitzteller und Kugel – schwarz bzw. hell; der Speicher füllt sich nach Druck" },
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
// the page moves the piston and its discs (k), the screw (turns) and the ball (the lip): each as far as it can go
const HUB_BEWEGUNG = { kolben: [HUB, 0, 0], teller: [HUB, 0, 0], kugel: [-HUB_KUGEL, 0, 0], drossel: [0, 0, HUB_NADEL] };
if (process.argv.includes("--apart") || process.argv.includes("--hub")) {
  for (const it of R.items) if (it.variante) for (const sh of it.shapes) sh.variante = it.variante;
  let summe = 0;
  for (const b of BAUARTEN) {
    const koerper = R.solids.filter((sh) => (!sh.variante || sh.variante === b) && sh.piece !== "feder")
      .map((sh) => ({ ...sh, move: HUB_BEWEGUNG[sh.piece] ?? [0, 0, 0] }));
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
