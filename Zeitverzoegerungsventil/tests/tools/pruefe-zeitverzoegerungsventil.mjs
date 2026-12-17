// What only the time delay valve promises, on top of the checks every figure passes (figur/tests/tools/pruefe-figur.mjs) and the checks
// every section page passes (figur/tests/tools/pruefe-schnitt.mjs):
//
//   node figur/tests/tools/pruefe-figur.mjs http://127.0.0.1:8311/Zeitverzoegerungsventil/ \
//        Zeitverzoegerungsventil/tests/tools/pruefe-zeitverzoegerungsventil.mjs
//
// Measured on what the page does, in both builds (VZ and VZO): the moment the piston switches against the model's `zvVerzoegerung` (three throttle
// settings at two supply pressures), that a short pulse switches nothing, the return within the catalogue's 55 / 50 ms, the reservoir's tone in
// several measured stages, which route carries particles (few and slow through the throttle, many and fast through the check valve), the readout,
// the symbol, the piston's, the discs', the screw's and the ball's places in pixels, the controls and the automatic cycle.
// Every TIME is MODEL time: a loop inside the page reads the model's own clock (`modell().t`) frame by frame, so a loaded machine changes how many
// frames a measurement takes, not what it measures; the allowed error is 5 % plus one frame's model time. No wait is a fixed time: each waits for a
// state of the page, and one that runs out is a named failure, never swallowed.
import { hilfen, schnittPruefungen, leucht } from "../../../figur/tests/tools/pruefe-schnitt.mjs";
import { ZV, zvRuhe, zvAbsolut, zvAnzeige, zvAnzeigeZeilen, zvVerzoegerung, zvRueckstellzeit, zvOeffnung } from "../../../figur/zeitverzoegerungsventil.mjs";

const NBSP = "\u00a0";
const BAUARTEN = ["vz", "vzo"];

export default async function pruefeZeitverzoegerungsventil(ctx) {
  const { seite, V, modus } = ctx;
  const h = hilfen(seite, modus);
  const GEO = await seite.evaluate(() => window.__figur.geometrie);
  const text = async () => (await h.text()).replaceAll(NBSP, " ");
  const modell = () => seite.evaluate(() => { const z = window.__figur.modell(); return { k: z.k, ziel: z.ziel, pS: z.pS, p2: z.p2, t: z.t, pVers: z.pVers, zapfen: z.zapfen, lippe: z.lippe }; });
  /** A state at once, the drawing settled (no particles). */
  const stelle = async (o = {}) => { await seite.evaluate((x) => window.__figur.stelle(x), o); await h.nachBildern(4); };
  const schalte = (o) => seite.evaluate((x) => window.__figur.schalte(x), o);
  const aktuelleBauart = () => seite.evaluate(() => window.__figur.bauart());
  /** The other build, through its button; waits for the page to say it is there. */
  const waehleBauart = async (name) => {
    if ((await aktuelleBauart()) === name) return;
    await seite.click(`button[data-bauart="${name}"]`);
    await seite.waitForFunction((n) => window.__figur.bauart() === n, name, { timeout: 5000 }).catch((e) => { throw new Error(`Bauart ${name} nicht erreicht (${e.message.split("\n")[0]})`); });
    await h.nachBildern(3);
  };
  /** Wait for a state of the page; a wait that runs out is a failed check with its own name (the run goes on), never swallowed. */
  const wartet = async (was, fn, arg, timeout) => {
    try { await seite.waitForFunction(fn, arg, { timeout }); return true; } catch (e) { V(`${was} (nach ${timeout} ms nicht erreicht: ${e.message.split("\n")[0]})`, false); return false; }
  };
  const autoAus = async () => { if ((await seite.getAttribute("#btn-auto", "aria-pressed")) === "true") await seite.click("#btn-auto"); };
  /** The time factor of the slow motion through the slider. */
  const zeitlupe = (n) => h.zeitlupe(n);
  const mitte = (sel) => seite.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const KOLBEN = '[data-g="kolben"] [data-lage="schnitt"]';
  const TELLER = (b) => `[data-g="teller"][data-variante="${b}"] [data-lage="schnitt"] path[style*="stroke"]`;

  // --- the model's expectations, computed here from the same source as the page ---------------------------------------------------
  const erwartetVerz = (b, umdr, bar) => zvVerzoegerung(ZV[b], umdr, zvAbsolut(bar));
  const zustandErwartet = (b, { betaetigt = false, pVers = 6, umdr = 3 } = {}) => {
    const z = zvRuhe(b, pVers, umdr);
    if (betaetigt) { z.pS = z.pVers; z.k = 1; z.ziel = 1; z.p2 = b === "vz" ? z.pVers : 1; }
    return z;
  };
  const zeilenErwartet = (b, o) => zvAnzeigeZeilen(zvAnzeige(zustandErwartet(b, o), ZV[b], o.umdr ?? 3));

  // --- measurements inside the page (frame by frame, on the model's clock) ------------------------------------------------------------
  // The loops below read the model's clock; each also stops after 60 s of wall time, so a page whose model has stopped fails the check instead of hanging it.
  /** Press the signal button and run until the piston is sent (the model's target flips to 1) or `max` model seconds have passed. */
  const messeSchalten = (max) => seite.evaluate(async (grenze) => {
    const z = window.__figur.modell();
    const bild = () => new Promise((r) => requestAnimationFrame(r));
    const t0 = z.t, w0 = performance.now();
    document.getElementById("btn-signal").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1 }));
    let vorher = z.t;
    for (;;) {
      await bild();
      if (z.ziel === 1) return { t: z.t - t0, bild: z.t - vorher };
      if (z.t - t0 > grenze || performance.now() - w0 > 60000) return { t: null, bild: z.t - vorher };
      vorher = z.t;
    }
  }, max);
  const loslassen = () => seite.evaluate(() => { document.getElementById("btn-signal").dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1 })); });
  /** Take the signal away and run until the piston is home (k = 0). */
  const messeRueck = (max) => seite.evaluate(async (grenze) => {
    const z = window.__figur.modell();
    const bild = () => new Promise((r) => requestAnimationFrame(r));
    const t0 = z.t, w0 = performance.now();
    window.__figur.schalte({ signal: false });
    let vorher = z.t;
    for (;;) {
      await bild();
      if (z.k === 0) return { t: z.t - t0, bild: z.t - vorher };
      if (z.t - t0 > grenze || performance.now() - w0 > 60000) return { t: null, bild: z.t - vorher };
      vorher = z.t;
    }
  }, max);
  /** One click on "Kurzer Impuls": how long the signal lasts, what the piston and the output do meanwhile and until the reservoir has run empty. */
  const messeImpuls = (max) => seite.evaluate(async (grenze) => {
    const F = window.__figur, z = F.modell();
    const bild = () => new Promise((r) => requestAnimationFrame(r));
    const t0 = z.t, w0 = performance.now();
    let dauer = null, maxK = 0, maxPS = 0, minP2 = Infinity, maxP2 = -Infinity, bildMax = 0, vorher = z.t;
    document.getElementById("btn-impuls").click();
    for (;;) {
      await bild();
      bildMax = Math.max(bildMax, z.t - vorher);
      vorher = z.t;
      maxK = Math.max(maxK, z.k); maxPS = Math.max(maxPS, z.pS); minP2 = Math.min(minP2, z.p2); maxP2 = Math.max(maxP2, z.p2);
      if (dauer === null && !F.signal()) dauer = z.t - t0;
      if (dauer !== null && z.pS < 1.02) break;
      if (z.t - t0 > grenze || performance.now() - w0 > 60000) break;
    }
    return { dauer, maxK, maxPS, minP2, maxP2, bild: bildMax, ende: z.t - t0 };
  }, max);
  /** The particles of every route: count of the visible ones. */
  const zaehle = async () => Object.fromEntries(Object.entries(await h.teilchen()).map(([k, v]) => [k, v.n]));
  const raumTon = async (punkt) => leucht(await h.pixelAnBild(punkt));

  // --- states the shared checks use -------------------------------------------------------------------------------------------------
  const fuellen = async () => { await stelle({}); await zeitlupe(4); await schalte({ signal: true }); await h.warteTeilchen("drossel", 3); };
  const entleeren = async () => { await stelle({ betaetigt: true }); await schalte({ signal: false }); await h.warteTeilchen("frei", 4); };
  const durchschalten = async (b) => { await stelle({}); await schalte({ signal: true }); await h.warteTeilchen(b === "vz" ? "zu" : "ab", 3); };
  const zurueck = async (b) => { await stelle({ betaetigt: true }); await schalte({ signal: false }); await h.warteTeilchen(b === "vz" ? "ab" : "zu", 3); };

  await schnittPruefungen({
    ...ctx,
    h,
    beschreibung: {
      stelle,
      zeitlupe: { aus: "Die Seite beginnt in Echtzeit, weil Sekunden ihr Gegenstand sind; den Regler und den Lauf in Zeitlupe prüft die Seite selbst (Abschnitt Zeitlupe)" },
      luftwege: true,
      festeTeile: ["kolben", "teller", "feder", "kugel", "drossel", "kappe6", "schutzkappe", "nippel"],
      ruhe: [
        { name: "in Ruhe (6 bar, kein Signal)", zustand: {} },
        { name: "betätigt und gefüllt (Signal an, nichts strömt)", zustand: { betaetigt: true } },
        { name: "ohne Versorgung (0 bar)", zustand: { pVers: 0 } },
        { name: "Speicher halb gefüllt, Signal weg und Druck gleich (nichts strömt)", zustand: { pVers: 6, pS: 0 } },
      ],
      stroemung: [
        { name: "Füllen des Speichers durch die Drossel", mindestens: 3, richte: fuellen },
        { name: "Entleeren des Speichers durch das Rückschlagventil", mindestens: 4, richte: entleeren },
        { name: "Durchschalten des Hauptwegs", mindestens: 3, richte: () => durchschalten("vz") },
        { name: "Entlüften des Ausgangs über 3", mindestens: 3, richte: () => zurueck("vz") },
      ],
      // The first stretch of each route runs along a vertical bore: up the screen is the negative sum of the steps, down the positive one.
      richtung: [
        { name: "beim Füllen laufen die Teilchen von Anschluss 12 nach oben zur Drossel", strom: "drossel", vorzeichen: -1, optionen: { nurBohrung: true }, richte: fuellen },
        { name: "beim Entleeren laufen sie aus dem Speicher nach unten zum Rückschlagventil", strom: "frei", vorzeichen: 1, optionen: { nurBohrung: true }, richte: entleeren },
        { name: "beim Durchschalten laufen sie von Anschluss 1 nach oben in das Ventil", strom: "zu", vorzeichen: -1, optionen: { nurBohrung: true }, richte: () => durchschalten("vz") },
        { name: "beim Entlüften laufen sie von Anschluss 2 nach oben in das Ventil", strom: "ab", vorzeichen: -1, optionen: { nurBohrung: true }, richte: () => zurueck("vz") },
      ],
      kontrast: {
        leer: { pVers: 0 },
        faelle: [
          { name: "Anschluss 1", zustand: {}, raum: "V" },
          { name: "Leitung 12", zustand: { signal: true }, raum: "Z" },
          { name: "Speicher", zustand: { betaetigt: true }, raum: "S" },
          { name: "Ausgang 2", zustand: { betaetigt: true }, raum: "A" },
        ],
        mitte: { name: "3 bar", zustand: { pVers: 3 }, raum: "V", voll: "Anschluss 1" },
      },
      abhebung: { name: "der schwarze Sitzteller", zustand: {}, raum: "V", teil: TELLER("vz"), rand: TELLER("vz") },
      lesetext: ["table.wahrheit th", "table.wahrheit td", "table.wahrheit caption"],
      telefon: {
        zustand: { betaetigt: true }, regler: ["#umdr", "#p-vers", "#zeitlupe"], zeilenMin: 3,
        zusatz: async () => {
          const tab = await seite.evaluate(() => { const t = document.querySelector("table.wahrheit").getBoundingClientRect(); return { l: t.left, r: t.right, w: innerWidth }; });
          V(`die Tabelle des Erklärtexts liegt bei 390 px im Fenster (${tab.l.toFixed(0)}…${tab.r.toFixed(0)})`, tab.l >= 0 && tab.r <= tab.w);
          const knoepfe = await seite.evaluate(() => ["btn-signal", "btn-impuls"].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }));
          V("bei 390 px liegen beide Signalknöpfe im Fenster", knoepfe.every(Boolean));
        },
      },
      zerlegen: { zustand: { betaetigt: true }, hubTeile: "[data-hub]", hubName: "der Kolben mit den Tellern, die Schraube und die Kugel" },
    },
    spezifisch: async () => {
      const mm = (await h.masstab()).mm;
      // the page starts in real time: seconds are what it is about (read before anything here has touched the slider)
      V("Zeitlupe beginnt bei Echtzeit (1×) und geht bis 1/50", (await seite.inputValue("#zeitlupe")) === "1" && (await seite.textContent("#zeitlupe-wert")) === "1×"
        && (await seite.getAttribute("#zeitlupe", "max")) === "50" && (await seite.evaluate(() => window.__figur.zeitlupe())) === 1);
      await autoAus();

      // --- the numbers that stand in the text and the model, once -----------------------------------------------------------------
      V("Verzögerung im Modell: Drossel ganz auf 0,25 s, Drossel am Anschlag 5 s (Katalog, bei 6 bar)",
        Math.abs(erwartetVerz("vz", 6, 6) - 0.25) < 0.005 && Math.abs(erwartetVerz("vz", 0.3, 6) - 5) < 0.05 && Math.abs(erwartetVerz("vzo", 6, 6) - 0.25) < 0.005);
      V(`Rückstellzeit im Modell bei 6 bar am langsamsten Anschlag: VZ ${Math.round(zvRueckstellzeit(ZV.vz, 0.3, 7) * 1000)} ms, VZO ${Math.round(zvRueckstellzeit(ZV.vzo, 0.3, 7) * 1000)} ms (Katalog 55 / 50)`,
        Math.round(zvRueckstellzeit(ZV.vz, 0.3, 7) * 1000) === 55 && Math.round(zvRueckstellzeit(ZV.vzo, 0.3, 7) * 1000) === 50);

      for (const b of BAUARTEN) {
        await waehleBauart(b);
        await autoAus();
        const name = b === "vz" ? "VZ" : "VZO";

        // --- which parts show: the other build's discs are hidden, its legend entry and symbol follow the switch -------------------
        const sicht = await seite.evaluate(() => ({
          tellerSichtbar: [...document.querySelectorAll('[data-g="teller"]')].filter((g) => !g.hasAttribute("hidden")).map((g) => g.dataset.variante),
          symbole: [...document.querySelectorAll(".beifigur-symbol svg")].filter((s) => !s.closest("[hidden]")).map((s) => s.dataset.bauart),
          eintrag: document.querySelector('.pickbtn[data-pick="teller"]').textContent,
          gedrueckt: [...document.querySelectorAll("button[data-bauart]")].filter((x) => x.getAttribute("aria-pressed") === "true").map((x) => x.dataset.bauart),
        }));
        V(`${name}: nur die Teller dieser Bauart (${sicht.tellerSichtbar.length}) und ihr Schaltzeichen sind zu sehen, der Schalter zeigt sie`,
          sicht.tellerSichtbar.length === (b === "vz" ? 1 : 2) && sicht.tellerSichtbar.every((v) => v === b) && sicht.symbole.join() === b && sicht.gedrueckt.join() === b);
        V(`${name}: der Legendeneintrag des Tellers sagt „${b === "vz" ? "Sitzteller (einer" : "Zwei Sitzteller"}“`, sicht.eintrag.includes(b === "vz" ? "Sitzteller (einer" : "Zwei Sitzteller"));

        // --- places in pixels: piston, discs, screw, ball ------------------------------------------------------------------------------
        await stelle({});
        const kolbenRuhe = await mitte(KOLBEN);
        const tellerRuhe = [];
        for (const d of await seite.$$(`[data-g="teller"][data-variante="${b}"]`)) tellerRuhe.push(await d.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
        await stelle({ betaetigt: true });
        const kolbenBet = await mitte(KOLBEN);
        const tellerBet = [];
        for (const d of await seite.$$(`[data-g="teller"][data-variante="${b}"]`)) tellerBet.push(await d.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
        const dx = kolbenBet[0] - kolbenRuhe[0], dy = kolbenBet[1] - kolbenRuhe[1];
        V(`${name}: der Kolben fährt um den Hub (${GEO.HUB} mm) nach rechts (${dx.toFixed(1)} / ${dy.toFixed(1)} px, erwartet ${(mm.x * GEO.HUB).toFixed(1)} / ${(mm.y * GEO.HUB).toFixed(1)}), mehr als 3 px`,
          Math.abs(dx - mm.x * GEO.HUB) <= 1 && Math.abs(dy - mm.y * GEO.HUB) <= 1 && Math.hypot(dx, dy) >= 3);
        V(`${name}: ${tellerRuhe.length === 1 ? "der Teller fährt" : "beide Teller fahren"} mit dem Kolben`,
          tellerRuhe.every((p, i) => Math.abs(tellerBet[i][0] - p[0] - dx) <= 1 && Math.abs(tellerBet[i][1] - p[1] - dy) <= 1));
        for (const [zust, o] of [["in Ruhe", zustandErwartet(b, {})], ["betätigt", zustandErwartet(b, { betaetigt: true })]]) {
          const w = zvOeffnung(o, ZV[b]);
          V(`${name} ${zust}: 1 → 2 ${w.zu > 0.5 ? "offen" : "zu"} und 2 → 3 ${w.ab > 0.5 ? "offen" : "zu"} nach dem Modell (Kolben bei ${o.k})`,
            (b === "vz") === (zust === "betätigt") ? w.zu > 0.5 && w.ab < 0.5 : w.zu < 0.5 && w.ab > 0.5);
        }
        // the screw rises with the turns (more open) and the ball lifts with the lip
        await stelle({ umdr: 0.3 });
        const schraubeZu = await mitte('[data-g="drossel"] [data-lage="schnitt"]');
        await stelle({ umdr: 6 });
        const schraubeAuf = await mitte('[data-g="drossel"] [data-lage="schnitt"]');
        await stelle({});
        const kugelRuhe = await mitte('[data-g="kugel"] [data-lage="schnitt"]');
        await seite.evaluate(() => window.__figur.stelle({ betaetigt: true }));
        await seite.evaluate(() => window.__figur.schalte({ signal: false }));
        await wartet(`${name}: die Lippe hebt beim Entleeren ab`, () => window.__figur.modell().lippe > 0.99, null, 5000);
        await h.nachBildern(3);
        const kugelAuf = await mitte('[data-g="kugel"] [data-lage="schnitt"]');
        const nadelWeg = Math.hypot(schraubeAuf[0] - schraubeZu[0], schraubeAuf[1] - schraubeZu[1]);
        const pxZ = (await h.masstab()).pxZ;
        V(`${name}: die Schraube steigt von 0,3 auf 6 Umdrehungen um ${GEO.HUB_NADEL} mm (${nadelWeg.toFixed(1)} px, erwartet ${(GEO.HUB_NADEL * pxZ).toFixed(1)}), nach oben`,
          Math.abs(nadelWeg - GEO.HUB_NADEL * pxZ) <= 1 && schraubeAuf[1] < schraubeZu[1] - 2);
        V(`${name}: die Kugel hebt beim Entleeren um ${GEO.HUB_KUGEL} mm nach links vom Sitz ab (${(kugelRuhe[0] - kugelAuf[0]).toFixed(1)} px waagerecht)`,
          Math.hypot(kugelAuf[0] - kugelRuhe[0] - -mm.x * GEO.HUB_KUGEL, kugelAuf[1] - kugelRuhe[1] - -mm.y * GEO.HUB_KUGEL) <= 1.2);

        // --- the readout is the model's, in rest and actuated ---------------------------------------------------------------------------------
        for (const [zust, o] of [["in Ruhe", {}], ["betätigt", { betaetigt: true }], ["bei 3 bar und 1,5 Umdrehungen", { pVers: 3, umdr: 1.5 }]]) {
          await stelle(o);
          const soll = zeilenErwartet(b, o).join("\n").replaceAll(NBSP, " ");
          V(`${name} ${zust}: die Anzeige ist die des Modells (${soll.split("\n")[0].slice(0, 60)}…)`, (await text()) === soll);
        }

        // --- the symbol follows: the reservoir fills, the row of fields slides --------------------------------------------------------------
        const symbol = () => seite.evaluate((bb) => {
          const s = document.querySelector(`.beifigur-symbol svg[data-bauart="${bb}"]`);
          const fuell = Number(s.querySelector("[data-fuell]").getAttribute("width"));
          const d = s.querySelector("[data-steuerlinie]").getAttribute("d");
          return { fuell, breite: Number(s.getAttribute("data-speicher-breite")), linieEnde: Number(d.match(/L([-\d.]+)/)[1]), feld: Number(s.getAttribute("data-feldbreite")) };
        }, b);
        await stelle({});
        const syRuhe = await symbol();
        await stelle({ betaetigt: true });
        const syBet = await symbol();
        V(`${name}, Schaltzeichen: der Speicher ist in Ruhe leer (${syRuhe.fuell}) und betätigt voll (${syBet.fuell} von ${syBet.breite})`, syRuhe.fuell === 0 && Math.abs(syBet.fuell - syBet.breite) < 0.05);
        V(`${name}, Schaltzeichen: die Steuerlinie wird um ein Feld länger (${(syBet.linieEnde - syRuhe.linieEnde).toFixed(1)} px, erwartet ${syBet.feld})`, Math.abs(syBet.linieEnde - syRuhe.linieEnde - syBet.feld) < 0.1);
        await stelle({ pS: 3 });
        const syHalb = await symbol();
        V(`${name}, Schaltzeichen: bei 3 bar im Speicher ist er halb gefüllt (${syHalb.fuell} von ${syHalb.breite})`, Math.abs(syHalb.fuell - syHalb.breite * (3 / 6)) < 0.05);

        // --- time, on the model's clock: the switching moment against the model's formula --------------------------------------------------
        for (const [umdr, bar] of [[6, 6], [3, 6], [1.5, 6], [6, 3.5], [3, 3.5], [1.5, 3.5]]) {
          const soll = erwartetVerz(b, umdr, bar);
          await stelle({ umdr, pVers: bar });
          await zeitlupe(soll < 0.6 ? 4 : soll < 1.2 ? 2 : 1);
          const gem = await messeSchalten(3 * soll + 1);
          await loslassen();
          const grenze = 0.05 * soll + gem.bild;
          V(`${name}, ${umdr} Umdr., ${bar} bar: der Kolben wird nach ${gem.t === null ? "nie" : gem.t.toFixed(3)} s Modellzeit geschickt, das Modell sagt ${soll.toFixed(3)} s (±5 % und ein Bild = ${grenze.toFixed(3)} s)`,
            gem.t !== null && Math.abs(gem.t - soll) <= grenze);
          if (umdr === 3 && bar === 6) {
            // and the readout says the same number as the model's formula
            await stelle({ umdr, pVers: bar });
            const zeile = (await text()).split("\n")[0];
            const sek = Number(zeile.match(/≈ ([\d,]+) s/)[1].replace(",", "."));
            V(`${name}: die Anzeige nennt die Verzögerung des Modells (${sek} s gegen ${soll.toFixed(3)} s)`, Math.abs(sek - soll) <= 0.005 + 1e-9);
          }
        }
        await zeitlupe(1);
        // the output follows after the piston: VZ at the supply pressure, VZO vented
        await stelle({});
        await schalte({ signal: true });
        await wartet(`${name}: Ausgang 2 erreicht den neuen Druck`, ([bb]) => { const z = window.__figur.modell(); return bb === "vz" ? z.p2 > z.pVers - 0.1 : z.p2 < 1.1; }, [b], 8000);
        V(`${name}: nach dem Schalten ${b === "vz" ? "steht Ausgang 2 unter dem Versorgungsdruck" : "ist Ausgang 2 drucklos"} und die Anzeige sagt „${b === "vz" ? "durchgeschaltet" : "gesperrt"}“`,
          (await text()).includes(b === "vz" ? "Ventil: durchgeschaltet" : "Ventil: gesperrt"));

        // --- a short pulse switches nothing --------------------------------------------------------------------------------------------------
        for (const [umdr, bar] of [[3, 6], [1.5, 6]]) {
          const soll = erwartetVerz(b, umdr, bar);
          await stelle({ umdr, pVers: bar });
          await zeitlupe(soll < 1 ? 4 : 2);
          const p = await messeImpuls(3 * soll + 2);
          const erwartetP2 = b === "vz" ? [1, 1] : [1 + bar, 1 + bar];
          V(`${name}, ${umdr} Umdr.: der Impuls dauert ${p.dauer?.toFixed(3)} s, das ist die halbe Verzögerung (${(soll / 2).toFixed(3)} s ±5 % und ein Bild)`,
            p.dauer !== null && Math.abs(p.dauer - soll / 2) <= 0.05 * (soll / 2) + p.bild);
          V(`${name}, ${umdr} Umdr.: der Speicher füllt sich bis ${(p.maxPS - 1).toFixed(2)} bar (unter der Schwelle ${ZV[b].schaltdruck} bar, über 0,2 bar), der Kolben bleibt zu Hause und Ausgang 2 bleibt, wie er war`,
            p.maxPS - 1 < ZV[b].schaltdruck && p.maxPS - 1 > 0.2 && p.maxK === 0 && Math.abs(p.minP2 - erwartetP2[0]) < 0.01 && Math.abs(p.maxP2 - erwartetP2[1]) < 0.01);
          V(`${name}, ${umdr} Umdr.: danach läuft der Speicher leer (nach ${p.ende.toFixed(2)} s Modellzeit)`, p.ende < 3 * soll + 2);
        }
        await zeitlupe(1);

        // --- the return takes the catalogue's pause: 55 ms (VZ), 50 ms (VZO), at the slowest throttle and 6 bar ----------------------------
        await stelle({ betaetigt: true, umdr: 0.3 });
        await zeitlupe(20);
        const rueck = await messeRueck(1);
        const sollRueck = zvRueckstellzeit(ZV[b], 0.3, 7);
        V(`${name}: die Rückstellung braucht ${rueck.t === null ? "nie" : (rueck.t * 1000).toFixed(1)} ms Modellzeit (Katalog: ${ZV[b].rueckMs} ms Pause, Modell ${(sollRueck * 1000).toFixed(1)} ms)`,
          rueck.t !== null && rueck.t <= ZV[b].rueckMs / 1000 + rueck.bild + 0.001 && rueck.t >= 0.5 * ZV[b].rueckMs / 1000);
        await stelle({ betaetigt: true, umdr: 6 });
        const rueckSchnell = await messeRueck(1);
        V(`${name}: mit der Drossel ganz auf geht es nicht langsamer (${(rueckSchnell.t * 1000).toFixed(1)} ms)`, rueckSchnell.t !== null && rueckSchnell.t <= ZV[b].rueckMs / 1000 + rueckSchnell.bild + 0.001);
        await zeitlupe(1);

        // --- the reservoir fills visibly: its tone in measured stages (the model is stopped at each, the drawing read) -------------------------
        await stelle({});
        await zeitlupe(2);
        const punkte = await seite.evaluate(() => window.__figur.messpunkte);
        const stufen = [{ p: 0, l: await raumTon(punkte.S) }];
        await schalte({ signal: true });
        for (const gauge of [0.5, 1.0, 1.4, 3, 5]) {
          if (!(await wartet(`${name}: der Speicher erreicht ${gauge} bar`, (g) => window.__figur.modell().pS >= 1 + g, gauge, 20000))) break;
          await seite.evaluate(() => window.__figur.halt());
          await h.nachBildern(3);
          stufen.push({ p: (await modell()).pS - 1, l: await raumTon(punkte.S) });
          await seite.evaluate(() => window.__figur.weiter());
        }
        const richtig = stufen.every((s, i) => i === 0 || (modus === "light" ? s.l < stufen[i - 1].l - 0.004 : s.l > stufen[i - 1].l + 0.004));
        V(`${name}: der Speicher wird sichtbar kräftiger in ${stufen.length - 1} Stufen (${stufen.map((s) => `${s.p.toFixed(1)} bar ${s.l.toFixed(3)}`).join(", ")})`, stufen.length >= 4 && richtig);
        await zeitlupe(1);

        // --- particles: only on routes that carry flow; throttled sparse, free dense; the route of the other build's closed path stays empty -----------
        await fuellen();
        let n = await zaehle();
        const bahnLaenge = await seite.evaluate(() => Object.fromEntries(["drossel", "frei"].map((r) => [r, window.__figur.bahn(r).gesamt])));
        V(`${name}, Füllen: nur die Drossel führt Luft (Drossel ${n.drossel}, Rückschlagventil ${n.frei}, Hauptwege ${n.zu}/${n.ab})`, n.drossel >= 3 && n.frei === 0 && n.zu === 0 && n.ab === 0);
        const dichteDrossel = n.drossel / bahnLaenge.drossel;
        await entleeren();
        n = await zaehle();
        const dichteFrei = n.frei / bahnLaenge.frei;
        V(`${name}, Entleeren: nur das Rückschlagventil führt Luft (Rückschlagventil ${n.frei}, Drossel ${n.drossel})`, n.frei >= 4 && n.drossel === 0);
        V(`${name}: durch die Drossel laufen wenige Teilchen, durchs Rückschlagventil viele (${(dichteDrossel * 100).toFixed(2)} gegen ${(dichteFrei * 100).toFixed(2)} je 100 px Weg)`, dichteFrei >= 2 * dichteDrossel);
        await durchschalten(b);
        n = await zaehle();
        V(`${name}, Schalten: ${b === "vz" ? "1 → 2 (Teilchen auf dem Weg 1 → 2, keine auf 2 → 3)" : "2 → 3 (Teilchen auf dem Weg 2 → 3, keine auf 1 → 2)"} (${n.zu} / ${n.ab})`,
          b === "vz" ? n.zu >= 3 && n.ab === 0 : n.ab >= 3 && n.zu === 0);
        await zurueck(b);
        n = await zaehle();
        V(`${name}, Rückstellung: ${b === "vz" ? "2 → 3" : "1 → 2"} (${n.zu} / ${n.ab})`, b === "vz" ? n.ab >= 3 && n.zu === 0 : n.zu >= 3 && n.ab === 0);
        // in this build's geometry nothing lies on material or outside the air
        for (const [wie, richte] of [["Füllen", fuellen], ["Entleeren", entleeren], ["Schalten", () => durchschalten(b)], ["Rückstellung", () => zurueck(b)]]) {
          await richte();
          const t = await h.luftPruefung(["kolben", "teller", "feder", "kugel", "drossel", "kappe6", "schutzkappe", "nippel"], true);
          V(`${name}, ${wie}: alle ${t.gezaehlt} Teilchen liegen in den Luftwegen und auf keinem festen Teil${t.falsch.length ? " — " + t.falsch.slice(0, 3).join(", ") : ""}`, t.falsch.length === 0 && t.gezaehlt >= 3);
        }
        await zeitlupe(1);
      }

      // --- the controls and the automatic cycle -----------------------------------------------------------------------------------------------------
      await waehleBauart("vz");
      await zeitlupe(10);
      V("der Zeitlupenregler stellt 1/10 ein und die Seite weiß es", (await seite.evaluate(() => window.__figur.zeitlupe())) === 10 && (await seite.textContent("#zeitlupe-wert")) === "1/10");
      await zeitlupe(1);
      await stelle({});
      await seite.fill("#umdr", "1.5"); await seite.dispatchEvent("#umdr", "input");
      await seite.fill("#p-vers", "3.5"); await seite.dispatchEvent("#p-vers", "input");
      await h.nachBildern(3);
      const wunsch = await seite.evaluate(() => window.__figur.wunsch());
      const wertU = await seite.textContent("#umdr-wert");
      V(`die Regler stellen Drossel (${wunsch.umdr} Umdr.) und Versorgung (${wunsch.pVers} bar) ein; neben der Drossel steht die Zeit des Modells („${wertU}“)`,
        wunsch.umdr === 1.5 && wunsch.pVers === 3.5 && new RegExp(`≈ ${String(Math.round(erwartetVerz("vz", 1.5, 3.5) * 10) / 10).replace(".", ",")} s`).test(wertU) && (await text()).includes("Versorgung 3,5 bar"));
      await stelle({ pVers: 1 });
      V("unter der Schaltschwelle sagt die Anzeige „nie“ (1 bar Versorgung schaltet nicht)", (await text()).includes("nie (Druck zu niedrig)") && (await seite.textContent("#umdr-wert")).includes("nie"));

      // the signal button holds the signal as long as it is held, and the pulse button lets go by itself
      await stelle({});
      await seite.dispatchEvent("#btn-signal", "pointerdown", { button: 0, pointerId: 1 });
      V("Signal 12 halten: der Knopf steht gedrückt, das Signal liegt an", (await seite.getAttribute("#btn-signal", "aria-pressed")) === "true" && (await seite.evaluate(() => window.__figur.signal())));
      await seite.dispatchEvent("#btn-signal", "pointerup", { button: 0, pointerId: 1 });
      V("losgelassen: das Signal ist weg", (await seite.getAttribute("#btn-signal", "aria-pressed")) === "false" && !(await seite.evaluate(() => window.__figur.signal())));

      // the automatic cycle: four steps, each as long as the model needs; every step seen on the model's clock
      await stelle({});
      await seite.evaluate(() => { window.__figur.weiter(); });
      await seite.click("#btn-auto");
      V("Automatik an (Knopf gedrückt)", (await seite.getAttribute("#btn-auto", "aria-pressed")) === "true");
      await zeitlupe(4);
      const lauf = await seite.evaluate(async () => {
        const F = window.__figur, z = F.modell();
        const bild = () => new Promise((r) => requestAnimationFrame(r));
        const schritte = [];
        let t0 = z.t;
        const sig = () => F.signal();
        // follow the cycle for one full round: signal on, off, on (short), off; each change of the signal ends a step
        let vorher = sig(), tWechsel = z.t;
        while (schritte.length < 4 && z.t - t0 < 60) {
          await bild();
          if (sig() !== vorher) {
            schritte.push({ an: sig(), nach: z.t - tWechsel, k: z.k, pS: z.pS });
            vorher = sig(); tWechsel = z.t;
          }
        }
        return { schritte, ende: z.t - t0 };
      });
      const sollVerz = erwartetVerz("vz", 3, 6);
      // the changes of the signal in one round: [0] the first hold ends (the valve has switched), [1] the next signal starts, [2] the short pulse ends, [3] the next round starts
      const [halten, rueck, impuls] = lauf.schritte;
      V(`die Automatik wechselt das Signal in der Reihe aus, an, aus, an (${lauf.schritte.map((s) => `${s.an ? "an" : "aus"} nach ${s.nach.toFixed(2)} s`).join(", ")})`,
        lauf.schritte.map((s) => s.an).join() === "false,true,false,true");
      V(`der erste Schritt hält das Signal länger als die Verzögerung (${halten.nach.toFixed(2)} s gegen ${sollVerz.toFixed(2)} s) und der Kolben ist dann geschaltet (k = ${halten.k})`,
        halten.nach > sollVerz && halten.k === 1);
      V(`der kurze Impuls der Automatik dauert die halbe Verzögerung (${impuls.nach.toFixed(3)} s gegen ${(sollVerz / 2).toFixed(3)} s) und schaltet nichts (Kolben ${impuls.k})`,
        Math.abs(impuls.nach - sollVerz / 2) <= 0.05 * (sollVerz / 2) + 0.05 && impuls.k === 0);
      V(`die Rückstellung zwischen den Schritten hat Zeit zu Ende zu laufen (${rueck.nach.toFixed(2)} s bis zum nächsten Signal, Kolben bei ${rueck.k})`, rueck.nach >= 2.95 && rueck.k === 0);
      await autoAus();
      V("ein Klick auf Automatik beendet den Zyklus", (await seite.getAttribute("#btn-auto", "aria-pressed")) === "false");
      await zeitlupe(1);
    },
  });
}
