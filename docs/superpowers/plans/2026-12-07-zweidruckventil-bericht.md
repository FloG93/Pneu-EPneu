# Zweidruckventil – Bericht zu Paket C

Stand: Seite `Zweidruckventil/` fertig gebaut, Entwurfswächter (`TODO(`) entfernt, `index.html` mit `git add -f` im Repo, `.generiert.json` gelöscht. Nichts gepusht.

## Zahlen

| Was | Wert |
|---|---|
| Browserprüfung (`npm run pruef:browser:zweidruckventil`) | 204 Prüfungen, hell und dunkel; fünf Läufe im Gate grün |
| Unter Last (`taskset -c 0`, zwei `yes` auf demselben Kern) | 14 Läufe, davon **13 grün, 1 mit einer fehlgeschlagenen Prüfung** (siehe Schwächen) |
| `npm test` | 558 Tests grün |
| Seitentests (`Zweidruckventil/tests/seite.test.mjs`) | 14 |
| `gate -- Zweidruckventil --lauefe 5` | grün (npm test, Audit, Zerlegen, Neubau gleich Commit, Linien 0 von 214, Browser 204 × 5), 6 min 26 s |
| `gate:alle` | alle neun Seiten grün (140, 192, 198, 176, 132, 90, 204, 50, 90), 16 min 30 s |
| Neubau aller anderen Seiten | `index.html` byte-gleich (Gate „frisch" je Seite) |
| Kontrast der Luftflächen | 2,76 : 1 hell, 2,49 : 1 dunkel (gemessen, Eingang X, Eingang Y, Ausgang A) |
| Bauskript | **515 Zeilen**, Ziel unter 400 **nicht erreicht** (Wechselventil 589, Schnellentlüftungsventil 536) |

Die Zahl 477 aus der Zwischenmeldung war falsch; `wc -l` am Ende ergibt 515.

## Antworten zu den fünf Punkten des Auftraggebers

1. **Hinweis statt Entwurfszeile:** „Eingänge, Automatik, Zeitlupe, zerlegen“. Bei 1280 px und 390 px überlappt nichts (Bilder im Scratchpad, Abstand der Boxen gemessen).
2. **Ringe:** `tubePieces(…, { maxLength: 2, spacing: 0.7 })` statt Standardabstand 2,2; im zerlegten Bild keine Achtecke mehr. Gewindeteile der Verschraubung mit `BACK_HALF` ohne freie Linienenden (0 von 214).
3. **Anlagepunkt des gesperrten Kopfes:** Verschiebung 38,1 px (X-Seite) und 27,3 px (Y-Seite) je 4 mm Hub. Der Ring des gesperrten Kopfes liegt 0,57 mm an der Halswand, der offene 4,57 mm entfernt. Alles über 3 px, kein Anlass zur Rückmeldung.
4. **Gemeinsames nach `figur/`:** nicht verschoben. Kandidat ist das Lebendskript mit zwei Reglern (rund 90 Zeilen, ähnlich in `build-wechsel.mjs`); 44 % der nicht trivialen Zeilen sind gleich, überwiegend Einbindungen und Gerüst. Ein Umbau hätte den Wechselventil-Bau berührt und die Byte-Gleichheit gefährdet.
5. **Commits** siehe unten.

## Was in Paket C gebaut wurde

- Luft, Bedienung, Texte, Lesetext, Beifigur, Anzeige (Zahlen aus `durchfluss` des Modells).
- Kante des Kolbenschnitts in Papierfarbe (`.kante-schnitt`), weil der Kolben sich vorher vom kräftigen Blau nur mit 2,78 : 1 hell und 1,46 : 1 dunkel abhob.
- Messpunkte des gemeinsamen Kontrastprüfers in die Anschlussbohrungen gelegt (der Punkt von Y lag unterhalb des Fensters).
- Browsermodul `pruefe-zweidruckventil.mjs` über `schnittPruefungen`, mit eigenen Prüfungen: Kolbenlage je Zustand, Abstand der Ringe zur Halswand, Räume, Strömung und Richtung, Schaltzeichen, Wahrheitstabelle, Automatik in acht Schritten.
- `seite.test.mjs`, README, `vorschau.svg`, Kachel auf `fertig`, Übersichtsseite neu gebaut.
- Verweis auf der Wechselventil-Seite (Bauskript, README, `index.html`: nur eine Textzeile unterscheidet sich, Zeichnung byte-gleich).
- `CLAUDE.md` (Naht-Tabelle, Prüfkanonzeile mit 204, `pruef:zweidruckventil`, `pruef:browser:zweidruckventil`), Haupt-README.

## RED-Proben

**Browsermodul** (sabotierte Kopie der gebauten Seite, echter Prüfer, 204 Prüfungen):

| Sabotage | fehlgeschlagen | Welche Prüfungen |
|---|---|---|
| Hub halbiert | 8 | Kolben an Hals bzw. Sitz, Abstand der Ringe |
| Auswahl umgekehrt (höherer Druck sperrt den falschen Eingang) | Abbruch | Prüfer endet mit benanntem Fehler `schalte(0, 6): Zustand s=1 pA=0 nicht erreicht (Timeout 8000 ms)` statt einer FEHLT-Zeile |
| Strömung beim Entlüften nicht umgekehrt | 4 | Teilchen laufen beim Entlüften rückwärts |
| Raum von A folgt pX statt dem kleineren Druck | 6 | Raum von A, Anzeige |
| Töne von X und Y im Schaltzeichen vertauscht | 6 | Symbol nur X, nur Y, zwei Blautöne |
| Regel `.kante-schnitt` entfernt | 1 | Kolben hebt sich vom kräftigen Blau ab (Rand 0,00 : 1) |
| Automatik ohne den Schritt „X mit 3 bar“ | 6 | A = 3 bar, acht Schritte in Reihenfolge, Kolbenlage je Schritt |
| Teilchen immer auf beiden Wegen | 28 | Strom nur auf dem richtigen Weg, gesperrter Eingang bekommt nichts, Teilchen auf festen Teilen |

Jedes Mal fehlt in der Probekopie zusätzlich „keine Konsolenfehler“ (404 durch fehlende Nachbarordner, Artefakt der Probe).

**Seitentests:** Quelle sabotiert, Test rot, danach `git checkout`. Die Probe „Legende vertauscht“ ließ die ganze Testdatei abstürzen (rot, aber nicht als einzelner Test benannt).

## Schwächen, ehrlich

- **Eine Prüfung fiel unter Last einmal aus** (1 von 14 Läufen mit zwei `yes` auf einem Kern, 204 → 203). Ich habe die Prüfung nicht erfasst, weil dieser Lauf nur mit `tail` gelesen wurde; in den 13 Wiederholungen (davon 11 mit vollem Protokoll) trat es nicht mehr auf. **Ursache unbekannt**, vermutlich ein Zeitfenster der Zeitlupe oder Automatik. Im Gate fünfmal und im Lauf von `gate:alle` je einmal grün. Wer das Gate wiederholt, sollte bei einem Fehlschlag die Zeile sichern.
- **Die Probe „Auswahl umgekehrt“** endet mit einem benannten Abbruch statt einer Prüfungszeile. Rot ist sie, aber die Fehlermeldung ist weniger lesbar als bei den anderen.
- **Leck beim Schalten:** die Druckwerte 2,25 bar und 6,75 bar beim Umschalten sind Modellannahmen (Schaltdruck 0,05 bar, 8 ms); die Durchflusszahl 550 l/min ist nur durch `seite.test.mjs` gedeckt, nicht durch die Browserprüfung.
- **Teilchen im Flug:** die Prüfung „Teilchen liegen in den Luftwegen“ gilt nur für feste Teile; über dem bewegten Kolben dürfen sie liegen, weil der Kolben läuft.
- **Maße:** Hals Ø 5 mm, Schaft Ø 2,4 mm, runder Bund und Innenmaße sind Annahmen (README, „Was die Figur nicht zeigt“); die Verschraubung G1/8 ist die G1/4 mit Faktor 0,74.
- **Bauskript 515 Zeilen**, kein Umbau nach `figur/` (siehe Punkt 4).
- **Sicht nur bei 1280 px und 390 px geprüft.**
- Die Browserprüfungen laufen nicht in der CI. Nichts gepusht.

## Commits Paket C

```
b735608 Replace the scaffold texts of the dual pressure valve and smooth its sealing rings
94c068b Check the dual pressure valve in the browser: piston, rings, rooms, symbol, particles, cycle
5f2a79f Test the built dual pressure valve page against its model and its text
ac57d3e Add the README, preview and finished tile of the dual pressure valve
889060f Link the shuttle valve page to the dual pressure valve
af61d8b Document the dual pressure valve in CLAUDE.md and the README
1d9010f Publish the dual pressure valve page
```

Dazu dieser Bericht (eigener Commit).
