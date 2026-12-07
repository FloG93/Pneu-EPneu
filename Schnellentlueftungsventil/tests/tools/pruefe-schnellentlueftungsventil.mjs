// What only the quick exhaust valve promises, on top of the checks every figure passes
// (figur/tests/tools/pruefe-figur.mjs) and the checks every section page passes
// (figur/tests/tools/pruefe-schnitt.mjs: the scale, the cycle at the load, the legend's sentences, no particle on
// material or outside the air, the direction of the particles, the measured contrast of pressurised against vented air,
// the readout and sliders on a phone, taking apart):
//
//   node figur/tests/tools/pruefe-figur.mjs http://127.0.0.1:8311/Schnellentlueftungsventil/ \
//        Schnellentlueftungsventil/tests/tools/pruefe-schnellentlueftungsventil.mjs
//
// Measured on what the browser draws, never on a class alone: where the cuff sits in pixels in each state (on the seat, in the
// middle, at the nozzle: the corners of its drawn outline against the housing's own heights), that it has lips, the tones of the
// three rooms (they follow the PRESSURE; the exhaust's room only while the way 2 -> 3 is open), which of the two streams carries
// particles (never both, never with the cuff near the middle), that they rise through the neck, the silencer and out of the
// housing, the readout in each state, the symbol, that the pressure at 2 follows the pressure at 1 down and stops there, the slow
// motion, the eight-step cycle and the controls. No wait is a fixed time: every one waits for a state of the page (or runs inside
// the page, frame by frame).
import { hilfen, schnittPruefungen } from "../../../figur/tests/tools/pruefe-schnitt.mjs";

const NBSP = /\u00a0/g;

export default async function pruefeSchnellentlueftungsventil(ctx) {
  const { seite, V, modus } = ctx;
  const h = hilfen(seite, modus);
  const { staerker, gleich, zeitlupe, steigt } = h;
  const MASSE = await seite.evaluate(() => window.__figur.MASSE);
  const GEO = await seite.evaluate(() => window.__figur.geometrie);
  const X = GEO.ACHSE;
  const text = async () => (await h.text()).replace(NBSP, " ");
  /** The model's own numbers, read from the page: the cuff's position s and the pressures (absolute bar). */
  const modell = () => seite.evaluate(() => { const z = window.__figur.modell(); return { s: z.s, p1: z.p1, p2: z.p2 }; });
  /** A state set by hand and held: the cuff's position s (-1…1), the pressures at 1 and 2 in bar (gauge); the model stands, the particles run. */
  const zeige = async ([s, p1, p2]) => { await seite.evaluate(([a, b, c]) => window.__figur.zeige(a, b, c), [s, p1, p2]); await h.nachBildern(4); };
  /** The model settled at once at a pressure at 1, optionally with 2 filled to `p2` first (both gauge). */
  const stelle = async ([p1, p2 = null]) => { await seite.evaluate(([a, b]) => window.__figur.stelle(a, b), [p1, p2]); await h.nachBildern(4); };
  /** The same as the slider: the pressure at 1 changes and the model runs on. */
  const schalte = async (p1) => { await seite.evaluate((a) => window.__figur.schalte(a), p1); };
  /**
   * Wait for a state of the model. A timeout is not silence and not an abort: it is a failing check with the name of what did not happen,
   * and the run goes on (the checks after it then say what that left wrong). Returns whether the state was reached.
   */
  const warteModell = async (was, bedingung, arg = null, timeout = 8000) => {
    const ok = await seite.waitForFunction(([src, a]) => new Function("z", "a", `return (${src})(z, a)`)(window.__figur.modell(), a), [String(bedingung), arg], { timeout }).then(() => true, () => false);
    if (!ok) V(`Zustand erreicht: ${was} (nach ${timeout} ms nicht)`, false);
    return ok;
  };
  /** The same for a state of the page itself (here: how far the taking apart is). */
  const warteSeite = async (was, bedingung, timeout) => {
    const ok = await seite.waitForFunction(bedingung, null, { timeout }).then(() => true, () => false);
    if (!ok) V(`Zustand erreicht: ${was} (nach ${timeout} ms nicht)`, false);
    return ok;
  };
  const raeume = async () => ({ E: await h.hell('[data-raum="E"]'), A: await h.hell('[data-raum="A"]'), D: await h.hell('[data-raum="D"]') });
  /** The cuff's outline as drawn: its vertices in client pixels (the hub's transform included). */
  const umriss = () => seite.evaluate(() => {
    const pfad = document.querySelector('[data-g="manschette"] [data-lage="schnitt"] path[style*="stroke"]');
    const zahlen = pfad.getAttribute("d").match(/-?[\d.]+/g).map(Number);
    const ctm = pfad.getScreenCTM();
    const punkte = [];
    for (let i = 0; i + 1 < zahlen.length; i += 2) {
      const q = pfad.ownerSVGElement.createSVGPoint(); q.x = zahlen[i]; q.y = zahlen[i + 1];
      const r = q.matrixTransform(ctm);
      punkte.push([r.x, r.y]);
    }
    return punkte;
  });
  /** Where a point of the cut plane is on the screen (client pixels). */
  const bildPunkt = (x, z) => seite.evaluate(([a, b]) => window.__figur.bildPunkt(a, b), [x, z]);
  const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const symbol = () => seite.evaluate(() => {
    const ton = (n) => document.querySelector(`.beifigur-symbol [data-teil="${n}"]`).getAttribute("class");
    const kugel = document.querySelector('.beifigur-symbol [data-teil="kugel"]').getAttribute("transform");
    return { eingang: ton("eingang"), ausgang: ton("ausgang"), abluft: ton("abluft"), schub: Number(kugel.match(/translate\(([-\d.]+)/)[1]) };
  });
  /** In-page, frame by frame: the most particles of each stream, and the frames in which both showed or a stream showed with the cuff near the middle. */
  const beobachte = (n, grenze = 0.05) => seite.evaluate(async ([k, g]) => {
    const sichtbar = (nm) => [...document.querySelectorAll(`[data-strom="${nm}"] circle`)].filter((c) => Number(c.getAttribute("opacity")) > 0.05).length;
    const aus = { bel: 0, ent: 0, beide: 0, belAmSitz: 0, entAmSitz: 0 };
    for (let i = 0; i < k; i += 1) {
      await new Promise((r) => requestAnimationFrame(r));
      const b = sichtbar("bel"), e = sichtbar("ent"), s = window.__figur.modell().s;
      aus.bel = Math.max(aus.bel, b); aus.ent = Math.max(aus.ent, e);
      if (b > 0 && e > 0) aus.beide += 1;
      if (b > 0 && s < g) aus.belAmSitz += 1;           // particles of the supply with the cuff off the nozzle
      if (e > 0 && s > -g) aus.entAmNozzle = (aus.entAmNozzle ?? 0) + 1;
    }
    return aus;
  }, [n, grenze]);
  await schnittPruefungen({
    ...ctx,
    h,
    beschreibung: {
      stelle: zeige,
      zeitlupe: true,
      luftwege: true,
      // the silencer is a porous body: the exhaust passes it, so it is not a solid part for the particles
      festeTeile: ["manschette", "duese", "oring", "haltering", "anschluss1", "anschluss2"],
      // states at rest: nothing flows, whatever the pressures: no particle
      ruhe: [
        { name: "im Ruhezustand ohne Druck", zustand: [0, 0, 0] },
        { name: "Mitte bei gleichem Druck (6 bar an 1 und 2)", zustand: [0, 6, 6] },
        { name: "Manschette oben, aber ohne Druckunterschied (3 bar an 1 und 2)", zustand: [1, 3, 3] },
        { name: "Manschette unten, aber ohne Druckunterschied (kein Druck)", zustand: [-1, 0, 0] },
      ],
      stroemung: [
        { name: "Belüften 1 → 2 (Manschette oben, 6 und 1 bar)", s: 1, p1: 6, p2: 1, strom: "bel" },
        { name: "Belüften mit kleinem Druckunterschied (halb oben, 3 und 2 bar)", s: 0.5, p1: 3, p2: 2, strom: "bel" },
        { name: "Entlüften 2 → 3 (Manschette unten, 0 und 6 bar)", s: -1, p1: 0, p2: 6, strom: "ent" },
        { name: "Entlüften bis auf 1 bar (Manschette unten, 1 und 3 bar)", s: -1, p1: 1, p2: 3, strom: "ent" },
      ].map(({ name, s, p1, p2, strom }) => ({
        name, mindestens: 6,
        richte: async () => { await zeige([s, p1, p2]); await h.warteTeilchen(strom, 6); },
      })),
      richtung: [
        { name: "beim Belüften laufen die Teilchen von Schlauch 1 nach oben durch den Sitz", strom: "bel", vorzeichen: -1, optionen: { nurBohrung: true },
          richte: async () => { await zeige([1, 6, 1]); await h.warteTeilchen("bel", 6); } },
        { name: "beim Entlüften laufen die Teilchen von Schlauch 2 in die Kammer", strom: "ent", vorzeichen: 1, optionen: { nurBohrung: true },
          richte: async () => { await zeige([-1, 0, 6]); await h.warteTeilchen("ent", 6); } },
      ],
      kontrast: {
        leer: [0, 0, 0],
        faelle: [{ name: "Eingang 1", zustand: [0, 6, 0], raum: "E" }, { name: "Ausgang 2", zustand: [0, 0, 6], raum: "A" }, { name: "Entlüftung 3 (Weg offen)", zustand: [-1, 0, 6], raum: "D" }],
        mitte: { name: "3 bar", zustand: [0, 3, 0], raum: "E", voll: "Eingang 1" },
      },
      abhebung: { name: "die Manschette", zustand: [0, 0, 6], raum: "A", teil: '[data-g="manschette"] [data-lage="schnitt"] path[style*="stroke"]', rand: '[data-g="manschette"] [data-lage="schnitt"] path[style*="stroke"]' },
      lesetext: ["table.wahrheit th", "table.wahrheit td", "table.wahrheit caption"],
      telefon: {
        zustand: [-1, 0, 6], regler: ["#druck-eingang", "#zeitlupe"], zeilenMin: 3,
        zusatz: async () => {
          const tab = await seite.evaluate(() => { const t = document.querySelector("table.wahrheit").getBoundingClientRect(); return { l: t.left, r: t.right, w: innerWidth }; });
          V(`die Zustandstabelle liegt bei 390 px im Fenster (${tab.l.toFixed(0)}…${tab.r.toFixed(0)})`, tab.l >= 0 && tab.r <= tab.w);
        },
      },
      zerlegen: {
        zustand: [1, 6, 1], hubTeile: '[data-g="manschette"] [data-hub]', hubName: "die Manschette",
      },
    },
    spezifisch: async () => {
      await seite.click("#btn-auto");                         // stop the cycle for the measuring
      await zeitlupe(1);

      // --- the cuff: where it sits in pixels, state by state ---------------------------------------------------------------------
      const { z0, z1, r0, innen } = GEO.MANSCHETTE;
      const ecke = (s, nr) => (nr === 0 ? [X + r0, z0] : [X + innen, z1]).map((v, i) => (i === 1 ? v + (s * GEO.HUB) / 2 : v));
      await zeige([-1, 0, 6]);
      const unten = await umriss();
      V(`unten liegt die Manschette auf dem Sitz: ihre untere Ecke steht auf der Sitzfläche (${GEO.SITZ} mm), auf ${abstand(unten[0], await bildPunkt(X + r0, GEO.SITZ)).toFixed(1)} px genau`,
        abstand(unten[0], await bildPunkt(X + r0, GEO.SITZ)) <= 1);
      await zeige([1, 6, 0]);
      const oben = await umriss();
      V(`oben liegt die Manschette an der Düse: die Oberseite der Platte steht am Fuß der Düse (${GEO.DUESE_UNTEN} mm), auf ${abstand(oben[4], await bildPunkt(X + innen, GEO.DUESE_UNTEN)).toFixed(1)} px genau`,
        abstand(oben[4], await bildPunkt(X + innen, GEO.DUESE_UNTEN)) <= 1);
      await zeige([0, 3, 3]);
      const mitte = await umriss();
      const hub = abstand(oben[0], unten[0]);
      V(`der Hub zwischen unten und oben beträgt ${hub.toFixed(1)} px, mindestens 3 px (${GEO.HUB} mm gezeichnet)`, hub >= 3);
      V(`in der Mitte steht die Manschette genau zwischen unten und oben (${abstand(mitte[0], [(oben[0][0] + unten[0][0]) / 2, (oben[0][1] + unten[0][1]) / 2]).toFixed(1)} px daneben)`,
        abstand(mitte[0], [(oben[0][0] + unten[0][0]) / 2, (oben[0][1] + unten[0][1]) / 2]) <= 1 && abstand(mitte[0], await bildPunkt(...ecke(0, 0))) <= 1);
      V(`die Manschette hat Lippen: ihr Umriss hat ${mitte.length} Ecken (Platte allein hätte 4), die Lippen stehen über die Platte hinaus`, mitte.length >= 10 && mitte[2][1] < mitte[1][1] - 3);
      // the model's own middle: equal pressures leave the cuff where the pressures put it
      await stelle([3, 3]);
      const sMitte = (await modell()).s;
      V(`bei gleichem Druck steht die Manschette im Modell in der Mitte (s = ${sMitte.toFixed(3)})`, Math.abs(sMitte) < 0.01);

      // --- the readout in each state: the model's numbers ---------------------------------------------------------------------------
      await zeige([1, 6, 5]);
      V("Anzeige belüften 6/5 bar: 960 l/min bei 1 bar Druckabfall (Katalog)", (await text()) === "Eingang 1 6,0 bar · Ausgang 2 5,0 bar · Δp 1,0 bar\nManschette oben · Belüften 1 → 2 · Durchfluss 960 l/min");
      await zeige([1, 6, 1]);
      V("Anzeige belüften 6/1 bar: bei 5 bar Druckabfall steht die Begrenzung da: 1920 l/min (begrenzt)", (await text()) === "Eingang 1 6,0 bar · Ausgang 2 1,0 bar · Δp 5,0 bar\nManschette oben · Belüften 1 → 2 · Durchfluss 1920 l/min (begrenzt)");
      await zeige([-1, 0, 1]);
      V("Anzeige entlüften 2 bei 1 bar: 1100 l/min (Katalog), Δp negativ mit echtem Minus", (await text()) === "Eingang 1 0,0 bar · Ausgang 2 1,0 bar · Δp −1,0 bar\nManschette unten · Entlüften 2 → 3 · Durchfluss 1100 l/min");
      await zeige([-1, 0, 6]);
      V("Anzeige entlüften 6 → 0 bar: 2300 l/min (Katalog), nicht „begrenzt“", (await text()) === "Eingang 1 0,0 bar · Ausgang 2 6,0 bar · Δp −6,0 bar\nManschette unten · Entlüften 2 → 3 · Durchfluss 2300 l/min");
      await zeige([0, 3, 3]);
      V("Anzeige in der Mitte: beide Wege zu, 0 l/min", (await text()) === "Eingang 1 3,0 bar · Ausgang 2 3,0 bar · Δp 0,0 bar\nManschette in der Mitte · beide Wege zu · Durchfluss 0 l/min");
      V("der Text nennt die Begrenzung der Anzeige", /\(begrenzt\)/.test(await seite.textContent(".lesetext")) && /1920 l\/min/.test(await seite.textContent(".lesetext")));

      // --- the pressure at 2 follows the pressure at 1 down and stops there (the model running) -------------------------------------------
      await stelle([0, 0]);
      await schalte(6);
      await warteModell("6 bar an 1: die Manschette ist oben gewesen und 2 hat 6 bar erreicht", (z) => z.p2 > 6.98);
      await h.nachBildern(3);
      let t = await text();
      V("6 bar an 1: 2 füllt sich bis auf den Druck an 1 (Anzeige 6,0 bar, Δp 0,0 bar), die Manschette steht danach in der Mitte", /Ausgang 2 6,0 bar · Δp 0,0 bar/.test(t) && /^Manschette in der Mitte · beide Wege zu · Durchfluss 0 l\/min$/m.test(t));
      await schalte(0);
      await warteModell("1 auf 0: 2 ist entlüftet", (z) => z.p2 < 1.02);
      t = await text();
      V("1 auf 0: 2 geht auf 0 bar (Anzeige)", /Eingang 1 0,0 bar · Ausgang 2 0,0 bar/.test(t));
      await stelle([0, 3]);
      await schalte(1);
      await warteModell("1 auf 1 bar: 2 hat 1 bar erreicht", (z) => z.p2 < 2.02);
      await h.nachBildern(30);
      const bei1 = await modell();
      t = await text();
      V(`1 auf 1 bar: 2 entlüftet nur bis 1 bar, nicht auf 0 (p2 = ${(bei1.p2 - 1).toFixed(2)} bar, nach 30 Bildern unverändert)`,
        bei1.p2 > 1.97 && bei1.p2 < 2.03 && /Eingang 1 1,0 bar · Ausgang 2 1,0 bar/.test(t));
      V("dann stehen beide Wege zu: Manschette in der Mitte, 0 l/min", /^Manschette in der Mitte · beide Wege zu · Durchfluss 0 l\/min$/m.test(t));

      // --- which stream runs: never both, never at the middle ---------------------------------------------------------------------------
      await zeitlupe(10);
      await stelle([0, 0]);
      await schalte(6);
      await warteModell("beim Füllen steigt die Manschette über die Hälfte", (z) => z.s > 0.5, null, 5000);
      const fuellung = await beobachte(120);
      V(`beim Belüften laufen Teilchen auf dem Weg 1 → 2 (${fuellung.bel}), keine auf dem Weg nach 3 (${fuellung.ent}), nie bei einer Manschette unter 5 % Hub (${fuellung.belAmSitz} Bilder)`,
        fuellung.bel >= 6 && fuellung.ent === 0 && fuellung.belAmSitz === 0);
      await warteModell("in der Zeitlupe ist 2 gefüllt", (z) => z.p2 > 6.98, null, 15000);
      await h.nachBildern(20);
      V("ist 2 voll (p1 = p2), steht kein Teilchen mehr", (await beobachte(20)).bel === 0);
      await stelle([6, 6]);
      await schalte(0);
      await warteModell("beim Entlüften fällt die Manschette unter die Hälfte", (z) => z.s < -0.5, null, 5000);
      const entl = await beobachte(120);
      V(`beim Entlüften laufen Teilchen auf dem Weg 2 → 3 (${entl.ent}), keine auf dem Weg nach 2 (${entl.bel}), nie bei einer Manschette über −5 % (${entl.entAmNozzle ?? 0} Bilder)`,
        entl.ent >= 6 && entl.bel === 0 && (entl.entAmNozzle ?? 0) === 0);
      V(`die Teilchen beider Wege laufen nie gleichzeitig (${fuellung.beide + entl.beide} Bilder mit beiden)`, fuellung.beide + entl.beide === 0);
      await zeitlupe(1);

      // --- the exhaust rises: through the neck, the silencer and out of the housing -----------------------------------------------------
      await zeige([-1, 0, 6]);
      await h.warteTeilchen("ent", 6);
      const hals = await steigt("ent", [X - 3.5, X - 1.5], [23, 27.5]);
      V(`beim Entlüften steigen die Teilchen durch den Hals der Düse (${hals.median.toFixed(2)} mm je Bild, ${hals.n} Schritte)`, hals.n >= 3 && hals.median > 0.05);
      const aus = await steigt("ent", [X - 3.5, X - 1.5], [35, 44]);
      V(`und über dem Schalldämpfer steigen sie ins Freie (${aus.median.toFixed(2)} mm je Bild, ${aus.n} Schritte)`, aus.n >= 3 && aus.median > 0.05);
      await zeige([1, 6, 0]);
      await h.warteTeilchen("bel", 6);
      const streifen = await steigt("bel", [X - 13, X - 11], [15, 25]);
      V(`beim Belüften steigen die Teilchen im Streifen zwischen Lippe und Wand nach oben (${streifen.median.toFixed(2)} mm je Bild, ${streifen.n} Schritte)`, streifen.n >= 3 && streifen.median > 0.05);

      // --- the slow motion: the 8 ms of the stroke are seen in flight (at 1/50 they last 400 ms) --------------------------------------------
      await zeitlupe(50);
      await stelle([0, 0]);
      const flug = await seite.evaluate(async () => {
        const t0 = performance.now();
        window.__figur.schalte(6);
        let unterwegs = 0, ende = null;
        while (performance.now() - t0 < 5000) {
          await new Promise((r) => requestAnimationFrame(r));
          const s = window.__figur.modell().s;
          if (s > 0.05 && s < 0.95) unterwegs += 1;
          if (s >= 0.95) { ende = performance.now() - t0; break; }
        }
        return { unterwegs, ende };
      });
      V(`Zeitlupe 1/50: die Manschette ist ${flug.unterwegs} Bilder lang beim Steigen zu sehen (${flug.ende === null ? "kommt nicht an" : Math.round(flug.ende)} ms für ${Math.round(MASSE.schaltzeit * 1000)} ms Modellzeit)`,
        flug.unterwegs >= 3 && flug.ende !== null && flug.ende > 150);
      await zeitlupe(1);

      // --- rooms: tones follow the pressure, not fixed sides ----------------------------------------------------------------------------------
      await zeige([0, 0, 0]);
      const leer = await raeume();
      await zeige([0, 6, 0]);
      const nurEin = await raeume();
      V("1 hat Druck, 2 nicht: der Eingangsraum ist kräftig, der Ausgangsraum blass", staerker(nurEin.E, leer.E) && gleich(nurEin.A, leer.A));
      await zeige([0, 0, 6]);
      const nurAus = await raeume();
      V("2 hat Druck, 1 nicht: der Ausgangsraum ist kräftig, der Eingangsraum blass", staerker(nurAus.A, leer.A) && gleich(nurAus.E, leer.E));
      V("2 hat Druck, die Düse ist aber zu (Manschette in der Mitte): der Raum der Entlüftung bleibt blass", gleich(nurAus.D, leer.D));
      await zeige([-1, 0, 6]);
      const offen3 = await raeume();
      V("2 hat Druck und der Weg nach 3 ist offen: der Raum der Entlüftung ist kräftig wie der Ausgangsraum", staerker(offen3.D, leer.D) && gleich(offen3.D, offen3.A));
      await zeige([1, 0, 6]);
      V("die Manschette steht an der Düse (Düse zu): der Raum der Entlüftung ist blass, auch wenn 2 Druck hat", gleich((await raeume()).D, leer.D));
      await zeige([0, 3, 0]);
      const halbEin = await raeume();
      V(`3 bar ist ein Mischton zwischen blass und kräftig (${halbEin.E.toFixed(3)} zwischen ${leer.E.toFixed(3)} und ${nurEin.E.toFixed(3)})`,
        modus === "light" ? halbEin.E < leer.E - 0.01 && halbEin.E > nurEin.E + 0.01 : halbEin.E > leer.E + 0.01 && halbEin.E < nurEin.E - 0.01);
      await zeige([1, 6, 3]);
      const verschieden = await raeume();
      V("6 bar gegen 3 bar: die Räume haben verschiedene Töne, der von 1 ist der kräftigere", staerker(verschieden.E, verschieden.A));

      // --- the symbol: the ball and the tones of its parts ------------------------------------------------------------------------------------
      await zeige([1, 6, 0]);
      let sy = await symbol();
      V("Symbol, Belüften: die Kugel sitzt, der Eingang kräftig, der Ausgang blass, die Abluft ohne Ton", sy.schub === 0 && /stark/.test(sy.eingang) && /blass/.test(sy.ausgang) && !/stark|blass/.test(sy.abluft));
      await zeige([-1, 0, 6]);
      sy = await symbol();
      V("Symbol, Entlüften: die Kugel ist abgehoben, der Eingang blass, Ausgang und Abluft kräftig", sy.schub < -3 && /blass/.test(sy.eingang) && /stark/.test(sy.ausgang) && /stark/.test(sy.abluft));
      await zeige([0, 0, 0]);
      sy = await symbol();
      V("Symbol, alles drucklos: die Kugel sitzt, Eingang und Ausgang blass", sy.schub === 0 && /blass/.test(sy.eingang) && /blass/.test(sy.ausgang));

      // --- the controls really switch ------------------------------------------------------------------------------------------------------------
      await stelle([0]);
      await seite.fill("#druck-eingang", "4");
      await seite.dispatchEvent("#druck-eingang", "input");
      await warteModell("der Regler füllt den Ausgang", (z) => z.p2 > 4.98, null, 8000);
      V("der Regler Eingang 1 füllt den Ausgang (Modell und Anzeige)", /Ausgang 2 4,0 bar/.test(await text()) && /Eingang 1 4,0 bar/.test(await text()));
      V("die Anzeige des Reglers nennt den Wert mit Komma", (await seite.textContent("#druck-eingang-wert")) === "4,0 bar");
      V("der Regler geht bis 8 bar in Schritten von 0,5", (await seite.getAttribute("#druck-eingang", "max")) === "8" && (await seite.getAttribute("#druck-eingang", "step")) === "0.5");
      await seite.click("#btn-auto");
      V("die Automatik ist wieder an", (await seite.getAttribute("#btn-auto", "aria-pressed")) === "true");
      await seite.fill("#druck-eingang", "2");
      await seite.dispatchEvent("#druck-eingang", "input");
      V("ein Eingriff am Regler schaltet die Automatik aus", (await seite.getAttribute("#btn-auto", "aria-pressed")) === "false");

      // --- the eight-step cycle: the order, the cuff's extremes and the pressure at 2 at the end of each step -------------------------------------
      await stelle([0, 0]);
      await zeitlupe(10);
      await seite.click("#btn-auto");
      const folge = await seite.evaluate(async () => {
        const schritte = {};
        const t0 = performance.now();
        let in7 = 0;
        while (performance.now() - t0 < 40000 && in7 < 150) {
          await new Promise((r) => requestAnimationFrame(r));
          const i = window.__figur.autoSchritt(), z = window.__figur.modell();
          const e = schritte[i] ?? (schritte[i] = { i, minS: 1, maxS: -1, frames: 0 });
          e.minS = Math.min(e.minS, z.s); e.maxS = Math.max(e.maxS, z.s); e.frames += 1;
          e.wunsch = window.__figur.wunsch(); e.s = z.s; e.p2 = z.p2 - 1;      // overwritten each frame: the end of the step stays
          if (i === 7) in7 += 1;
        }
        return Object.values(schritte);
      });
      const soll = [6, 6, 0, 0, 3, 3, 1, 1];
      V(`die Automatik beginnt bei „6 bar an 1“ und spielt die acht Schritte der Spezifikation (${folge.map((x) => x.i).join("")})`,
        folge.length === 8 && folge.every((x, k) => x.i === k && x.wunsch === soll[k]));
      V(`am Ende jedes Schritts hat 2 den Druck von 1 erreicht, nicht mehr und nicht weniger (${folge.map((x) => x.p2.toFixed(2)).join(" ")} bar)`,
        folge.length === 8 && folge.every((x, k) => Math.abs(x.p2 - soll[k]) < 0.06));
      V("nach „1 auf 0“ geht 2 auf 0 bar, nach „1 auf 1 bar“ geht 2 auf 1 bar, nicht auf 0", folge.length === 8 && folge[3].p2 < 0.06 && folge[7].p2 > 0.94 && folge[7].p2 < 1.06);
      V(`die Manschette steigt bei „6 bar“ und „3 bar“ (${folge[0]?.maxS.toFixed(2)} / ${folge[4]?.maxS.toFixed(2)}) und fällt bei „0“ und „1 bar“ (${folge[2]?.minS.toFixed(2)} / ${folge[6]?.minS.toFixed(2)})`,
        folge.length === 8 && folge[0].maxS > 0.9 && folge[4].maxS > 0.9 && folge[2].minS < -0.9 && folge[6].minS < -0.9);
      V("am Ende jedes Haltens steht die Manschette in der Mitte (Druck gleich)", folge.length === 8 && [1, 3, 5, 7].every((k) => Math.abs(folge[k].s) < 0.1));
      await seite.click("#btn-auto");
      await seite.click("#btn-auto");
      V("jeder Klick, der die Automatik einschaltet, beginnt wieder bei Schritt 0", (await seite.evaluate(() => window.__figur.autoSchritt())) === 0 && (await seite.evaluate(() => window.__figur.wunsch())) === 6);
      await seite.click("#btn-auto");

      // --- the text: the states, the assumptions ----------------------------------------------------------------------------------------------
      const tab = await seite.evaluate(() => {
        const tb = document.querySelector("table.wahrheit");
        return tb ? [...tb.querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => c.textContent.trim())) : null;
      });
      V("der Erklärtext enthält die Zustandstabelle mit den drei Fällen (oben, unten, Mitte)",
        Array.isArray(tab) && tab.length === 3 && /^oben/.test(tab[0][1]) && /^unten/.test(tab[1][1]) && tab[2][1] === "in der Mitte" && /beide Wege zu/.test(tab[2][2]));
      const lese = await seite.textContent(".lesetext");
      V("der Text nennt die Annahmen: nachgezeichnet, Innen-/Außengewinde angenommen, Zylinder statt Sechskant, ideal dicht",
        /nachgezeichnet nach diesem Schnittbild/.test(lese) && /Innengewinde und welches Außengewinde hat, ist in der Seite angenommen/.test(lese) && /Sechskant am Zapfen ist in der Zeichnung ein Zylinder/.test(lese) && /ideal dicht/.test(lese));
      V("der Text sagt, dass 2 dem Druck an 1 nach unten folgt und bei 1 bar stehen bleibt", /folgt dem Druck an 1 nach unten/.test(lese) && /nur bis 1 bar/.test(lese));

      // --- on a phone, apart: no assembly is smaller than 30 px (else it would ride along with its neighbour) ----------------------------------------
      await seite.setViewportSize({ width: 390, height: 844 });
      await seite.waitForFunction(() => innerWidth === 390);
      await stelle([0, 0]);
      await seite.click("#btn-explode");
      await warteSeite("bei 390 px ist die Figur auseinandergefahren", () => window.__figur.offen() > 0.97, 15000);
      const groessen = await seite.evaluate(() => {
        const aus = {};
        for (const g of document.querySelectorAll("[data-g]")) {
          const r = g.getBoundingClientRect(), p = g.dataset.piece;
          const o = aus[p] ?? (aus[p] = [1e9, 1e9, -1e9, -1e9]);
          o[0] = Math.min(o[0], r.left); o[1] = Math.min(o[1], r.top); o[2] = Math.max(o[2], r.right); o[3] = Math.max(o[3], r.bottom);
        }
        return Object.entries(aus).map(([p, [l, tt, r, b]]) => ({ p, w: r - l, h: b - tt }));
      });
      const klein = groessen.filter((g) => Math.max(g.w, g.h) < 30);
      V(`zerlegt bei 390 px ist keine Baugruppe kleiner als 30 px (kleinste: ${groessen.map((g) => `${g.p} ${Math.round(Math.max(g.w, g.h))}`).sort((a, b) => parseInt(a.split(" ")[1]) - parseInt(b.split(" ")[1]))[0]})${klein.length ? " — zu klein: " + klein.map((g) => g.p).join(", ") : ""}`, klein.length === 0);
      await seite.click("#btn-explode");
      await warteSeite("bei 390 px ist die Figur wieder zusammengebaut", () => window.__figur.offen() < 0.02, 30000);
      await seite.setViewportSize({ width: 1280, height: 900 });
      await seite.waitForFunction(() => innerWidth === 1280);
      await h.nachBildern(3);
    },
  });
}
