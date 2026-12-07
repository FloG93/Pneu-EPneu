// What only the dual pressure valve promises, on top of the checks every figure passes
// (figur/tests/tools/pruefe-figur.mjs) and the checks every section page passes
// (figur/tests/tools/pruefe-schnitt.mjs: the scale, the cycle at the load, the legend's sentences, no particle on
// material or outside the air, the direction of the particles, the measured contrast of pressurised against vented air,
// the readout and sliders on a phone, taking apart):
//
//   node figur/tests/tools/pruefe-figur.mjs http://127.0.0.1:8311/Zweidruckventil/ \
//        Zweidruckventil/tests/tools/pruefe-zweidruckventil.mjs
//
// Measured on what the browser draws, never on a class alone: where the piston and its two sealing rings sit in pixels in each
// state (the ring of the shut input lies on the neck's end, the other one stands a stroke away), the tones of the three rooms
// (they follow the PRESSURE, not fixed sides; a shut input that holds pressure keeps its tone), which route carries particles
// (never the shut input), the readout, the tones and the slide of the symbol, the truth table, the slow motion (the piston is
// seen in flight), the eight-step cycle with the piston's place and the output's pressure at each step (the smaller pressure
// wins, whoever comes last gets through), and the controls.
// No wait is a fixed time: every one waits for a state of the page (or runs inside the page, frame by frame); a wait that runs out
// is a named failure, never swallowed.
import { hilfen, schnittPruefungen } from "../../../figur/tests/tools/pruefe-schnitt.mjs";

export default async function pruefeZweidruckventil(ctx) {
  const { seite, V, modus } = ctx;
  const h = hilfen(seite, modus);
  const { staerker, gleich, zeitlupe } = h;
  const MASSE = await seite.evaluate(() => window.__figur.MASSE);
  const GEO = await seite.evaluate(() => window.__figur.geometrie);
  /** The readout with its no-break spaces as plain ones (the page sets them on purpose, one check below). */
  const text = async () => (await h.text()).replace(/ /g, " ");
  /** The model's own numbers, read from the page: s and the pressures (absolute bar). */
  const modell = () => seite.evaluate(() => { const z = window.__figur.modell(); return { s: z.s, pX: z.pX, pY: z.pY, pA: z.pA }; });
  /** A state at rest, the drawing settled (no particles). */
  const stelle = async ([x, y]) => { await seite.evaluate(([a, b]) => window.__figur.stelle(a, b), [x, y]); await h.nachBildern(4); };
  /** The same as the sliders: pressures change and the model runs on; waits until the piston and the output have arrived (a timeout names the state). */
  const schalte = async (x, y, { s = null, pA = null } = {}) => {
    await seite.evaluate(([a, b]) => window.__figur.schalte(a, b), [x, y]);
    await seite.waitForFunction(([ss, pp]) => {
      const z = window.__figur.modell();
      return (ss === null || Math.abs(z.s - ss) < 1e-6) && (pp === null || Math.abs(z.pA - (1 + pp)) < 0.02);
    }, [s, pA], { timeout: 8000 }).catch((e) => { throw new Error(`schalte(${x}, ${y}): Zustand s=${s} pA=${pA} nicht erreicht (${e.message.split("\n")[0]})`); });
  };
  const raeume = async () => ({ X: await h.hell('[data-raum="X"]'), Y: await h.hell('[data-raum="Y"]'), A: await h.hell('[data-raum="A"]') });
  /** Where the piston sits on the screen: the middle of its drawn half section. */
  const kolben = () => seite.evaluate(() => {
    const r = document.querySelector('[data-g="kolben"] [data-lage="schnitt"]').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  /**
   * How far the sealing ring of one head stands from the neck's end it seats on, in mm along the bore: the middle of the ring's cord
   * (the upper one of the two in the cut) against the wall of the neck's end at the same height (both in the cut plane, so their vector lies along
   * one millimetre vector `mm`).
   */
  const ringAbstand = async (name, mm) => {
    const m = await seite.evaluate(([name, wandX, z]) => {
      const cord = document.querySelector(`[data-g="dichtung${name}"] [data-lage="schnitt"] path[style*="stroke-width"]`).getBoundingClientRect();
      const wand = window.__figur.bildPunkt(wandX, z);
      return { c: [cord.left + cord.width / 2, cord.top + cord.height / 2], w: wand };
    }, [name, name === "X" ? GEO.XN0 : GEO.XN1, GEO.ZA + GEO.R_DICHT]);
    const v = [m.w[0] - m.c[0], m.w[1] - m.c[1]];
    const t = (v[0] * mm.x + v[1] * mm.y) / (mm.x * mm.x + mm.y * mm.y);
    const quer = Math.hypot(v[0] - t * mm.x, v[1] - t * mm.y);
    return { mm: name === "X" ? t : -t, quer };
  };
  /** The two ways the output fills (the input that is open and loses the race) and vents (the same ones backwards). */
  const fuellenX = async () => { await stelle([0, 6]); await schalte(6, 6, { s: 1, pA: 6 }); };      // Y first, then X: X is open and gets through
  const fuellenY = async () => { await stelle([6, 0]); await schalte(6, 6, { s: 0, pA: 6 }); };      // X first, then Y
  const fuelleX = async () => { await stelle([0, 6]); await seite.evaluate(() => window.__figur.schalte(6, 6)); await h.warteTeilchen("x", 6); };
  const fuelleY = async () => { await stelle([6, 0]); await seite.evaluate(() => window.__figur.schalte(6, 6)); await h.warteTeilchen("y", 6); };
  const entlueftX = async () => { await fuellenX(); await seite.evaluate(() => window.__figur.schalte(0, 6)); await h.warteTeilchen("x", 6); };
  const entlueftY = async () => { await fuellenY(); await seite.evaluate(() => window.__figur.schalte(6, 0)); await h.warteTeilchen("y", 6); };

  await schnittPruefungen({
    ...ctx,
    h,
    beschreibung: {
      stelle,
      zeitlupe: true,
      luftwege: true,
      festeTeile: ["kolben", "dichtungX", "dichtungY", "anschlussX", "anschlussY", "anschluss2"],
      ruhe: [{ name: "im Ruhezustand ohne Druck", zustand: [0, 0] }, { name: "nur X an (A bleibt drucklos, nichts strömt)", zustand: [6, 0] },
        { name: "nur Y an (A bleibt drucklos, nichts strömt)", zustand: [0, 6] }, { name: "ein Zustand in Ruhe (6/6 bar, nichts strömt)", zustand: [6, 6] }],
      stroemung: [
        { name: "Y zuletzt: A füllt sich über Y", mindestens: 4, richte: async () => { await stelle([6, 0]); await seite.evaluate(() => window.__figur.schalte(6, 6)); await h.warteIrgendwoTeilchen(4); } },
        { name: "X zuletzt: A füllt sich über X", mindestens: 4, richte: async () => { await stelle([0, 6]); await seite.evaluate(() => window.__figur.schalte(6, 6)); await h.warteIrgendwoTeilchen(4); } },
        { name: "A entlüftet über X", mindestens: 4, richte: entlueftX },
        { name: "A entlüftet über Y", mindestens: 4, richte: entlueftY },
        { name: "beide aus, A drucklos", mindestens: 0, richte: async () => { await stelle([0, 0]); } },
      ],
      // The first stretch of a route runs along the bore: on the X side forwards means to the right (+), on the Y side to the left (−)
      richtung: [
        { name: "beim Füllen über X laufen die Teilchen von Eingang X zum Ausgang", strom: "x", vorzeichen: 1, optionen: { nurBohrung: true }, richte: fuelleX },
        { name: "beim Füllen über Y laufen sie von Eingang Y zum Ausgang", strom: "y", vorzeichen: -1, optionen: { nurBohrung: true }, richte: fuelleY },
        { name: "beim Entlüften über X laufen sie rückwärts, aus dem Ausgang in die Leitung X", strom: "x", vorzeichen: -1, optionen: { nurBohrung: true }, richte: entlueftX },
        { name: "beim Entlüften über Y laufen sie rückwärts, in die Leitung Y", strom: "y", vorzeichen: 1, optionen: { nurBohrung: true }, richte: entlueftY },
      ],
      kontrast: {
        leer: [0, 0],
        faelle: [{ name: "Eingang X", zustand: [6, 0], raum: "X" }, { name: "Eingang Y", zustand: [0, 6], raum: "Y" }, { name: "Ausgang", zustand: [6, 6], raum: "A" }],
        mitte: { name: "3 bar", zustand: [3, 0], raum: "X", voll: "Eingang X" },
      },
      abhebung: { name: "der Kolben", zustand: [6, 6], raum: "A", teil: '[data-g="kolben"] [data-lage="schnitt"]', rand: '[data-g="kolben"] [data-lage="schnitt"] path.kante-schnitt' },
      lesetext: ["table.wahrheit th", "table.wahrheit td", "table.wahrheit caption"],
      telefon: {
        zustand: [6, 3], regler: ["#druck-x", "#druck-y", "#zeitlupe"], zeilenMin: 3,
        zusatz: async () => {
          const tab = await seite.evaluate(() => { const t = document.querySelector("table.wahrheit").getBoundingClientRect(); return { l: t.left, r: t.right, w: innerWidth }; });
          V(`die Wahrheitstabelle liegt bei 390 px im Fenster (${tab.l.toFixed(0)}…${tab.r.toFixed(0)})`, tab.l >= 0 && tab.r <= tab.w);
        },
      },
      zerlegen: { zustand: [0, 6], hubTeile: "[data-hub]", hubName: "der Kolben mit seinen Dichtringen" },
    },
    spezifisch: async () => {
      const mm = (await h.masstab()).mm;

      // --- piston and rings: where they sit in pixels, state by state ----------------------------------------
      await seite.click("#btn-auto");                         // stop the cycle for the measuring
      await zeitlupe(1);
      await stelle([6, 0]);
      const xGesperrt = await kolben();                       // X higher: its head shuts X
      const ringXzu = await ringAbstand("X", mm), ringYauf = await ringAbstand("Y", mm);
      await stelle([0, 6]);
      const yGesperrt = await kolben();                       // Y higher: its head shuts Y
      const ringXauf = await ringAbstand("X", mm), ringYzu = await ringAbstand("Y", mm);
      const dx = xGesperrt.x - yGesperrt.x, dy = xGesperrt.y - yGesperrt.y;
      V(`der Kolben wandert um den Hub (${MASSE.hub} mm) von Sitz zu Sitz (${dx.toFixed(1)} / ${dy.toFixed(1)} px, erwartet ${(mm.x * MASSE.hub).toFixed(1)} / ${(mm.y * MASSE.hub).toFixed(1)}) und mehr als 3 px`,
        Math.abs(dx - mm.x * MASSE.hub) <= 1 && Math.abs(dy - mm.y * MASSE.hub) <= 1 && Math.hypot(dx, dy) >= 3);
      const hubZu = MASSE.hub;
      V(`X gesperrt: der Dichtring des Kopfes X liegt auf dem Hals (${ringXzu.mm.toFixed(2)} mm von der Halswand), der Ring Y steht ${ringYauf.mm.toFixed(2)} mm ab`,
        Math.abs(ringXzu.mm - (GEO.R_SCHNUR + 0.02)) <= 0.15 && Math.abs(ringYauf.mm - (GEO.R_SCHNUR + 0.02 + hubZu)) <= 0.15 && ringXzu.quer < 1.5 && ringYauf.quer < 1.5);
      V(`Y gesperrt: der Dichtring des Kopfes Y liegt auf dem Hals (${ringYzu.mm.toFixed(2)} mm), der Ring X steht ${ringXauf.mm.toFixed(2)} mm ab`,
        Math.abs(ringYzu.mm - (GEO.R_SCHNUR + 0.02)) <= 0.15 && Math.abs(ringXauf.mm - (GEO.R_SCHNUR + 0.02 + hubZu)) <= 0.15 && ringYzu.quer < 1.5 && ringXauf.quer < 1.5);
      await stelle([6, 0]);
      V("nur X an: der Kolben liegt am Sitz X und sperrt X (Modell und Anzeige)", (await modell()).s === 0 && /Kolben sperrt: X/.test(await text()));
      await stelle([0, 6]);
      V("nur Y an: der Kolben liegt am Sitz Y und sperrt Y (Modell und Anzeige)", (await modell()).s === 1 && /Kolben sperrt: Y/.test(await text()));

      // --- the four cases and last-comes-first-served, with the model running ------------------------------------
      await stelle([0, 0]);
      await schalte(6, 0, { s: 0, pA: 0 });
      V("nur X an: A bleibt drucklos (Y ist offen und drucklos)", /Ausgang A 0,0 bar/.test(await text()) && (await modell()).s === 0);
      const nurX = await kolben();
      await schalte(6, 6, { s: 0, pA: 6 });
      const beideX = await kolben();
      V("X zuerst, dann Y dazu: der Kolben bleibt, A bekommt 6 bar (wer zuletzt kommt, kommt durch)",
        Math.abs(beideX.x - nurX.x) <= 1 && Math.abs(beideX.y - nurX.y) <= 1 && /Ausgang A 6,0 bar/.test(await text()) && /Kolben sperrt: X/.test(await text()));
      await schalte(0, 6, { s: 1, pA: 0 });
      V("X aus: der Kolben wechselt nach Y, A entlüftet über X auf 0 bar", Math.abs((await kolben()).x - yGesperrt.x) <= 1 && /Ausgang A 0,0 bar/.test(await text()));
      await schalte(0, 0, { pA: 0 });
      V("beide aus: A bleibt drucklos, der Kolben bleibt liegen", /Ausgang A 0,0 bar/.test(await text()) && (await modell()).s === 1);
      await fuellenX();
      const beideY = await kolben();
      V("Y zuerst, dann X dazu: der Kolben bleibt bei Y, A bekommt 6 bar",
        Math.abs(beideY.x - yGesperrt.x) <= 1 && Math.abs(beideY.y - yGesperrt.y) <= 1 && /Ausgang A 6,0 bar/.test(await text()) && /Kolben sperrt: Y/.test(await text()));
      await stelle([6, 3]);
      V("X 6, Y 3: der höhere Druck sperrt seinen eigenen Eingang X, A bekommt den kleineren Druck 3 bar",
        /Kolben sperrt: X/.test(await text()) && /Ausgang A 3,0 bar/.test(await text()) && (await modell()).s === 0);
      await stelle([3, 6]);
      V("X 3, Y 6: Y wird gesperrt, A bekommt wieder den kleineren Druck 3 bar", /Kolben sperrt: Y/.test(await text()) && /Ausgang A 3,0 bar/.test(await text()) && (await modell()).s === 1);

      // --- rooms: tones follow the pressure, not fixed sides ------------------------------------------------
      await stelle([0, 0]);
      const leer = await raeume();
      await stelle([6, 0]);
      const nurXr = await raeume();
      V("nur X an: Raum X kräftig, Raum Y und Ausgang A blass", staerker(nurXr.X, leer.X) && gleich(nurXr.Y, leer.Y) && gleich(nurXr.A, leer.A));
      await stelle([0, 6]);
      const nurYr = await raeume();
      V("nur Y an: Raum Y kräftig, Raum X und Ausgang A blass", staerker(nurYr.Y, leer.Y) && gleich(nurYr.X, leer.X) && gleich(nurYr.A, leer.A));
      await stelle([6, 6]);
      const beide = await raeume();
      V("beide an: alle drei Räume kräftig", staerker(beide.X, leer.X) && staerker(beide.Y, leer.Y) && staerker(beide.A, leer.A));
      V("beide aus: alle drei Räume blass und gleich", gleich(leer.X, leer.Y) && gleich(leer.Y, leer.A));
      await stelle([3, 0]);
      const halb = await raeume();
      V(`3 bar ist ein Mischton zwischen blass und kräftig (${halb.X.toFixed(3)} zwischen ${leer.X.toFixed(3)} und ${nurXr.X.toFixed(3)})`,
        (modus === "light" ? halb.X < leer.X - 0.01 && halb.X > nurXr.X + 0.01 : halb.X > leer.X + 0.01 && halb.X < nurXr.X - 0.01));
      await stelle([6, 3]);
      const gemischt = await raeume();
      V("gesperrt ist nicht drucklos: der gesperrte Eingang X (6 bar) behält seinen kräftigen Ton, Y und A zeigen beide 3 bar",
        staerker(gemischt.X, leer.X) && staerker(gemischt.Y, leer.Y) && gleich(gemischt.Y, gemischt.A) && /Kolben sperrt: X/.test(await text()));
      V("der Ton richtet sich nach der Höhe des Drucks: A mit 3 bar blasser als mit 6 bar", modus === "light" ? gemischt.A > beide.A + 0.01 : gemischt.A < beide.A - 0.01);

      // --- the symbol: the piston's slide and the tones of its three parts ------------------------------------
      const symbol = () => seite.evaluate(() => {
        const ton = (n) => document.querySelector(`.beifigur-symbol [data-teil="${n}"].sz-teil`).getAttribute("class");
        const k = document.querySelector('.beifigur-symbol [data-teil="kolben"]').getBoundingClientRect();
        const rahmen = document.querySelector(".beifigur-symbol .sz-rahmen").getBoundingClientRect();
        return { x: ton("x"), y: ton("y"), ausgang: ton("ausgang"), kolbenX: k.left, rahmenX: rahmen.left };
      });
      await stelle([6, 0]);
      const syX = await symbol();
      V("Symbol, nur X an: Kolben links (X gesperrt), X kräftig, Y und Ausgang blass", /stark/.test(syX.x) && /blass/.test(syX.y) && /blass/.test(syX.ausgang));
      await stelle([0, 6]);
      const syY = await symbol();
      V(`Symbol, nur Y an: der Kolben ist nach links gerutscht (${(syX.kolbenX - syY.kolbenX).toFixed(1)} px), Y kräftig, X und Ausgang blass`,
        syX.kolbenX - syY.kolbenX > 3 && /stark/.test(syY.y) && /blass/.test(syY.x) && /blass/.test(syY.ausgang));
      await stelle([6, 6]);
      const syBeide = await symbol();
      V("Symbol, beide an: alle drei Teile kräftig (A bekommt Druck)", /stark/.test(syBeide.x) && /stark/.test(syBeide.y) && /stark/.test(syBeide.ausgang));
      await stelle([0, 0]);
      const syAus = await symbol();
      V("Symbol, beide aus: alle drei Teile blass", /blass/.test(syAus.x) && /blass/.test(syAus.y) && /blass/.test(syAus.ausgang));
      // the tone is drawn, not only named: the strong and the pale part really differ
      await stelle([6, 0]);
      const strichTon = (n) => seite.evaluate((nn) => {
        const t = getComputedStyle(document.querySelector(`.beifigur-symbol [data-teil="${nn}"].sz-teil path`)).stroke;
        const srgb = t.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
        const c = srgb ? [1, 2, 3].map((i) => Number(srgb[i])) : (t.match(/[\d.]+/g) || []).slice(0, 3).map((v) => Number(v) / 255);
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      }, n);
      V("Symbol: die Striche zeigen die zwei Blautöne wirklich", staerker(await strichTon("x"), await strichTon("y")));

      // --- particles: which route carries air; the shut input carries none -------------------------------------
      await seite.evaluate(() => { window.__figur.stelle(6, 0); });
      await seite.evaluate(() => window.__figur.schalte(6, 6));
      V("Y wird zuletzt zugeschaltet: Teilchen auf dem Weg von Eingang Y zum Ausgang", await h.warteTeilchen("y", 6));
      let t = await h.teilchen();
      V(`der gesperrte Eingang X bekommt nichts (Weg X: ${t.x.n} Teilchen)`, t.x.n === 0 && t.y.n >= 6);
      await seite.evaluate(() => { window.__figur.stelle(0, 6); });
      await seite.evaluate(() => window.__figur.schalte(6, 6));
      V("X wird zuletzt zugeschaltet: Teilchen auf dem Weg von Eingang X zum Ausgang", await h.warteTeilchen("x", 6));
      t = await h.teilchen();
      V(`der gesperrte Eingang Y bekommt nichts (Weg Y: ${t.y.n} Teilchen)`, t.y.n === 0 && t.x.n >= 6);
      // A bleibt bei nur einem Signal drucklos: nothing flows at all
      await stelle([6, 0]);
      t = await h.teilchen();
      V("nur ein Signal: A bleibt drucklos, auf keinem Weg strömt etwas", t.x.n === 0 && t.y.n === 0);

      // while the piston is on its way (slow motion 1/50: the changeover lasts 400 ms, several frames even on a loaded machine)
      await zeitlupe(50);
      await seite.evaluate(() => { window.__figur.stelle(6, 0); });
      await seite.evaluate(() => window.__figur.schalte(0, 6));
      const unterwegs = await seite.waitForFunction(() => { const z = window.__figur.modell(); return z.s > 0.1 && z.s < 0.9; }, null, { timeout: 3000 }).then(() => true, () => false);
      V("der Kolben ist im Zeitlupen-Lauf unterwegs zu sehen (Lage zwischen den Sitzen)", unterwegs);
      // The routes are drawn for the open input: while the head sweeps over them for these 8 ms a particle may lie over the moving parts
      // (the air passes the head in that instant); everything that stands still is still checked.
      const mitte = await h.luftPruefung(["anschlussX", "anschlussY", "anschluss2"], true);
      V(`im Lauf: nichts liegt außerhalb der Luft oder auf einem stehenden Teil (Teilchen: ${mitte.gezaehlt})${mitte.falsch.length ? " — " + mitte.falsch.slice(0, 3).join(", ") : ""}`, mitte.falsch.length === 0);
      await seite.waitForFunction(() => window.__figur.modell().s === 1, null, { timeout: 5000 });
      await zeitlupe(1);

      // --- slow motion: the 8 ms of the changeover are seen in flight -----------------------------------------------
      await zeitlupe(50);
      await seite.evaluate(() => { window.__figur.stelle(6, 0); });
      const flug = await seite.evaluate(async () => {
        const t0 = performance.now();
        window.__figur.schalte(0, 6);
        let sichtbarUnterwegs = 0, ende = null;
        while (performance.now() - t0 < 3000) {
          await new Promise((r) => requestAnimationFrame(r));
          const s = window.__figur.modell().s;
          if (s > 0.05 && s < 0.95) sichtbarUnterwegs += 1;
          if (s === 1) { ende = performance.now() - t0; break; }
        }
        return { sichtbarUnterwegs, ende };
      });
      V(`Zeitlupe 1/50: der Kolben ist ${flug.sichtbarUnterwegs} Bilder lang unterwegs (${flug.ende === null ? "kommt nicht an" : Math.round(flug.ende)} ms für 8 ms Modellzeit)`,
        flug.sichtbarUnterwegs >= 3 && flug.ende !== null && flug.ende > 200);
      await zeitlupe(1);

      // --- readout: the model's numbers, two lines, wrapping --------------------------------------------------------
      await stelle([6, 0]);
      V("Anzeige: zwei Zeilen mit beiden Eingängen, dem Ausgang, dem gesperrten Eingang und dem Durchfluss",
        (await text()) === "Eingang X 6,0 bar · Eingang Y 0,0 bar · Ausgang A 0,0 bar\nKolben sperrt: X · Durchfluss 0 l/min");
      V("Anzeige: Zahl und Einheit hängen mit geschütztem Leerzeichen zusammen (kein „bar“ allein am Zeilenende)", /\d bar/.test(await h.text()) && !/\d bar/.test(await h.text()));
      await stelle([0, 6]);
      V("Anzeige nach dem Umschalten: Y gesperrt, A bleibt drucklos", (await text()) === "Eingang X 0,0 bar · Eingang Y 6,0 bar · Ausgang A 0,0 bar\nKolben sperrt: Y · Durchfluss 0 l/min");
      await stelle([6, 3]);
      V("Anzeige 6/3 bar: Eingang X gesperrt, Ausgang 3,0", /Eingang Y 3,0 bar/.test(await text()) && /Ausgang A 3,0 bar/.test(await text()) && /Kolben sperrt: X/.test(await text()));
      // the flow in the readout while the chamber fills: a number from the model (at 1/50 the 5 ms constant lasts a few frames)
      await stelle([6, 0]);
      await zeitlupe(50);
      await seite.evaluate(() => window.__figur.schalte(6, 6));
      const fluss = await seite.waitForFunction(() => { const m = document.querySelector("[data-readout]").textContent.match(/Durchfluss\s(−?\d+)\sl\/min/); return m && Number(m[1]) > 0; }, null, { timeout: 3000 }).then(() => true, () => false);
      V("beim Füllen zeigt die Anzeige einen Durchfluss über 0 l/min (aus dem Modell)", fluss);
      await zeitlupe(1);
      await seite.waitForFunction(() => window.__figur.modell().pA > 6.9, null, { timeout: 5000 });
      await seite.evaluate(() => window.__figur.schalte(6, 0));
      const entlueftet = await seite.waitForFunction(() => /Durchfluss\s−\d+\sl\/min/.test(document.querySelector("[data-readout]").textContent), null, { timeout: 5000 }).then(() => true, () => false);
      V("beim Entlüften über den offenen Eingang zeigt die Anzeige einen negativen Durchfluss", entlueftet);

      // --- the controls really switch ------------------------------------------------------------------------------
      await stelle([0, 0]);
      await seite.fill("#druck-x", "6");
      await seite.dispatchEvent("#druck-x", "input");
      await seite.waitForFunction(() => /Eingang X 6,0/.test(document.querySelector("[data-readout]").textContent), null, { timeout: 5000 });
      V("der Regler Eingang X allein schaltet A nicht durch (Y ist offen und drucklos)", /Ausgang A 0,0 bar/.test(await text()) && /Eingang X 6,0 bar/.test(await text()));
      V("die Anzeige des Reglers nennt den Wert mit Komma", (await seite.textContent("#druck-x-wert")) === "6,0 bar");
      await seite.fill("#druck-y", "8");
      await seite.dispatchEvent("#druck-y", "input");
      await seite.waitForFunction(() => window.__figur.modell().s === 1 && Math.abs(window.__figur.modell().pA - 7) < 0.02, null, { timeout: 5000 });
      V("Y 8 bar gegen X 6 bar: der höhere Druck sperrt Y, A bekommt den kleineren Druck 6 bar", /Kolben sperrt: Y/.test(await text()) && /Ausgang A 6,0 bar/.test(await text()));
      V("der Regler geht bis 8 bar in Schritten von 0,5", (await seite.getAttribute("#druck-y", "max")) === "8" && (await seite.getAttribute("#druck-y", "step")) === "0.5");
      await seite.click("#btn-auto");
      V("die Automatik ist wieder an", (await seite.getAttribute("#btn-auto", "aria-pressed")) === "true");
      await seite.fill("#druck-x", "2");
      await seite.dispatchEvent("#druck-x", "input");
      V("ein Eingriff am Regler schaltet die Automatik aus", (await seite.getAttribute("#btn-auto", "aria-pressed")) === "false");

      // --- the eight-step cycle: the order, the piston's place and the output's pressure at each step -----------------
      await stelle([0, 0]);
      await zeitlupe(1);
      await seite.click("#btn-auto");
      // [X, Y] given, s, A in bar: the spec's order (only X; Y comes; X off; both off; only Y; X comes with the smaller pressure; Y off; both off)
      const soll = [[6, 0, 0, 0], [6, 6, 0, 6], [0, 6, 1, 0], [0, 0, 1, 0], [0, 6, 1, 0], [3, 6, 1, 3], [3, 0, 0, 0], [0, 0, 0, 0]];
      const folge = await seite.evaluate(async (erwartet) => {
        const schritte = [];
        const gesehen = new Set();
        const t0 = performance.now();
        while (schritte.length < 8 && performance.now() - t0 < 12000) {
          await new Promise((r) => requestAnimationFrame(r));
          const i = window.__figur.autoSchritt();
          if (!gesehen.has(i)) {
            gesehen.add(i);
            // the model needs a moment after the step: wait until the piston has landed and the output has arrived
            let n = 0;
            while (n < 90) {
              await new Promise((r) => requestAnimationFrame(r));
              const z = window.__figur.modell();
              if (Math.abs(z.pA - (1 + erwartet[i][3])) < 0.05 && (z.s === 0 || z.s === 1)) break;
              n += 1;
            }
            const z = window.__figur.modell();
            schritte.push({ i, wunsch: window.__figur.wunsch(), s: z.s, pA: z.pA - 1 });
          }
        }
        return schritte;
      }, soll);
      V(`die Automatik beginnt bei „nur X an“ und spielt die acht Schritte in der Reihenfolge der Spezifikation (${folge.map((x) => x.i).join("")})`,
        folge.length === 8 && folge.every((x, k) => x.i === k && x.wunsch[0] === soll[k][0] && x.wunsch[1] === soll[k][1]));
      V(`der Kolben liegt bei jedem Schritt, wo der höhere Druck ihn hinschiebt (${folge.map((x) => x.s).join("")})`, folge.length === 8 && folge.every((x, k) => x.s === soll[k][2]));
      V(`Schritt 1 (nur X): A bleibt 0 bar, Schritt 2 (Y dazu): A = 6 bar, Schritt 6 (X mit 3 bar): A = 3 bar, nicht 6 (${folge.map((x) => x.pA.toFixed(1)).join(" ")})`,
        folge.length === 8 && folge.every((x, k) => Math.abs(x.pA - soll[k][3]) < 0.06));
      // a click that switches it off and on again starts over at step 0
      await seite.click("#btn-auto");
      await seite.click("#btn-auto");
      V("jeder Klick, der die Automatik einschaltet, beginnt wieder bei Schritt 0 (nur X an)", (await seite.evaluate(() => window.__figur.autoSchritt())) === 0
        && (await seite.evaluate(() => window.__figur.wunsch())).join() === "6,0");
      await seite.click("#btn-auto");

      // --- the text: truth table -----------------------------------------------------------------------------------------
      const tabelle = await seite.evaluate(() => {
        const tb = document.querySelector("table.wahrheit");
        return tb ? [...tb.querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => c.textContent.trim()).join("")) : null;
      });
      V("der Erklärtext enthält die Wahrheitstabelle als Tabelle mit den vier Fällen (UND)", JSON.stringify(tabelle) === JSON.stringify(["000", "100", "010", "111"]));
    },
  });
}
