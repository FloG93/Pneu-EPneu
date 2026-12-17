// Drawing helpers for the standard parts every pneumatic figure has: cut
// faces, threads, hose fittings, silencers, screws, hoses and compression
// springs. None of them knows a component; the build script of a figure hands
// in what they need and keeps its own dimensions.
//
// Pure helpers (no projection needed), exported by name:
//   hermite(p0, d0, p1, d1, n)      smooth hose path between two points
//   stummel(p0, aus, p1, ende, g)   hose stub cut off in the air
//   sechskant(r)                    hexagon outline for a prism
//   federPruefen(feder, hub, res)   throws when the spring would go solid
//   SCHNITT_TON, SCHNITT_CSS        the one tone of every cut face
//
// Everything that draws needs the projection P, the recorder and the "put"
// function of the build script, so it comes from a factory without any global
// state:
//   const NT = normteile({ P, rec, put, gruppe });
//     P        projection of the figure
//     rec      recorder.solid, to register shapes for the audit
//     put      put(pos, svg, shapes, extra) of the build script
//     gruppe   gruppe(name) sets the drawing group the next put belongs to
//   NT.flach(punkte, normale)            outer face shaded by its normal
//   NT.schnitt(punkte)                   cut face (SCHNITT_TON, data-schnitt)
//   NT.schraubenkopf(F, s0, s1, r)       hexagon-socket screw head
//   NT.gewinde(F, s0, s1, r)             threaded stub, thread as rings
//   NT.verschraubung(F, D, gruppe, name, ort, rGewinde)
//        push-in fitting D = { gewinde, sechskant, rS, koerper, rK, ring, rR };
//        ort([a, b]) gives the middle of a range along the axis; with D.muffe = { rIn } the
//        range `gewinde` is a plain sleeve of the outer radius rGewinde for an external thread
//   NT.stecknippel(F, D, gr, name, ort, rStummel)
//        plug-in nipple for a hose, as the plate modules carry it: an insert in the port's bore, a collar, a short barbed nipple;
//        D = STECKNIPPEL_PK3.masse (insert, collar and nipple ranges and radii along the port axis)
//   NT.einstellschraube(F, D, gr, name, ort, extra)
//        adjusting screw with a needle tip (F's origin is the tip, s along the screw): thread, collar, slotted head; D = EINSTELLSCHRAUBE
//   NT.schutzkappe(F, D, gr, name, ort, extra)   (extra is merged into the options of put, e.g. { hub: true })
//        the protective cap over the screw's head; D = SCHUTZKAPPE
//   NT.schalldaempfer(F, D, nr, ort, rGewinde)
//        silencer D = { gewinde, sechskant, rS, hals, rH, sinter, rD, kuppe }
//   NT.druckfeder(F, fa, fb, feder)      coil of a compression spring as one
//        <g data-federx> per tube piece, back to front; feder = { draht,
//        windungen, rWindung, stueck? (longest piece of the wire in mm, default 4: a small spring needs a smaller one to look round) }; with { teilen: true } it returns { hinten, vorn }:
//        the pieces behind the spring's axis and the pieces in front of it, for a
//        spring around a rod that has to be drawn between the two halves

import * as k from "../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../.claude/skills/anatomy/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../.claude/skills/anatomy/kit/tube.mjs";
import * as A from "../.claude/skills/anatomy/kit/audit.mjs";
import * as SCH from "./schnitt.mjs";

const TAU = Math.PI * 2;

/** A smooth hose between two points, leaving and arriving along the given tangents. */
export function hermite(p0, d0, p1, d1, n = 30) {
  const punkte = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    punkte.push([0, 1, 2].map((j) => h00 * p0[j] + h10 * d0[j] + h01 * p1[j] + h11 * d1[j]));
  }
  return punkte;
}

/**
 * A hose stub cut off in the air: a short straight piece out of the fitting,
 * so its end sits flush in the collet, then a gentle curve to the cut.
 */
export function stummel(p0, aus, p1, ende, gerade = 6) {
  const a0 = p0.map((v, j) => v + aus[j] * gerade);
  const laenge = Math.hypot(...p1.map((v, j) => v - a0[j]));
  return [p0, ...hermite(a0, aus.map((v) => v * laenge), p1, ende.map((v) => v * laenge), 24)];
}

/** The outline of a hexagon (a nut or a fitting's flats), corner first at 30°. */
export const sechskant = (r) => Array.from({ length: 6 }, (_, i) => [r * Math.cos((i * Math.PI) / 3 + Math.PI / 6), r * Math.sin((i * Math.PI) / 3 + Math.PI / 6)]);

/**
 * A cut face: where the saw went through the material. One tone for every
 * cut face of the figure, so the section reads as one plane; `data-schnitt`
 * lets the page give it its own colour.
 */
export const SCHNITT_TON = 3;

/**
 * The cut faces' own tone, one calm warm grey per mode: darker than every
 * outer face in light, lighter than them in dark, ≥ 3:1 against the paper in
 * both. The data-shade above is only the fallback without this rule.
 */
export const SCHNITT_CSS = `
.iso { --schnitt: #8a877f }
.iso[data-theme="light"] { --schnitt: #8f8c85 }
.iso-svg .iso-shade[data-schnitt] { fill: var(--schnitt) }
`;

/**
 * The spring has to compress by the full stroke without going solid: at full
 * stroke its length must stay above the block length (n + 1)·d. `feder` is
 * { laenge (at rest), draht, windungen }; returns the report line, throws if
 * the reserve is missed.
 */
export function federPruefen(feder, hub, reserve) {
  const gespannt = feder.laenge - hub;
  const block = (feder.windungen + 1) * feder.draht;
  const text = `Feder: ${feder.laenge.toFixed(2)} mm in Ruhe, ${gespannt.toFixed(2)} mm bei vollem Hub, Blocklänge `
    + `(${feder.windungen} + 1) · ${feder.draht} = ${block.toFixed(2)} mm, Reserve ${(gespannt - block).toFixed(2)} mm`;
  if (gespannt < block + reserve) {
    throw new Error(`Feder geht auf Block: ${text} (verlangt ≥ ${reserve} mm)`);
  }
  return text;
}

/**
 * The standard G1/4 push-in fitting (Steckverschraubung) every pneumatic page draws, with the hose stub
 * it carries: dimensions along the port axis (s from the housing's face outward), the radius of its
 * threaded stub, of the hose and its bore, and the walls it shows in a section (`schnitt`:
 * [[s0, s1], rIn, rAus, hatching direction]). Annahme: sizes estimated, the same on every page.
 * `kurz` gives a compact one (hexagon 3,5, body to 8, collar to 9,5 mm, hose stub 3 mm) for a page whose
 * fittings should frame the valve and not dominate it.
 */
function steckverschraubungG14(kurz) {
  const rPort = 6.5;                                // G1/4 thread bore, outside Ø 13.2
  const rStummel = rPort - 0.2;                     // the threaded stub, clear of the thread
  const [hex, koerper, ring] = kurz ? [3.5, 8, 9.5] : [4.5, 11, 12.5];
  return {
    rPort, rStummel, rSchlauch: 4, rSchlauchInnen: 3, schlauchLaenge: kurz ? 3 : 8,
    masse: { gewinde: [-12, 0], sechskant: [0, hex], rS: 7.6, koerper: [hex, koerper], rK: 6, ring: [koerper, ring], rR: 5.2 },
    schnitt: [
      [[-12, 0], 4, rStummel, 1],                   // the threaded stub, in the thread bore
      [[0, hex], 4, 6.6, -1],                       // the hexagon (across the flats at the cut)
      [[hex, koerper], 4, 6, 1],                    // the body
      [[koerper, ring], 4, 5.2, -1],                // the release collar
    ],
  };
}
export const STECKVERSCHRAUBUNG_G14 = steckverschraubungG14(false);
export const STECKVERSCHRAUBUNG_G14_KURZ = steckverschraubungG14(true);

/**
 * The compact fitting scaled to a smaller thread: every radius and length along the port axis times `faktor`, rounded to 0,05 mm (the hose to 0,1 mm); the
 * hose stub keeps its length (`schlauchLaenge`) and the threaded stub the length `gewinde`. For G1/8 the factor is 0,74: the thread's
 * outside diameter 9,73 mm over G1/4's 13,16 mm. Annahme, like the G1/4 fitting: sizes scaled, not taken from a catalogue.
 */
function steckverschraubungSkaliert(basis, faktor, gewinde) {
  const r = (v) => Math.round((v * faktor) / 0.05) * 0.05;
  const q = (v) => Math.round(v * 100) / 100;
  const m = basis.masse;
  const hex = q(r(m.sechskant[1])), koerper = q(r(m.koerper[1])), ring = q(r(m.ring[1]));
  const r1 = (v) => q(Math.round((v * faktor) / 0.1) * 0.1);   // the hose: a tenth of a millimetre
  const rPort = q(r(basis.rPort)), rStummel = q(rPort - 0.2), rIn = r1(basis.rSchlauch);
  return {
    rPort, rStummel, rSchlauch: rIn, rSchlauchInnen: r1(basis.rSchlauchInnen), schlauchLaenge: basis.schlauchLaenge,
    masse: { gewinde: [-gewinde, 0], sechskant: [0, hex], rS: q(r(m.rS)), koerper: [hex, koerper], rK: q(r(m.rK)), ring: [koerper, ring], rR: q(r(m.rR)) },
    schnitt: [
      [[-gewinde, 0], rIn, rStummel, 1],
      [[0, hex], rIn, q(r(6.6)), -1],
      [[hex, koerper], rIn, q(r(m.rK)), 1],
      [[koerper, ring], rIn, q(r(m.rR)), -1],
    ],
  };
}
/** The compact push-in fitting G1/8 (ZK-1/8-B: 1/8 inch ports): the G1/4 one scaled by 0,74, threaded stub 8 mm. */
export const STECKVERSCHRAUBUNG_G18_KURZ = steckverschraubungSkaliert(STECKVERSCHRAUBUNG_G14_KURZ, 0.74, 8);

/**
 * The plug-in nipple for plastic hose PK-3 (Festo plate modules): a short insert that sits in the port's bore (Ø 4,4, the catalogue's D1), a
 * collar on the face, a barbed nipple the hose is pushed onto. `art` tells `schnittTeile.anschluesse` which drawing to use; the hose
 * (Ø 3 outside, Ø 2 inside, PK-3) starts at `schlauchStart` and is cut off `schlauchLaenge` further. Annahme: the insert's and the nipple's
 * sizes are estimated from the catalogue's picture (page 5), the same on every page.
 */
export const STECKNIPPEL_PK3 = {
  art: "stecknippel",
  rPort: 2.2, rStummel: 2.1, rSchlauch: 1.5, rSchlauchInnen: 1, schlauchLaenge: 9, schlauchStart: 3.2,
  masse: { einsatz: [-3.5, 0], bund: [0, 1], rB: 3, nippel: [1, 3.2], rN: 1, rippe: [2.2, 3.2], rR: 1.5 },
  schnitt: [
    [[-3.5, 0], 0.7, 2.1, 1],                       // the insert, in the port's bore
    [[0, 1], 0.7, 3, -1],                           // the collar
    [[1, 3.2], 0.7, 1, 1],                          // the nipple's wall
  ],
};

/**
 * The adjusting screw of the throttle (a needle valve): a needle tip, a thread, a collar over the housing's face and a slotted head.
 * `profil` is (s, r) from the tip (s = 0) to the end of the thread at s = `flaeche` where the housing's face lies; the collar and the head stand
 * above it. Annahme: the sizes are estimated (the catalogue shows only the cap, page 5: D3 M10×1 is the cap's thread).
 */
export const EINSTELLSCHRAUBE = {
  flaeche: 17.2,
  profil: [[0, 0.3], [3.7, 1.4], [9.2, 1.4], [9.2, 2.4], [17.2, 2.4]],
  gewinde: [9.8, 17.2], rGewinde: 2.4,
  bund: [17.2, 18.4], rBund: 3.4,
  kopf: [18.4, 23.2], rKopf: 2.4,
  schlitz: 0.4,
};

/** The protective cap that closes the screw's head: a cup, outer radius `rAussen`, wall `wand`, its mouth on the housing's face (s = `s0`). Annahme: sizes estimated, the catalogue shows it only in its section picture. */
export const SCHUTZKAPPE = { s0: 17.2, s1: 25.7, rAussen: 5.0, wand: 0.7, decke: 1.2 };

export function normteile({ P, rec, put, gruppe }) {
  const at = (p) => k.iso(p, P);
  const V = G.viewOf(P);
  const SV = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const ring3 = (punkte) => SCH.pfad(punkte.map(at));

  /** A flat outer face, shaded by its normal like every solid of the kit. */
  const flach = (punkte, normale) => SCH.flaeche(punkte.map(at), normale, P);

  const schnitt = (punkte) => `<path class="iso-shade" data-shade="${SCHNITT_TON}" data-schnitt="" d="${ring3(punkte)}"/>`;

  function schraubenkopf(F, s0, s1, r) {
    const sechs = Array.from({ length: 6 }, (_, i) => [0.42 * r * Math.cos((i * Math.PI) / 3), 0.42 * r * Math.sin((i * Math.PI) / 3)]);
    const innen6 = sechs.map(([u, v]) => k.iso(G.add3(G.add3(G.pointOf(F, s1, 0, 0), G.mul3(F.u, u)), G.mul3(F.v, v)), P));
    return [
      SV(G.disc(s0, s1, r, F, P), { tone: "mid" }),
      `<path class="iso-shade" data-shade="0" d="${SCH.pfad(innen6)}"/>`,
      L(SCH.pfad(innen6), { tone: "mid" }),
    ].join("");
  }

  /** A threaded stub inside a half-cut hole: whole, with its thread as rings. */
  function gewinde(F, s0, s1, r) {
    const ringe = [];
    for (let s = s0 + 1; s < s1 - 0.4; s += 1.3) ringe.push(G.arcOf(F, s, r, P));
    return SV(G.disc(s0, s1, r, F, P), { tone: "mid", inner: L(ringe.join(""), { tone: "faint" }) });
  }

  function verschraubung(F, D, gr, name, ort, rGewinde) {
    gruppe(gr);
    // With `D.muffe = { rIn }` the fitting does not screw into a port: it is a sleeve of the outer radius `rGewinde` that
    // is screwed onto an external thread of the radius `rIn` (a plain sleeve, no thread rings, recorded as a ring).
    const muffe = D.muffe;
    put(ort(D.gewinde), muffe ? SV(G.disc(D.gewinde[0], D.gewinde[1], rGewinde, F, P), { tone: "mid" }) : gewinde(F, D.gewinde[0], D.gewinde[1], rGewinde),
      [rec(muffe
        ? A.ring(F, D.gewinde[0], D.gewinde[1], muffe.rIn, rGewinde, { name: `${name}.gewinde` })
        : A.disc(F, D.gewinde[0], D.gewinde[1], rGewinde, { name: `${name}.gewinde` }))],
      { name: `${name}.gewinde` });
    const hx = sechskant(D.rS);
    put(ort([D.sechskant[0], D.ring[1]]), [
      SV(G.prismOf(F, hx, D.sechskant[0], D.sechskant[1], P), { tone: "mid" }),
      SV(G.disc(D.koerper[0], D.koerper[1], D.rK, F, P), { tone: "hi" }),
      SV(G.disc(D.ring[0], D.ring[1], D.rR, F, P), { tone: "hi" }),
      L(G.circleOf(F, D.ring[1], D.rR - 0.9, P), { tone: "faint" }),
    ].join(""), [
      rec(A.prism(F, hx, D.sechskant[0], D.sechskant[1], { name: `${name}.sechskant` })),
      rec(A.disc(F, D.koerper[0], D.koerper[1], D.rK, { name: `${name}.koerper` })),
      rec(A.disc(F, D.ring[0], D.ring[1], D.rR, { name: `${name}.ring` })),
    ], { name: `${name}.koerper` });
  }

  /** The plug-in nipple of a plate module: insert in the bore, collar, barbed nipple (the hose is pushed onto the barb, which the cut of the hose shows). */
  function stecknippel(F, D, gr, name, ort, rStummel) {
    gruppe(gr);
    put(ort(D.einsatz), gewinde(F, D.einsatz[0], D.einsatz[1], rStummel),
      [rec(A.disc(F, D.einsatz[0], D.einsatz[1], rStummel, { name: `${name}.gewinde` }))], { name: `${name}.gewinde` });
    put(ort([D.bund[0], D.nippel[1]]), [
      SV(G.disc(D.bund[0], D.bund[1], D.rB, F, P), { tone: "hi" }),
      SV(G.disc(D.nippel[0], D.nippel[1], D.rN, F, P), { tone: "mid" }),
      SV(G.disc(D.rippe[0], D.rippe[1], D.rR, F, P), { tone: "hi" }),
      L(G.circleOf(F, D.nippel[1], D.rN - 0.45, P), { tone: "faint" }),
    ].join(""), [
      rec(A.disc(F, D.bund[0], D.bund[1], D.rB, { name: `${name}.koerper` })),
      rec(A.disc(F, D.nippel[0], D.rippe[0], D.rN, { name: `${name}.nippel` })),
      rec(A.disc(F, D.rippe[0], D.rippe[1], D.rR, { name: `${name}.rippe` })),
    ], { name: `${name}.koerper` });
  }

  /** The needle screw whole: the needle with its thread, the collar and the slotted head; F's origin is the tip, s runs along the screw. */
  function einstellschraube(F, D, gr, name, ort, extra = {}) {
    gruppe(gr);
    const ringe = [];
    for (let s = D.gewinde[0] + 0.7; s < D.gewinde[1] - 0.4; s += 1) ringe.push(G.arcOf(F, s, D.rGewinde, P));
    const kopfEnde = D.kopf[1];
    const a = G.pointOf(F, kopfEnde, D.rKopf * 0.9, 0), b = G.pointOf(F, kopfEnde, D.rKopf * 0.9, Math.PI);
    const schlitz = `M${k.iso(a, P).map((v) => v.toFixed(1)).join(" ")}L${k.iso(b, P).map((v) => v.toFixed(1)).join(" ")}`;
    put(ort([0, kopfEnde]), [
      SV(G.solidOf(D.profil, F, P), { tone: "mid", inner: L(ringe.join(""), { tone: "faint" }) }),
      SV(G.disc(D.bund[0], D.bund[1], D.rBund, F, P), { tone: "hi" }),
      SV(G.disc(D.kopf[0], D.kopf[1], D.rKopf, F, P), { tone: "hi" }),
      L(schlitz, { tone: "mid" }),
    ].join(""), [
      rec(A.solid(F, D.profil, { name: `${name}.zapfen` })),
      rec(A.disc(F, D.bund[0], D.bund[1], D.rBund, { name: `${name}.bund` })),
      rec(A.disc(F, D.kopf[0], D.kopf[1], D.rKopf, { name: `${name}.kopf` })),
    ], { name: `${name}.zapfen`, ...extra });
  }

  /** The protective cap whole: a closed cup seen from outside, a ring of ribs near its top. */
  function schutzkappe(F, D, gr, name, ort, extra = {}) {
    gruppe(gr);
    put(ort([D.s0, D.s1]), [
      SV(G.disc(D.s0, D.s1, D.rAussen, F, P), { tone: "hi" }),
      L(G.circleOf(F, D.s1 - D.decke, D.rAussen, P), { tone: "faint" }),
      L(G.circleOf(F, D.s0 + 0.9, D.rAussen, P), { tone: "faint" }),
    ].join(""), [
      rec(A.ring(F, D.s0, D.s1 - D.decke, D.rAussen - D.wand, D.rAussen, { name: `${name}.wand` })),
      rec(A.disc(F, D.s1 - D.decke, D.s1, D.rAussen, { name: `${name}.decke` })),
    ], { name: `${name}.wand`, ...extra });
  }

  /** Threaded stub, hexagon, neck and a sintered-bronze body with a dome. */
  function schalldaempfer(F, D, nr, ort, rGewinde) {
    gruppe("daempfer");
    put(ort(D.gewinde), gewinde(F, D.gewinde[0], D.gewinde[1], rGewinde),
      [rec(A.disc(F, D.gewinde[0], D.gewinde[1], rGewinde, { name: `daempfer.gewinde${nr}` }))], { name: `daempfer.gewinde${nr}` });
    const hx = sechskant(D.rS);
    const ende = D.sinter[1];
    const kuppe = Array.from({ length: 7 }, (_, i) => {
      const t = ((i + 1) / 7) * (Math.PI / 2);
      return [ende + D.kuppe * Math.sin(t), D.rD * Math.cos(t) * 0.999 + 0.001, 1];
    });
    const profil = [[D.sinter[0], D.rD], [ende, D.rD, 1], ...kuppe.slice(0, -1)];
    // Sintered bronze: a field of pores that fades towards the limbs.
    const poren = [];
    let reihe = 0;
    for (let s = D.sinter[0] + 1.2; s < ende - 0.4; s += 1.25, reihe += 1) {
      poren.push(...G.dotsOf(F, s, D.rD, 22, P, { phase: (reihe % 2) * (Math.PI / 22), fade: [0.04, 0.42] }));
    }
    put(ort([D.sechskant[0], ende]), [
      SV(G.prismOf(F, hx, D.sechskant[0], D.sechskant[1], P), { tone: "mid" }),
      SV(G.disc(D.hals[0], D.hals[1], D.rH, F, P), { tone: "mid" }),
      SV(G.solidOf(profil, F, P), { tone: "mid" }),
      k.dotsSvg(poren, { size: 0.55, tone: "hi" }),
    ].join(""), [
      rec(A.prism(F, hx, D.sechskant[0], D.sechskant[1], { name: `daempfer.sechskant${nr}` })),
      rec(A.disc(F, D.hals[0], D.hals[1], D.rH, { name: `daempfer.hals${nr}` })),
      rec(A.solid(F, profil, { name: `daempfer.sinter${nr}` })),
    ], { name: `daempfer.koerper${nr}` });
  }

  /**
   * The coil of a compression spring from s = fa to s = fb along the frame's
   * axis: the wire as a tube along a helix, ground flat at both ends (the
   * last half turn closes up), drawn back to front. Each piece carries the
   * world x of its middle (the spring axis has to run along x): the page compresses the coil by shifting every piece in
   * proportion to its distance from the end wall.
   */
  function druckfeder(F, fa, fb, feder, { teilen = false } = {}) {
    const R_DRAHT = feder.draht / 2, R_WINDUNG = feder.rWindung, WINDUNGEN = feder.windungen;
    const wendel = Array.from({ length: 221 }, (_, i) => {
      const t = i / 220;
      const w = t * WINDUNGEN * TAU;
      // pitch closes towards the ends: flat seats on the spring plate and the wall
      const zu = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));
      const anteil = (0.5 / WINDUNGEN) * zu(t * WINDUNGEN / 0.5) + (1 - 1 / WINDUNGEN) * Math.min(1, Math.max(0, (t * WINDUNGEN - 0.5) / (WINDUNGEN - 1)))
        + (0.5 / WINDUNGEN) * zu((t * WINDUNGEN - (WINDUNGEN - 0.5)) / 0.5);
      return G.pointOf(F, fa + (fb - fa) * anteil, R_WINDUNG, w);
    });
    const draht = tubePieces(wendel, R_DRAHT, P, { maxLength: feder.stueck ?? 4, spacing: feder.stueck ? feder.stueck / 2 : undefined, caps: true })
      .sort((p1, p2) => G.dot3(p1.mid, V) - G.dot3(p2.mid, V));
    const stueck = (teil) => `<g data-federx="${teil.mid[0].toFixed(2)}">${tubeSvg(teil, { tone: "hi" })}</g>`;
    if (!teilen) return draht.map(stueck);
    // Behind or in front of the axis, seen from the camera.
    const vorn = (teil) => G.dot3(teil.mid.map((v, j) => v - G.pointOf(F, teil.mid[0] - F.o[0], 0, 0)[j]), V) > 0;
    return { hinten: draht.filter((t) => !vorn(t)).map(stueck), vorn: draht.filter(vorn).map(stueck) };
  }

  return { flach, schnitt, schraubenkopf, gewinde, verschraubung, stecknippel, einstellschraube, schutzkappe, schalldaempfer, druckfeder };
}

/**
 * The runtime that compresses a coil drawn by `druckfeder`, inlined as source into a page's
 * classic script (no backtick, top-level names unique). Expects `svg` and `P`, and
 * `translateAlong` of the kit. Every piece of the coil carries the x of its middle
 * (data-federx), the group the x range [a, b] of the coil (data-feder).
 * `federnVerschieben(s, festesEnde)` compresses it by the travel `s` in mm:
 *   "b": the end b stands, the end a follows a shift of +s (a piston pushing a spring against a head);
 *   "a": the end a stands, the end b follows a shift of -s (a ball pushed back against a post).
 */
export const FEDER_LAUFZEIT = String.raw`
const federTeile = Array.from(svg.querySelectorAll("[data-federx]")).map((el) => {
  const ende = el.closest("[data-feder]").dataset.feder.split(" ").map(Number);
  return { el, x: Number(el.dataset.federx), a: ende[0], b: ende[1] };
});

function federnVerschieben(s, festesEnde) {
  for (const f of federTeile) {
    const dx = festesEnde === "a" ? (s * (f.x - f.a)) / (f.b - f.a) : (s * (f.b - f.x)) / (f.b - f.a);
    if (dx > 1e-4) f.el.setAttribute("transform", translateAlong(P, [festesEnde === "a" ? -dx : dx, 0, 0]));
    else f.el.removeAttribute("transform");
  }
}
`;
