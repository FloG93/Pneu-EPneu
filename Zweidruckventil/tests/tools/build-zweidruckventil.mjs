// A dual pressure valve (Zweidruckventil, AND element) after the Festo ZK-1/8-B (G1/8 at all three ports, block 40 × 16 × 32 mm,
// catalogue page 5), its inside redrawn from the Bosch cutaway model: a block with a through bore threaded from both ends, in the
// middle a neck of housing material, and in it a brass dumbbell piston: a shaft through the neck and a head OUTSIDE each neck end, each
// head with a black sealing ring on its inner face. The outlet bore leaves the neck upwards, two mounting holes cross the block.
// Dimensions in mm, 1 world unit = 1 mm. The bore runs along x at the height ZA = H2 = 8 (catalogue), the outlet along z at x = XC.
// The inside sizes are estimates (the figure's README says so): the neck is drawn Ø 5 with a Ø 2,4 shaft, wider than the catalogue's
// nominal width of 4,5 mm gives room for, so that the way of the air round the shaft can be seen; the piston's travel is drawn 4 mm.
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
import { schnittTeile, anschlussPunkt, LEINWAND } from "../../../figur/schnittteile.mjs";
import { ZK_1_8 as M, neuerZustand, anzeige, anzeigeZeilen, durchfluss, absolut } from "../../../figur/zweidruckventil.mjs";
import { zweidruckventilSymbol, ZWEIDRUCK_SYMBOL_CSS, ZWEIDRUCK_SYMBOL_LAUFZEIT } from "../../../figur/schaltzeichen.mjs";
import { TAU } from "../../../figur/schnitt.mjs";
import { schieber, komma } from "../../../figur/seite.mjs";
import { zeichner, ort, MOVE_BASIS } from "../../../figur/zylinderteile.mjs";
import { normteile, stummel, STECKVERSCHRAUBUNG_G18_KURZ as G18 } from "../../../figur/normteile.mjs";
import { LEGENDE } from "./legende-zweidruckventil.mjs";

const { ZIEL, WURZEL } = ort(import.meta.url);
const { W, H } = LEINWAND;

// --- Dimensions ----------------------------------------------------------
const LAENGE = 40, TIEFE = 8, HOEHE = 32;        // housing block (catalogue L1, B/2, H1); the half y in [-8, 0] is kept
const XC = LAENGE / 2;                           // the outlet's axis, the middle of the neck
const ZA = 8;                                    // height of the through bore's axis (catalogue H2)
const R_BOHR = G18.rPort;                        // the through bore: the G1/8 thread bore, from both ends to the neck (Ø 9,6)
const R_HALS = 2.5, XN0 = XC - 4, XN1 = XC + 4;  // the neck: Ø 5 (drawn), 8 mm long; its two ends are the seats
const R_AB = M.nennweite / 2;                    // the outlet bore above the neck: Ø 4,5 (catalogue: nominal width)
const Z_GEW = HOEHE - 8;                         // the outlet's thread bore (G1/8) starts here
const LOCH = { x: [XC - 12, XC + 12], z: HOEHE - 5, r: 2.25 };   // the two mounting holes (catalogue L2 24, H3 5, Ø 4,5)
// The dumbbell piston at rest (s = 0): head X on the neck's left end (X shut), head Y lifted by the hub. Heads Ø 8,2, shaft Ø 2,4, a
// collar Ø 3,4 in the middle (the hexagon of the cutaway model, drawn round); a sealing ring in a groove of each head's inner face.
const R_KOPF = 4.1, D_KOPF = 1.8, R_SCHAFT = 1.2, R_BUND = 1.7, L_BUND = 3;
const R_DICHT = 3.2, R_SCHNUR = 0.55, NUT = 0.4, VOR = 0.7;      // ring radius, cord radius, groove depth, how far the cord stands out of the face
const XF_X = XN0 - VOR - 0.02;                                    // inner face of head X: its ring just touches the neck's end
const XF_Y = XN1 + VOR + 0.02 + M.hub;                            // inner face of head Y at rest: lifted by the hub
const KOPF_X = [XF_X - D_KOPF, XF_X], KOPF_Y = [XF_Y, XF_Y + D_KOPF];
const X_BUND = (XF_X + XF_Y) / 2;                                 // the collar's middle

// Fittings and hoses along each port axis, s from the face outward (G1/8: the compact one scaled by 0,74).
const VERSCHRAUBUNG = G18.masse;
const { rSchlauch: R_SCHLAUCH, rSchlauchInnen: R_SCHLAUCH_INNEN, schlauchLaenge: SCHLAUCH_LAENGE } = G18;
const R_AB_ROHR = G18.schnitt[0][1];             // the bore of the fitting (the hose's outer radius)
// The three ports: face position, direction, name of the assembly, room of air.
const ANSCHLUESSE = {
  x: { piece: "anschlussX", raum: "X", flaeche: [0, 0, ZA], aus: [-1, 0, 0], text: "X" },
  y: { piece: "anschlussY", raum: "Y", flaeche: [LAENGE, 0, ZA], aus: [1, 0, 0], text: "Y" },
  a: { piece: "anschluss2", raum: "A", flaeche: [XC, 0, HOEHE], aus: [0, 0, 1], text: "A" },
};
const punktAn = (nr, s, q = 0) => anschlussPunkt(ANSCHLUESSE[nr], s, q);
const WEGE = Object.fromEntries(Object.keys(ANSCHLUESSE).map((nr) => {
  const p0 = punktAn(nr, VERSCHRAUBUNG.ring[1]);
  // seen whole (while the valve is taken apart) the left one bends towards the viewer, so that its cut end faces us
  if (nr === "x") return [nr, stummel(p0, [-1, 0, 0], [p0[0] - 9, 12, p0[2] - 2], [-0.35, 0.92, -0.1], 5)];
  if (nr === "y") return [nr, stummel(p0, [1, 0, 0], [p0[0] + 9, 0, p0[2]], [1, 0, 0], 6)];
  return [nr, stummel(p0, [0, 0, 1], [p0[0], 0, p0[2] + 9], [0, 0, 1], 6)];
}));

// The extreme points of what is drawn at rest: the block and the cut ends of the three hose stubs, a hose's radius to each side
// (the whole, bent hose only shows while the valve is taken apart, and the view widens by itself then).
const ENDE_SCHLAUCH = Object.keys(ANSCHLUESSE).map((nr) => punktAn(nr, VERSCHRAUBUNG.ring[1] + SCHLAUCH_LAENGE));
const P = k.fitProjection(
  [[0, -TIEFE, 0], [LAENGE, -TIEFE, 0], [0, 0, 0], [LAENGE, 0, 0], [0, -TIEFE, HOEHE], [LAENGE, -TIEFE, HOEHE], [0, 0, HOEHE], [LAENGE, 0, HOEHE],
    ...ENDE_SCHLAUCH.flatMap((q) => [[q[0] - R_SCHLAUCH, q[1], q[2]], [q[0] + R_SCHLAUCH, q[1], q[2]], [q[0], q[1], q[2] + R_SCHLAUCH], [q[0], q[1], q[2] - R_SCHLAUCH]])],
  W, H, { pad: 24, azimuth: 38, elevation: 34 },
);

// --- Assemblies ----------------------------------------------------------
// Outside first. The two rings leave with the piston, one above and one below its axis so that the three numbers stay apart;
// the piston leaves towards the viewer through the cut.
const STAGGER = ["anschluss2", "anschlussY", "anschlussX", "dichtungY", "dichtungX", "kolben", "gehaeuse"];
// Escape paths in mm along the machine's axes (x along the bore, y towards the viewer, z up).
const MOVE = {
  ...MOVE_BASIS,
  anschluss2: [0, 8, 36],
  anschlussY: [26, 20, 0],
  anschlussX: [-30, 18, 0],
  dichtungX: [-3, 28, 25],                       // each ring leaves with the piston but 11 mm above or below its axis, clear of the heads (Ø 8,2)
  dichtungY: [3, 28, 3],
  kolben: [0, 28, 14],
  gehaeuse: [0, 0, 0],
};

const { R, rec, put, gruppe } = zeichner({ P, MOVE });
const NT = normteile({ P, rec, put, gruppe });
const ST = schnittTeile({ P, MOVE, R, rec, put, gruppe, NT });
const { at, L, SV, ring3, umriss, schnittFlaeche, zweiLagen } = ST;
const { beideSeiten } = ST.drehachse({ richtung: "x", mitte: ZA });
const FX = (x0) => G.frameOf([x0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);   // the bore's axis

// --- The hollows of the housing: rectangles (x0, x1, z0, z1) in the cut plane ----------------------
// kind "h": horizontal bore (lit from below), "v": vertical bore (lit from the right)
const HOHLRAUM = [
  [[0, XN0, ZA - R_BOHR, ZA + R_BOHR], "h"],                                   // the through bore, left of the neck (thread bore, head chamber)
  [[XN1, LAENGE, ZA - R_BOHR, ZA + R_BOHR], "h"],                              // and right of it
  [[XN0, XN1, ZA - R_HALS, ZA + R_HALS], "h"],                                 // the neck's bore
  [[XC - R_AB, XC + R_AB, ZA + R_HALS, Z_GEW], "v"],                           // the outlet bore, up from the neck
  [[XC - R_BOHR, XC + R_BOHR, Z_GEW, HOEHE], "v"],                             // port A (thread bore)
  ...ST.loecher(LOCH),                                                         // the two mounting holes, across the block
];
/** The bores of the cut fittings and hoses outside the block (the air inside them is part of the figure). */
const ENDE_AUSSEN = VERSCHRAUBUNG.ring[1] + SCHLAUCH_LAENGE;
const AUSSEN_HOHL = {
  x: [[-ENDE_AUSSEN, 0, ZA - R_AB_ROHR, ZA + R_AB_ROHR], "h"],
  y: [[LAENGE, LAENGE + ENDE_AUSSEN, ZA - R_AB_ROHR, ZA + R_AB_ROHR], "h"],
  a: [[XC - R_AB_ROHR, XC + R_AB_ROHR, HOEHE, HOEHE + ENDE_AUSSEN], "v"],
};

// --- Rooms of air: rectangles painted over the hollows, by what is connected ------------------------------
// X is the left input (bore up to the neck), Y the right one, A the output: the neck's bore, the outlet and its thread bore.
// The page paints them by their pressure; the outer bores of the fittings belong to the same rooms.
const RAUM_RECHTECKE = [
  ["X", [0, XN0, ZA - R_BOHR, ZA + R_BOHR]], ["Y", [XN1, LAENGE, ZA - R_BOHR, ZA + R_BOHR]],
  ["A", [XN0, XN1, ZA - R_HALS, ZA + R_HALS]], ["A", [XC - R_AB, XC + R_AB, ZA + R_HALS, Z_GEW]], ["A", [XC - R_BOHR, XC + R_BOHR, Z_GEW, HOEHE]],
];

/** The thread of the bores that carry one, as faint rings on their far wall (the fittings' stubs hide them while the valve is together). */
function gewindeStriche() {
  const innen = (id, F, s0, s1, r, [x0, x1, z0, z1], span = {}) => {
    const bogen = [];
    for (let s = s0 + 1; s < s1 - 0.4; s += 1.3) bogen.push(G.arcOf(F, s, r, P, { inward: true, ...span }));
    return `<clipPath id="${id}"><path d="${ST.rahmen(x0, x1, z0, z1)}"/></clipPath><g clip-path="url(#${id})">${L(bogen.join(""), { tone: "faint" })}</g>`;
  };
  const BACK_HALF = { from: Math.PI / 2, to: (3 * Math.PI) / 2 };   // y < 0, the kept half: the rings end exactly on the cut plane's edge
  const lang = G.frameOf([0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const gewLaenge = -VERSCHRAUBUNG.gewinde[0];
  return [
    innen("gewinde-aus", G.frameOf([XC, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]), Z_GEW, HOEHE, R_BOHR, [XC - R_BOHR, XC + R_BOHR, Z_GEW, HOEHE]),
    innen("gewinde-links", lang, 0, gewLaenge, R_BOHR, [0, gewLaenge, ZA - R_BOHR, ZA + R_BOHR], BACK_HALF),
    innen("gewinde-rechts", lang, LAENGE - gewLaenge, LAENGE, R_BOHR, [LAENGE - gewLaenge, LAENGE, ZA - R_BOHR, ZA + R_BOHR], BACK_HALF),
  ];
}

// --- The housing ---------------------------------------------------------------------------------------
function gehaeuse() {
  ST.gehaeuseBlock({
    laenge: LAENGE, hoehe: HOEHE, tiefe: TIEFE,
    hohlraeume: HOHLRAUM,
    raeume: ST.raumPfade({ rechtecke: RAUM_RECHTECKE, beideSeiten }),
    // over the air: the threads' rings, the walls of every bore
    oben: [...gewindeStriche(), ST.hohlraumUmriss({ hohlraeume: HOHLRAUM, laenge: LAENGE, hoehe: HOEHE })],
  });
}

// --- The piston: heads, shaft and collar, in one piece -----------------------------------------------------
/** The black of rubber in a section, with a light edge so that it stands out of the strong blue and the tan of the brass. */
const RUBBER_SCHNITT = "fill:#1a1a1c;stroke:#f2f2ee;stroke-width:2.2;stroke-linejoin:round;paint-order:stroke";
/** An edge in the paper's colour round the brass section, so that it stands out of the strong blue in both modes (the tan alone gives 2,8:1 by day, 1,5:1 at night). */
const KANTE_CSS = ".kante-schnitt { fill: none; stroke: var(--anatomy-paper); stroke-width: 1.4; stroke-linejoin: round }";
function kolben() {
  gruppe("kolben");
  const F = FX(0);
  const xh0 = X_BUND - L_BUND / 2, xh1 = X_BUND + L_BUND / 2;
  const obere = [[KOPF_X[0], R_KOPF], [KOPF_X[1], R_KOPF], [KOPF_X[1], R_SCHAFT], [xh0, R_SCHAFT], [xh0, R_BUND], [xh1, R_BUND], [xh1, R_SCHAFT],
    [KOPF_Y[0], R_SCHAFT], [KOPF_Y[0], R_KOPF], [KOPF_Y[1], R_KOPF]];
  const umrissPunkte = [...obere.map(([x, r]) => [x, 0, ZA + r]), ...obere.slice().reverse().map(([x, r]) => [x, 0, ZA - r])];
  put([X_BUND, 0, ZA], zweiLagen([
    schnittFlaeche(umrissPunkte, -1, { ton: "b", strich: "mid" }),
    `<path class="kante-schnitt" d="${umriss(umrissPunkte)}"/>`,
  ].join(""), [
    SV(G.disc(KOPF_X[0], KOPF_X[1], R_KOPF, F, P), { tone: "mid" }),
    SV(G.disc(KOPF_X[1], KOPF_Y[0], R_SCHAFT, F, P), { tone: "mid" }),
    SV(G.disc(xh0, xh1, R_BUND, F, P), { tone: "hi" }),
    SV(G.disc(KOPF_Y[0], KOPF_Y[1], R_KOPF, F, P), { tone: "mid" }),
  ].join("")), [
    rec(A.disc(F, KOPF_X[0], KOPF_X[1], R_KOPF, { name: "kolben.kopfX", ground: true })),
    rec(A.disc(F, KOPF_X[1], KOPF_Y[0], R_SCHAFT, { name: "kolben.schaft", ground: true })),
    rec(A.ring(F, xh0, xh1, R_SCHAFT, R_BUND, { name: "kolben.bund", ground: true })),
    rec(A.disc(F, KOPF_Y[0], KOPF_Y[1], R_KOPF, { name: "kolben.kopfY", ground: true })),
  ], { name: "kolben.schaft", hub: true });
}

// --- The two sealing rings: two cords in the section, a torus once the piston is out ----------------------
/** A ring in a groove of the inner face of a head: `seite` "X" (the face looks right) or "Y" (it looks left). Rides with the piston (data-hub). */
function dichtung(seite) {
  const gr = `dichtung${seite}`;
  gruppe(gr);
  const xf = seite === "X" ? XF_X : XF_Y, zu = seite === "X" ? 1 : -1;   // zu: towards the neck
  const xm = xf + (zu * (VOR - NUT)) / 2;                                // the cord's middle (it fills the groove and stands VOR out of the face)
  const kreis = (dz) => ring3(Array.from({ length: 25 }, (_, i) => [xm + R_SCHNUR * Math.cos((i / 24) * TAU), 0, ZA + dz + R_SCHNUR * Math.sin((i / 24) * TAU)]));
  const nut = (v) => ring3([[xf, 0, ZA + v * (R_DICHT - R_SCHNUR)], [xf - zu * NUT, 0, ZA + v * (R_DICHT - R_SCHNUR)], [xf - zu * NUT, 0, ZA + v * (R_DICHT + R_SCHNUR)], [xf, 0, ZA + v * (R_DICHT + R_SCHNUR)]]);
  const schnitt = [1, -1].map((v) => `<path class="iso-shade" data-shade="0" style="fill:#1a1a1c" d="${nut(v)}"/>`
    + `<path class="iso-shade" data-shade="0" style="${RUBBER_SCHNITT}" d="${kreis(v * R_DICHT)}"/>`).join("");
  const punkte = Array.from({ length: 65 }, (_, i) => [xm, R_DICHT * Math.cos((i / 64) * TAU), ZA + R_DICHT * Math.sin((i / 64) * TAU)]);
  const V = G.viewOf(P);
  const stuecke = tubePieces(punkte, R_SCHNUR, P, { maxLength: 2, spacing: 0.7 }).sort((a, b) => G.dot3(a.mid, V) - G.dot3(b.mid, V));
  put([xm, 0, ZA], zweiLagen(schnitt, `<g class="gummi">${stuecke.map((t) => tubeSvg(t, { tone: "lo" })).join("")}</g>`),
    stuecke.map((t) => A.tube(t.points, t.radii)), { name: `${gr}.schnur`, hub: true });
}

// --- Fittings and hoses ---------------------------------------------------------------------------------------
// The three ports as a table: the fitting, its hose stub and the section of both (the hoses ride with their own fitting).
const PORTS = Object.entries(ANSCHLUESSE).map(([nr, a]) => ({ nr, gruppe: a.piece, name: a.piece, flaeche: a.flaeche, aus: a.aus, raum: a.raum, hohl: AUSSEN_HOHL[nr], schlauchGruppe: a.piece, bezeichnung: a.text }));

// --- Compose ----------------------------------------------------------------------------------------------------
gehaeuse();
ST.anschluesse({ ports: PORTS, wege: WEGE, fitting: G18 });
kolben();
dichtung("X");
dichtung("Y");

ST.pruefeBaugruppen(LEGENDE, STAGGER);
ST.anordnen({
  hintergrund: "gehaeuse.koerper",
  reihe: ["kolben.schaft", "dichtungX.schnur", "dichtungY.schnur"],
  ganzStuecke: ["anschluss2", "anschlussX", "anschlussY"],
});
const ANSICHT = ST.ansicht({ W, H, weite: 0.06 });

const svg = ST.figur({
  W,
  H,
  label:
    "Ein Zweidruckventil mit G1/8-Anschlüssen im Schnitt durch die Mitte: ein Block mit durchgehender Bohrung, in der Mitte ein Hals. Im Hals steckt der Schaft eines Hantelkolbens, "
    + "außerhalb der beiden Halsenden sitzt je ein Kopf mit einem schwarzen Dichtring. Die beiden Eingänge X und Y sitzen an den Enden der Bohrung, der Ausgang A zweigt in der Mitte nach oben ab; "
    + "zwei Bohrungen quer durch den Block dienen der Befestigung.",
});

// --- Air: the ways the particles take, in the cut plane -----------------------------------------------------------
// One route for each input that is open: through the fitting and the thread bore, up between the stub and the head into the thin gap
// round the head (the head is Ø 8,2, the bore Ø 9,6), past the head, down to the neck, through it above the shaft and up the outlet
// to the hose end of port A. A route carries the flow of its own input (signed: when A vents through the open input the particles
// run backwards); the shut input carries none, so no particle stands at its head. The routes run through free air only.
const GAP_Z = ZA + (R_KOPF + R_BOHR) / 2;
const ENDE_X = punktAn("x", ENDE_AUSSEN)[0] + 1;
const ENDE_Y = punktAn("y", ENDE_AUSSEN)[0] - 1;
const ENDE_O = HOEHE + ENDE_AUSSEN - 1;
const X_STUMMEL = -VERSCHRAUBUNG.gewinde[0];                       // where the fitting's threaded stub ends inside the block
const X_LUECKE = (X_STUMMEL + (KOPF_X[0] - M.hub)) / 2;            // between the stub and head X when the piston is at the Y end (X open)
const ROUTE_X = [[ENDE_X, 0, ZA], [X_LUECKE, 0, ZA], [X_LUECKE, 0, GAP_Z], [KOPF_X[1] - M.hub + 0.7, 0, GAP_Z], [XN0 - 1.5, 0, ZA + 2.1], [XC, 0, ZA + 2.1], [XC, 0, Z_GEW], [XC, 0, ENDE_O]];
const spiegel = (route) => route.map(([x, y, z]) => [LAENGE - x, y, z]);
const ROUTEN = { x: ROUTE_X, y: spiegel(ROUTE_X).map((q, i) => (i === 0 ? [ENDE_Y, 0, ZA] : q)) };
const BAHNEN = Object.fromEntries(Object.entries(ROUTEN).map(([name, punkte]) => [name, LU.bahn(punkte, P, k.iso)]));

// --- The page ------------------------------------------------------------------------
const ANZEIGE = anzeigeZeilen(anzeige(neuerZustand(), M)).join("\n");
const P_AUTO = 6;                                    // bar: what the automatic cycle gives an input that is on
const P_MAX = 8;                                     // bar: the sliders' top
const P_VOLL = 6;                                    // bar: from here on a room shows the full strong blue
// The automatic cycle, eight steps (the spec's order): [X, Y] as a share of P_AUTO. Whoever comes last gets through; the smaller pressure wins.
const AUTO_SCHRITTE = [[1, 0], [1, 1], [0, 1], [0, 0], [0, 1], [0.5, 1], [0.5, 0], [0, 0]];

// Where there is air, in mm in the cut plane (x0, x1, z0, z1): what the particles may run through. The browser test reads it.
const links = [[ENDE_X - 1, -VERSCHRAUBUNG.ring[1], ZA - R_SCHLAUCH_INNEN, ZA + R_SCHLAUCH_INNEN], [-VERSCHRAUBUNG.ring[1], X_STUMMEL, ZA - R_AB_ROHR, ZA + R_AB_ROHR],
  [X_STUMMEL, XN0, ZA - R_BOHR, ZA + R_BOHR]];
const LUFTWEGE = [
  ...links, ...links.map(([a, b, c, d]) => [LAENGE - b, LAENGE - a, c, d]),               // both inputs: hose, fitting, thread bore and chamber
  [XN0, XN1, ZA - R_HALS, ZA + R_HALS], [XC - R_AB, XC + R_AB, ZA + R_HALS, Z_GEW],       // the neck and the outlet bore
  [XC - R_AB_ROHR, XC + R_AB_ROHR, Z_GEW, HOEHE + VERSCHRAUBUNG.ring[1]], [XC - R_SCHLAUCH_INNEN, XC + R_SCHLAUCH_INNEN, HOEHE + VERSCHRAUBUNG.ring[1], ENDE_O + 1],
];

// Where the browser test reads the drawn colour of each room: a point of air in the cut plane (mm), clear of every part, on the screen without scrolling.
const MESSPUNKTE = { X: [3, ZA], Y: [LAENGE - 3, ZA], A: [XC, HOEHE + 4] };   // X and Y in the bore of the threaded stubs (clear of the heads), inside the window

const KONSTANTEN = `
const HUB = ${M.hub};
const MESSPUNKTE = ${JSON.stringify(MESSPUNKTE)};
const GEO = ${JSON.stringify({ LAENGE, HOEHE, HUB: M.hub, ZA, XN0, XN1, R_DICHT, R_SCHNUR })};
const LUFTWEGE = ${JSON.stringify(LUFTWEGE)};
const P_AUTO = ${P_AUTO};
const P_VOLL = ${P_VOLL};
const AUTO_SCHRITTE = ${JSON.stringify(AUTO_SCHRITTE)};
const NACHLEUCHTEN = 0.5;   // s: a stream that has fallen silent fades out in this time, so that the short filling of the 50 cm³ can be seen`;

// What only the dual pressure valve knows: the piston's slide, the tones of the three rooms, the two routes of the particles, the
// two sliders and the eight-step cycle. The frame, the readout, the automatic button, the slow motion, the half sections and
// the handle of the browser test are figur/schnittseite.mjs.
const eigenes = `
// --- the model drives everything -------------------------------------------
const zustand = neuerZustand();
let wunschX = 0;                      // bar, what the sliders say
let wunschY = 0;
let autoIndex = 0;

const koerperTeile = Array.from(svg.querySelectorAll("[data-hub]"));
const reglerX = document.getElementById("druck-x");
const reglerY = document.getElementById("druck-y");
const wertX = document.getElementById("druck-x-wert");
const wertY = document.getElementById("druck-y-wert");

// The automatic cycle: step 0 is "X on"; every click that switches it on starts there.
function autoSetzen(i) {
  autoIndex = i;
  wunschX = AUTO_SCHRITTE[i][0] * P_AUTO;
  wunschY = AUTO_SCHRITTE[i][1] * P_AUTO;
}
function seiteAutoStart() { autoSetzen(0); }
function seiteAutoSchritt() { autoSetzen((autoIndex + 1) % AUTO_SCHRITTE.length); zeichneBedienung(); }

function seiteBedienung() {
  if (reglerX.value !== String(wunschX)) reglerX.value = String(wunschX);
  if (reglerY.value !== String(wunschY)) reglerY.value = String(wunschY);
  wertX.textContent = komma(wunschX.toFixed(1)) + " bar";
  wertY.textContent = komma(wunschY.toFixed(1)) + " bar";
}
reglerX.addEventListener("input", () => { wunschX = reglerX.valueAsNumber; bedient(true); });
reglerY.addEventListener("input", () => { wunschY = reglerY.valueAsNumber; bedient(true); });

// The piston slides towards Y as s grows (s = 0 is the drawn rest: X shut); it stands home while the valve is taken apart.
const hubMarke = (anteil) => (zustand.s * HUB * anteil).toFixed(3);
function hubStellen(anteil) {
  const dx = -zustand.s * HUB * anteil;
  const t = Math.abs(dx) > 1e-4 ? translateAlong(P, [dx, 0, 0]) : null;
  for (const el of koerperTeile) { if (t) el.setAttribute("transform", t); else el.removeAttribute("transform"); }
}

// A room's tone follows its pressure: pale blue when it is vented, the strong blue from P_VOLL on, a mixture between.
const rauTon = (F, p) => mische(F.abluft, F.druck, Math.min(1, Math.max(0, (p - AUSSEN) / P_VOLL)));
// A stream is shown by the model's flow through its input (u: its share of the catalogue flow, vz: its direction); when the flow has
// died away the picture lets it fade out in NACHLEUCHTEN, because the 50 cm³ fill within a few milliseconds.
const nachFluss = { x: { u: 0, vz: 1 }, y: { u: 0, vz: 1 } };
const nachGlanz = (a, q, dt) => {
  const abgeklungen = Math.max(0, a.u - dt / NACHLEUCHTEN);
  const u = Math.min(1, Math.abs(q) / ZK_1_8.qn);
  if (u > 0 && u >= abgeklungen) { a.u = u; a.vz = q < 0 ? -1 : 1; } else a.u = abgeklungen;
};
const spitze = { x: 0, y: 0 };         // l/min, signed: the largest flow through each input in the frame's slices
function zeichneLuft(dm, dt) {
  const F = luftFarben();
  const q = durchfluss(zustand, ZK_1_8);
  // the largest flow of this frame's slices counts: the chamber fills within a few ms, a frame is longer
  nachGlanz(nachFluss.x, Math.abs(spitze.x) > Math.abs(q.x) ? spitze.x : q.x, dt);
  nachGlanz(nachFluss.y, Math.abs(spitze.y) > Math.abs(q.y) ? spitze.y : q.y, dt);
  spitze.x = 0;
  spitze.y = 0;
  const ton = { X: rauTon(F, zustand.pX), Y: rauTon(F, zustand.pY), A: rauTon(F, zustand.pA) };
  // a stream shows the pressure of where its air comes from: its input, or the chamber while A vents through the input
  const farbe = Object.assign({}, ton, { x: nachFluss.x.vz >= 0 ? ton.X : ton.A, y: nachFluss.y.vz >= 0 ? ton.Y : ton.A });
  setzeRaumFarben(farbe);
  luftStroeme(dt, farbe, { x: nachFluss.x.vz * ZK_1_8.qn * nachFluss.x.u, y: nachFluss.y.vz * ZK_1_8.qn * nachFluss.y.u });
}

const anzeigeText = () => anzeigeZeilen(anzeige(zustand, ZK_1_8)).join("\\n");
function modellSchritt(dm) {
  const teile = 8;
  for (let i = 0; i < teile; i += 1) {
    schritt(zustand, ZK_1_8, dm / teile, { pX: absolut(wunschX), pY: absolut(wunschY) });
    const q = durchfluss(zustand, ZK_1_8);
    if (Math.abs(q.x) > Math.abs(spitze.x)) spitze.x = q.x;
    if (Math.abs(q.y) > Math.abs(spitze.y)) spitze.y = q.y;
  }
}

// The symbol beside the card: the piston, and every part in the tone of its pressure.
const symbolTon = (p) => (p - AUSSEN > 0.5 ? "stark" : "blass");
function zeichneStets() {
  for (const sym of symbole) zweidruckSymbolStellen(sym, { s: zustand.s, x: symbolTon(zustand.pX), y: symbolTon(zustand.pY), ausgang: symbolTon(zustand.pA) });
}

// A handle for the browser test and for screenshots.
figurStarten({
  MASSE: ZK_1_8,
  geometrie: GEO,
  luftwege: LUFTWEGE,
  messpunkte: MESSPUNKTE,
  bahn: (name) => stroeme[name].bahn,${SS.BILD_HILFEN}
  P_AUTO,
  modell: () => zustand,
  wunsch: () => [wunschX, wunschY],
  zeitlupe: () => zeitlupe,
  autoSchritt: () => autoIndex,
  // the two input pressures in bar (gauge), the model settled at once: the picture of a state at rest, no particles
  stelle(pX, pY) {
    stelleFest();
    wunschX = pX;
    wunschY = pY;
    zustand.pX = absolut(pX);
    zustand.pY = absolut(pY);
    for (let i = 0; i < 60; i += 1) schritt(zustand, ZK_1_8, 0.05, { pX: zustand.pX, pY: zustand.pY });
    nachFluss.x.u = 0;
    nachFluss.y.u = 0;
    spitze.x = 0;
    spitze.y = 0;
    zeichneBedienung();
    zeichneModell(0, 0);
    zeichneStets();
    run();
  },
  // the same as the sliders do: the pressures change and the model runs on (the cycle stops)
  schalte(pX, pY) {
    stoppeAuto();
    wunschX = pX;
    wunschY = pY;
    bedient(false);
  },
});
`;

const live = SS.lebendSkript({
  wurzel: WURZEL, P, MOVE, STAGGER, ansicht: ANSICHT, LEGENDE, BAHNEN, SEITE_VON: { x: "x", y: "y" },
  ANZAHL: Object.fromEntries(Object.entries(BAHNEN).map(([name, b]) => [name, Math.max(6, Math.round(b.gesamt / 24))])),
  VORNE: Object.keys(BAHNEN),                          // the streams run in front of everything: the fittings' bores are painted over the housing
  SKALA: { tempo: 0.25, tempoMax: 160, bezug: M.qn },
  AUTO_TAKT: 0.3,                                      // model seconds: at the start's slow motion 1/10 that is 3 s a step
  raumDeckung: 0.97,
  modelle: ["figur/ventil.mjs", "figur/zweidruckventil.mjs"],
  symbole: [ZWEIDRUCK_SYMBOL_LAUFZEIT],
  konstanten: KONSTANTEN,
  eigenes,
});

const regler = (id, text, beschreibung) => SS.regler(schieber(id, text, { min: 0, max: P_MAX, step: 0.5, wert: 0, einheit: " bar", beschreibung, stellen: 1 }));
const LEISTE = SS.leiste(
  regler("druck-x", "Eingang X", "Druck am Eingang X in bar") + regler("druck-y", "Eingang Y", "Druck am Eingang Y in bar"),
  { zeitlupe: 10 });

const INFO = "Stelle die beiden Eingänge ein oder lass die Automatik laufen: Der höhere Druck presst seinen Kopf auf das Halsende und sperrt diesen Eingang; der niedrigere Eingang gibt seine Luft an A. "
  + "Das kräftige Blau steht unter Druck, das blasse ist drucklos. Ein Klick auf einen Legendeneintrag hebt die Baugruppe hervor.";

const BEIFIGUR = SS.schaltzeichenBlock({
  svg: zweidruckventilSymbol({ feld: 60 }).svg,
  text: "Das Rechteck ist das Gehäuse, der waagerechte Strich mit den zwei Wänden der Hantelkolben. "
    + "Beide Eingänge tragen die 1, der Ausgang die 2. Der Kolben liegt am Eingang mit dem höheren Druck und sperrt ihn; der andere Eingang ist offen und färbt den Weg zu A. "
    + "Die Teile des Symbols zeigen nur zwei Töne: kräftig ab 0,5 bar, sonst blass; die Zeichnung daneben mischt die Töne nach dem Druck.",
});

// --- The prose underneath ---------------------------------------------------------------------------
const bar = (x) => absolut(x);
const Q1 = durchfluss({ s: 0, pX: bar(0), pY: bar(6), pA: bar(5) }, M).gesamt;      // 1 bar over the open input Y: the catalogue's point
const Q6 = durchfluss({ s: 0, pX: bar(6), pY: bar(6), pA: bar(0) }, M).gesamt;      // 6 bar over the open input: the model's line, far beyond the catalogue's point
const ms = Math.round(M.schaltzeit * 1000);
const LESETEXT = `<div class="lesetext">
<h2>Was man sieht</h2>
<p>Das Zweidruckventil ist durch seine Mitte aufgeschnitten, nachgezeichnet nach einem Schnittmodell von Bosch und mit den Daten des Festo-Ventils ZK-1/8-B.
Ein Block aus Aluminium (40 mm lang, 16 mm tief, 32 mm hoch, Katalog) hat eine <strong>durchgehende Bohrung</strong>. An ihren beiden Enden sitzen die zwei <strong>Eingänge X und Y</strong>, beide mit der Ziffer <strong>1</strong>; in der Mitte der Bohrung ragt ein kurzer <strong>Hals</strong> nach innen, und von ihm zweigt nach oben der <strong>Ausgang A</strong> mit der Ziffer <strong>2</strong> ab.
Durch den Hals steckt der <strong>Hantelkolben</strong>: ein dünner Schaft, und außerhalb der beiden Halsenden je ein <strong>Kopf</strong> mit einem schwarzen <strong>Dichtring</strong> auf der Innenseite. Immer liegt ein Kopf mit seinem Ring auf dem Ende des Halses, der andere ist abgehoben.
Quer durch den Block gehen zwei Bohrungen zur Befestigung. Das Gewinde G1/8 an den drei Anschlüssen und die Maße des Blocks sind Katalogwerte. Alles im Inneren ist nachgezeichnet und geschätzt: die Köpfe, der Hals, der Schaft (im Foto aus Messing; beim Festo-Ventil ist das nicht belegt) und der Hub, der in der Zeichnung mit ${M.hub} mm größer ist als er ist.
Wie der Kolben in den Block kommt, zeigt das Foto nicht; die Figur zeichnet ihn als ein Teil.</p>

<h2>UND: die Wahrheitstabelle</h2>
<p>Nur wenn an <em>beiden</em> Eingängen Druck steht, kommt am Ausgang Druck an. Steht nur an einem Eingang Druck oder an keinem, bleibt der Ausgang drucklos. „1“ heißt unter Druck, „0“ drucklos.</p>
<table class="wahrheit">
<caption>Wahrheitstabelle des Zweidruckventils (UND), im Modell</caption>
<thead><tr><th scope="col">Eingang X (1)</th><th scope="col">Eingang Y (1)</th><th scope="col">Ausgang A (2)</th></tr></thead>
<tbody>
<tr><td>0</td><td>0</td><td>0</td></tr>
<tr><td>1</td><td>0</td><td>0</td></tr>
<tr><td>0</td><td>1</td><td>0</td></tr>
<tr><td>1</td><td>1</td><td>1</td></tr>
</tbody>
</table>
<p>Die Automatik spielt diese Fälle in acht Schritten durch: X an, Y dazu, X aus, beide aus, Y an, X dazu (mit dem kleineren Druck), Y aus, beide aus. Mit den zwei Reglern stellst du jeden Fall selbst ein.</p>

<h2>Der Kolben: warum der höhere Druck den eigenen Eingang schließt</h2>
<p>Der Druck an einem Eingang drückt auf die Außenseite <strong>seines</strong> Kopfes und schiebt den ganzen Kolben in Richtung des anderen Eingangs: Der Dichtring seines Kopfes legt sich auf das Halsende, dieser Eingang ist <strong>zu</strong>. Der Kolben hebt dabei den anderen Kopf von seinem Sitz ab, dieser Eingang ist <strong>offen</strong> und gibt seine Luft durch den Hals an A. Bei verschiedenen Drücken gewinnt der höhere: Er sperrt seinen eigenen Eingang, und A bekommt den <strong>kleineren</strong> Druck, zum Beispiel X mit 6 bar und Y mit 3 bar: A bekommt 3 bar.
Kommen die Signale zeitlich versetzt und sind dann gleich hoch, bleibt der Kolben, wo er ist: Das Signal, das <strong>zuletzt</strong> kam, ist der offene Eingang und bestimmt den Ausgang.
Im Modell wechselt der Kolben erst ab ${komma(M.schaltdruck, 2)} bar Druckunterschied (angenommen: Haftreibung und Trägheit) und braucht ${ms} ms von Sitz zu Sitz (angenommen); die Zeitlupe (bis 1/50) dehnt diese ${ms} ms auf ${komma(ms * 50 / 1000, 1)} s und macht den Weg des Kolbens sichtbar.</p>
<p>Warum bleibt A bei <strong>nur einem</strong> Signal drucklos? Dann ist der Eingang ohne Druck der offene, und A hängt über ihn an dessen Leitung: Was an A noch steht, entweicht durch diesen Eingang, zum Beispiel durch den unbetätigten Taster. <strong>„Gesperrt“ heißt nicht „drucklos“:</strong> Der gesperrte Eingang steht unter Druck, sein Kopf lässt nur nichts zu A durch; die Farbe der Leitung zeigt seinen Druck.</p>

<h2>Wozu das gut ist</h2>
<p>Das Zweidruckventil ist das <strong>UND-Glied</strong> der Pneumatik und dient vor allem der <strong>Verriegelung</strong>: Ein Zylinder soll nur fahren, wenn Taster 1 <em>und</em> Taster 2 gedrückt sind (Zweihandschaltung) oder wenn der Taster gedrückt <em>und</em> die Schutztür zu ist. Jede Bedingung ist ein Signal; erst wenn beide da sind, kommt eines durch.
Das Gegenstück ist das <a href="../Wechselventil/">Wechselventil</a> (ODER): gleiche Bauform, aber dort sperrt der höhere Druck den <em>anderen</em> Eingang, und A bekommt den höheren Druck. Wie ein einzelnes Rückschlagventil nur in eine Richtung öffnet, zeigt die Seite zum <a href="../Rueckschlagventil/">Rückschlagventil</a>, und wie ein Schnellentlüftungsventil den Abluftweg verkürzt, die Seite zum <a href="../Schnellentlueftungsventil/">Schnellentlüftungsventil</a>. Das Ventil darf nach Datenblatt in beliebiger Lage eingebaut werden.</p>
<p class="formel">
Offener Eingang, ${komma(1, 0)} bar Druckabfall zum Ausgang: <strong>${Q1} l/min</strong> (Katalog und Datenblatt: Normnenndurchfluss)<br>
gesperrter Eingang: <strong>0 l/min</strong> in beide Richtungen
</p>
<p class="hinweis">Alle Zahlen kommen aus dem Modell, das auch den Kolben und die Farben bewegt. Aus Katalog und Datenblatt (Festo 6680) stammen nur ${M.qn} l/min bei ${komma(M.bezugsDp, 0)} bar Druckabfall, G1/8, ${komma(M.nennweite, 1)} mm Nennweite, 1 bis 10 bar Betriebsdruck (die Regler gehen bis ${P_MAX} bar), das Gewicht von 45 g und die Werkstoffe (Aluminium eloxiert, NBR).
Alles andere ist angenommen: Der Durchfluss wächst im Modell linear mit dem Druckabfall (bei 6 bar Druckabfall wären das ${Q6} l/min, ein echtes Ventil drosselt dann ab), die ${komma(M.volumen2 / 1000, 0)} cm³ hinter dem Ausgang, der Schaltdruck und die Schaltzeit.
Schlägt der Kolben um, weil der höhere Druck wechselt, leckt A im Modell kurz durch den noch offenen Eingang, bevor der Kopf aufliegt; ob ein echtes Ventil das zeigt, ist nicht belegt. Die Teilchen sind nur beim Füllen und Entlüften zu sehen, das im Modell nach wenigen Millisekunden vorbei ist; die Zeichnung lässt sie ${komma(0.5, 1)} s nachleuchten.</p>
<a class="zurueck" href="../">← Zurück zur Übersicht</a>
</div>`;

const EIGENES_CSS = `${VS.CSS}\n.kammer { opacity: .97 }\n${ZWEIDRUCK_SYMBOL_CSS}\n${SS.CSS}\n${SS.GUMMI_CSS}\n${SS.TABELLE_CSS}\n${KANTE_CSS}`;
SS.seiteSchreiben({
  ziel: ZIEL,
  css: EIGENES_CSS,
  titel: "Zweidruckventil – Pneumatik",
  kartenTitel: "Zweidruckventil",
  hinweis: "Eingänge, Automatik, Zeitlupe, zerlegen",
  anzeige: ANZEIGE,
  schluessel: [
    { mark: "blue", label: "Kräftiges Blau: Druckluft unter Druck" },
    { mark: "dotted", label: "Blasses Blau: drucklos; dazwischen Mischtöne nach dem Druck" },
    { mark: "lit", label: "Hantelkolben – der Kopf am gesperrten Eingang liegt auf dem Hals" },
    { mark: "dim", label: "Alle Teile sind durch die Mitte aufgeschnitten; Hub und Spalt sind überhöht" },
  ],
  caption: "Zweidruckventil, G1/8 (Vorbild Festo ZK-1/8-B), im Schnitt durch die Mitte: Der höhere Druck presst den Kopf seiner Seite aufs Halsende und sperrt diesen Eingang; die Luft des niedrigeren Eingangs strömt durch den Hals nach A.",
  svg,
  leiste: LEISTE,
  legende: LEGENDE,
  infoText: INFO,
  lesetext: LESETEXT,
  laufzeit: live,
  buehneLabel: "Zweidruckventil im Schnitt: Hals, Hantelkolben, Dichtringe und Baugruppen",
  beiFigur: BEIFIGUR,
});

ST.ende({
  ziel: ZIEL,
  mitte: ANSICHT.MITTE,
  view1: ANSICHT.VIEW1,
  allow: [
    // The piston and its rings stand in the half-cut bore of the housing: the cut face is in front of their back half
    // and behind their front half, so no drawing order is right. The housing is drawn first and its
    // hollows are painted over the cut face, which is what the eye expects.
    ["gehaeuse.koerper", "kolben.*"], ["gehaeuse.koerper", "dichtungX.*"], ["gehaeuse.koerper", "dichtungY.*"],
    ["kolben.*", "dichtungX.*"], ["kolben.*", "dichtungY.*"], ["dichtungX.*", "dichtungY.*"],
    ["gehaeuse.koerper", "anschlussX.*"], ["gehaeuse.koerper", "anschlussY.*"], ["gehaeuse.koerper", "anschluss2.*"],
  ],
  crowd: [],
  // The section of a whole fitting with its hose stub hangs on the stub's item; the other parts of the fitting
  // and the hose have bodies of their own. The piston's and the rings' sections hang on their items the same way.
  cover: ["anschlussX.gewinde", "anschlussY.gewinde", "anschluss2.gewinde", "dichtungX.schnur", "dichtungY.schnur", "kolben.schaft"],
});
