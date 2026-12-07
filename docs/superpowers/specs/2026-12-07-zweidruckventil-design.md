# Zweidruckventil (UND) – Entwurf

Stand: 2026-12-07. Neuntes Bauteil, fünfte Seite der Rubrik „Sperr- und Stromventile", die dritte mit den gebauten Werkzeugen (`npm run neu:schnittseite`, `npm run gate`), nach dem Skill `azubi-visualisierung` (`references/schnittseite.md`, mit den Lehren vom Rückschlag- und Schnellentlüftungsventil) und den Festlegungen der Explosionsfigur (`CLAUDE.md`). Nutzerwunsch („Zweidruckventil als Nächstes"): wie die letzten Seiten, gleiche Qualität, günstig gebaut. Keine Rückfragen; Entscheidungen sind aus Katalog, Datenblatt, Schnittfoto und Wirkungsweise abgeleitet. Das Zweidruckventil ist das Gegenstück zum Wechselventil: gleiche Bauform des Blocks, gleiche Bedienung, **umgekehrte Auswahl**.

## 1. Ziel

Azubis sehen eindeutig, wie ein Zweidruckventil eine **UND-Verknüpfung** ausführt:

- Zwei Eingänge **X** und **Y** (im Schaltzeichen beide mit der Ziffer 1), ein Ausgang **A** (Ziffer 2). Nur wenn **an beiden** Eingängen Druck steht, kommt am Ausgang Druck an; steht nur an einem Druck, bleibt A drucklos.
- **Ein Hantelkolben** (zwei Köpfe mit Dichtring, ein Schaft dazwischen) liegt in einem Hals im Block. Der **höhere Druck** drückt den Kolben so, dass **sein eigener Kopf** auf dem Sitz am Halsende dichtet: der Eingang mit dem höheren Druck ist **zu**, der **niedrigere** Eingang ist **offen** und gibt seine Luft an A weiter. Folge: **A bekommt den kleineren der beiden Drücke**.
- **Wer zuletzt kommt:** Kommt der zweite Druck später, geht **er** zum Ausgang (der Kolben bleibt, wo er ist, solange beide Drücke etwa gleich sind). Liegt nur ein Druck an, ist der Eingang ohne Druck der offene, und A **entlüftet durch ihn** nach außen (Leitung des unbetätigten Tasters).
- **Wozu:** Sicherheits- und Zweihandschaltungen, Verriegelungen („Zylinder fährt nur, wenn Taster 1 **und** Schutztür zu"), Vorbedingungen an einer Steuerung.

Gelungen ist die Seite, wenn jemand nach vier Schaltungen (nur X, beide, nur Y, keiner) die Wahrheitstabelle erklären kann und weiß, **warum** der Kolben den Eingang mit dem höheren Druck schließt und warum A dann den kleineren Druck bekommt.

## 2. Quellenkarte (geprüft, alle Quellen angesehen)

| Quelle | Aussage | Status |
|---|---|---|
| Festo Datenblatt **6680** (UND-Glied ZK-1/8-B), `ftp.festo.com/Public/PNEUMATIC/SOFTWARE_SERVICE/DataSheet/DE_DE/6680.pdf`, mit `pdftotext` gelesen | Ventilfunktion **UND-Funktion**, Anschlüsse **1, 2 und 3 je G1/8** (Festo nennt hier drei; im Schaltzeichen 1 – 1 – 2), **Befestigung mit Durchgangsbohrung**, Normalnenndurchfluss **550 l/min**, Betriebsdruck **1 … 10 bar**, Nennweite **4,5 mm**, Einbaulage **beliebig**, Gehäuse **Aluminium-Knetlegierung eloxiert**, Dichtungen **NBR**, **45 g**, −10 … 60 °C, geölter Betrieb möglich | **belegt** |
| Festo Katalog „Logikelement ZK" 2024/08, **S. 3 (Datenblatt, Schaltzeichen)**, Bild angesehen: `docs/superpowers/quellen/zweidruckventil/datenblatt-zk-seite3.png`, Ausschnitt `schaltzeichen.png` | Schaltzeichen: Kasten, links und rechts je ein Eingang **1**, oben der Ausgang **2**, im Kasten ein waagerechter Strich, an beiden Enden eine senkrechte Wand (Kolben mit zwei Köpfen), kleine Marken oben und unten an den Wänden | **belegt** (nachgezeichnet) |
| Katalog S. 5, Maßzeichnung ZK-1/8-B / OS-1/8-B, Bild angesehen: `masse-zk-1-8-b.png` | **B 16**, **L1 40**, **H1 32**, **H2 8** (Bohrung X/Y über Unterkante), **H3 5** (Befestigungsbohrungen unter Oberkante), **L2 24** (Abstand der Befestigungsbohrungen), **D1 G1/8**, **D2 Ø4,5**; Beschriftung **X links, A oben, Y rechts**; gestrichelt: Querbohrungen und Hals im Inneren | **belegt** |
| Schnittmodell eines Zweidruckventils (Bosch), Wikimedia Commons `File:ZweidruckventilFoto.jpg`, Autor Tueftli, gemeinfrei (`PD-user-de`), Bild angesehen: `schnittmodell-bosch.jpg` | Block mit **durchgehender Bohrung**, **zwei Eingängen an den Bohrungsenden** (Gewinde), **Ausgang oben in der Mitte** (großes Gewinde), **zwei Befestigungsbohrungen quer durch den Block**; in der Bohrung ein **Messingkolben**: dünner Schaft mit Sechskant in der Mitte, **beidseitig ein Kopf** mit **schwarzem Dichtring auf der Innenseite**; die Bohrung hat in der Mitte einen **Hals** (Gehäuse tritt nach innen), an dessen Enden die Dichtringe der Köpfe sitzen | **belegt** (Bauform), Maße abgemessen = **Annahme** |
| de.wikipedia „Zweidruckventil" (Raumtext gelesen) | UND-Funktion; Signal gelangt nur zum Ausgang, wenn an beiden Eingängen Druck anliegt; bei zeitlich versetzten Signalen gelangt das **zuletzt** anliegende zum Ausgang; bei verschiedenen Drücken **der kleinere** | **belegt** |
| Innenaufbau des **Festo ZK-1/8-B** selbst | in keinem Festo-Dokument gezeigt (Katalog zeigt nur Schaltzeichen und Maße) | **nicht belegt** |

**Folge:** Die Figur ist **nachgezeichnet nach dem Schnittmodell (Bosch) und dem Funktionsprinzip**, Außenmaße nach Festo. Der Text sagt das. Wie der Hantelkolben eingebaut wird (er muss in mehreren Teilen sein oder der Hals ein Einsatz), zeigt das Foto nicht; die Seite zeichnet ihn als **ein** Teil und nennt das in der README unter „Was die Figur nicht zeigt".

## 3. Abgeleitete Entscheidungen

| Thema | Entscheidung |
|---|---|
| Vorbild | **Festo ZK-1/8-B** (Zahlen, Außenmaße, Schaltzeichen); Innenaufbau nach dem Bosch-Schnittmodell |
| Darstellung | Nur das Ventil, **groß** (≥ 80 % der Zeichenbreite), im **Längsschnitt** durch die Mittelebene (vordere Hälfte abgenommen) wie das Wechselventil; Block **waagerecht**, Bohrung in x, **A oben**, **X links, Y rechts**; links, rechts und oben je eine **Steckverschraubung G1/8 mit kurzem Schlauch** (kleiner als G1/4: die Standard-Verschraubung ist nach Katalog zu skalieren, nicht zu raten) |
| Bedienung | Regler **Druck an X** (0 … 8 bar, Schritt 0,5), **Druck an Y**, **Automatik**, Zeitlupe, Zerlegen, Kontrast. Beide Regler starten auf 0, die Automatik läuft beim Laden (außer bei reduzierter Bewegung) |
| Automatik | 8 Schritte à 3 s: **X auf 6 bar** (A bleibt 0: Y ist offen und drucklos) → **Y dazu auf 6** (X war zuerst, Kolben bleibt, **A = 6**, „zuletzt gewinnt") → **X aus** (Y jetzt höher, Kolben läuft, A entlüftet über X auf 0) → **beide aus** → **Y auf 6** → **X dazu auf 3** (Y zuerst, Y gesperrt, **A = 3: der kleinere Druck**) → **Y aus** (X höher, A entlüftet über Y auf 0) → **beide aus** |
| Anzeige | Zeile 1: `Eingang X … bar · Eingang Y … bar · Ausgang A … bar`. Zeile 2: `Kolben sperrt: X / Y / – · Durchfluss … l/min` (negativ = A entlüftet durch den offenen Eingang). Umbrechbar, bei 390 px im Fenster; Zahl und Einheit mit geschütztem Leerzeichen |
| Schaltzeichen | Festo-Schaltzeichen (§2) **mitschaltend**: der Kolben (Strich mit zwei Wänden) gleitet; der **offene** Eingang färbt sich und seine Strecke bis zum Ausgang nach Druck, der gesperrte Eingang bleibt in seiner Farbe, A nach Druck; Ziffern 1 – 1 – 2 |
| Kachel | Rubrik „Sperr- und Stromventile", fertig, Marken „ZK-1/8-B", „G1/8", „UND-Funktion"; eigenes Vorschaubild |
| Querverweise | Die Wechselventil-Seite (Text 4, README) kündigt das Zweidruckventil an: nach dem Bau verlinken (Wechselventil-Seite **neu bauen**, nur der Text ändert sich; die Zeichnung bleibt byte-gleich) |
| Ordner / id | `Zweidruckventil/`, id `zweidruckventil` |

## 4. Belegt / abgeleitet / angenommen

| Größe | Wert | Herkunft |
|---|---|---|
| Anschlüsse | G1/8 (X, Y, A) | **belegt** Festo 6680 |
| Normalnenndurchfluss | 550 l/min (normalisiert nach DIN 1343) | **belegt**; der Bezugsdruckabfall Δp = 1 bar steht nicht im Datenblatt 6680, **Annahme** |
| Betriebsdruck | 1 … 10 bar (Regler 0 … 8 bar; das Modell läuft auch darunter) | **belegt** / Seite wählt 8 |
| Nennweite | 4,5 mm (Sitzbohrung im Hals) | **belegt** |
| Block | B 16, L1 40, H1 32, H2 8, H3 5, L2 24, D2 Ø4,5 | **belegt** Katalog S. 5 |
| Gehäuse, Dichtungen, Masse | Aluminium eloxiert, NBR, 45 g | **belegt** |
| Durchflusskennlinie | Q = qn · Öffnung · Δp / 1 bar (linear), Δp zwischen offenem Eingang und A; ein gesperrter Eingang führt nichts | **abgeleitet** aus einem Normpunkt / **Annahme** |
| Lage des Kolbens | `s` ∈ [0, 1]: **0 = X gesperrt** (Kopf X auf dem Sitz), **1 = Y gesperrt**; Sollwert: pX − pY > Schaltdruck → 0, < −Schaltdruck → 1, sonst bleibt `s` (in der Mitte läuft er zum näheren Sitz zu Ende). Öffnung X = `s`, Öffnung Y = `1 − s` (wie beim Wechselventil, **Auswahl umgekehrt**) | **abgeleitet** (Wirkungsweise) |
| Schaltdruck | 0,05 bar | **Annahme** |
| Schaltzeit | 8 ms für den Weg zwischen den Sitzen | **Annahme** |
| Volumen hinter A | 50 cm³ (Schlauch + Verbraucher) | **Annahme** |
| Hub in der Zeichnung | 4 mm (überhöht); Kolben und Köpfe (Messing), Hals-Innenmaße | **Annahme**, nachgezeichnet |

## 5. Architektur

- **`figur/zweidruckventil.mjs` (neu, Rechenmodell, siebte Ausnahme neben `pneumatik/ventil/stromventil/wechselventil/rueckschlagventil/schnellentlueftungsventil`):** reine Funktionen, absolute Drücke (`absolut(bar)`), `ZK_1_8 = { qn: 550, bezugsDp: 1, nennweite: 4.5, schaltdruck: 0.05, schaltzeit: 0.008, volumen2: 50000, hub: 4 }` mit Herkunft je Zeile. `neuerZustand()` → `{ s, pX, pY, pA }`, `sperrSeite(z)` → `"X" | "Y" | null`, `durchfluss(z, masse)` → `{ x, y, gesamt }` in l/min mit Vorzeichen (negativ = Rückströmen aus A durch den offenen Eingang), `schritt(z, masse, dt, { pX, pY })` mit festen Teilschritten, Kammer über `kammerSchritt` aus `ventil.mjs`, `anzeige(z, masse)`, `anzeigeZeilen(a)` (einmal für Build und Seite). **Vorlage ist `figur/wechselventil.mjs`; die Auswahl ist gespiegelt** (Ziel der Kolbenlage ist der Sitz des **höheren** Drucks; ein Eingang, dessen Kopf gerade zufährt, nimmt in der Zwischenzeit keine Luft mehr aus der Kammer; die Luftrichtung durch den offenen Eingang ergibt sich aus Δp). **Kein Name darf mit denen der anderen Modelle kollidieren** (Seiten binden alle Modelle in ein Skript): Präfix `zdv…` für alle freien Namen außer den öffentlichen Exporten, die der Seite sonst gleich heißen würden wie die des Wechselventils (`neuerZustand`, `schritt`, … gibt es dort auch: die Seiten binden nur das **eigene** Modell ein; der Implementer prüft das gegen `Wechselventil/tests/tools/build-wechsel.mjs`).
- **`figur/schaltzeichen.mjs`:** `zweidruckventilSymbol({ feld })` + Laufzeit/CSS wie `wechselventilSymbol`; alle anderen Symbolausgaben **byte-gleich**; Skill-Kopien nachziehen.
- **Seite:** `npm run neu:schnittseite -- Zweidruckventil zweidruckventil "Zweidruckventil"` (abgeleitet vom Wechselventil, `TODO(zweidruckventil)` an jeder zu ersetzenden Stelle). Wiederverwendet: alles aus `figur/schnittteile.mjs`, `figur/schnittseite.mjs`, `normteile.mjs`, `luft.mjs`, `explode.mjs`, `legende.mjs`, `bedienung.mjs`, gemeinsamer Prüfer `figur/tests/tools/pruefe-schnitt.mjs`. Was dabei in `figur/` verallgemeinert wird, steht dort; jede Änderung lässt die anderen Seiten byte-gleich.

## 6. Die Figur

- **Körper:** Block 40 × 16 × 32 (B 16 in y), **Längsschnitt** in der Mittelebene y = 0 (Halbblock, Schnittton aus dem Hohlraum-Raster); Bohrung in x in H2 = 8 über der Unterkante, an den Enden Gewinde G1/8 für die Verschraubungen X und Y; in der **Mitte der Hals** (Nennweite 4,5, Länge ≈ 12 mm, die Ausgangsbohrung A senkrecht von der Mitte des Halses nach oben bis zum G1/8-Gewinde, Gewinde im Schnitt sichtbar); **zwei Befestigungsbohrungen Ø4,5** quer in y, 24 mm auseinander, 5 mm unter der Oberkante.
- **Kolben:** Hantel: **Schaft** (Ø ≈ 3,5, mit Sechskant in der Mitte wie im Foto, im Schnitt als Drehteil dargestellt) und **zwei Köpfe** (Ø ≈ 9) außerhalb der Halsenden; auf der **Innenseite jedes Kopfes ein Dichtring** (NBR, schwarz), der auf der Stirnfläche des Halses dichtet. Hub in der Zeichnung 4 mm (überhöht). `s = 0`: Kopf X liegt an, Kopf Y ist um den Hub abgehoben; `s = 1` umgekehrt. Der Spalt am offenen Kopf lässt die Luft des Eingangs in den Hals und nach A.
- **Drei Anschlüsse** mit je einer Steckverschraubung G1/8 (Lösering sichtbar) und kurzem Schlauchstück (Ende mit Ring und Bohrung wie die anderen Seiten).
- **Teile außen zuerst (Legende, 7):**
  01 Anschluss A oben (Steckverschraubung mit Schlauch) · 02 Anschluss X links · 03 Anschluss Y rechts · 04 Dichtring Kopf X (klein, fährt mit 06, eigene Nummer, Fallstrick 2) · 05 Dichtring Kopf Y (klein, fährt mit 06, eigene Nummer) · 06 Hantelkolben · 07 Gehäuse mit Hals.
  Jeder Satz 2–3 Sätze (was es ist, was es tut, worauf man achtet); Katalogwerte, Ableitungen und Annahmen getrennt („im Modell", „angenommen", „nachgezeichnet", „überhöht"). Material des Kolbens (Messing nach dem Foto) steht als **angenommen**; es gilt nicht für den ZK von Festo.
- **Zerlegen:** je Verschraubung eigener Fluchtweg (X nach −x, Y nach +x, A nach +z, alle mit Vortrieb zum Betrachter), der Hantelkolben mit seinen Dichtringen nach vorn durch den Schnitt, das Gehäuse bleibt. Ansicht nutzt die Zeichenfläche; Nummern nur auf eigenen, sichtbar gezeichneten Teilen, **auch 07 im zerlegten Bild** (Lehre vom Schnellentlüftungsventil).

## 7. Luft und Farben

- **Raumfarben nach Druck** (nie nach fester Seite): Eingangsraum X und Leitung X nach `pX`, Eingangsraum Y und Leitung Y nach `pY`, Hals, Bohrung A und Leitung A nach `pA`; kräftig = hoher Druck, blass = drucklos; 6 bar gegen 0 bar gemessen ≥ 2,4:1 (gemeinsamer Prüfer, beide Modi).
- **Teilchen** nur auf Wegen mit Durchfluss, **Richtung nach Vorzeichen**: vom unter Druck stehenden **offenen** Eingang durch den Spalt am Kopf in den Hals und nach oben in A (Richtung Eingang → A); beim Entlüften von A durch den Hals und den offenen Eingang zurück in dessen Leitung (Richtung A → Eingang, Abluftton, vor dem Schlauchende verblassend). **Nie** am gesperrten Eingang, nie über Material, Schlauchströme enden vor den Verschraubungsringen.
- **Gesperrte Seite sichtbar:** der Kopf am gesperrten Eingang liegt sichtbar **auf dem Sitz** (Lage in px), der andere ist um den Hub abgehoben; die Räume haben verschiedene Töne.
- Beide drucklos: alles blass, keine Teilchen; A bleibt, wo es war, und entlüftet nur über einen offenen Eingang (Modell).

## 8. Texte (Erklärtext unter der Figur)

Vier Absätze: (1) UND-Funktion und **Wahrheitstabelle als echte HTML-Tabelle** (Eingang X | Eingang Y | Ausgang A; 0/0 → 0, 1/0 → 0, 0/1 → 0, 1/1 → 1, „1" = Druck, „0" = drucklos; Werte als „im Modell"); (2) der Kolben: der höhere Druck presst den **eigenen** Kopf auf den Sitz und schließt diesen Eingang, der niedrigere gibt seine Luft an A, **A bekommt den kleineren Druck**, bei zeitlich versetzten Signalen gewinnt das letzte; (3) wozu (Zweihandschaltung, Verriegelung, Schutztür), dazu der Satz, warum A bei nur einem Signal **drucklos** bleibt (entlüftet durch den offenen Eingang); (4) Abgrenzung zum **Wechselventil** (ODER, gleiche Bauform, umgekehrte Auswahl; Seite verlinkt), zum Rückschlag- und Schnellentlüftungsventil, Einbaulage beliebig (Datenblatt). Zahlen im sichtbaren Text gerundet (kein Wert mit sechs oder mehr Nachkommastellen, Test dafür). Hinweis, dass Festo im Datenblatt die Anschlüsse „1, 2, 3" nennt und im Schaltzeichen „1 – 1 – 2", steht nur in der README.

## 9. Abnahmekriterien (messbar, in den Prüfungen)

1. Teile und Legende stimmen mit §6 überein, jede Nummer sitzt auf einem eigenen, sichtbar gezeichneten Teil (auch im zerlegten Bild); kleinste Baugruppe ≥ 30 px oder fährt mit eigener Nummer.
2. Kolbenlage in px je Zustand: **X gesperrt** und **Y gesperrt** unterscheiden sich um ≥ 3 px; der Kopf am gesperrten Eingang **liegt auf dem Sitz**; jeder Zustand im Browser gemessen.
3. Raumfarben nach §7, Kontrast ≥ 2,4:1 in beiden Modi (gemeinsamer Prüfer, `kontrast`); „nur X an": Raum X kräftig, Raum Y und A blass.
4. Teilchen: keine bei Druckgleichheit ohne Durchfluss; Richtung Eingang → A nur am **offenen** Eingang, A → Eingang nur beim Entlüften; nie über Material, nie am gesperrten Eingang (gemeinsamer Prüfer `luftwege`; eine neue Richtung kommt mit RED-Probe an jeder Seite, die ihn nutzt).
5. Anzeige: Zahlen aus dem Modell (550 l/min bei Δp = 1 bar durch den offenen Eingang; negativ beim Entlüften); bricht um und liegt bei 390 px im Fenster, Hinweiszeile und Anzeige überlappen sich bei 1280 px nicht.
6. Automatik: acht Schritte; **Schritt 2 → A = 6 bar** (zuletzt kommt durch), **Schritt 6 → A = 3 bar, nicht 6** (der kleinere Druck) und **Schritt 1 → A bleibt 0** (nur ein Signal), im Browser gemessen.
7. Zerlegen beendet die Automatik, der Kolben kehrt zurück, nichts strömt; Annahmen als „angenommen/nachgezeichnet/überhöht" im Text.
8. Jede neue seitenspezifische Prüfung mit RED-Probe; keine festen Wartezeiten; **jeder Timeout in `warteModell`/`warteSeite` ist ein benannter Fehler** (nie `.catch(() => {})`).
9. **Lehren der letzten Seiten** (`schnittseite.md`): Zahlen im Text runden; Katalogfakt und Annahme getrennt; Lauf unter Last (`taskset -c 0` plus zwei `yes`) einmal vor „fertig"; „Pfeilrichtung" nur, wenn ein Pfeil zu sehen ist; die Legendenreihenfolge „außen zuerst"; Bauskript möglichst unter 400 Zeilen (Ziel zuletzt verfehlt: 536): was die Seite mit dem Wechselventil teilt, steht in `figur/`, nicht doppelt.

## 10. Prüfen

Der Weg ist das Tor: `npm run gate -- Zweidruckventil` (Test, Audit, Zerlegen, Neubau mit `git diff`, Linien, Browser × 5), vorher alle `TODO(zweidruckventil)` ersetzt, Marke `.generiert.json` gelöscht, `index.html` mit `git add -f`. Abschluss-Review mit 12 Läufen (einer unter Last), Texte als Lehrer des ersten Lehrjahrs, alle anderen Seiten unverändert (`gate:alle`; die Wechselventil-Seite ändert nur ihre Texte, nicht ihre Zeichnung).

## 11. Nicht im Umfang

Hydraulik, Variante mit Sperrmanschette (OS/ZK in Plattenbauweise, ZK-PK-3 und ZK-2-R-M5), Schaltungsbeispiel mit Zylinder und Taster, Zweihandsicherheitsschaltung als eigene Seite.
