// Two variants of one part on one page (a normally closed and a normally open valve, a long and a short body): the
// figure draws both, the page shows one, and a switch in the control bar changes which. What the two share is drawn once;
// what differs is drawn twice and carries the variant (`data-variante`).
// It knows no valve: the page says which parts belong to which variant, what its model does when the variant changes
// (`seiteBauart`) and what the legend says about the parts that differ.
//
// Build script (node side):
//   const { bauart } = zeichner({ P, MOVE });            // figur/zylinderteile.mjs
//   for (const b of bauartenVon(["vz", "vzo"])) { bauart(b); …draw what differs…; }  bauart(null);
//   `--nur=vz` on the command line draws that one variant only (to look at it or to check it alone);
//   ST.anordnen / ST.ansicht({ bauarten }) / ST.figur({ standard }) / ST.ende({ bauarten })   (figur/schnittteile.mjs)
//   bauartSchalter({ arten, standard })    the switch in the control bar
//   schaltzeichenBauarten({ svgs, text, standard })   the block beside the card: one symbol per variant
//   legendeJeBauart(LEGENDE, ids)          the legend's texts that differ, for the live script
//   BAUART_CSS                              the switch's style rules
//
// Live script: `lebendSkript({ bauarten: { standard, ids, legende } })` (figur/schnittseite.mjs) adds LAUFZEIT below after its
// own. The page defines `seiteBauart(name)` (it puts its model at rest in the new variant and shows what is the variant's
// own), calls `bauartStarten()` once before `figurStarten({…, ${BAUART_HILFEN} })`, and the runtime does the rest: which parts, symbols
// and buttons are shown, the legend's texts, the first picture again.
// Variants share the parts' drawing groups: a part that exists in both variants has the same `piece` in both and counts as one
// assembly in the legend and in the take-apart run. A piece that only one variant has is drawn in both, differently.

import * as A from "../.claude/skills/anatomy/kit/audit.mjs";

/** The variants to draw: all of `alle`, or the one `--nur=<name>` asks for. */
export function bauartenVon(alle, argv = process.argv) {
  const nur = argv.find((a) => a.startsWith("--nur="))?.slice("--nur=".length);
  if (nur === undefined) return alle.slice();
  if (!alle.includes(nur)) throw new Error(`--nur=${nur}: keine Bauart dieser Seite (${alle.join(", ")})`);
  return [nur];
}

/** The variant of a recorded item, `null` for a part both variants show. */
export const varianteVon = (item) => item.variante ?? null;

/** The markup attributes of an item's group: its variant, and `hidden` unless it is the variant the page starts with. */
export function variantenAttribute(item, standard = null) {
  const v = varianteVon(item);
  if (!v) return "";
  return ` data-variante="${v}"${standard && v !== standard ? ' hidden=""' : ""}`;
}

const gleicherOrt = (a, b) => a.pos.every((v, i) => Math.abs(v - b.pos[i]) < 1e-6);

/**
 * `anker` for `vorbereiten` of figur/explode.mjs: a part may hold a number when every variant shows it, that is, when it
 * belongs to no variant, or when each other variant has a part of the same assembly in exactly the same place (a ring, a
 * spool's middle). A number on a part of one variant only would point at nothing in the other.
 */
export function ankerAllerBauarten(R, namen) {
  return (item) => !varianteVon(item) || namen.every((v) => v === item.variante
    || R.items.some((o) => o.piece === item.piece && o.variante === v && o.pos && gleicherOrt(o, item)));
}

/**
 * The proof, for every variant: each number's hold is the place of a part of its assembly that this variant shows. It compares
 * places (the numbers hang on item positions); that the leader line ends on something drawn is measured in the browser.
 * `ausser` are the numbers the page moved by hand (they are not on a part's place).
 */
export function nummernSichtbar(R, MITTE, namen, ausser = []) {
  for (const v of namen) {
    for (const [id, c] of Object.entries(MITTE)) {
      if (ausser.includes(id)) continue;
      const sichtbar = R.items.some((it) => it.piece === id && it.pos && gleicherOrt(it, { pos: c }) && (!it.variante || it.variante === v));
      if (!sichtbar) throw new Error(`Nummer ${id}: in der Bauart ${v} hängt sie an keinem sichtbaren Teil (${c.join(", ")})`);
    }
  }
}

/**
 * The checks of a page with variants, one variant at a time: --apart (everything at the end of its way) and --audit, each over
 * the parts of that variant and those both share. The depth order is the one `anordnen` settled. One verdict line at the end, the
 * same words as without variants (the gate reads them); a failure sets `process.exitCode`.
 */
export function endeJeBauart({ R, P, MOVE, bauarten, view1, allow, crowd, cover, argv = process.argv }) {
  for (const it of R.items) if (it.variante) for (const s of it.shapes) s.variante = it.variante;
  const von = (v) => ({ ...R, solids: R.solids.filter((s) => !s.variante || s.variante === v) });
  if (argv.includes("--apart")) {
    for (const shape of R.solids) shape.move = MOVE[shape.piece] ?? [0, 0, 0];
    let summe = 0;
    for (const v of bauarten) {
      const probleme = A.solidClearances(von(v).solids, { state: 1 });
      for (const p of probleme.slice(0, 20)) console.log(`  ${v}: ${p.a ?? p.one ?? ""} × ${p.b ?? p.two ?? ""}  ${JSON.stringify(p).slice(0, 150)}`);
      console.log(`  Bauart ${v}: ${probleme.length ? `${probleme.length} Durchdringungen` : "sauber"}`);
      summe += probleme.length;
    }
    console.log(`Ansicht auseinandergefahren: ${view1.map((x) => x.toFixed(0)).join(" ")}`);
    console.log(summe ? `auseinandergefahren: ${summe} Durchdringungen` : "auseinandergefahren: sauber");
    if (summe) process.exitCode = 1;
  }
  if (argv.includes("--audit")) {
    let anzahl = 0;
    for (const v of bauarten) {
      const ergebnis = A.audit(von(v), P, { allow, crowd, cover });
      console.log(`── Bauart ${v} ──`);
      console.log(A.report(ergebnis));
      anzahl += A.failures(ergebnis);
    }
    console.log(anzahl ? `audit failed: ${anzahl} problem${anzahl === 1 ? "" : "s"}` : "audit passed");
    if (anzahl) process.exitCode = 1;
  }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/**
 * The switch in the control bar: one button per variant, the standard one pressed. `arten` is [{ id, text, titel }].
 * The buttons carry `data-bauart`; the runtime presses and releases them.
 */
export function bauartSchalter({ arten, standard, beschriftung = "Bauart" }) {
  return `<span class="regler bauart" role="group" aria-label="${esc(beschriftung)}"><span class="ctrlab">${esc(beschriftung)}</span>`
    + arten.map((a) => `<button type="button" class="playbtn" data-bauart="${esc(a.id)}" aria-pressed="${a.id === standard}"`
      + `${a.titel ? ` title="${esc(a.titel)}"` : ""}>${esc(a.text)}</button>`).join("")
    + `</span>`;
}

/**
 * The block beside the card with one symbol per variant (only the standard one is visible at the start). `svgs` is { id: svg },
 * `text` one text for both or { id: text }.
 */
export function schaltzeichenBauarten({ svgs, text, standard }) {
  const verborgen = (id) => (id === standard ? "" : ' hidden=""');
  const texte = typeof text === "string" ? Object.fromEntries(Object.keys(svgs).map((id) => [id, text])) : text;
  return `<p class="beifigur-titel">Schaltzeichen</p>`
    + Object.entries(svgs).map(([id, svg]) => `<div class="beifigur-symbol" data-variante="${id}"${verborgen(id)}>${svg}</div>`).join("")
    + Object.entries(texte).map(([id, t]) => `<p class="beifigur-text" data-variante="${id}"${verborgen(id)}>${t}</p>`).join("");
}

/**
 * The legend's texts per variant, for the live script: an entry of the legend may say `bauart: { vzo: { name, satz } }` for
 * the variants where it differs from the entry itself (which is the standard variant's). Returns { id: { piece: { nr, name, satz } } }
 * for every piece that differs in any variant, so that switching back finds the first text again.
 */
export function legendeJeBauart(eintraege, ids) {
  const abweichend = eintraege.filter((e) => e.bauart);
  return Object.fromEntries(ids.map((v) => [v, Object.fromEntries(abweichend.map((e) => [e.piece,
    { nr: e.nr, name: e.name, satz: e.satz, ...(e.bauart[v] ?? {}) }]))]));
}

/** The constants of the live script, as source (`lebendSkript` puts them with the page's own). */
export const bauartKonstanten = ({ standard, ids, legende }) => `
const BAUARTEN = ${JSON.stringify(ids)};
const BAUART_STANDARD = ${JSON.stringify(standard)};
const STEP_BAUART = ${JSON.stringify(legende)};`;

/** The switch's style rules: the buttons wrap on a phone instead of pushing the bar wider than the screen. */
export const BAUART_CSS = `.leiste .regler.bauart { flex-wrap: wrap; white-space: normal; gap: 6px }`;

/** A member of the page's `figurStarten({…})` object (between its other members): the variant for the browser test. */
export const BAUART_HILFEN = String.raw`
  bauart: () => bauart,
  setzeBauart: (name) => zeigeBauart(name),`;

/**
 * The runtime, inlined as source after the figure's runtime (figur/schnittseite.mjs). Expects the constants `BAUARTEN`,
 * `BAUART_STANDARD`, `STEP_BAUART`, everything the figure's runtime defines, and from the page `seiteBauart(name)`.
 * Defines `bauart`, `bauartSetzen`, `zeigeBauart` and `bauartStarten`; wires every `[data-bauart]` button.
 */
export const LAUFZEIT = String.raw`
// --- Variants: the parts, symbols and buttons of one variant are shown, those of the others hidden ----------
let bauart = BAUART_STANDARD;
const bauartKnoepfe = Array.from(document.querySelectorAll("button[data-bauart]"));
// What the variant changes without drawing: what is shown, the legend's texts, the page's model (seiteBauart).
function bauartSetzen(name) {
  bauart = name;
  for (const el of document.querySelectorAll("[data-variante]")) el.toggleAttribute("hidden", el.dataset.variante !== name);
  for (const b of bauartKnoepfe) b.setAttribute("aria-pressed", String(b.dataset.bauart === name));
  const texte = STEP_BAUART[name] || {};
  for (const id in texte) {
    Object.assign(STEP[id], texte[id]);
    const knopf = document.querySelector('.pickbtn[data-pick="' + id + '"]');
    if (knopf) knopf.lastChild.textContent = " " + STEP[id].name;
  }
  if (gewaehlt && STEP[gewaehlt]) info.textContent = eintragText(STEP[gewaehlt]);
  seiteBauart(name);
}
// A click on the switch: the other variant stands at rest at once and the first picture is drawn again.
function zeigeBauart(name) {
  if (!BAUARTEN.includes(name) || name === bauart) return;
  bauartSetzen(name);
  gezeichnet = "";
  angehalten = false;
  if (bed.auto && typeof seiteAutoStart === "function") seiteAutoStart();
  zeichneBedienung();
  zeichneModell(0);
  zeichneStets();
  run();
}
// Before the first picture: the address may ask for a variant (?bauart=vzo).
function bauartStarten() {
  const gewuenscht = new URLSearchParams(location.search).get("bauart");
  bauartSetzen(BAUARTEN.includes(gewuenscht) ? gewuenscht : BAUART_STANDARD);
}
for (const b of bauartKnoepfe) b.addEventListener("click", () => zeigeBauart(b.dataset.bauart));
`;
