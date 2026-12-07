# Schnellentlüftungsventil

Ein **Schnellentlüftungsventil mit Schalldämpfer** und G¼-Anschlüssen (Zahlen und Außenmaße vom **Festo SEU-1/4**, Datenblatt 6753 und
Katalog SE/SEU) als isometrische Schnittzeichnung durch die Mitte, in der die Druckluft sichtbar strömt. Dazu steht das **Schaltzeichen**
nach ISO 1219-1 neben der Figur: Seine Kugel hebt sich beim Entlüften, und jeder Teil der Leitung hat den Ton seines Drucks.
**Das Innere ist nachgezeichnet nach dem Funktionsschnitt des Katalogs** (Bauform belegt, Innenmaße angenommen).

## Wie das Ventil gebaut ist

Das Ventil sitzt **direkt am Zylinder**. Es lässt die Abluft des Zylinders nicht den langen Weg durch Schlauch und Steuerventil
zurücknehmen, sondern gleich neben dem Zylinder ins Freie. Eine lose **Manschette** schaltet es allein durch den Druckunterschied.

- **Gehäuse** (Zink-Druckguss, Katalog): senkrechter Drehkörper, Ø 29 unten und Ø 33 oben (Katalog D5, D3), 42,5 mm hoch (B1). Unten der
  Stutzen des **Eingangs 1** (Innengewinde G¼), seitlich der Gewindezapfen des **Ausgangs 2** (Außengewinde G¼ mit Sechskant, Schlüsselweite 19 mm,
  in der Zeichnung ein Zylinder), oben die offene **Entlüftung 3**. Im Gehäuse sitzt der **Sitzring** des Eingangs.
- **Manschette** (NBR, schwarz mit hellem Rand wie alle Gummiteile der Sammlung): eine flache Scheibe mit nach außen aufgeweiteten **Lippen** am Rand,
  lose zwischen Sitz und Düse. Sie liegt ohne Druckunterschied in der Mitte; ihr Hub ist in der Zeichnung auf **3 mm überhöht**.
- **Entlüftungsdüse** (Einsatz): ein Trichter, Hals nach unten, mit einem Flansch auf der Schulter des Gehäuses.
- **O-Ring** der Düse, an ihrem Rand gegen das Gehäuse (in der Zeichnung als Schnur im Schnitt, dunkel; Blau gehört der Luft).
- **Schalldämpfer** (porös, im Schnitt kreuzschraffiert) über der Düse und der **Haltering** (Sprengring) darüber.
- **Zwei Steckverschraubungen** mit kurzen Schlauchstücken an 1 und 2; die Anschlussziffern stehen an den Schlauchenden der Zeichnung (beim Zerlegen
  blenden sie aus, und die Nummern der Legende übernehmen). Die linke sitzt als **Muffe** auf dem Gewindezapfen.

| Druckunterschied Δp = p1 − p2 | Manschette (im Modell) | Luft |
| --- | --- | --- |
| p1 > p2 | oben, Düse zu (ab 0,3 bar Unterschied ganz, darunter erst teilweise) | strömt von 1 nach 2, über die Lippen |
| p1 < p2 | unten, Eingang 1 zu (ab 0,3 bar Unterschied ganz, darunter erst teilweise) | entweicht von 2 nach 3, bis p2 den Druck an 1 erreicht hat |
| p1 = p2 | in der Mitte | beide Wege zu, nichts strömt |

**Der Druck an 2 folgt dem Druck an 1 nach unten und bleibt dort stehen:** Fällt 1 auf 0 bar, entlüftet 2 auf 0 bar. Fällt 1 auf 1 bar, entlüftet 2
**nur bis 1 bar**, nicht weiter. Danach stehen beide Wege zu. Die Manschette nähert sich der Mitte nur langsam (der Druckunterschied, der sie hält, schrumpft,
je näher sich die Drücke kommen); steht sie unter einem Zehntel ihres Wegs daneben, nennt die Anzeige sie „in der Mitte“, und ein Durchfluss unter 1 l/min
wird nicht angezeigt.

## Was man tun kann

- **Eingang 1** (0 bis 8 bar in Schritten von 0,5) stellt den Druck an 1 ein; ein Eingriff schaltet die Automatik aus. Es gibt **keinen Entlüftungsknopf**:
  Das Ventil entlüftet allein über den Druckunterschied.
- **Automatik:** acht Schritte: 1 auf 6 bar (die Manschette steigt, 2 füllt sich), halten, 1 auf 0 (sie fällt auf den Sitz, 2 entlüftet über den
  Schalldämpfer), halten, 1 auf 3 bar (sie steigt, 2 füllt sich auf 3 bar), halten, 1 auf 1 bar (sie fällt, 2 entlüftet **nur bis 1 bar**), halten. Jedes Einschalten
  beginnt wieder bei Schritt 0. **Takt:** 0,3 s Modellzeit je Schritt; weil die **Zeitlupe mit 1/10** beginnt, sind das 3 s auf dem Bildschirm.
- **Zeitlupe** (1× bis 50-fach langsamer, Start 1/10): Mit ihr sind die 8 ms des Umstellens zu sehen.
- **Zerlegen und zusammenbauen** beendet die Automatik, fährt die Baugruppen entlang der Achsen auseinander (Schalldämpfer und Haltering nach oben, dann Düse
  und O-Ring, die Manschette nach vorn durch den Schnitt), hält kurz und setzt sie von innen nach außen wieder zusammen. Ein zweiter Druck oder Escape bricht ab.
- Ein Klick auf einen **Legendeneintrag** (acht, außen zuerst) hebt die Baugruppe orange hervor und blendet den Rest zurück.

## Die Farben der Luft

| Ton | Bedeutung |
| --- | --- |
| **kräftiges Blau** | Raum unter Druck (ab 6 bar voll kräftig, darunter ein Mischton) |
| **blasses Blau** | drucklos |

Die Töne sind dieselben wie in allen Figuren (`figur/luft.mjs`) und unterscheiden sich in der **Helligkeit**. Sie folgen dem **Druck**, nicht festen Seiten:
Der Raum unter der Manschette und die Leitung an 1 haben den Druck an 1, die Kammer, die Seitenbohrung und die Leitung an 2 den Druck an 2. Der Raum
der Entlüftung (Düsenhals und Spalt unter dem Schalldämpfer) hat den Druck an 2 **nur, solange der Weg nach 3 offen ist**, sonst Umgebungsdruck.

**Gemessen:** Im Browsertest ist das gezeichnete Bild eines 6-bar-Raums gegen einen 0-bar-Raum mindestens 2,4 : 1 verschieden (Pixel des
Bildschirmfotos), in beiden Modi; gemessen: **2,76 : 1 / 2,76 : 1 / 2,88 : 1 hell, 2,49 : 1 / 2,48 : 1 / 2,55 : 1 dunkel** (Eingang 1, Ausgang 2, Entlüftung 3).

**Teilchen** laufen nur, solange die Manschette sichtbar frei steht (ab 15 % ihres Wegs, unter einem Viertelmillimeter in der Zeichnung ist sie so gut wie anliegend)
und nur auf dem Weg, der gerade offen ist:

- **Belüften (1 → 2):** vom Schlauch 1 durch den Stutzen und den Sitz, unter der angehobenen Manschette nach außen, im Streifen zwischen ihrer Lippe und der Wand nach
  oben und nach links durch die Seitenbohrung und den Zapfen in den Schlauch 2.
- **Entlüften (2 → 3):** vom Schlauch 2 in die Kammer, neben dem Hals der Düse nach unten, durch den Hals nach oben, durch den Spalt zwischen Düse und Schalldämpfer
  und **durch den Schalldämpfer ins Freie**; sie verblassen am Austritt über dem Gehäuse.
- Bei **Mitte** (beide Wege zu) und bei Druckgleichheit steht keines, und nie laufen beide Wege gleichzeitig.

Der Schalldämpfer ist porös; die Teilchen dürfen ihn durchqueren und gelten dort nicht als „über Material“.

## Die Zahlen

Alles, was die Anzeige nennt, kommt aus dem Modell, das auch die Manschette und die Farben bewegt (`figur/schnellentlueftungsventil.mjs`, `SEU_1_4`). Die Anzeige
hat zwei Zeilen: Eingang 1, Ausgang 2 und Δp, dann die Manschette (oben, unten, in der Mitte, unterwegs), der offene Weg und der Durchfluss.

- **Belüften:** Durchfluss = 960 l/min · Öffnung · Δp / 1 bar (nur der **1-bar-Wert bei ganz offenem Weg** ist Katalog), nie negativ, **höchstens 1920 l/min**.
  Erreicht er diese Grenze, schreibt die Anzeige „(begrenzt)“ dahinter. Die Grenze ist angenommen (das Doppelte des Katalogwerts).
- **Entlüften:** Durchfluss = 1100 l/min · Öffnung · Δp / 1 bar mit Δp = p2 − Umgebung, **höchstens 2300 l/min**. Beide Katalogwerte stimmen damit (1100 bei Δp = 1 bar,
  2300 bei 6 → 0 bar durch die Kappung); die Kappung ist hier der Katalogwert und wird nicht „begrenzt“ genannt.
- Die Manschette folgt Δp / 0,3 bar (begrenzt auf −1 … 1) und läuft in **8 ms** von einem Anschlag zum anderen; das Volumen hinter dem Ausgang ist **200 cm³**.
- Ein geschlossener Weg führt 0 l/min, in beide Richtungen (das Modell ist ideal dicht).

## Neu erzeugen

```bash
npm run bau:schnellentlueftungsventil
npm run pruef:schnellentlueftungsventil
CHROME_PATH=/opt/pw-browsers/chromium node .claude/skills/anatomy/scripts/lines.mjs Schnellentlueftungsventil/index.html
npm run pruef:browser:schnellentlueftungsventil
npm run gate -- Schnellentlueftungsventil
```

`pruef:schnellentlueftungsventil` prüft die Ruhelage (`--audit`) und alle Baugruppen am Ende ihres Fluchtwegs (`--apart`). Der Browsertest braucht einen
laufenden Server auf Port 8311 (`python3 -m http.server 8311 --bind 127.0.0.1`) und misst an der Zeichnung: die Lage der Manschette in Pixeln (auf dem Sitz, in der Mitte,
an der Düse; ihre Lippen), die Töne der drei Räume, das gezeichnete Helligkeitsverhältnis 6 bar gegen 0 bar, das Schaltzeichen (Kugel und Töne), welcher der zwei
Teilchenströme läuft (nie beide, nie bei Mitte), dass sie durch Hals, Schalldämpfer und ins Freie aufsteigen, die Anzeige mit ihren Zahlen (960, 1100, 2300 l/min, die Begrenzung),
dass der Druck an 2 dem Druck an 1 nach unten folgt und stehen bleibt (nach „1 auf 1 bar“ steht 2 bei 1 bar), die Zeitlupe, die acht Schritte der Automatik mit dem Druck an 2
und dem Ausschlag der Manschette bei jedem Schritt, den Regler, die Zustandstabelle, 390 px Breite (auch dass zerlegt keine Baugruppe kleiner als 30 px ist) und das Zerlegen.

## Was die Figur nicht zeigt

**Belegt** (Festo-Datenblatt 6753 und Katalog SE/SEU): Funktion Schnellentlüftung mit Schalldämpfer, Anschlüsse **G¼** an 1 und 2, einschraubbar, Nennweite **7 mm**,
Normalnenndurchfluss **Belüften 960 l/min** und **Entlüften 1100 l/min** (je 6 → 5 bar), Normaldurchfluss **Entlüften 6 → 0 bar 2300 l/min**, Betriebsdruck
**0,5 bis 10 bar** (die Regler gehen von 0 bis 8 bar; **unter 0,5 bar gilt das nur im Modell**), Gehäuse Zink-Druckguss, Dichtungen NBR, **120 g**, Schalldruckpegel **95 dB(A)**,
Einbaulage beliebig; Außenmaße B1 42,5, B2 30, B3 27, B4 9,5, D3 Ø 33, D5 Ø 29, L1 28, L2 10, Schlüsselweite 19; **der Aufbau im Schnitt** (Gehäuse, Manschette mit Lippen,
Düse mit O-Ring, Schalldämpfer unter einem Haltering; Funktionsschnitt des Katalogs) und das Schaltzeichen.

**Alles Übrige ist angenommen oder nachgezeichnet:**

- **Innenmaße und Formen** (Wandstärken, Sitz Ø 11, Kammer Ø 25, Düse und Hals, Form der Lippen, Dicke des Schalldämpfers) sind aus dem Schnittbild des Katalogs abgemessen und
  **nachgezeichnet**, nicht vermessen. Der **Hub der Manschette (3 mm)** und ihre Lippen sind **überhöht** gezeichnet.
- **Welches Ende Innen- und welches Außengewinde hat:** Die Maßzeichnung zeigt den Stutzen 1 mit Innengewinde und den Zapfen 2 mit Außengewinde; dass das für jede Ausführung gilt, nennt das
  Datenblatt nicht, und die Seite nimmt es als **angenommen**.
- **Der Sechskant ist ein Zylinder** (Ø 19, die Schlüsselweite); die Schlüsselflächen fehlen. **Die Verschraubung am Zapfen 2 ist eine Muffe**, die auf das Außengewinde
  geschraubt wird (6,5 mm überdeckt); in Wirklichkeit wird der Zapfen in den Zylinder oder einen Anschluss geschraubt, das Gegenstück zeigt der Katalog nicht.
- **Der Werkstoff des Schalldämpfers** ist nicht genannt (porös, hier kreuzschraffiert). **O-Ring und Haltering** sind als einfache Profile angenommen; der O-Ring ist dunkel
  (Gummi), weil Blau in dieser Sammlung der Druckluft vorbehalten ist.
- **Kennlinien und Grenzen:** Katalog sind nur die drei Normwerte. Das Modell rechnet linear in Δp und mit der Öffnung; die Grenze beim Belüften (**1920 l/min**) ist angenommen.
- **Umstelldruck 0,3 bar** (Vollausschlag der Manschette), **Schaltzeit 8 ms**, **Volumen 200 cm³** hinter 2 (Zylinder Ø 50 × 100 mm und Schlauch) sind angenommen; es gibt im Modell **keine
  Haftreibung**, damit 2 dem Druck an 1 bis auf Hundertstel folgt.
- **Ideal dicht:** Ein geschlossener Weg führt nichts, ein echtes Ventil leckt etwas. Bekannte Eigenheit des Modells: Springt der Druck an 1 auf den Wert von 2, während die Manschette unten sitzt (zum Beispiel 6 bar an 2, dann 1 von 0 auf 6 bar), fordert
  Δp = 0 die Mitte, und die Manschette entlüftet 2 im Vorbeilaufen kurz; 2 verliert etwa 0,6 bar (im Modelltest festgehalten) und füllt sich danach über 1 wieder. Ein echtes Ventil
  ist hier nicht genauer als „ein wenig“.
- **Nicht gezeigt:** die Ausführung SE ohne Schalldämpfer, SEU-NPT, ein Zylinder mit Steuerventil als Schaltungsbeispiel, die Messung des Schalldrucks.

## Dateien

```
Schnellentlueftungsventil/
  tests/tools/build-schnellentlueftungsventil.mjs     Geometrie + vier Datentabellen + Luftwege
  tests/tools/legende-schnellentlueftungsventil.mjs   Legende
  tests/tools/pruefe-schnellentlueftungsventil.mjs    nur Bauteilspezifisches der Browserprüfung (das Gemeinsame: figur/tests/tools/pruefe-schnitt.mjs)
  tests/seite.test.mjs            Tests der gebauten Seite
figur/schnellentlueftungsventil.mjs                   Rechenmodell
figur/tests/schnellentlueftungsventil.test.mjs        Tests des Modells
figur/schaltzeichen.mjs                               Schaltzeichen (schnellentlueftungsSymbol) mit Laufzeit
```
