// A quick exhaust valve with a silencer (Schnellentlüftungsventil) after the Festo SEU-1/4: a turned housing on a vertical axis
// (Ø 29 below, Ø 33 above; the stub of input 1 below with the internal thread G1/4, the threaded spigot of output 2 at the side with a
// hexagon, drawn here as a cylinder, the exhaust 3 open at the top). The catalogue's picture (SE/SEU, "Funktionsschnitt") gives the
// build and the outside measures (B1 42,5, B3 27, B4 9,5, D3 33, D5 29, L1 28, L2 10, width across flats 19); the inside is REDRAWN
// after that picture and its measures are assumed (the figure's README says so): the seat ring in the housing, a cuff of rubber that
// lies loose in the chamber, the exhaust nozzle (a funnel insert with its neck pointing down and an O-ring at its rim), above it the
// silencer (porous, cross-hatched) under a retaining ring. Dimensions in mm, 1 world unit = 1 mm. The axis stands at x = XA so that
// the spigot's end lies at x = 0, z runs up from the stub's end; the spigot's axis lies at z = ZP. The cuff's travel is drawn larger
// than it is.
//
// This script holds geometry and the four data tables; everything a section page shares (the cut face, the hatching, the two
// layers of a turned part, the fittings in section, the order, the live script, the page) comes from ../../../figur/.
//
// The kit's camera looks from +x, +y, +z, so the half of the valve that is kept is the one at y <= 0 and its cut face at y = 0
// looks at the viewer.
import * as k from "../../../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../../.claude/skills/anatomy/kit/lathe.mjs";
import * as A from "../../../.claude/skills/anatomy/kit/audit.mjs";
import { tubePieces, tubeSvg } from "../../../.claude/skills/anatomy/kit/tube.mjs";
import * as LU from "../../../figur/luft.mjs";
import * as VS from "../../../figur/ventilseite.mjs";
import * as SS from "../../../figur/schnittseite.mjs";
import * as SCH from "../../../figur/schnitt.mjs";
import { schnittTeile, anschlussPunkt, hatchSegmente, LEINWAND, LUFTLAGE_HINTEN } from "../../../figur/schnittteile.mjs";
import { SEU_1_4 as M, neuerZustand, anzeige, anzeigeZeilen, absolut } from "../../../figur/schnellentlueftungsventil.mjs";
import { schnellentlueftungsSymbol, SCHNELL_SYMBOL_CSS, SCHNELL_SYMBOL_LAUFZEIT } from "../../../figur/schaltzeichen.mjs";
import { TAU } from "../../../figur/schnitt.mjs";
import { schieber, komma } from "../../../figur/seite.mjs";
import { zeichner, ort, MOVE_BASIS } from "../../../figur/zylinderteile.mjs";
import { normteile, stummel, STECKVERSCHRAUBUNG_G14_KURZ as G14 } from "../../../figur/normteile.mjs";
import { LEGENDE } from "./legende-schnellentlueftungsventil.mjs";

const { ZIEL, WURZEL } = ort(import.meta.url);
const { W, H } = LEINWAND;

// --- Dimensions ----------------------------------------------------------
const XA = 38, ZP = 27, HOEHE = 42.5;            // the axis, the spigot's axis (B3), the height (B1)
const R_STUMPF = 9.5, Z_STUMPF = 9.5;            // the stub of input 1: Ø 19 (the hexagon's width across flats), B4 = 9,5
const R_U = 14.5, R_O = 16.5, Z_O = 30;          // the housing: Ø 29 (D5) up to B2 = 30, then Ø 33 (D3)
const R_GEW = G14.rPort;                         // G1/4: thread bore and spigot, outside Ø 13
const Z_GEW1 = 8.5;                              // the stub's thread bore is 8,5 deep
const R_SITZ = 5.5, Z_SITZ = 12;                 // the seat bore Ø 11 and the chamber's floor (the seat ring's top)
const R_KAM = 12.5, Z_KAM = 32;                  // the chamber Ø 25, up to the shoulder at 32
const R_NEBEN = 3.2;                             // the side bore Ø 6,4 through the spigot and the hexagon
const X_HEX = 10, X_ZAPFEN = 10;                 // the hexagon starts 10 behind the spigot's end (L2); L1 = 28 gives XA = 38
const R_HEX = 9.5;
// the inserts (assumed after the catalogue's picture)
const DUESE = [[5, 22.5], [7, 22.5], [7, 27], [12, 32], [12.9, 32], [12.9, 33.6], [14.5, 33.6], [14.5, 36], [14, 36], [5, 27]];   // (r, z) of the nozzle's wall
const DAEMPFER = [[0, 29], [5, 29], [14.5, 38.5], [14.5, 40.5], [12.5, 40.5], [0, 32]];                                          // (r, z) of the silencer's half
const RING = { z: [40.5, 42], r: [12.5, 14.5] };                                                                                  // the retaining ring
const ORING = { z: 32.8, r: 13.7, rSchnur: 0.8 };                                                                                 // in the corner of shoulder, nozzle's foot and rim
const MANSCHETTE = { z: [13.5, 21], r: [8, 10.8] };                                                                               // at rest in the middle: 1,5 above the seat
const LIPPE = { hoch: 2.4, innen: 9.6, spitze: 11.5, spitzeInnen: 10.7 };                                                         // the flared lip at the rim (drawn larger than it is)
const { rSchlauch: R_SCHLAUCH, rSchlauchInnen: R_SCHLAUCH_INNEN, schlauchLaenge: SCHLAUCH_LAENGE } = G14;
const VERSCHRAUBUNG = G14.masse;

// Fittings: input 1 is the compact one in the stub's thread, output 2 a sleeve that is screwed onto the spigot (Annahme: the
// catalogue does not say what the counterpart is; in reality the spigot is screwed into the cylinder or a port).
const G14_STUTZEN = { ...G14, masse: { ...VERSCHRAUBUNG, gewinde: [-Z_GEW1, 0] }, schnitt: [[[-Z_GEW1, 0], 4, G14.rStummel, 1], ...G14.schnitt.slice(1)] };
const X_MUFFE = 6.5;
const G14_MUFFE = { ...G14, rStummel: VERSCHRAUBUNG.rS, masse: { ...VERSCHRAUBUNG, gewinde: [-X_MUFFE, 0], muffe: { rIn: R_GEW } }, schnitt: [[[-X_MUFFE, 0], R_GEW, VERSCHRAUBUNG.rS, 1], ...G14.schnitt.slice(1)] };
const ANSCHLUESSE = {
  "1": { piece: "anschluss1", raum: "E", flaeche: [XA, 0, 0], aus: [0, 0, -1] },
  "2": { piece: "anschluss2", raum: "A", flaeche: [0, 0, ZP], aus: [-1, 0, 0] },
};
const punktAn = (nr, s, q = 0) => anschlussPunkt(ANSCHLUESSE[nr], s, q);
const WEGE = Object.fromEntries(Object.keys(ANSCHLUESSE).map((nr) => {
  const p0 = punktAn(nr, VERSCHRAUBUNG.ring[1]);
  // seen whole (while the valve is taken apart) each hose bends towards the viewer, so that its cut end faces us
  if (nr === "1") return [nr, stummel(p0, [0, 0, -1], [p0[0] - 2, 15, p0[2] - 12], [-0.1, 0.92, -0.35], 6)];
  return [nr, stummel(p0, [-1, 0, 0], [p0[0] - 12, 15, p0[2] - 2], [-0.35, 0.92, -0.1], 6)];
}));
const ENDE_SCHLAUCH = Object.keys(ANSCHLUESSE).map((nr) => punktAn(nr, VERSCHRAUBUNG.ring[1] + SCHLAUCH_LAENGE));
const P = k.fitProjection(
  [[0, -R_O, 0], [XA + R_O, -R_O, 0], [0, 0, 0], [XA + R_O, 0, 0], [0, -R_O, HOEHE], [XA + R_O, -R_O, HOEHE], [0, 0, HOEHE], [XA + R_O, 0, HOEHE],
    ...ENDE_SCHLAUCH.flatMap((q) => [[q[0] - R_SCHLAUCH, q[1], q[2]], [q[0] + R_SCHLAUCH, q[1], q[2]], [q[0], q[1], q[2] + R_SCHLAUCH], [q[0], q[1], q[2] - R_SCHLAUCH]])],
  W, H, { pad: 24, azimuth: 38, elevation: 34 },
);

// --- Assemblies ----------------------------------------------------------
// Outside first: the two fittings, then the stack above the housing from the top down (ring, silencer, nozzle with its O-ring just behind
// it: the O-ring sits under the nozzle's rim and must stay below it), the cuff leaves towards the viewer through the cut; the housing
// stays. Put together again from the inside out.
const STAGGER = ["anschluss2", "anschluss1", "haltering", "schalldaempfer", "duese", "oring", "manschette", "gehaeuse"];
// Escape paths in mm along the machine's axes (x along the spigot, y towards the viewer, z up).
const MOVE = {
  ...MOVE_BASIS,
  anschluss2: [-34, 14, 0],
  anschluss1: [0, 16, -24],
  haltering: [0, 0, 50],
  schalldaempfer: [0, 0, 36],
  duese: [0, 0, 22],
  oring: [0, 0, 4],
  manschette: [0, 34, 12],
  gehaeuse: [0, 0, 0],
};

const { R, rec, put, gruppe } = zeichner({ P, MOVE });
const NT = normteile({ P, rec, put, gruppe });
const ST = schnittTeile({ P, MOVE, R, rec, put, gruppe, NT });
const { at, L, SV, ring3, umriss, schnittFlaeche, zweiLagen } = ST;
const { beideSeiten } = ST.drehachse({ richtung: "z", mitte: XA });    // (radius, z) profiles, once on each side of the axis
const FZ = G.frameOf([XA, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);    // the vertical axis: the kept half is the angles π … 2π
const FX = (x0) => G.frameOf([x0, 0, ZP], [1, 0, 0], [0, 1, 0], [0, 0, 1]);   // the spigot's axis
const meridian = (profil) => profil.map(([r, z]) => [z, r]);           // (r, z) → (s, r) for the kit's lathe

// --- The hollows of the housing: rectangles (x0, x1, z0, z1) in the cut plane ----------------------
const HOHLRAUM = [
  [[XA - R_GEW, XA + R_GEW, 0, Z_GEW1], "v"],                  // the stub's internal thread (the fitting fills it)
  [[XA - R_SITZ, XA + R_SITZ, Z_GEW1, Z_SITZ], "v"],           // the seat bore of input 1
  [[XA - R_KAM, XA + R_KAM, Z_SITZ, Z_KAM], "v"],              // the chamber
  [[XA - R_U, XA + R_U, Z_KAM, HOEHE], "v"],                   // the bore of the housing's top: nozzle, silencer and ring stand in it
  [[0, XA - R_KAM, ZP - R_NEBEN, ZP + R_NEBEN], "h"],          // the side bore through the spigot and the hexagon
];
/** The bores of the cut fittings and hoses outside the housing (the air inside them is part of the figure). */
const AUSSEN_HOHL = {
  "1": [[XA - 4, XA + 4, punktAn("1", VERSCHRAUBUNG.ring[1] + SCHLAUCH_LAENGE)[2], 0], "v"],
  "2": [[punktAn("2", VERSCHRAUBUNG.ring[1] + SCHLAUCH_LAENGE)[0], 0, ZP - 4, ZP + 4], "h"],
};

// --- Rooms of air: rectangles and wedges painted over the hollows, by what is connected ------------------------------
// E is the input's air (bore, seat, under the cuff), A the output's (the chamber round the cuff, the side bore), D the exhaust's
// (the nozzle's neck and the gap under the silencer). The page paints them by their pressure.
const RAUM_RECHTECKE = [
  ["E", [XA - R_GEW, XA + R_GEW, 0, Z_GEW1]], ["E", [XA - R_SITZ, XA + R_SITZ, Z_GEW1, Z_SITZ]], ["E", [XA - MANSCHETTE.r[0], XA + MANSCHETTE.r[0], Z_SITZ, 15]],
  ["A", [XA - R_KAM, XA - MANSCHETTE.r[0], Z_SITZ, 15]], ["A", [XA + MANSCHETTE.r[0], XA + R_KAM, Z_SITZ, 15]], ["A", [XA - R_KAM, XA + R_KAM, 15, Z_KAM]],
  ["A", [0, XA - R_KAM, ZP - R_NEBEN, ZP + R_NEBEN]],
  ["D", [XA - 5, XA + 5, 22.5, 27]],
];
const RAUM_KEILE = [["D", [[0, 27], [5, 27], [14, 36], [14.5, 36], [14.5, 38.5], [5, 29], [0, 29]]]];

/** The thread of the stub's bore as faint rings on its far wall (the fitting's stub hides them while the valve is together). */
function gewindeStriche() {
  const bogen = [];
  for (let s = 1; s < Z_GEW1 - 0.4; s += 1.3) bogen.push(G.arcOf(FZ, s, R_GEW, P, { inward: true, from: Math.PI, to: TAU }));
  return `<clipPath id="gewinde-unten"><path d="${ST.rahmen(XA - R_GEW, XA + R_GEW, 0, Z_GEW1)}"/></clipPath><g clip-path="url(#gewinde-unten)">${L(bogen.join(""), { tone: "faint" })}</g>`;
}

// --- The housing -------------------------------------------------------------------------------------------
// The outer shell: turned bodies on the vertical axis and the spigot's, kept as their half y <= 0. The kit draws a whole turned body, so
// the whole body is drawn and clipped to the silhouette of its kept half; the cut face is drawn over it afterwards.
const halbZ = (z0, z1, r) => SCH.pfad(G.hullOf([z0, z1].flatMap((z) => Array.from({ length: 25 }, (_, i) => at([XA + r * Math.cos((Math.PI * i) / 24), -r * Math.sin((Math.PI * i) / 24), z])))));
const halbX = (x0, x1, r) => SCH.pfad(G.hullOf([x0, x1].flatMap((x) => Array.from({ length: 25 }, (_, i) => at([x, -r * Math.sin((Math.PI * i) / 24), ZP + r * Math.cos((Math.PI * i) / 24)])))));
const UMRISS = [[XA - R_STUMPF, 0], [XA - R_STUMPF, Z_STUMPF], [XA - R_U, Z_STUMPF], [XA - R_U, ZP - R_HEX], [X_HEX, ZP - R_HEX], [X_HEX, ZP - R_GEW], [0, ZP - R_GEW],
  [0, ZP + R_GEW], [X_HEX, ZP + R_GEW], [X_HEX, ZP + R_HEX], [XA - R_O, ZP + R_HEX], [XA - R_O, HOEHE], [XA + R_O, HOEHE], [XA + R_O, Z_O], [XA + R_U, Z_O],
  [XA + R_U, Z_STUMPF], [XA + R_STUMPF, Z_STUMPF], [XA + R_STUMPF, 0]];
const SCHNITT_RECHTECKE = [   // the cut face as overlapping rectangles (x0, x1, z0, z1); the first carries the scale for the browser test
  [XA - R_U, XA + R_U, Z_STUMPF, Z_O], [XA - R_U, XA + R_U, Z_O - 0.3, Z_O + 0.3], [XA - R_O, XA + R_O, Z_O, HOEHE], [XA - R_STUMPF, XA + R_STUMPF, 0, Z_STUMPF + 0.3],
  [X_HEX, XA - R_U + 0.3, ZP - R_HEX, ZP + R_HEX], [0, X_HEX + 0.3, ZP - R_GEW, ZP + R_GEW],
];
function gehaeuse() {
  gruppe("gehaeuse");
  const FH = FX(0);
  const ringe = [];
  for (let s = 1.5; s < X_ZAPFEN - 0.4; s += 1.3) ringe.push(G.arcOf(FH, s, R_GEW, P, { from: Math.PI / 2, to: 1.5 * Math.PI }));   // the spigot's thread
  const schale = [
    SV(G.lathe([[0, 0], [0, R_STUMPF], [Z_STUMPF, R_STUMPF], [Z_STUMPF, 0]], FZ, P), { tone: "mid" }),
    SV(G.lathe([[Z_STUMPF, 0], [Z_STUMPF, R_U], [Z_O, R_U], [Z_O, 0]], FZ, P), { tone: "mid" }),
    SV(G.lathe([[Z_O, 0], [Z_O, R_O], [HOEHE, R_O], [HOEHE, 0]], FZ, P, { hole: [HOEHE, R_U] }), { tone: "mid" }),
    SV(G.lathe([[X_HEX, 0], [X_HEX, R_HEX], [XA - R_U, R_HEX], [XA - R_U, 0]], FH, P), { tone: "mid" }),
    SV(G.lathe([[0, 0], [0, R_GEW], [X_ZAPFEN, R_GEW], [X_ZAPFEN, 0]], FH, P, { hole: [0, R_NEBEN] }), { tone: "mid", inner: L(ringe.join(""), { tone: "faint" }) }),
  ];
  const teile = [
    `<path class="iso-halo" d="${k.haloOf({ x: 0, y: -R_O, w: XA + R_O, d: R_O, r: 0 }, 0, HOEHE, P)}"/>`,
    `<clipPath id="huelle-gehaeuse"><path d="${halbZ(0, Z_STUMPF, R_STUMPF)}"/><path d="${halbZ(Z_STUMPF, Z_O, R_U)}"/><path d="${halbZ(Z_O, HOEHE, R_O)}"/><path d="${halbX(X_HEX, XA - R_U, R_HEX)}"/><path d="${halbX(0, X_HEX, R_GEW)}"/></clipPath>`,
    `<g clip-path="url(#huelle-gehaeuse)">${schale.join("")}</g>`,
    // the cut face, the outline of the hollows over it (all outlines first, then the fills, so that a junction shows no line)
    ...SCHNITT_RECHTECKE.map(([x0, x1, z0, z1], i) => NT.schnitt([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]]).replace("<path ", i ? "<path " : '<path data-mass="" ')),
    L(HOHLRAUM.map(([[x0, x1, z0, z1]]) => ST.rahmen(x0, x1, z0, z1)).join(""), { tone: "mid" }),
    ...HOHLRAUM.map(ST.hohlraum),
    ...ST.raumPfade({ rechtecke: RAUM_RECHTECKE, keile: RAUM_KEILE, beideSeiten }),
    gewindeStriche(),
    ST.hohlraumUmriss({ hohlraeume: HOHLRAUM, laenge: XA + R_O, hoehe: HOEHE }),
    L(ring3(UMRISS.map(([x, z]) => [x, 0, z])), { tone: "mid" }),
    LUFTLAGE_HINTEN,
  ];
  const ring = (F, s0, s1, ri, ra, name) => rec(A.ring(F, s0, s1, ri, ra, { name, ground: true }));
  put([XA, -R_O / 2, 21], teile.join(""), [
    ring(FZ, 0, Z_GEW1, R_GEW, R_STUMPF, "gehaeuse.stutzen"), ring(FZ, Z_GEW1, Z_STUMPF, R_SITZ, R_STUMPF, "gehaeuse.sitz"),
    ring(FZ, Z_STUMPF, Z_SITZ, R_SITZ, R_U, "gehaeuse.sitzring"), ring(FZ, Z_SITZ, Z_O, R_KAM, R_U, "gehaeuse.kammer"),
    ring(FZ, Z_O, Z_KAM, R_KAM, R_O, "gehaeuse.schulter"), ring(FZ, Z_KAM, HOEHE, R_U, R_O, "gehaeuse.kopf"),
    ring(FH, X_HEX, XA - R_O, R_NEBEN, R_HEX, "gehaeuse.sechskant"), ring(FH, 0, X_HEX, R_NEBEN, R_GEW, "gehaeuse.zapfen"),
  ], { name: "gehaeuse.koerper" });
}

// --- Parts that stand in the housing: each in two layers (half section, whole part) ---------------------------------
/** Rubber in a section: black, with a light edge, in light and dark mode alike (it must stand out of the strong blue and the grey of the cut). */
const RUBBER_SCHNITT = "fill:#1a1a1c;stroke:#f2f2ee;stroke-width:2.2;stroke-linejoin:round;paint-order:stroke";
const flaechenVon = (profil) => beideSeiten(profil);
const kreuz = (poly3) => L(hatchSegmente(poly3.map((q) => [q[0], q[2]]), -1)
  .map(([a, b]) => `M${at([a[0], 0, a[1]]).map((v) => v.toFixed(1)).join(" ")}L${at([b[0], 0, b[1]]).map((v) => v.toFixed(1)).join(" ")}`).join(""), { tone: "mid" });

/** The exhaust nozzle: a funnel insert, its neck down, a flange on the shoulder. */
function duese() {
  gruppe("duese");
  const f = flaechenVon(DUESE);
  put([XA + 9.5, 0, 30.5], zweiLagen([...f.map((p) => schnittFlaeche(p, -1, { ton: "b", strich: "mid" })), L(f.map(umriss).join(""), { tone: "hi" })].join(""),
    [SV(G.lathe(meridian(DUESE), FZ, P, { fill: "facets" }), { tone: "mid" }), L(G.circleOf(FZ, 22.5, 7, P), { tone: "faint" })].join("")), [
    rec(A.lathe(FZ, meridian(DUESE), { name: "duese.kern" })),
  ], { name: "duese.kern" });
}
/** The silencer: a porous cone under the retaining ring, cross-hatched in the section. */
function schalldaempfer() {
  gruppe("schalldaempfer");
  const rechts = DAEMPFER.slice(1), links = rechts.slice().reverse().map(([r, z]) => [-r, z]);
  const poly = [[0, DAEMPFER[0][1]], ...rechts, ...links.slice(1)].map(([r, z]) => [XA + r, 0, z]);
  put([XA + 9, 0, 35.5], zweiLagen([schnittFlaeche(poly, 1, { ton: "d", strich: "mid" }), kreuz(poly), L(ring3(poly), { tone: "hi" })].join(""),
    [SV(G.lathe(meridian(DAEMPFER), FZ, P, { fill: "facets" }), { tone: "lo" }), L(G.circleOf(FZ, 40.5, 14.5, P), { tone: "faint" })].join("")), [
    rec(A.lathe(FZ, meridian(DAEMPFER), { name: "schalldaempfer.kern" })),
  ], { name: "schalldaempfer.kern" });
}
/** The retaining ring above the silencer: two small rectangles in the cut. */
function haltering() {
  gruppe("haltering");
  const kasten = (v) => [[XA + v * RING.r[0], 0, RING.z[0]], [XA + v * RING.r[1], 0, RING.z[0]], [XA + v * RING.r[1], 0, RING.z[1]], [XA + v * RING.r[0], 0, RING.z[1]]];
  put([XA + 13.5, 0, 41.25], zweiLagen([1, -1].map((v) => schnittFlaeche(kasten(v), 1, { ton: "k", strich: "mid" }) + L(ring3(kasten(v)), { tone: "hi" })).join(""),
    SV(G.ringBand(RING.z[0], RING.z[1], RING.r[0], RING.r[1], FZ, P, { fill: "facets" }), { tone: "hi" })), [
    rec(A.ring(FZ, RING.z[0], RING.z[1], RING.r[0], RING.r[1], { name: "haltering.ring" })),
  ], { name: "haltering.ring" });
}
/** The O-ring: two cords in the cut, a ring of rubber once the nozzle is out. */
function oring() {
  gruppe("oring");
  const O = ORING;
  const kreis = (cx) => ring3(Array.from({ length: 25 }, (_, i) => [cx + O.rSchnur * Math.cos((i / 24) * TAU), 0, O.z + O.rSchnur * Math.sin((i / 24) * TAU)]));
  const schnitt = [1, -1].map((v) => `<path class="iso-shade" data-shade="0" style="${RUBBER_SCHNITT}" d="${kreis(XA + v * O.r)}"/>`).join("");
  const punkte = Array.from({ length: 33 }, (_, i) => [XA + O.r * Math.cos((i / 32) * TAU), O.r * Math.sin((i / 32) * TAU), O.z]);
  tubePieces(punkte, O.rSchnur, P, { maxLength: 14 }).forEach((teil, i) => put(teil.mid, `<g class="gummi">${tubeSvg(teil, { tone: "lo" })}</g>`, [A.tube(teil.points, teil.radii)], { name: `oring.schnur:${i}` }));
  ST.schnittLage("oring.schnur:0", schnitt);
}
/** The cuff: a disc of rubber with flared lips at the rim; it moves with the model (data-hub) and lies at rest in the middle. */
function manschette() {
  gruppe("manschette");
  const { z: [z0, z1], r: [r0, r1] } = MANSCHETTE;
  const { hoch, innen, spitze, spitzeInnen } = LIPPE;
  // one outline for plate and lips, so that no seam shows between them: up the right flank, out along the lip, across the plate, the left lip
  const profil = [[r0, z0], [r1, z1], [spitze, z1 + hoch], [spitzeInnen, z1 + hoch], [innen, z1]];
  const poly = [...profil.map(([r, z]) => [XA + r, 0, z]), ...profil.slice().reverse().map(([r, z]) => [XA - r, 0, z])];
  put([XA, 0, (z0 + z1) / 2], zweiLagen([`<path class="iso-shade" data-shade="0" style="${RUBBER_SCHNITT}" d="${ring3(poly)}"/>`, L(ring3(poly), { tone: "hi" })].join(""),
  `<g class="gummi">${SV(G.solidOf([[z0, r0], [z1, r1]], FZ, P), { tone: "lo" })}${SV(G.lathe(meridian([[innen, z1], [r1, z1], [spitze, z1 + hoch], [spitzeInnen, z1 + hoch]]), FZ, P, { fill: "facets" }), { tone: "lo" })}</g>`), [
    rec(A.solid(FZ, [[z0, r0], [z1, r1]], { name: "manschette.kern", ground: true })),   // held by the pressure, never touching in the middle: counted as held
  ], { name: "manschette.kern", hub: true });
}

// --- Compose ----------------------------------------------------------------------------------------------------
const portEintrag = (nr) => { const a = ANSCHLUESSE[nr]; return { nr, gruppe: a.piece, name: a.piece, flaeche: a.flaeche, aus: a.aus, raum: a.raum, hohl: AUSSEN_HOHL[nr], schlauchGruppe: a.piece, bezeichnung: nr }; };
gehaeuse();
ST.anschluesse({ ports: [portEintrag("1")], wege: { 1: WEGE["1"] }, fitting: G14_STUTZEN });
ST.anschluesse({ ports: [portEintrag("2")], wege: { 2: WEGE["2"] }, fitting: G14_MUFFE });
duese();
oring();
schalldaempfer();
haltering();
manschette();

ST.pruefeBaugruppen(LEGENDE, STAGGER);
ST.anordnen({
  hintergrund: "gehaeuse.koerper",
  reihe: ["manschette.kern", "duese.kern", "oring.schnur:0", "schalldaempfer.kern", "haltering.ring"],
  ganzStuecke: ["anschluss1", "anschluss2", "oring"],
});
const ANSICHT = ST.ansicht({ W, H, weite: 0.03, mitte: { oring: [XA, ORING.r, ORING.z] } });   // the O-ring's number on the cord's near side, where no part covers it
{
  // The view with everything out is computed from the parts' middles; a hose that bends towards the viewer reaches further than its
  // middle does. The view grows until every point of every hose, moved to the end of its way, lies inside it (same aspect ratio).
  const punkte = Object.entries(WEGE).flatMap(([nr, route]) => {
    const m = MOVE[ANSCHLUESSE[nr].piece];
    return route.map((q) => k.iso([q[0] + m[0], q[1] + m[1], q[2] + m[2]], P));
  });
  const rand = 16 + R_SCHLAUCH * 8;
  const [x, y, w, h] = ANSICHT.VIEW1;
  const x0 = Math.min(x, ...punkte.map((q) => q[0] - rand)) - 8, x1 = Math.max(x + w, ...punkte.map((q) => q[0] + rand)) + 14;
  const y0 = Math.min(y, ...punkte.map((q) => q[1] - rand)), y1 = Math.max(y + h, ...punkte.map((q) => q[1] + rand));
  const breit = Math.max(x1 - x0, ((y1 - y0) * W) / H), hoch = (breit * H) / W;
  ANSICHT.VIEW1 = [x0 - (breit - (x1 - x0)) / 2, y0 - (hoch - (y1 - y0)) / 2, breit, hoch];
}

const svg = ST.figur({
  W,
  H,
  label:
    "Ein Schnellentlüftungsventil mit Schalldämpfer und G1/4-Anschlüssen im Schnitt durch die Mitte, nachgezeichnet nach dem Funktionsschnitt des Katalogs: ein senkrechtes Gehäuse mit dem Eingang 1 als Stutzen unten, dem Ausgang 2 am Gewindezapfen links und der Entlüftung 3 offen oben. "
    + "Im Gehäuse liegt lose eine Manschette aus Gummi zwischen dem Sitzring unten und der Entlüftungsdüse oben; über der Düse steckt der Schalldämpfer unter einem Haltering. "
    + "Hoher Druck an 1 drückt die Manschette gegen die Düse, die Luft strömt an ihr vorbei nach 2; hoher Druck an 2 drückt sie auf den Sitz, und die Luft entweicht durch Düse und Schalldämpfer.",
});

// --- The page ------------------------------------------------------------------------
const ANZEIGE = anzeigeZeilen(anzeige(neuerZustand(), M)).join("\n");
const P_MAX = 8;                                     // bar: the slider's top
const P_VOLL = 6;                                    // bar: from here on a room shows the full strong blue
const OFFEN_AB = 0.15;                               // |s|: from here on the cuff stands clear (0,2 mm) and the particles show
// The automatic cycle, eight steps (the spec's order): the pressure at 1 in bar. On, hold, off, hold, a lower pressure, hold, lower still, hold.
const AUTO_SCHRITTE = [6, 6, 0, 0, 3, 3, 1, 1];

// --- Air: the ways the particles take, in the cut plane (x along the spigot, z up; all on the left of the axis, where the side bore is) --------
// "bel" (1 -> 2): up the stub and through the seat bore, under the lifted cuff out to the strip between its lip and the wall, up that strip
// and left into the side bore, through the spigot to the hose of 2. "ent" (2 -> 3): from the hose of 2 into the chamber, down beside the nozzle's
// neck to its foot, up through the neck, along the gap between the nozzle's cone and the silencer, through the silencer (a porous body: the
// air passes it up and inwards) and out of the V of its top into the open. Both are drawn for the fully moved cuff; the page shows particles
// only while the model lets air flow and the cuff stands clear of the seat or the nozzle (the way is free there).
const ENDE_1 = ENDE_SCHLAUCH[0][2] + 1, ENDE_2 = ENDE_SCHLAUCH[1][0] + 1;
const R_STREIFEN = 12;                               // the strip between the cuff's lip (tip at 11,5) and the chamber's wall (12,5)
const ZIEL_OBEN = HOEHE + 2;                         // where the exhaust stream ends: above the housing, fading out
const ROUTEN_2D = {
  bel: [[XA, ENDE_1], [XA, 13], [XA - 9, 13], [XA - R_STREIFEN, 14.5], [XA - R_STREIFEN, 25.5], [XA - R_STREIFEN - 1.5, ZP], [ENDE_2, ZP]],
  ent: [[ENDE_2, ZP], [XA - 9, ZP], [XA - 9, 21.8], [XA - 3.5, 21.8], [XA - 2.5, 24], [XA - 2.5, 28.2], [XA - 5.5, 28.5], [XA - 3, 32.5], [XA - 2.4, 34.6], [XA - 2.4, ZIEL_OBEN]],
};
const BAHNEN = Object.fromEntries(Object.entries(ROUTEN_2D).map(([name, punkte]) => [name, LU.bahn(punkte.map(([x, z]) => [x, 0, z]), P, k.iso)]));
/** Boxes (x0, x1, z0, z1) along a polyline, for the places the rooms do not cover (the gap under the silencer, the silencer, the open V above it). */
const entlang = (punkte, b = 1) => punkte.slice(1).flatMap(([x1, z1], i) => {
  const [x0, z0] = punkte[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5));
  return Array.from({ length: n + 1 }, (_, j) => { const x = x0 + ((x1 - x0) * j) / n, z = z0 + ((z1 - z0) * j) / n; return [x - b, x + b, z - b, z + b]; });
});

// Where there is air, in mm in the cut plane (x0, x1, z0, z1): the rooms and the bores of the fittings. The browser test reads it.
const LUFTWEGE = [
  ...RAUM_RECHTECKE.map(([, r]) => r), ...Object.values(AUSSEN_HOHL).map(([r]) => r), ...entlang(ROUTEN_2D.ent.slice(5)),
];
// Where the browser test reads the drawn colour of each room: a point of air in the cut plane (mm), clear of every part.
const MESSPUNKTE = { E: [XA, (Z_GEW1 + Z_SITZ) / 2], A: [XA + 9.5, 26], D: [XA + 3.2, 23.5] };

const KONSTANTEN = `
const HUB = ${M.hub};
const MESSPUNKTE = ${JSON.stringify(MESSPUNKTE)};
// the cut rectangle (LAENGE, HOEHE: for the scale), the cuff's travel and where it rests (for the browser test: the cuff's first corners, the seat's and the nozzle's height)
const GEO = ${JSON.stringify({ LAENGE: 2 * R_U, HOEHE: Z_O - Z_STUMPF, HUB: M.hub, ACHSE: XA, MANSCHETTE: { z0: MANSCHETTE.z[0], z1: MANSCHETTE.z[1], r0: MANSCHETTE.r[0], innen: LIPPE.innen }, SITZ: Z_SITZ, DUESE_UNTEN: DUESE[0][1] })};
const LUFTWEGE = ${JSON.stringify(LUFTWEGE)};
const P_VOLL = ${P_VOLL};
const OFFEN_AB = ${OFFEN_AB};
const AUTO_SCHRITTE = ${JSON.stringify(AUTO_SCHRITTE)};`;

// What only the quick exhaust valve knows: the cuff's slide with the model, the tones of the three rooms, the slider and the eight-step
// cycle. The frame, the readout, the automatic button, the slow motion, the half sections and the handle of the browser test are
// figur/schnittseite.mjs.
const eigenes = `
// --- the model drives everything -------------------------------------------
const zustand = neuerZustand();
let wunsch = 0;                       // bar, what the slider says
let autoIndex = 0;

const hubTeile = Array.from(svg.querySelectorAll("[data-hub]"));
const regler = document.getElementById("druck-eingang");
const wertAnzeige = document.getElementById("druck-eingang-wert");

// The automatic cycle: step 0 is "6 bar at 1"; every click that switches it on starts there.
function autoSetzen(i) {
  autoIndex = i;
  wunsch = AUTO_SCHRITTE[i];
}
function seiteAutoStart() { autoSetzen(0); }
function seiteAutoSchritt() { autoSetzen((autoIndex + 1) % AUTO_SCHRITTE.length); zeichneBedienung(); }
function seiteBedienung() {
  if (regler.value !== String(wunsch)) regler.value = String(wunsch);
  wertAnzeige.textContent = komma(wunsch.toFixed(1)) + " bar";
}
regler.addEventListener("input", () => { wunsch = regler.valueAsNumber; bedient(true); });

// The cuff slides by its position s (+1 at the nozzle, -1 on the seat) over the drawn travel; it stands home while the valve is taken apart.
const hubMarke = (anteil) => (zustand.s * HUB * anteil / 2).toFixed(3);
function hubStellen(anteil) {
  const dz = zustand.s * HUB * anteil / 2;
  const t = Math.abs(dz) > 1e-4 ? translateAlong(P, [0, 0, dz]) : null;
  for (const el of hubTeile) { if (t) el.setAttribute("transform", t); else el.removeAttribute("transform"); }
}

// A room's tone follows its pressure: pale blue when it is vented, the strong blue from P_VOLL on, a mixture between. The exhaust's
// room has the output's pressure only while the way 2 -> 3 is open, otherwise it is at ambient.
const rauTon = (F, p) => mische(F.abluft, F.druck, Math.min(1, Math.max(0, (p - AUSSEN) / P_VOLL)));
function zeichneLuft(dm, dt) {
  const F = luftFarben();
  const ton = { E: rauTon(F, zustand.p1), A: rauTon(F, zustand.p2), D: rauTon(F, zustand.s < -0.02 ? zustand.p2 : AUSSEN) };
  setzeRaumFarben(ton);
  // Each stream carries the model's flow of its way (never negative) in the tone of the air it comes from, and only while the cuff
  // stands clear: the way is drawn for the fully moved cuff.
  const q = durchfluss(zustand, SEU_1_4);
  luftStroeme(dt, ton, { bel: zustand.s >= OFFEN_AB ? q.q12 : 0, ent: zustand.s <= -OFFEN_AB ? q.q23 : 0 });
}

const anzeigeText = () => anzeigeZeilen(anzeige(zustand, SEU_1_4)).join("\\n");
function modellSchritt(dm) {
  schritt(zustand, SEU_1_4, dm, { p1: absolut(wunsch) });
}

// The symbol beside the card: the ball, and the lines in the tone of their pressure.
const symbolTon = (p) => (p - AUSSEN > 0.5 ? "stark" : "blass");
function zeichneStets() {
  for (const sym of symbole) schnellSymbolStellen(sym, { s: zustand.s, eingang: symbolTon(zustand.p1), ausgang: symbolTon(zustand.p2), abluft: zustand.s < -0.02 ? symbolTon(zustand.p2) : null });
}

// A handle for the browser test and for screenshots.
figurStarten({
  MASSE: SEU_1_4,
  geometrie: GEO,
  luftwege: LUFTWEGE,
  messpunkte: MESSPUNKTE,
  bahn: (name) => stroeme[name].bahn,
  // where a point of the cut plane (x along the spigot, z up, in mm) is on the screen, in client pixels
  bildPunkt(x, z) {
    const q = iso([x, 0, z], P);
    const pt = svg.createSVGPoint();
    pt.x = q[0];
    pt.y = q[1];
    const r = pt.matrixTransform(svg.getScreenCTM());
    return [r.x, r.y];
  },
  // the cut plane's millimetres (x along the spigot, z up) from a position in the drawing: the inverse of the projection there
  zuMm(x, y) {
    const o = iso([0, 0, 0], P), ex = iso([1, 0, 0], P), ez = iso([0, 0, 1], P);
    const a = ex[0] - o[0], b = ez[0] - o[0], c = ex[1] - o[1], d = ez[1] - o[1];
    const det = a * d - b * c;
    return [((x - o[0]) * d - b * (y - o[1])) / det, (a * (y - o[1]) - (x - o[0]) * c) / det];
  },
  modell: () => zustand,
  wunsch: () => wunsch,
  zeitlupe: () => zeitlupe,
  autoSchritt: () => autoIndex,
  // the pressure at 1 in bar (gauge), the model settled at once: the picture of a state at rest, no particles.
  // p2 (gauge, optional) sets the pressure behind the valve first, as if it had been filled earlier.
  stelle(p1, p2 = null) {
    stelleFest();
    wunsch = p1;
    zustand.p1 = absolut(p1);
    if (p2 !== null) zustand.p2 = absolut(p2);
    for (let i = 0; i < 60; i += 1) schritt(zustand, SEU_1_4, 0.05, { p1: zustand.p1 });
    zeichneBedienung();
    zeichneModell(0, 0);
    zeichneStets();
    run();
  },
  // a state set by hand, for screenshots and tests: the cuff's position s (-1…1), the pressures at 1 and 2 in bar (gauge); the model stands still
  zeige(s, p1, p2) {
    stelleFest();
    wunsch = p1;
    zustand.s = s;
    zustand.p1 = absolut(p1);
    zustand.p2 = absolut(p2);
    zeichneBedienung();
    zeichneModell(0, 0);
    zeichneStets();
    run();
  },
  // the same as the controls do: the pressure at 1 changes and the model runs on (the cycle stops)
  schalte(p1) {
    stoppeAuto();
    wunsch = p1;
    bedient(false);
  },
});
`;

const live = SS.lebendSkript({
  wurzel: WURZEL, P, MOVE, STAGGER, ansicht: ANSICHT, LEGENDE, BAHNEN, SEITE_VON: { bel: "E", ent: "A" },
  ANZAHL: Object.fromEntries(Object.entries(BAHNEN).map(([name, b]) => [name, Math.max(6, Math.round(b.gesamt / 24))])),
  VORNE: Object.keys(BAHNEN),                          // in front of everything: the fittings' bores are painted over the housing
  SKALA: { tempo: 0.25, tempoMax: 160, bezug: M.qBel },
  AUTO_TAKT: 0.3,                                      // model seconds: at the start's slow motion 1/10 that is 3 s a step
  raumDeckung: 0.97,
  modelle: ["figur/ventil.mjs", "figur/schnellentlueftungsventil.mjs"],
  symbole: [SCHNELL_SYMBOL_LAUFZEIT],
  konstanten: KONSTANTEN,
  eigenes,
});

const LEISTE = SS.leiste(SS.regler(schieber("druck-eingang", "Eingang 1", { min: 0, max: P_MAX, step: 0.5, wert: 0, einheit: " bar", beschreibung: "Druck am Eingang 1 in bar", stellen: 1 })), { zeitlupe: 10 });

const INFO = "Stelle den Druck am Eingang 1 ein oder lass die Automatik laufen: Ist er höher als der Druck am Ausgang 2, steigt die Manschette und schließt die Düse oben, und die Luft strömt nach 2. "
  + "Fällt er darunter, sinkt die Manschette auf den Sitz, und die Luft aus 2 entweicht durch Düse und Schalldämpfer. Das kräftige Blau steht unter Druck, das blasse ist drucklos. Ein Klick auf einen Legendeneintrag hebt die Baugruppe hervor.";

const BEIFIGUR = SS.schaltzeichenBlock({
  svg: schnellentlueftungsSymbol({ feld: 60 }).svg,
  text: "Der Weg von 1 nach 2 ist offen, solange die Kugel nicht auf ihm liegt; der zweite Weg führt von 2 über das Schalldämpfersymbol nach 3 und wird von der Steuerleitung (gestrichelt) geöffnet, sobald der Druck an 2 größer ist als der an 1. "
    + "Die Teile der Leitung zeigen nur zwei Töne: kräftig ab 0,5 bar, sonst blass; die Zeichnung daneben mischt die Töne nach dem Druck.",
});

// --- The prose underneath ---------------------------------------------------------------------------
const ms = Math.round(M.schaltzeit * 1000);
const BAND = komma(M.bandDp, 1);
const Q_MAX = M.qBel * M.qMaxFaktor;                 // the readout's cap of the supply, l/min
const LESETEXT = `<div class="lesetext">
<h2>Was man sieht</h2>
<p>Das Schnellentlüftungsventil wird <strong>direkt am Zylinder</strong> eingebaut: Es lässt die Abluft des Zylinders nicht den langen Weg durch Schlauch und Steuerventil zurücknehmen, sondern gleich neben dem Zylinder ins Freie. Hier ist es durch seine Mitte aufgeschnitten. Aufbau und Außenmaße stammen vom Festo-Ventil SEU-1/4 (Katalog, „Funktionsschnitt“); das Innere ist <strong>nachgezeichnet nach diesem Schnittbild</strong>, die Innenmaße sind <strong>angenommen</strong>.
Unten sitzt der Eingang <strong>1</strong> (von der Steuerung), links der Ausgang <strong>2</strong> (zum Zylinder), oben ist die Entlüftung <strong>3</strong> offen, mit Schalldämpfer (Schalldruckpegel 95 dB(A) laut Datenblatt). Im Gehäuse liegt lose die <strong>Manschette</strong> aus Gummi (schwarz, mit Lippen am Rand) zwischen dem <strong>Sitz</strong> des Eingangs und der <strong>Düse</strong> der Entlüftung; über der Düse steckt der <strong>Schalldämpfer</strong> unter einem <strong>Haltering</strong>.
Aus dem Katalog stammt das Gewinde G1/4; <strong>welches Ende Innengewinde und welches Außengewinde hat</strong>, ist in der Seite <strong>angenommen</strong> (das Katalogbild zeigt den Stutzen 1 mit Innengewinde und den Zapfen 2 mit Außengewinde). In Wirklichkeit wird der Zapfen in den Zylinder oder einen Anschluss geschraubt; die Zeichnung zeigt statt dessen eine Verschraubung. Der Sechskant am Zapfen ist in der Zeichnung ein <strong>Zylinder</strong>, und der Hub der Manschette ist mit ${M.hub} mm größer gezeichnet, als er ist.</p>

<h2>Belüften, Entlüften, Mitte</h2>
<p>Die Manschette schaltet allein durch den Druckunterschied zwischen 1 und 2. Ist der Druck an 1 höher, hebt sie ab und schließt die Düse: Die Luft strömt an ihren Lippen vorbei von 1 nach 2 und füllt den Zylinder. Ist der Druck an 2 höher, drückt er sie auf den Sitz des Eingangs 1. Die Luft aus dem Zylinder entweicht dann nicht durch das Steuerventil zurück, sondern durch Düse und Schalldämpfer ins Freie.</p>
<table class="wahrheit">
<caption>Zustände des Schnellentlüftungsventils im Modell (Δp = Druck an 1 minus Druck an 2)</caption>
<thead><tr><th scope="col">Druckunterschied</th><th scope="col">Manschette (im Modell)</th><th scope="col">Luft</th></tr></thead>
<tbody>
<tr><td>p1 &gt; p2</td><td>oben, Düse zu (ab ${BAND} bar Unterschied ganz, darunter erst teilweise)</td><td>strömt von 1 nach 2</td></tr>
<tr><td>p1 &lt; p2</td><td>unten, Eingang 1 zu (ab ${BAND} bar Unterschied ganz, darunter erst teilweise)</td><td>entweicht von 2 nach 3, bis p2 den Druck an 1 erreicht hat</td></tr>
<tr><td>p1 = p2</td><td>in der Mitte</td><td>beide Wege zu, nichts strömt</td></tr>
</tbody>
</table>
<p>Die Automatik spielt das in acht Schritten durch: 1 auf 6 bar (die Manschette steigt, 2 füllt sich), halten, 1 auf 0 (sie fällt auf den Sitz, 2 entlüftet bis 0 bar), halten, 1 auf 3 bar (sie steigt, 2 füllt sich auf 3 bar), halten, 1 auf 1 bar (sie fällt, 2 entlüftet <strong>nur bis 1 bar</strong>), halten. Der Druck an 2 <strong>folgt dem Druck an 1 nach unten</strong>, nicht weiter: Bei gleichem Druck steht die Manschette in der Mitte, und beide Wege sind zu. Das Modell schaltet über ${BAND} bar Druckunterschied in ${ms} ms um (angenommen).</p>

<h2>Wozu das gut ist</h2>
<p>Ohne das Ventil müsste die Abluft eines Zylinders durch den ganzen Schlauch und das Steuerventil zurück, ein langer, enger Weg. Mit dem Ventil direkt am Zylinder hat sie einen <strong>kurzen Weg ins Freie</strong>; das ist der Grund, warum man es dort einbaut. Der Schalldämpfer am Ventil hält dabei den Lärm klein (95 dB(A), Datenblatt). Die Einbaulage ist beliebig (Datenblatt). Katalogwerte sind ${M.qBel} l/min beim Belüften und ${M.qEnt} l/min beim Entlüften, je bei 1 bar Druckabfall (6 → 5 bar), und ${M.qEntMax} l/min beim Entlüften von 6 auf 0 bar.</p>

<h2>Was es nicht ist</h2>
<p>Das <a href="../Wechselventil/">Wechselventil</a> hat zwei Eingänge und einen Ausgang und wählt den höheren Druck; das Schnellentlüftungsventil hat nur einen Eingang und einen Ausgang und dazu den Weg ins Freie. Das <a href="../Drosselrueckschlagventil/">Drosselrückschlagventil</a> bremst die Luft, ohne sie ins Freie zu lassen. Das <a href="../Rueckschlagventil/">Rückschlagventil</a> sperrt nur einen Weg und hat keine Entlüftung.</p>
<p class="hinweis">Alle Zahlen kommen aus dem Modell, das auch die Manschette und die Farben bewegt. Katalog sind nur die drei Durchflüsse, G1/4 an den Anschlüssen 1 und 2, der Betriebsdruck von 0,5 bis 10 bar (die Regler gehen von 0 bis ${P_MAX} bar; darunter gilt das nur im Modell), 95 dB(A) und die Außenmaße. Alles andere ist angenommen: Der Durchfluss wächst im Modell linear mit dem Druckabfall; die Anzeige begrenzt das Belüften deshalb auf das Doppelte des Katalogwerts, <strong>${Q_MAX} l/min</strong>, und schreibt dann „(begrenzt)“ dazu. Angenommen sind außerdem die ${komma(M.volumen2 / 1000, 0)} cm³ hinter dem Ausgang, die Schaltzeit, das Band von ${BAND} bar und alle Maße im Inneren. Das Modell ist ideal dicht, ein echtes Ventil verliert etwas. Die Teilchen zeigen die Luft in der Schnittebene und nur, solange die Manschette sichtbar frei steht.</p>
<a class="zurueck" href="../">← Zurück zur Übersicht</a>
<!-- TODO(schnellentlueftungsventil): Wächter, wird zuletzt entfernt -->
</div>`;

const TABELLE_CSS = `.lesetext table.wahrheit { border-collapse: collapse; margin: 0 0 11px; max-width: 100%; font-variant-numeric: tabular-nums }
.lesetext table.wahrheit caption { text-align: left; font-size: 12.5px; padding-bottom: 5px; color: color-mix(in srgb, currentColor 80%, transparent) }
.lesetext table.wahrheit th, .lesetext table.wahrheit td { border: 1px solid color-mix(in srgb, currentColor 30%, transparent); padding: 6px 12px; text-align: left }
.lesetext table.wahrheit th { background: var(--anatomy-card); color: var(--anatomy-strong); font-weight: 600; line-height: 1.3 }`;
// the section tones of the nozzle's neighbours: the metal ring ("k") and the silencer ("d", with its cross-hatching)
const KERN_CSS = `.iso { --schnitt-k: #d6d2c6; --schnitt-d: #d9cfae }\n.iso-svg .iso-shade[data-schnitt="k"][data-shade] { fill: var(--schnitt-k) }\n.iso-svg .iso-shade[data-schnitt="d"][data-shade] { fill: var(--schnitt-d) }`;
const EIGENES_CSS = `${KERN_CSS}\n${VS.CSS}\n.kammer { opacity: .97 }\n${SCHNELL_SYMBOL_CSS}\n${SS.CSS}\n${SS.GUMMI_CSS}\n${TABELLE_CSS}`;
SS.seiteSchreiben({
  ziel: ZIEL,
  css: EIGENES_CSS,
  titel: "Schnellentlüftungsventil – Pneumatik",
  kartenTitel: "Schnellentlüftungsventil",
  // the draft guard (a TODO( marker, see LESETEXT) stays until the page is ready to show
  hinweis: "Eingang 1 einstellen, Automatik, Zeitlupe, zerlegen",
  anzeige: ANZEIGE,
  schluessel: [
    { mark: "blue", label: "Kräftiges Blau: Druckluft unter Druck" },
    { mark: "dotted", label: "Blasses Blau: drucklos; dazwischen Mischtöne nach dem Druck" },
    { mark: "lit", label: "Manschette – sie schließt den Sitz oder die Düse" },
    { mark: "dim", label: "Alles ist durch die Mitte aufgeschnitten; Hub und Düse sind überhöht, der Sechskant ist ein Zylinder" },
  ],
  caption: "Schnellentlüftungsventil mit Schalldämpfer, G1/4 (Vorbild Festo SEU-1/4), im Schnitt durch die Mitte, das Innere nachgezeichnet nach dem Funktionsschnitt des Katalogs: Die Manschette liegt lose zwischen dem Sitz des Eingangs 1 und der Düse der Entlüftung 3. Der höhere Druck schiebt sie auf den Sitz oder gegen die Düse.",
  svg,
  leiste: LEISTE,
  legende: LEGENDE,
  infoText: INFO,
  lesetext: LESETEXT,
  laufzeit: live,
  buehneLabel: "Schnellentlüftungsventil im Schnitt: Sitz, Manschette, Düse, Schalldämpfer und Baugruppen",
  beiFigur: BEIFIGUR,
});

ST.ende({
  ziel: ZIEL,
  mitte: ANSICHT.MITTE,
  view1: ANSICHT.VIEW1,
  allow: [
    // Parts that stand in a half-cut hole of the housing: the cut face is in front of their back half
    // and behind their front half, so no drawing order is right. The housing is drawn first and its
    // hollows are painted over the cut face, which is what the eye expects.
    ["gehaeuse.koerper", "manschette.*"], ["gehaeuse.koerper", "duese.*"], ["gehaeuse.koerper", "oring.*"], ["gehaeuse.koerper", "schalldaempfer.*"],
    ["gehaeuse.koerper", "haltering.*"], ["gehaeuse.koerper", "anschluss1.*"], ["gehaeuse.koerper", "anschluss2.*"], ["gehaeuse.koerper", "leitung.*"],
    ["duese.*", "oring.*"], ["duese.*", "schalldaempfer.*"], ["duese.*", "manschette.*"], ["schalldaempfer.*", "haltering.*"], ["schalldaempfer.*", "oring.*"], ["haltering.*", "oring.*"], ["oring.*", "oring.*"],
  ],
  crowd: [],
  // The section of a whole fitting with its hose stub hangs on the stub's item; the other parts of the fitting
  // and the hose have bodies of their own.
  cover: ["anschluss1.gewinde", "anschluss2.gewinde", "oring.schnur:0"],
});
