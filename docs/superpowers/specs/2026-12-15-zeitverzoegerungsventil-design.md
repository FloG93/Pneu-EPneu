# Zeitverzögerungsventil – Entwurf und Umsetzungsplan

Stand: 2026-12-15. Zehntes Bauteil, sechste Seite der Rubrik „Sperr- und Stromventile" (oder eigene Rubrik „Zeitglieder", Entscheidung beim Bau der Kachel). Nutzerwunsch: „Zeitventil als Durchflussruhestellung und Sperrruhestellung". Dies ist ein **Plan**, kein Bau: nach den Festlegungen des Repos startet ein neues Bauteil erst auf das Go der Nutzerin oder des Nutzers (Entscheidungen §9). Nach dem Skill `azubi-visualisierung` (`references/schnittseite.md`) und `CLAUDE.md`.

## 1. Ziel

Azubis sehen, **wie ein pneumatisches Zeitglied Zeit macht**, und den Unterschied der beiden Ruhestellungen:

- **Sperr-Ruhestellung** (Festo **VZ**, „einschaltverzögert"): In Ruhe ist 1 gesperrt, 2 ist über 3 entlüftet. Liegt Signal an **12**, füllt sich der **Speicher** (6) nur durch die **einstellbare Drossel**; erst wenn sein Druck die Schaltschwelle des Steuerkolbens erreicht hat, schaltet das 3/2-Ventil: **1 → 2 offen**. Signal weg → der Speicher entleert sich schnell über das **Rückschlagventil parallel zur Drossel**, die Feder stellt zurück, 2 entlüftet.
- **Durchfluss-Ruhestellung** (Festo **VZO**, „ausschaltverzögert"): In Ruhe ist **1 → 2 offen**. Liegt Signal an 12, schaltet das Ventil erst nach der eingestellten Zeit um: **1 gesperrt, 2 entlüftet über 3**, das heißt, der Ausgang wird **verzögert abgeschaltet**. Signal weg → schnelle Rückstellung, 2 ist sofort wieder offen.
- Beide haben **dasselbe Zeitglied** (Drossel mit Bypass-Rückschlagventil, Speicher, Steuerkolben); sie unterscheiden sich nur im 3/2-Teil (Festo-Bezeichnung: „3/2-Wegeventil geschlossen monostabil" bzw. „offen monostabil", Katalog S. 3).
- **Was Azubis nebenbei lernen:** Ein zu kurzer Impuls (kürzer als die Verzögerung) schaltet **gar nichts**, weil der Speicher vor der Schwelle wieder leerläuft. Die Verzögerung hängt vom Versorgungsdruck ab (höherer Druck erreicht die Schwelle früher).
- **Nicht verwechseln (Festo-Namen):** „ausschaltverzögert" heißt beim VZO: der Ausgang schaltet **nach der Zeit ab, nachdem Signal 12 anliegt**. Es ist **nicht** die Lehrbuch-Ausschaltverzögerung mit Nachlauf nach dem Wegnehmen des Signals. Die Seite sagt das ausdrücklich (Text und README), weil hier beides gelehrt wird.

Gelungen ist die Seite, wenn jemand nach sechs Schritten (Signal an, warten, Signal aus; Impuls zu kurz) erklärt, warum der Speicher langsam voll und schnell leer wird und warum der Ausgang bei VZ erst nach der Zeit kommt und bei VZO erst nach der Zeit geht.

## 2. Quellenkarte (geprüft; Bilder angesehen, Ablage `docs/superpowers/quellen/zeitventil/`)

| Quelle | Aussage | Status |
|---|---|---|
| Festo Katalog „Zeitverzögerungsventil M5-Compactsystem" 2025/01, `ftp.festo.com/public/PNEUMATIC/SOFTWARE_SERVICE/Documentation/2025/DE/VZ_VZO_VLK_DE.PDF`, S. 2 (Merkmale), S. 3 (Datenblatt, Schaltzeichen), S. 5 (Abmessungen), S. 8 (Bestellangaben); mit `pdftotext` gelesen, S. 3 und 5 als Bild angesehen | Aufbau: **pneumatisch betätigtes 3/2-Wegeventil mit vorgeschalteter Drossel mit Zusatzvolumen**, „Rückstellung durch eine mechanische Feder"; **VZ** einschaltverzögert (Wegeventil geschlossen monostabil), **VZO** ausschaltverzögert (offen monostabil); **Sitzventil mit Rückstellfeder, negative Überdeckung**, pneumatisch; Nennweite **2 mm**; Normalnenndurchfluss **VZ 90 l/min, VZO 60 l/min**; einstellbare Verzögerungszeit **0,25 … 5 s**; Pausendauer für Rückstellung **≥ 55 ms (VZ), ≥ 50 ms (VZO)**; Wiederholgenauigkeit **±0,5 s**; **Betriebsdruck 2,5 … 8 bar**; Zusatzvolumen am **Anschluss 6** (Verschlusskappe ab): **+10 cm³ ≈ +5 s**; Zwangsdynamisierung: Schaltfrequenz mindestens 1/Woche; geölter Betrieb nicht möglich; Gehäuse Zink-Druckguss, Dichtungen TPE-U(PU) (S. 4), 150 g, −10 … 60 °C; Anschlüsse **Stecknippel für Schlauch PK-3** (Plattenmodul M5, auf Montagerahmen oder Fronttafel) | **belegt** |
| Schaltzeichen VZ und VZO (S. 3, bei 300 dpi angesehen: `schaltzeichen-vz-vzo.png`) | Von links: Anschluss **12** → **einstellbare Drossel** mit **Rückschlagventil im Bypass** (Rückschlagventil öffnet vom Speicher zur 12) → **Speicher** (Behälter, Anschluss **6** oben) → **Steuerdreieck** → 3/2-Ventil; Anschlüsse **2 oben, 1 und 3 unten**; Feder rechts. VZ: Ruhe (Federseite) = 2 → 3, 1 gesperrt; VZO: Ruhe = 1 → 2, 3 gesperrt | **belegt** |
| Maßzeichnung S. 5 (`masse-vz-vzo-seite5.png`) | Plattenmodul: Grundplatte **L1 88,5 × B1 27 × H1 10** mit Stecknippeln unten, darauf der Ventilkörper (L10 68, H4 26) und oben die **Drosseleinstellschraube mit Schutzkappe** [3] (H6 min 27 darüber); Anschluss 6 mit Verschlusskappe [2]; Bohrungen D1 Ø4,4; Bedeutung der übrigen Kürzel (B2 16, B3 14, B4 26, D3 M10×1, L2 … L9) liest der Implementer vor dem Bau aus dem Bild | **belegt** (Außenmaße) |
| Festo Datenblätter **5755** (VZ-3-PK-3) und **5754** (VZO-3-PK-3), `…/DataSheet/DE_DE/<Nr>.pdf` (Texte: `datenblatt-5755-vz.txt`, `datenblatt-5754-vzo.txt`) | wie Katalog; Mindestdruck 2,5 bar | **belegt** |
| Innenaufbau des VZ/VZO (Sitz, Steuerkolben, Lage der Drossel, Bypass-Bauform, Speicherraum) | **in keinem zugänglichen Festo-Dokument gezeigt**; die Festo-Didactic-Seiten (Zeitverzögerungsventile Best.-Nr. 539771 „in Ruhestellung gesperrt", 540694 „in Ruhestellung geöffnet") sind nicht abrufbar (`pdf_flip` liefert 403), ein Schnittfoto wurde nicht gefunden | **nicht belegt** |

**Folge (die größte offene Lücke):** Es gibt **keinen Schnitt** der echten Bauform. Die Figur ist **nachgezeichnet nach dem Funktionsschaltbild** (Katalog) und den Außenmaßen (Katalog S. 5); das steht auf der Seite („nachgezeichnet nach dem Funktionsschaltbild, nicht nach dem Innenaufbau des Festo-Ventils"). Vor dem Bau sucht der Controller noch einmal ein Schnittfoto/-bild (Wikimedia Commons, Schnittmodell-Fotos, Festo-Didactic-Arbeitsbuch als PDF); findet er eines, bekommt es die Quellenkarte und die Figur folgt ihm (Lehre vom Drosselrückschlagventil: Lehrbuchbild statt echter Bauform kostet eine Nacharbeit).

## 3. Abgeleitete Entscheidungen

| Thema | Entscheidung |
|---|---|
| Vorbild | **Festo VZ-3-PK-3 (5755) und VZO-3-PK-3 (5754)**, Plattenmodul M5. Die Didactic-Zeitventile werden nicht nachgebaut (Zahlen nicht zugänglich); der Name „Sperr-/Durchfluss-Ruhestellung" steht im Text als gängige Bezeichnung |
| Seite | **Eine Seite mit Schalter „Bauart"** (Sperr-Ruhestellung VZ · Durchfluss-Ruhestellung VZO), wie die 3/2-Seite NC/NO. Beide Bauarten teilen Gehäuse, Speicher, Drossel, Bypass, Steuerkolben; es wechseln der Sitz/Teller, die Federseite, das Schaltzeichen, die Legendentexte zweier Teile, die Automatik und die Zahlen. Fallback: zwei Seiten aus **einem** Bauskript (siehe §9, Entscheidung 1) |
| Darstellung | Nur das Ventil, **groß**, im **Längsschnitt** durch die Mittelebene (vordere Hälfte abgenommen): Grundplatte mit Stecknippeln (1, 2, 3, 12, 6), darauf der Körper, oben die Drosseleinstellschraube (Schutzkappe). Anordnung: links Drossel und Bypass-Rückschlagventil an 12, in der Mitte der Speicher, rechts Steuerkolben, Sitz, Feder. **Im Schnitt nachgezeichnet**, Maßverhältnisse nach Katalog S. 5 |
| Bedienung | Regler **Drossel** (Umdrehungen, die Verzögerung wird daneben aus dem Modell angezeigt: „≈ 2,0 s"), Regler **Versorgungsdruck** (0 … 8 bar, Start 6; Anschluss 1 und 12 hängen an derselben Versorgung), Knopf **Signal 12** (halten; Impuls und Automatik über `figur/bedienung.mjs`), Schalter **Bauart**, **Zeitlupe**, Automatik, Zerlegen, Kontrast |
| Automatik | Schritte mit **Wartezeit nach Modellzeit** (nie feste Sekunden): (1) **Signal an**, bis das Ventil geschaltet hat, dann 1,5 s halten; (2) **Signal aus**, Rückstellung, 1,5 s halten; (3) **kurzer Impuls** (Dauer 0,5 · eingestellte Verzögerung): der Speicher füllt sich, die Schwelle wird nicht erreicht, **nichts schaltet**; (4) 1,5 s Pause. Die Schrittdauer ist `max(3 s, Verzögerung + Reserve)`, damit der Zyklus mit jeder Einstellung zu Ende läuft |
| Anzeige | Zeile 1: `Versorgung … bar · Drossel … Umdr. → Verzögerung ≈ … s`. Zeile 2: `Steuerdruck im Speicher … bar (Schwelle … bar) · Ventil: gesperrt / durchgeschaltet · Durchfluss … l/min`. Umbrechbar, bei 390 px im Fenster, Zahl und Einheit mit geschütztem Leerzeichen |
| Schaltzeichen | Festo-Schaltzeichen (§2) **mitschaltend**: Drossel mit Bypass-Rückschlagventil, Speicher (füllt sich nach Druck), Steuerdreieck, 3/2-Ventil mit gleitendem Schieberfeld wie `schaltzeichen.mjs`; die beiden Bauarten sind zwei Beschreibungen derselben Funktion; Ziffern 12, 6, 2, 1, 3 |
| Kachel | Rubrik „Sperr- und Stromventile" (oder „Zeitglieder"), Marken „VZ / VZO", „PK-3", „Zeitglied"; eigenes Vorschaubild |
| Querverweise | Die Seiten Drosselrückschlagventil, 3/2-Wegeventil und Rückschlagventil verlinken auf das Zeitventil („hier sind alle drei in einem Gehäuse"); nur Text, Zeichnung byte-gleich |
| Ordner / id | `Zeitverzoegerungsventil/`, id `zeitverzoegerungsventil` |

## 4. Rechenmodell (Kern der Seite)

`figur/zeitverzoegerungsventil.mjs`, die achte Ausnahme neben den anderen Modellen. **Keine neue Drosselphysik:** Es setzt zusammen, was schon da ist.

- **Zeitglied:** Das Steuervolumen `pS` (Absolutdruck) wird über `kammerSchritt` aus `ventil.mjs` gefüllt. Der Zufluss kommt aus **`stromventil.mjs`** (`durchfluss`, `drosselAnteil`, `lippeHub` mit eigenem `masse`-Satz für diese Drossel): Richtung 12 → Speicher gedrosselt, Speicher → 12 frei über das Rückschlagventil. Die Konstanten `ZV` sind eine zweite `masse`-Tabelle desselben Modells, nicht neuer Code.
- **Steuerkolben:** Lage `k` 0 … 1 folgt `pS`: Schaltschwelle `pSchalt` (hoch), Rückstelldruck `pRueck` (niedrig, Feder), Laufzeit 8 ms; **Hysterese** (zwischen den Schwellen bleibt die Lage). Davon abgeleitet die Öffnung des 3/2-Teils: Bauart VZ: 1 → 2 = `k`, 2 → 3 = `1 − k`; VZO: 1 → 2 = `1 − k`, 2 → 3 = `k`; `ventil.mjs` liefert die Wegesatz-Öffnung aus der Wegebeschreibung (3/2 NC und NO gibt es dort schon).
- **Ausgang 2:** Kammer `p2` mit Volumen 50 cm³ (Annahme), Zufluss aus 1, Abfluss nach 3 (`kammerSchritt`, `AUSSEN`); gesperrte Wege führen nichts. Durchfluss je Weg in l/min, 90 l/min (VZ) bzw. 60 l/min (VZO) bei Δp = 1 bar (linear, Annahme wie bei den anderen Seiten).
- **Zustand:** `{ bauart, pVers, signal, pS, k, p2, t }`; `schritt(z, masse, dt, { pVers, signal, umdrehungen })` mit **festen Teilschritten** (kein Sprung bei großem `dt`), `verzoegerung(masse, umdrehungen, pVers)` → Sekunden bis zur Schwelle (geschlossene Formel, **dieselbe, die die Anzeige und der Test benutzen**), `anzeige`, `anzeigeZeilen` (einmal für Bau und Seite). Kein Name darf mit denen der anderen Modelle kollidieren (Präfix `zv…`).
- **Eichpunkte aus dem Katalog (je ein handgerechneter Test):**

| Katalogwert | Wie das Modell ihn trifft | Status |
|---|---|---|
| Verzögerung **0,25 … 5 s** über den Drosselweg | `t = −τ · ln(1 − (pSchalt − 1)/(pVers − 1))` mit `τ = V / (q · Öffnung)`; bei 6 bar Überdruck ist `t = 0,2877 τ`. Drossel ganz auf: `t = 0,25 s`; Öffnungsanteil 0,05 → 5 s; Öffnungsanteil linear in den Umdrehungen (`drosselAnteil`), Anschlag bei 0,3 von 6 Umdrehungen | Katalog / Annahme (Bezugsdruck 6 bar, Schwelle) |
| **+10 cm³ ≈ +5 s** | `t ∝ V`: bei 5 s Grundverzögerung ist `V₀ ≈ 10 cm³`; das Modell nimmt **10 cm³** Speicher (abgeleitet) und einen **Zusatzspeicher-Regler (0 / +10 cm³)** als Bonus, wenn die Seite ihn braucht (Anschluss 6) | abgeleitet |
| Rückstellung **≥ 55 ms (VZ) / ≥ 50 ms (VZO)** | Entleeren über das Rückschlagventil unter `pRueck` in genau dieser Zeit: `t_rück = τ_frei · ln((pVers − 1)/(pRueck − 1))`; `τ_frei` so gewählt, dass bei 6 bar `t_rück = 55 ms` (VZ) bzw. `50 ms` (VZO) | Katalog / Annahme |
| **Betriebsdruck ab 2,5 bar** | `pSchalt` (angenommen 1,5 bar Überdruck) liegt unter dem Mindestdruck, sonst schaltete das Ventil bei 2,5 bar nie | Annahme, mit dieser Begründung |
| **Durchfluss 90 / 60 l/min** | Hauptweg 1 → 2 bei Δp = 1 bar | Katalog |
| **±0,5 s Wiederholgenauigkeit** | nicht modelliert; steht in der README unter „Was die Figur nicht zeigt" | Katalog |

Alle Zahlen außer den Katalogwerten sind **Annahmen** und heißen im Text „im Modell"/„angenommen".

## 5. Die Figur (Entwurf, wird nach dem Quellen-Nachschlag in §2 bestätigt)

- **Teile (Legende, etwa 10, außen zuerst):** 01–03 **Stecknippel** 1/2/3 (kleine Gruppe, ein Zerlegeweg nach unten), 04 **Stecknippel 12**, 05 **Verschlusskappe Anschluss 6** (kleines Teil, fährt mit seinem Stutzen), 06 **Schutzkappe** der Drossel, 07 **Drosseleinstellschraube mit Zapfen** (die Drossel, stellbar), 08 **Rückschlagdichtung (Bypass)** (Lippe oder Kugel, Entscheidung nach Quelle), 09 **Steuerkolben mit Sitzteller** (das bewegte Teil), 10 **Rückstellfeder**, 11 **Gehäuse mit Speicherraum und Sitz**. Die Zahl ist nicht festgelegt; maßgeblich ist die Abnahme 1.
- **Bewegt:** Steuerkolben mit Teller (Hub überhöht), Drosselzapfen (stellbar), Bypass-Dichtung (klappt), Feder (zusammengedrückt, `FEDER_LAUFZEIT`). Das ist **mehr als ein bewegtes Teil**; die Hooks `hubMarke/hubStellen` der Schnitt-Familie kennen eines (siehe §6, Naht).
- **Luftfarben** nach Druck, nie nach fester Seite: Leitung und Raum an 12 nach `pVers·signal`, **Speicher nach `pS`** (füllt sich sichtbar langsam, nach der Kammerfüllung aus `luft.mjs`), Eingang 1 nach `pVers`, Ausgang 2 nach `p2`, 3 nach Umgebung. Teilchen: **gedrosselt** durch den Drosselspalt in den Speicher (wenige, nach Durchfluss), **frei** über den Bypass zurück zur 12 beim Entleeren, Hauptweg 1 → 2 beim Durchschalten, 2 → 3 beim Entlüften (Abluftton); nie über Material, nie im Sperrweg.

## 6. Architektur und Risiken (Umfang gegenüber den letzten Seiten)

Das Zeitventil ist **größer** als die letzten Seiten, weil es drei Dinge zugleich ist (Drossel, Speicher, Sitzventil) und zwei Bauarten hat. Voraussichtlich 1,5- bis 2-facher Aufwand eines Schnittventils.

1. **Naht Bauarten (Hauptrisiko).** `figur/schnittseite.mjs` kennt eine Bauart. Der Schalter braucht: Gruppen `data-variante` im Bauskript (die Legende und `EX.vorbereiten` mit `anker` kennen `data-variante` schon), Modell-Parameter `bauart`, das Schaltzeichen je Bauart, die Automatik je Bauart. Das gehört **nach `figur/`**, nicht ins Bauskript; **alle anderen Seiten müssen danach byte-gleich bauen**. Als **Paket 0** vor allem anderen bauen und mit einer Probe an einer bestehenden Seite (zwei Varianten einer Testseite) absichern; geht es nicht sauber, gilt der Fallback (zwei Seiten, ein Bauskript mit Parameter, zwei Kacheln).
2. **Mehrere bewegte Teile.** `hubMarke/hubStellen` dürfen mehrere Teile stellen, wenn die Marke sich ändert, sobald **eines** von ihnen sich ändert; so gebaut ist keine Naht nötig. Der Implementer prüft das in Paket B gegen `schnittseite.mjs` und meldet vor dem Bau, wenn eine Erweiterung nötig ist.
3. **Neue Normteile:** **Stecknippel PK-3** (kein Außengewinde-Anschluss wie die G1/4- und G1/8-Verschraubungen; Maße aus S. 5) und **Einstellschraube mit Schutzkappe**; beide nach `figur/normteile.mjs` (zusammen mit der Kopie unter `.claude/skills/azubi-visualisierung/vorlage/figur/`, `figur/tests/skill.test.mjs` schlägt sonst an).
4. **Schaltzeichen:** `zeitverzoegerungsSymbol({ feld, bauart })` in `figur/schaltzeichen.mjs` (Drossel mit Bypass-Rückschlagventil, Behälter, Steuerdreieck, 3/2-Feld); das 3/2-Feld kommt aus den vorhandenen Wegebeschreibungen `VENTIL_3_2_NC` und `VENTIL_3_2_NO`; alle anderen Symbolausgaben byte-gleich.
5. **Zeit ist der Gegenstand der Seite** und damit die Klasse von Wacklern, die schon einmal aufgetreten ist (Zweidruckventil: eine Prüfung mit 12 s Wandzeit-Fenster und ein Zeitlupenfenster). Siehe §7 Nr. 6.

## 7. Abnahmekriterien (messbar, in den Prüfungen)

1. Teile und Legende stimmen mit §5 überein (nach Quellenstand), jede Nummer sitzt auf einem eigenen, sichtbar gezeichneten Teil, **auch im zerlegten Bild**; kleinste Baugruppe ≥ 30 px oder fährt mit eigener Nummer; beide Bauarten gemessen.
2. **Beide Bauarten schalten wie das Modell:** VZ: in Ruhe 1 → 2 zu, nach der Verzögerung auf; VZO: in Ruhe 1 → 2 auf, nach der Verzögerung zu; Lage des Steuerkolbens in px je Zustand (≥ 3 px Unterschied); Ausgangsdruck `p2` und Anzeige stimmen mit dem Modell.
3. **Zeit:** Die angezeigte Verzögerung (`verzoegerung()`) und der **gemessene** Schaltmoment (Modellzeit ab Signal bis `k` die Schwelle kreuzt) stimmen auf ±5 % überein, für drei Drosselstellungen und zwei Drücke. Ein **kurzer Impuls** (0,5 · Verzögerung) schaltet nichts (Lage und `p2` unverändert). Die Rückstellung braucht ≤ 55/50 ms Modellzeit.
4. Raumfarben nach Druck (Kontrast 6 bar gegen 0 bar ≥ 2,4:1 beide Modi, gemeinsamer Prüfer); **der Speicher füllt sich sichtbar** (Ton nach `pS`, mindestens drei Zwischenstufen gemessen).
5. Teilchen nur auf Wegen mit Durchfluss, in Strömungsrichtung, **nie über Material**; gedrosselt (wenige) und frei (viele) unterscheidbar (Dichte nach Durchfluss, gemessen); eine neue Richtung (Speicher → 12) kommt mit RED-Probe an jeder Seite, die den gemeinsamen Prüfer nutzt.
6. **Alle Zeitprüfungen im Browser laufen auf Modellzeit:** Schaltmoment gegen die Vorhersage des Modells messen, **keine Wandzeitfenster**, keine festen Wartezeiten, jeder Timeout ein benannter Fehler (nie `.catch(() => {})`); die Automatikschritte sind länger als Verzögerung plus Reserve. Unter Last (`taskset -c 0` plus zwei `yes`) mindestens fünf Läufe vor „fertig".
7. Anzeige: Zahlen aus dem Modell, bricht um, liegt bei 390 px im Fenster, Hinweiszeile und Anzeige überlappen sich bei 1280 px nicht.
8. Texte (Lehrer des ersten Lehrjahrs): Wahrheitstabelle/Zeitdiagramm als **echte HTML-Tabelle** (Signal 12 ein/aus → Ausgang 2 in Ruhe, nach der Zeit, nach dem Rücksetzen, für VZ und VZO), die Festo-Bezeichnung „ausschaltverzögert" erklärt (§1), Katalogfakt und Annahme getrennt, kein Wert mit sechs oder mehr Nachkommastellen, „nachgezeichnet nach dem Funktionsschaltbild".
9. Zerlegen beendet die Automatik, bewegte Teile kehren zurück, nichts strömt; Zerlegen in beiden Bauarten.
10. Alle anderen Seiten bauen byte-gleich (`gate:alle`), jede neue Prüfung hat eine RED-Probe, `npm run gate -- Zeitverzoegerungsventil --lauefe 5`.

## 8. Reihenfolge der Umsetzung

| Schritt | Inhalt | Wer | Ausgang |
|---|---|---|---|
| **0** | Quellen schließen: Schnittbild suchen, S. 5 am Bild auslesen (Bedeutung aller Kürzel), Bauform festlegen; Spec-Nachtrag | Controller | Quellenkarte vollständig |
| **0b** | Naht „Bauarten" in `figur/schnittseite.mjs` mit Probe an einer bestehenden Seite; Entscheidung eine Seite oder zwei | Implementer | Probe grün, andere Seiten byte-gleich; sonst Fallback |
| **A** | Modell `figur/zeitverzoegerungsventil.mjs` (aus `stromventil`, `ventil`), Tests von Hand, Eichpunkte §4; Symbol | Implementer | RED → grün |
| **B** | Geometrie beider Bauarten, Legende, Zerlegen, Normteile Stecknippel und Einstellschraube, Audit, `--apart`, Linien, Screenshots; **Controller sieht die Bilder** vor C | Implementer | Freigabe |
| **C** | Luft (gedrosselt/frei, Speicherfüllung), Bedienung (Signal, Drossel, Bauart), Automatik, Anzeige, Texte, Browsermodul `pruefe-…` über `schnittPruefungen` (Zeit auf Modellzeit), Seitentest, README, Vorschaubild, Kachel, `CLAUDE.md`, Querverweise | Implementer | `gate` grün |
| **R** | Abschluss-Review mit 12 Läufen (davon die Hälfte unter Last), Texte, Bilder beider Bauarten, Quellenabgleich; ein Fixlauf; `gate:alle`; Push, CI, Live-Prüfung | Controller + Review-Agent | live |

Je Paket sofort committen, **nach jedem Paket pushen** (Container kann verloren gehen); nur die Veröffentlichung (`index.html`, Kachel) bleibt bis nach dem Review zurück.

## 9. Offene Entscheidungen (Nutzerin / Nutzer)

1. **Eine Seite mit Bauart-Schalter oder zwei Seiten?** Empfohlen: **eine** (wie die 3/2-Seite), mit Fallback auf zwei, wenn die Naht in Paket 0b nicht sauber geht. Zwei Seiten sind billiger und risikoärmer, sagen aber nicht so deutlich, dass nur der 3/2-Teil wechselt.
2. **Schnittbild fehlt.** Es gibt keine zugängliche Quelle für den Innenaufbau; die Figur wird **nachgezeichnet nach dem Funktionsschaltbild** und gekennzeichnet. Falls Sie ein Schnittmodell-Foto oder die Didactic-Seiten (Zeitventile 539771/540694) als PDF besorgen können, wird die Figur genauer.
3. **Welches Bauteil?** Empfohlen: **Festo VZ/VZO** (Zahlen und Maße belegt). Die Didactic-Zeitventile haben andere Bauform und keine zugänglichen Zahlen.

## 10. Nicht im Umfang

Zeitrelais elektrisch, Zusatzspeicher VZS als eigenes Teil (der Regler 0/+10 cm³ ist optional), Kurzimpulsventil VLK, Schaltungsbeispiel mit Zylinder, Hydraulik.
