# Zweidruckventil

Ein **Zweidruckventil (UND-Glied)** mit G⅛-Anschlüssen (Zahlen, Außenmaße und Schaltzeichen vom **Festo ZK-1/8-B**, Datenblatt 6680 und Katalog „Logikelement ZK“)
als isometrische Schnittzeichnung durch die Mitte, in der die Druckluft sichtbar strömt. Dazu steht das **Schaltzeichen** nach ISO 1219-1 neben der Figur: Sein
Kolben gleitet, und jeder Teil der Leitung hat den Ton seines Drucks. Es ist das **Gegenstück zum Wechselventil** (ODER): gleicher Block, gleiche Bedienung,
umgekehrte Auswahl. **Das Innere ist nachgezeichnet nach einem Schnittmodell von Bosch** (Foto, Wikimedia Commons, gemeinfrei): Der Festo-Katalog zeigt den
Innenaufbau des ZK-1/8-B nicht.

## Wie das Ventil gebaut ist

Ein Block mit einer **durchgehenden Bohrung**: An ihren Enden sitzen die Eingänge **X (links)** und **Y (rechts)**, beide mit der Ziffer 1; in der Mitte ragt ein kurzer
**Hals** nach innen, und von ihm zweigt nach oben der **Ausgang A** (Ziffer 2) ab. Durch den Hals steckt der **Hantelkolben**: ein dünner Schaft mit je einem **Kopf
außerhalb der beiden Halsenden**. Auf der Innenseite jedes Kopfes sitzt in einer Nut ein schwarzer **Dichtring**, der auf dem Ende des Halses dichtet.

- **Gehäuse** (Aluminium-Knetlegierung eloxiert, Katalog): Block 40 × 16 × 32 mm (L1, B, H1), Bohrung 8 mm über der Unterkante (H2), zwei Befestigungsbohrungen Ø 4,5
  im Abstand von 24 mm, 5 mm unter der Oberkante (L2, H3, D2). Die Zeichnung zeigt die hintere Hälfte (Schnitt durch die Mitte, B/2 = 8 mm).
- **Hantelkolben** (Messing nach dem Foto, **angenommen**): Schaft mit rundem Bund in der Mitte (im Foto ein Sechskant) und zwei Köpfe, in der Zeichnung mit einem hellen Rand
  im Schnitt, damit er sich vom kräftigen Blau abhebt.
- **Zwei Dichtringe** (NBR laut Datenblatt, schwarz mit hellem Rand wie alle Gummiteile der Sammlung): im Schnitt zwei Kreise je Kopf, nach dem Zerlegen ein Ring.
- **Drei Steckverschraubungen G⅛** mit kurzen Schlauchstücken an X, Y und A; die Anschlussbezeichnungen stehen an den Schlauchenden der Zeichnung (beim Zerlegen blenden
  sie aus, und die Nummern der Legende übernehmen).

| Drücke an X und Y | Kolben (im Modell) | Luft |
| --- | --- | --- |
| X höher | Kopf X liegt auf dem Hals und sperrt X | Y ist offen: seine Luft geht durch den Hals nach A, **A bekommt pY** |
| Y höher | Kopf Y liegt auf dem Hals und sperrt Y | X ist offen: **A bekommt pX** |
| beide gleich | bleibt, wo er ist (wer zuerst kam, sperrt sich selbst) | der zuletzt gekommene Eingang ist offen und bestimmt A |
| nur einer unter Druck | der Druck sperrt seinen Eingang | der andere Eingang ist offen und **drucklos**: A entlüftet durch ihn |

**A bekommt also den kleineren der beiden Drücke**, und bei nur einem Signal bleibt A drucklos: UND. Beim Wechselventil sperrt der höhere Druck dagegen den *anderen* Eingang.

## Was man tun kann

- **Eingang X** und **Eingang Y** (je 0 bis 8 bar in Schritten von 0,5) stellen die Drücke ein; ein Eingriff schaltet die Automatik aus.
- **Automatik:** acht Schritte: X auf 6 bar (A bleibt 0: Y ist offen und drucklos), Y dazu auf 6 bar (X war zuerst, der Kolben bleibt, **A = 6 bar**: wer zuletzt kommt, kommt durch),
  X aus (Y ist jetzt höher, der Kolben läuft, A entlüftet über X), beide aus, Y auf 6 bar (A bleibt 0), X dazu auf 3 bar (Y war zuerst; **A = 3 bar, der kleinere Druck**), Y aus
  (X ist höher, A entlüftet über Y), beide aus. Jedes Einschalten beginnt wieder bei Schritt 0. **Takt:** 0,3 s Modellzeit je Schritt; weil die **Zeitlupe mit 1/10** beginnt,
  sind das 3 s auf dem Bildschirm.
- **Zeitlupe** (1× bis 50-fach langsamer, Start 1/10): Mit ihr sind die 8 ms des Umstellens zu sehen.
- **Zerlegen und zusammenbauen** beendet die Automatik, fährt die Baugruppen entlang der Achsen auseinander (X nach links, Y nach rechts, A nach oben, der Kolben mit seinen
  Ringen nach vorn durch den Schnitt), hält kurz und setzt sie von innen nach außen wieder zusammen. Ein zweiter Druck oder Escape bricht ab.
- Ein Klick auf einen **Legendeneintrag** (sieben, außen zuerst) hebt die Baugruppe orange hervor und blendet den Rest zurück.

## Die Farben der Luft

| Ton | Bedeutung |
| --- | --- |
| **kräftiges Blau** | Raum unter Druck (ab 6 bar voll kräftig, darunter ein Mischton) |
| **blasses Blau** | drucklos |

Die Töne sind dieselben wie in allen Figuren (`figur/luft.mjs`) und unterscheiden sich in der **Helligkeit**. Sie folgen dem **Druck**, nicht festen Seiten: Raum X und Leitung X haben
den Druck an X, Raum Y und Leitung Y den Druck an Y, Hals, Ausgangsbohrung und Leitung A den Druck an A. **Gesperrt heißt nicht drucklos:** Der gesperrte Eingang behält seinen Ton.

**Gemessen:** Im Browsertest ist das gezeichnete Bild eines 6-bar-Raums gegen einen 0-bar-Raum mindestens 2,4 : 1 verschieden (Pixel des Bildschirmfotos), in beiden Modi; gemessen
**2,76 : 1 hell** und **2,49 : 1 dunkel** (Eingang X, Eingang Y, Ausgang A, je gleich). Der Kolben hebt sich vom kräftigen Blau durch seinen Rand in der Farbe des Papiers ab (der
Messing-Ton allein gab 2,8 : 1 am Tag und 1,5 : 1 in der Nacht).

**Teilchen** laufen nur auf dem Weg, der Luft führt:

- **Füllen:** vom Schlauch des offenen Eingangs durch Verschraubung und Gewindebohrung, in dem schmalen Spalt um den Kopf, hinter dem Kopf hinunter zum Hals, über dem Schaft durch den
  Hals und die Ausgangsbohrung nach oben in den Schlauch A.
- **Entlüften:** derselbe Weg rückwärts, aus A durch den Hals und den offenen Eingang in dessen Leitung (verblassend vor dem Schlauchende).
- **Nie** am gesperrten Eingang, nie über Material, und keines, solange beide Drücke gleich stehen; sie laufen nur beim Füllen und Entlüften, das im Modell nach wenigen
  Millisekunden vorbei ist (die Zeichnung lässt sie 0,5 s nachleuchten).

## Die Zahlen

Alles, was die Anzeige nennt, kommt aus dem Modell, das auch den Kolben und die Farben bewegt (`figur/zweidruckventil.mjs`, `ZK_1_8`). Die Anzeige hat zwei Zeilen:
`Eingang X … bar · Eingang Y … bar · Ausgang A … bar`, dann `Kolben sperrt: X / Y / – · Durchfluss … l/min` (negativ: A entlüftet durch den offenen Eingang). Zahl und Einheit hängen
mit einem geschützten Leerzeichen zusammen, damit eine umbrochene Zeile nie „bar“ allein lässt.

- **Durchfluss:** 550 l/min · Öffnung · Δp / 1 bar durch den offenen Eingang (nur der **1-bar-Wert bei ganz offenem Eingang** ist Katalog), Öffnung X = s, Öffnung Y = 1 − s; ein gesperrter
  Eingang führt 0 l/min in beide Richtungen (ideal dicht).
- Der Kolben folgt dem höheren Druck: Δp = pX − pY über 0,05 bar schickt ihn zu X (zu), unter −0,05 bar zu Y; dazwischen läuft er zum näheren Sitz zu Ende. Er braucht **8 ms** von Sitz
  zu Sitz; das Volumen hinter A ist **50 cm³**.

## Neu erzeugen

```bash
npm run bau:zweidruckventil
npm run pruef:zweidruckventil
CHROME_PATH=/opt/pw-browsers/chromium node .claude/skills/anatomy/scripts/lines.mjs Zweidruckventil/index.html
npm run pruef:browser:zweidruckventil
npm run gate -- Zweidruckventil
```

`pruef:zweidruckventil` prüft die Ruhelage (`--audit`) und alle Baugruppen am Ende ihres Fluchtwegs (`--apart`). Der Browsertest braucht einen laufenden Server auf Port 8311
(`python3 -m http.server 8311 --bind 127.0.0.1`) und misst an der Zeichnung: die Lage des Kolbens in Pixeln je Zustand (X gesperrt und Y gesperrt unterscheiden sich um den Hub von 4 mm,
38 / 27 px), dass der Dichtring des gesperrten Kopfes **auf dem Hals liegt** (0,57 mm Abstand zur Halswand: der halbe Schnurdurchmesser) und der andere um den Hub absteht, die Töne der
drei Räume (auch gesperrt mit Druck), das gezeichnete Helligkeitsverhältnis 6 bar gegen 0 bar, das Schaltzeichen (Kolben und Töne), welcher Teilchenstrom läuft (nie am gesperrten Eingang) und
in welche Richtung, die Anzeige, die Zeitlupe, die acht Schritte der Automatik mit der Lage des Kolbens und dem Druck an A bei jedem Schritt (Schritt 1: A bleibt 0, Schritt 2: 6 bar, Schritt 6: 3 bar,
nicht 6), die Regler, die Wahrheitstabelle, 390 px Breite und das Zerlegen. Alles Gemeinsame der Schnitt-Seiten steht in `figur/tests/tools/pruefe-schnitt.mjs`.

## Was die Figur nicht zeigt

**Belegt** (Festo-Datenblatt 6680 und Katalog „Logikelement ZK“ 2024/08): Funktion **UND**, Anschlüsse **G⅛** an X, Y und A, Normalnenndurchfluss **550 l/min** (normalisiert nach DIN 1343; der Druckabfall von 1 bar, mit dem das Modell rechnet, steht nicht im Datenblatt und ist angenommen), Betriebsdruck
**1 bis 10 bar** (die Regler gehen bis 8 bar), Nennweite **4,5 mm**, Einbaulage beliebig, Gehäuse Aluminium-Knetlegierung eloxiert, Dichtungen NBR, **45 g**, −10 bis 60 °C; Außenmaße B 16, L1 40, H1 32,
H2 8, H3 5, L2 24, Ø 4,5; das Schaltzeichen. Die **Bauform** (durchgehende Bohrung, Hals, Hantelkolben mit je einem Kopf und Dichtring auf der Innenseite, Ausgang oben, zwei Befestigungsbohrungen)
nach dem **Bosch-Schnittmodell**: Das ist die Bauform dieses Bauteiltyps, **nicht** der Innenaufbau des Festo-Ventils (der steht in keinem Festo-Dokument).

**Alles Übrige ist angenommen oder nachgezeichnet:**

- **Innenmaße und Formen** sind dem Foto relativ zu den Katalogmaßen abgemessen und **nachgezeichnet**, nicht vermessen: Bohrung Ø 9,6 (Gewinde G⅛), Hals Ø 5 und 8 mm lang, Köpfe Ø 8,2 und 1,8 mm dick,
  Schaft Ø 2,4, Bund Ø 3,4, Dichtring Ø 6,4 mit 1,1 mm Schnur. Die Nennweite 4,5 mm des Katalogs hat in der Zeichnung die Ausgangsbohrung; der Hals ist etwas weiter.
- **Überhöht:** der **Hub von 4 mm** ist größer als im echten Ventil; ebenso der Spalt um den abgehobenen Kopf und die Schnur des Dichtrings (damit man ihn in der Nut sieht).
- **Der Werkstoff des Kolbens** (Messing) steht nur auf dem Foto; für das Festo-Ventil ist er nicht belegt. **Wie der Kolben in den Block kommt**, zeigt das Foto nicht (er müsste aus mehreren
  Teilen bestehen oder der Hals ein Einsatz sein): Die Figur zeichnet ihn als **ein** Teil. **Der Bund ist rund** (im Foto ein Sechskant).
- **Die Verschraubung G⅛** ist die kompakte Steckverschraubung G¼ der Sammlung, mit 0,74 verkleinert; Maße der Steckverschraubung sind nicht aus einem Katalog.
- **Durchflusskennlinie linear in Δp:** Katalog ist nur der Normwert bei 1 bar. Bei 6 bar Druckabfall wären das 3300 l/min, ein echtes Ventil drosselt dort ab. Der Wert ist eine **Extrapolation**.
- **Schaltdruck 0,05 bar** (Haftreibung und Trägheit), **Schaltzeit 8 ms** und das **Volumen 50 cm³** hinter A sind angenommen.
- **Ideal dicht:** Ein gesperrter Eingang führt nichts, ein echtes Ventil leckt etwas.
- **Kurzes Lecken beim Umschlagen (bekannte Eigenheit des Modells):** Solange der Kolben unterwegs ist, ist der Eingang, den der höhere Druck gerade sperrt, noch offen. Liegt der Kolben in Ruhe an X und steigt Y
  von 0 auf 6 bar, bekommt A über den noch offenen Eingang Y einen kurzen **Stoß von etwa 2,25 bar**, der nach dem Umstellen über X wieder abfließt (0,45 bis 0,52 bar schon nach 0,5 ms; im Modelltest
  festgehalten). Springt Y von 6 auf 8 bar, während A auf 6 bar steht, schlägt A kurz auf etwa 6,75 bar aus. Ob ein echtes Ventil das zeigt, ist nicht belegt.
- **Nachleuchten der Teilchen** (0,5 s) ist eine Darstellungsentscheidung, kein Messwert. **Der Strom** in der Zeichnung ist die Luft in der Schnittebene; in Wirklichkeit strömt sie rundherum.
- **Die Bezeichnung der Anschlüsse:** Das Festo-Datenblatt nennt „1, 2 und 3“, das Schaltzeichen im Katalog „1 – 1 – 2“; die Seite folgt dem Schaltzeichen, beide Eingänge tragen die 1. In manchen Unterrichtsunterlagen
  heißt der zweite Eingang 1/3 (aus den Quellen dieser Seite nicht belegt).
- **Nicht gezeigt:** die Varianten mit Sperrmanschette (ZK-PK-3, ZK-2-R-M5, Plattenbauweise), ein Schaltungsbeispiel mit Zylinder und Tastern, die Zweihandsicherheitsschaltung als eigene Seite.

**Vereinfachungen in der Zeichnung:** Alle Drehteile sind **durch die Mitte aufgeschnitten**; sobald ein Teil beim Zerlegen seinen Platz verlässt, wird es **ganz** gezeichnet. Die Steckverschraubungen
sind kompakt und vereinfacht (Gewinde, Sechskant, Körper, Lösering), die Schlauchstücke nach wenigen Millimetern abgeschnitten.

## Quellen

Im Repo unter `docs/superpowers/quellen/zweidruckventil/` (Herkunft in `QUELLEN.md`): Katalogseiten 3 und 5, Ausschnitt des Schaltzeichens und das Schnittfoto. Der Entwurf steht in
`docs/superpowers/specs/2026-12-07-zweidruckventil-design.md`, der Bericht zum Bau in `docs/superpowers/plans/2026-12-07-zweidruckventil-bericht.md`.

## Dateien

```
Zweidruckventil/
  tests/tools/build-zweidruckventil.mjs     Geometrie + vier Datentabellen + Luftwege
  tests/tools/legende-zweidruckventil.mjs   Legende
  tests/tools/pruefe-zweidruckventil.mjs    nur Bauteilspezifisches der Browserprüfung (das Gemeinsame: figur/tests/tools/pruefe-schnitt.mjs)
  tests/seite.test.mjs            Tests der gebauten Seite
figur/zweidruckventil.mjs                   Rechenmodell
figur/tests/zweidruckventil.test.mjs        Tests des Modells
figur/schaltzeichen.mjs                     Schaltzeichen (zweidruckventilSymbol) mit Laufzeit
```
