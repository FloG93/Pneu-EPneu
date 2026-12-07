# Brief – Zweidruckventil (Implementer)

Du baust die Seite `Zweidruckventil/` im Repo /home/user/Pneu-EPneu, Branch `claude/compassionate-keller-9w9q63`.
Spec (verbindlich, auch die Abnahmekriterien §9): `docs/superpowers/specs/2026-12-07-zweidruckventil-design.md`.
Prozess und Werkzeuge: `.claude/skills/azubi-visualisierung/references/schnittseite.md` (lies auch die Lehren vom Rückschlagventil); Regeln: `CLAUDE.md` (Naht, Festlegungen, Prüfkanon, Fallstricke). Vor Figurarbeit `.claude/skills/anatomy/SKILL.md` + `references/kit.md` lesen.
**Das Zweidruckventil ist das Gegenstück zum Wechselventil** (gleicher Block, gleiche Bedienung, umgekehrte Auswahl). Vorlage in Stil/Aufbau und für das Modell: `Wechselventil/` und `figur/wechselventil.mjs`; für das Zerlegen, die Legende und die Prüfungen auch `Schnellentlueftungsventil/` (zuletzt gebaut, Bauskript 536 Zeilen: unterbieten).

## Quellenbilder (im Repo: `docs/superpowers/quellen/zweidruckventil/`, Herkunft in `QUELLEN.md`)
- `schnittmodell-bosch.jpg`: **Schnittfoto** eines echten Zweidruckventils: Block, durchgehende Bohrung, in der Mitte der Hals, Messing-Hantelkolben mit je einem Kopf und einem schwarzen Dichtring (Innenseite) auf jeder Seite des Halses, Ausgang oben, zwei Befestigungsbohrungen. Das ist die Bauform, die du nachzeichnest.
- `masse-zk-1-8-b.png`: Maße (B 16, L1 40, H1 32, H2 8, H3 5, L2 24, D2 Ø4,5, G1/8; X links, A oben, Y rechts). `datenblatt-zk-seite3.png` und `schaltzeichen.png`: Datenblatt und Schaltzeichen (Kasten, 1 links und rechts, 2 oben, Strich mit zwei Wänden).
Lies die Bilder mit dem Read-Werkzeug. Innenmaße misst du aus dem Foto relativ zu den Katalogmaßen ab; sie sind Annahmen und stehen im Text so.

## Die Wirkungsweise (wichtig, nicht verwechseln)
Die Köpfe liegen **außerhalb** des Halses, ihre Dichtringe sitzen auf den **Halsenden**. Der Druck am Eingang X drückt den Kopf X **gegen sein eigenes Halsende**: X ist zu, der Kolben wandert zum Eingang Y, dessen Kopf sich vom Sitz abhebt: **Y ist offen**. A hängt am Hals und bekommt also Y: **A = kleinerer Druck**; bei nur einem Signal ist der andere Eingang offen und drucklos, A entlüftet durch ihn. Beim Wechselventil sperrt der höhere Druck dagegen den **anderen** Eingang.

## Regeln
- Code-Kommentare Englisch; UI, Doku, Testnamen Deutsch; Commit-Betreff englisch im Imperativ, **nach jedem Teilschritt committen** (Limits unterbrechen), **nicht pushen** (der Controller pusht nach jedem Paket; ungepushte Arbeit geht mit dem Container verloren: melde nach jedem Paket sofort). Commit endet mit den zwei Trailer-Zeilen: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01UzRMsA8PMV6oBLiCSKW6UT`. Keine Modellnamen in Dateien. Vor jedem Commit `git status` prüfen (keine Zufallsdateien).
- Immer nur ein Build/Audit/Browser gleichzeitig; Server über die PID beenden. Lange Ausgaben kürzen. Verschachteltes `node --test` erbt `NODE_TEST_CONTEXT` und meldet 0 trotz Fehlern: Variable löschen, Globs statt Ordner.
- Keine neuen Pakete im Repo. Keine Zeichnung einer anderen Seite darf sich ändern (`git diff --exit-code -- '*/index.html' index.html` nach Neubau aller Seiten bleibt sauber, bis auf die neue Seite und den **Text** der Wechselventil-Seite, der auf das Zweidruckventil verweist).
- Jede neue Prüfung bekommt eine RED-Probe (sabotierte Kopie der gebauten Seite, echter Prüfer, Fehlschlag mit Namen notieren). Keine festen Wartezeiten, **kein `.catch(() => {})` auf Timeouts**.
- Texte als Lehrer des ersten Lehrjahrs: 2–3 Sätze je Legendeneintrag, Annahmen gekennzeichnet („angenommen", „nachgezeichnet", „im Modell", „überhöht"). Jede angezeigte Zahl aus dem Modell; **Zahlen im Text runden**, Test dafür; „Pfeilrichtung" nur, wenn ein Pfeil zu sehen ist. Katalogfakt und Annahme nie vermischen (Material des Kolbens, Einbau des Kolbens = angenommen/nicht gezeigt).
- Verallgemeinerungen in `figur/` sind erlaubt und erwünscht (was Wechselventil-Seite und diese Seite teilen, steht einmal dort); danach müssen alle anderen Seiten byte-gleich bauen, jede neue gemeinsame Prüfung bekommt eine RED-Probe an jeder Seite, die sie nutzt. Ziel Bauskript < 400 Zeilen, nenne am Ende die Zahl ehrlich.
- Jede Prüfung, die Bilder zählt, einmal unter Last fahren: `taskset -c 0` plus zwei `taskset -c 0 yes`.
- Verschraubung G1/8: die Standard-Steckverschraubung der Normteile ist G1/4; für G1/8 maßstäblich kleiner zeichnen (Parameter), nicht raten, und prüfen, dass Schlauch und Verschraubung zum Block (B 16) passen.

## Lehren der letzten Seiten (gelten hier)
- Modell: keine Totzone für die Reibung (sonst bleibt A bei 0 bar auf 0,05 bar stehen); steigt der höhere Druck so, dass die Lage umschlägt, leckt A kurz (Wechselventil zeigt dasselbe): im Test festhalten und in der README unter „Was die Figur nicht zeigt" nennen.
- Zerlegen: in der zerlegten Ansicht muss **jede Nummer, auch 07 (Gehäuse)**, in der Zeichnung stehen; der gemeinsame Prüfer „jede Nummer trifft ein sichtbar gezeichnetes Teil" fängt es.
- Ruhelage: der Kolben steht in der Startstellung (alles drucklos, X gesperrt) mit einem Kopf am Sitz, der andere um den Hub abgehoben; Audit: das bewegte Teil als `ground` markieren, falls nötig.
- Karte: die endgültige kurze Hinweiszeile statt „ENTWURF – nicht veröffentlichen".
- Schaltzeichen: Kasten, links/rechts Eingang 1, oben 2, Strich mit zwei Wänden nach `schaltzeichen.png`.

## Paket A – Modell + Symbol (RED zuerst)
1. `npm run neu:schnittseite -- Zweidruckventil zweidruckventil "Zweidruckventil"` (Ergebnis committen: `Add the dual pressure valve page scaffold`).
2. `figur/zweidruckventil.mjs` und `figur/tests/zweidruckventil.test.mjs` nach Spec §4/§5, Zahlen von Hand nachgerechnet (550 l/min bei Δp = 1 durch den offenen Eingang; nur X an → A bleibt 0 und entlüftet durch Y; beide an, X zuerst → A = pY; beide an, Y zuerst → A = pX; verschiedene Drücke → A = kleinerer; Lage folgt dem höheren Druck, bleibt bei Gleichheit; kein Durchfluss durch den gesperrten Eingang; Zeitschritt-Unabhängigkeit; Anzeige rundet). Erst Tests rot, dann Modell. Commit je Schritt.
3. `zweidruckventilSymbol({ feld })` in `figur/schaltzeichen.mjs` nach `schaltzeichen.png` + Laufzeit (Kolben gleitet, offener Weg färbt, A nach Druck), Tests; alle bisherigen Symbolausgaben byte-gleich; Skill-Kopien nachziehen (`figur/tests/skill.test.mjs`).
**Dann sofort melden (3 Zeilen), Controller pusht; weiter mit B ohne Freigabe.**

## Paket B – Geometrie, Legende, Zerlegen (Spec §6)
Alle `TODO(zweidruckventil)` im Bauskript und in der Legende ersetzen. Endet mit `--audit` → `audit passed`, `--apart` → `auseinandergefahren: sauber`, Linienenden `0 of N`, und **Screenshots im Scratchpad** (hell/dunkel, zusammen/zerlegt, 390 px, je deviceScaleFactor 1, Zustände X gesperrt / Y gesperrt) – **dann STOPP und melde dem Controller die Pfade**. Der Controller sieht die Bilder und gibt frei, bevor Paket C beginnt.

## Paket C – Luft, Bedienung, Texte, Prüfung, Doku (erst nach Freigabe)
Luftwege (Eingang → A am offenen Eingang, A → Eingang beim Entlüften), Raumfarben nach Druck, Regler X und Y + Automatik (Spec §3), Anzeige, Erklärtext mit Wahrheitstabelle, Browsermodul `pruefe-zweidruckventil.mjs` über `schnittPruefungen` (nur Bauteilspezifisches, optionale Abschnitte an oder `{ aus: "Grund" }`), `seite.test.mjs`, README (Belegt/Annahmen/„Was die Figur nicht zeigt": Einbau des Kolbens, Innenaufbau des ZK-1/8-B nicht belegt, Anschlussziffern), `vorschau.svg`, Kachel in `figur/kacheln.mjs` auf `fertig`, Wechselventil-Seite: Verweis auf das Zweidruckventil (Text und README, dann Wechselventil neu bauen: Zeichnung byte-gleich), `.generiert.json` löschen, `git add -f Zweidruckventil/index.html`, `CLAUDE.md` (Nahttabelle: Modell- und Symbolzeile, Prüfkanon-Zeile mit Zahl der Prüfungen, `pruef:zweidruckventil`, `pruef:browser:zweidruckventil`), Haupt-README, `tests.yml` Schrittname, `package.json`, `gate:alle`-Tabelle. Dann `npm run gate -- Zweidruckventil` grün (Läufe 5) und `npm run gate:alle`, dazu 3 Läufe der Browserprüfung unter Last. Schreibe `docs/superpowers/plans/2026-12-07-zweidruckventil-bericht.md` (Zahlen, RED-Proben, Schwächen ehrlich).
