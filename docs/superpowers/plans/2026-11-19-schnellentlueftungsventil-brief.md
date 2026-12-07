# Brief – Schnellentlüftungsventil (Implementer)

Du baust die Seite `Schnellentlueftungsventil/` im Repo /home/user/Pneu-EPneu, Branch `claude/compassionate-keller-9w9q63`.
Spec (verbindlich, auch die Abnahmekriterien §9): `docs/superpowers/specs/2026-11-19-schnellentlueftungsventil-design.md`.
Prozess und Werkzeuge: `.claude/skills/azubi-visualisierung/references/schnittseite.md` (lies auch den Abschnitt „Lehren aus dem Rückschlagventil"); Regeln: `CLAUDE.md` (Naht, Festlegungen, Prüfkanon, Fallstricke). Vor Figurarbeit `.claude/skills/anatomy/SKILL.md` + `references/kit.md` lesen.
Vorlage in Stil/Aufbau: `Rueckschlagventil/` (zuletzt gebaut, zylindrisches Gehäuse im Halbschnitt, Muffe, kleine Feder, Modell mit Entlüftung), `Wechselventil/`, `Drosselrueckschlagventil/`. Modell-Vorbild: `figur/rueckschlagventil.mjs` und `figur/wechselventil.mjs`.

## Quellenbilder (im Repo: `docs/superpowers/quellen/schnellentlueftungsventil/`)
- `funktionsschnitt-seu.png`: **Funktionsschnitt des SEU** (Katalog 2019, S. 6) – das ist die Bauform, die du nachzeichnest. `funktionsschnitt-se.png`: Schnitt der SE (ohne Schalldämpfer, offener Anschluss 3 oben).
- `masse-seu-1-4.png`: Maßzeichnung SEU-1/4 (B1 42,5, B2 30, B3 27, B4 9,5, D3 Ø33, D5 Ø29, L1 28, L2 10, SW 19).
- `schaltzeichen.png`: Schaltzeichen (1 links, 2 oben, 3 rechts mit Schalldämpfer, gestrichelte Steuerleitung).
Lies die Bilder mit dem Read-Werkzeug. Innenmaße misst du aus dem Schnittbild relativ zu D3 = 33 mm ab; sie sind Annahmen und stehen im Text so.

## Regeln
- Code-Kommentare Englisch; UI, Doku, Testnamen Deutsch; Commit-Betreff englisch im Imperativ, **nach jedem Teilschritt committen** (Limits unterbrechen), **nicht pushen** (der Controller pusht nach jedem Paket; Arbeit, die nicht gepusht ist, kann mit dem Container verloren gehen: melde nach jedem Paket sofort). Commit endet mit den zwei Trailer-Zeilen: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01UzRMsA8PMV6oBLiCSKW6UT`. Keine Modellnamen in Dateien. Vor jedem Commit `git status` prüfen (keine Zufallsdateien).
- Immer nur ein Build/Audit/Browser gleichzeitig; Server über die PID beenden. Lange Ausgaben kürzen (nur Zusammenfassung ins Gespräch). Verschachteltes `node --test` erbt `NODE_TEST_CONTEXT` und meldet 0 trotz Fehlern: Variable löschen, Globs statt Ordner.
- Keine neuen Pakete im Repo. Keine Zeichnung einer anderen Seite darf sich ändern (`git diff --exit-code -- '*/index.html' index.html` nach Neubau aller Seiten bleibt sauber, bis auf die neue Seite).
- Jede neue Prüfung bekommt eine RED-Probe (sabotierte Kopie der gebauten Seite, echter Prüfer, Fehlschlag mit Namen notieren). Keine festen Wartezeiten, **kein `.catch(() => {})` auf Timeouts** (benannter Fehler über `warteModell`/`warteSeite`).
- Texte als Lehrer des ersten Lehrjahrs: 2–3 Sätze je Legendeneintrag, Annahmen gekennzeichnet („angenommen", „nachgezeichnet", „im Modell", „überhöht"). Jede angezeigte Zahl aus dem Modell; **Zahlen im Text runden** (kein Fließkommarest), Test dafür; „Pfeilrichtung" nur, wenn ein Pfeil zu sehen ist. Katalogfakt und Annahme nie vermischen (Zapfen/Innengewinde-Zuordnung = angenommen).
- Verallgemeinerungen in `figur/` (senkrechter Körper, Entlüftungsrichtung im Teilchenprüfer, `bildPunkt`/`zuMm`/`TABELLE_CSS` aus dem Bauskript, Block „weitere Ansicht für Schläuche": `ST.ansicht` mit `punkte`/`rand`, das Rückschlagventil nutzt ihn) sind erlaubt und erwünscht; danach müssen alle anderen Seiten byte-gleich bauen, jede neue gemeinsame Prüfung bekommt eine RED-Probe an jeder Seite, die sie nutzt. Ziel Bauskript < 400 Zeilen, nenne am Ende die Zahl ehrlich.
- Jede Prüfung, die Bilder zählt, einmal unter Last fahren: `taskset -c 0` plus zwei `taskset -c 0 yes`.

## Lehren aus dem ersten Versuch (Container ging verloren; Stand von damals, gilt als Hinweis)
- **Modell:** keine Totzone für die Reibung (sonst bliebe p2 bei p1 = 0 auf 0,05 bar stehen, die Anzeige zeigte 0,1 bar); steigt p1 auf p2, während die Manschette unten sitzt, leckt p2 kurz (ca. 0,43 bar in 4 ms, dann füllt es sich wieder): im Test festhalten und in der README unter „Was die Figur nicht zeigt" nennen. 22 handgerechnete Tests waren genug.
- **Anzeige:** 2300 l/min beim Entlüften ist der **Katalogwert 6 → 0 bar**, keine Anzeigekappung: nicht „(begrenzt)" schreiben, sondern zutreffend formulieren und im Erklärtext erklären.
- **Zerlegen:** in der zerlegten Ansicht muss **jede Nummer, auch 08 (Gehäuse)**, in der Zeichnung stehen (im ersten Versuch fehlte 08); der gemeinsame Prüfer „jede Nummer trifft ein sichtbar gezeichnetes Teil" muss das fangen, sonst die Lücke dort schließen (RED-Probe an den Seiten, die ihn nutzen).
- **Mitte-Lage:** die Manschette steht in der Mitte (Startzustand) ~1,5 mm über dem Sitzring; fürs Audit als `ground` markiert.
- **Karte:** die endgültige kurze Hinweiszeile statt „ENTWURF – nicht veröffentlichen" (lang, überlappte die Anzeige).
- **Schaltzeichen:** Kasten 2:1, links offener V-Sitz, rechts Kugel im Sitz mit Schalldämpfer, gestrichelte Steuerleitung, Ziffern 1, 2, 3.

## Paket A – Modell + Symbol (RED zuerst)
1. `npm run neu:schnittseite -- Schnellentlueftungsventil schnellentlueftungsventil "Schnellentlüftungsventil"` (Ergebnis committen: `Add the quick exhaust valve page scaffold`).
2. `figur/schnellentlueftungsventil.mjs` und `figur/tests/schnellentlueftungsventil.test.mjs` nach Spec §4/§5, Zahlen von Hand nachgerechnet (960 l/min bei Δp = 1 belüften, 1100 l/min bei Δp = 1 entlüften, Kappung 2300 l/min bei 6 → 0, kein Durchfluss in der Mitte und in der Gegenrichtung, p2 folgt p1 nach unten und bleibt dort, p1 = p2 → Mitte, Entlüften auf Umgebung bei p1 = 0, Zeitschritt-Unabhängigkeit, Anzeige rundet). Erst Tests rot, dann Modell. Commit je Schritt.
3. `schnellentlueftungsSymbol({ feld })` in `figur/schaltzeichen.mjs` nach `schaltzeichen.png` + Laufzeit (Wege färben, Sperrweg öffnet), Tests; alle bisherigen Symbolausgaben byte-gleich; Skill-Kopien nachziehen (`figur/tests/skill.test.mjs`).
**Dann sofort melden (3 Zeilen), Controller pusht; weiter mit B ohne Freigabe.**

## Paket B – Geometrie, Legende, Zerlegen (Spec §6)
Alle `TODO(schnellentlueftungsventil)` im Bauskript/Legende ersetzen. Endet mit `--audit` → `audit passed`, `--apart` → `auseinandergefahren: sauber`, Linienenden `0 of N`, und **Screenshots im Scratchpad** (hell/dunkel, zusammen/zerlegt, 390 px, je deviceScaleFactor 1, Zustände belüften/entlüften/Mitte) – **dann STOPP und melde dem Controller die Pfade**. Der Controller sieht die Bilder und gibt frei, bevor Paket C beginnt.

## Paket C – Luft, Bedienung, Texte, Prüfung, Doku (erst nach Freigabe)
Luftwege (Belüften 1 → 2, Entlüften 2 → 3 nach oben durch den Schalldämpfer), Raumfarben nach Druck, Regler Eingang 1 + Automatik (Spec §3), Anzeige, Erklärtext mit Wahrheitstabelle, Browsermodul `pruefe-schnellentlueftungsventil.mjs` über `schnittPruefungen` (nur Bauteilspezifisches, optionale Abschnitte an oder `{ aus: "Grund" }`), `seite.test.mjs`, README (Belegt/Annahmen/„Was die Figur nicht zeigt", echter Einsatz), `vorschau.svg`, Kachel in `figur/kacheln.mjs` auf `fertig`, `.generiert.json` löschen, `git add -f Schnellentlueftungsventil/index.html`, `CLAUDE.md` (Nahttabelle: Modell- und Symbolzeile, Prüfkanon-Zeile mit Zahl der Prüfungen, `pruef:browser:schnellentlueftungsventil`), Haupt-README, `tests.yml` Schrittname. Dann `npm run gate -- Schnellentlueftungsventil` grün (Läufe 5) und `npm run gate:alle`, dazu 3 Läufe der Browserprüfung unter Last. Schreibe `docs/superpowers/plans/2026-11-19-schnellentlueftungsventil-bericht.md` (Zahlen, RED-Proben, Schwächen ehrlich).
