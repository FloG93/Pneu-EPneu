# Schnellentlüftungsventil – Bericht zu Paket C

Stand: Seite `Schnellentlueftungsventil/` fertig gebaut und veröffentlichungsreif, Wächter (`TODO(`) entfernt, `index.html` mit `git add -f` im Repo. Nichts gepusht.

## Zahlen

| Was | Wert |
|---|---|
| Browserprüfung (`npm run pruef:browser:schnellentlueftungsventil`) | 198 Prüfungen, hell und dunkel, fünf Läufe im Gate grün, dazu drei Läufe unter Last (`taskset -c 0`, zwei `yes` auf demselben Kern) grün |
| `npm test` | 509 Tests grün |
| Modelltests (`figur/tests/schnellentlueftungsventil.test.mjs`) | 20 |
| Seitentests (`Schnellentlueftungsventil/tests/seite.test.mjs`) | 13 |
| `gate -- Schnellentlueftungsventil --lauefe 5` | grün (npm test, Audit, Zerlegen, Neubau gleich Commit, Linien 0 von 240, Browser 198 × 5), 11 min 50 s |
| `gate:alle` | alle acht Seiten grün (140, 192, 198, 176, 132, 90, 50, 90), 15 min 36 s |
| Neubau aller anderen Seiten | `index.html` byte-gleich (Gate „frisch" je Seite) |
| Bauskript | 536 Zeilen, Ziel war unter 400, **nicht erreicht** (das Rückschlagventil hat 598) |

## Was in Paket C geändert wurde

1. **Manschette mit Lippen** gezeichnet (ein Umriss aus Platte und Lippen, kein Spalt); Legendentext 07 sagt „Lippen" und „nachgezeichnet".
2. **Verschoben nach `figur/schnittseite.mjs`:** `bildPunkt`, `zuMm` (als `BILD_HILFEN`) und `TABELLE_CSS`. Die erzeugten `index.html` aller anderen Seiten blieben byte-gleich, daher durfte es bleiben. Kopie im Skill nachgezogen. Das Bauskript wurde dadurch nur um 24 Zeilen kürzer.
3. **`GEO` gegen `pruefe-schnitt.mjs`:** im gemeinsamen Prüfer gelöst. Neue Hilfe `steigt` (Teilchen steigen durch einen Bereich) steht dort, weil `schnitt-seiten.test.mjs` `getAttribute("cx")` in Seitenmodulen verbietet; Skill-Kopie byte-gleich.
4. **Lesetext** nach Spec §8 neu: vier Abschnitte, Tabelle „im Modell" (drei Fälle), gerundete Zahlen (getestet), kurzer Hinweis statt der ENTWURF-Zeile (Bedienzeile und Anzeige überlappen bei 1280 px nicht, gemessen). Katalog und Annahme sind getrennt; kein „Pfeilrichtung", keine Behauptung „schneller als".
5. **Modelländerungen an Paket A** (alle mit Test): „mitte" jetzt |s| < 0,1; Durchflüsse unter 1 l/min werden als 0 angezeigt (`lmin`), sonst stand am Ende einer Automatikhaltephase „unterwegs · Belüften · 1 l/min".
6. Umlaut „Schalldämpfer" im Schaltzeichen korrigiert (Seite und Skill-Kopie).
7. Kachel `fertig`, `vorschau.svg`, README der Seite (Belegt/Annahmen/„Was die Figur nicht zeigt", Praxis), `CLAUDE.md` (Modell-, Symbol- und Prüfkanonzeile mit 198), Haupt-README, `tests.yml`, Übersichtsseite neu gebaut. `.generiert.json` gelöscht.

## RED-Proben

**Browsermodul** (sabotierte Kopie der gebauten Seite, echter Prüfer, 198 Prüfungen, es müssen die gemeinten Prüfungen fehlen):

| Sabotage | fehlgeschlagen | Welche Prüfungen |
|---|---|---|
| Hub halbiert | 6 | Manschette unten auf dem Sitz, oben an der Düse (6,4 px daneben) |
| Teilchen auf Weg 2 → 3 laufen rückwärts | 12 | Teilchen steigen durch Hals und über den Schalldämpfer |
| Raum der Entlüftung immer getönt | 6 | Raum D bleibt blass bei geschlossener Düse |
| Belüftungsteilchen auch beim Entlüften | 12 | Strom nur auf dem richtigen Weg, nichts bei vollem 2 |
| qEnt 1000 statt 1100 | 4 | Anzeige 1100 l/min |
| Automatik ohne den 1-bar-Schritt | 8 | acht Schritte, Druckverlauf von 2 |
| Schaltzeichen: Töne von Eingang und Ausgang vertauscht | 6 | Symbol beim Belüften und beim Entlüften |
| Lippen entfernt (Umriss auf Platte, aufgefüllt auf 5 Ecken) | 6 | „hat Lippen" und Oberseite der Platte |
| Totband statt Folgen (p2 folgt nicht) | mehrere | „2 füllt sich bis auf den Druck an 1" |

Der erste Versuch der Lippen-Probe stürzte den Prüfer ab (zu wenige Ecken); die Sabotage wurde so geändert, dass der Prüfer läuft und die Lippenprüfung fehlschlägt.
Jedes Mal fehlt zusätzlich „keine Konsolenfehler": die Probekopie liegt ohne Nachbarordner, ein 404 ist das Artefakt der Probe, nicht der Seite.

**Seitentests** (Quelle sabotiert, `npm run test:schnellentlueftungsventil`, danach `git checkout`): „nachgezeichnet" aus Legende 07 (Test 6 rot), Tabellenüberschrift ohne „im Modell" (Test 8 rot), Spaltenkopf ohne „im Modell" (Test 8 rot), „ideal dicht" gestrichen (Test 9 rot), Höhe 43 statt 42,5 (Test 12 rot), qEnt 1000 im Modell (Test 7 rot). Die Probe „95 dB(A) geändert" blieb zuerst **grün**, weil die Legende dieselbe Zahl trägt; der Test zählt jetzt vier Vorkommen und wurde danach rot.

## Schwächen, ehrlich

- **Nicht durch einen Test gedeckt:** die Sätze im Hinweis („Katalog sind nur die drei Durchflüsse …", „Alle Zahlen kommen aus dem Modell …"). Eine Änderung dort bleibt grün. Freitext, bewusst nicht an Wortlaut genagelt.
- **Leck bei ≈ 0,6 bar:** springt der Druck an 1 auf den Druck von 2, während die Manschette unten liegt, bleibt p2 beim Folgen bei etwa 0,6 bar hängen, bis der Rest über die Hysterese abfließt. Das Modell nennt das Verhalten, die Physik dahinter ist angenommen.
- **p2 folgt p1 nach unten hyperbolisch:** nach 0,3 s liegt der Unterschied noch bei etwa 0,0125 bar; die Automatik nutzt deshalb eine Haltezeit, nicht den exakten Gleichstand.
- **Teilchen und Schalldämpfer:** der Schalldämpfer ist für die Teilchen kein Festkörper, sie steigen hindurch. Die Entlüftungsteilchen tragen den Ton von p2 (dunkel auf dunklem Grund ist schwer zu sehen, Kontrast der Fläche ist gemessen, die Teilchen selbst nicht einzeln).
- **Bauskript 536 Zeilen**, Ziel unter 400 verfehlt; der Rest ist Geometrie (Körper, Düse, Manschette, Routen) und der Lesetext. `entlang()` baut die Luftwege aus Kästen, kein glatter Pfad.
- **Sicht nur bei Auflösungen, die geprüft wurden:** 1280 px (Überlappung Hinweis/Anzeige) und 390 px (kein Seitwärtsscrollen, Größen). Dazwischen nicht geprüft.
- Die Browserprüfungen laufen weiterhin nicht in der CI (wie bei allen Seiten).

## Dateien

- `Schnellentlueftungsventil/` (Bauskript, Legende, Prüfmodul, Seitentests, README, `vorschau.svg`, `index.html`)
- `figur/schnellentlueftungsventil.mjs`, `figur/tests/schnellentlueftungsventil.test.mjs`
- `figur/schnittseite.mjs`, `figur/tests/tools/pruefe-schnitt.mjs`, `figur/schaltzeichen.mjs`, `figur/kacheln.mjs` (jeweils mit Skill-Kopie, wo vorgesehen)
- `CLAUDE.md`, `README.md`, `.github/workflows/tests.yml`
