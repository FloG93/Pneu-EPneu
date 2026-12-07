# Schnellentlüftungsventil

TODO(schnellentlueftungsventil): Ein Satz, was die Figur zeigt, und die Quelle (Datenblatt, Schnittbild, Schaltzeichen) mit Teilenummer.

## Wie das Bauteil gebaut ist

TODO(schnellentlueftungsventil): Die Baugruppen der Legende, Werkstoffe, Anschlüsse. Belegt, abgeleitet und angenommen getrennt nennen.

## Was die Figur zeigt

TODO(schnellentlueftungsventil): Bedienung (Regler, Automatik, Zeitlupe, Zerlegen), die Farben (kräftiges Blau = unter Druck, blasses Blau = drucklos), das Schaltzeichen.

## Was die Figur nicht zeigt

TODO(schnellentlueftungsventil): Jedes Maß, das nicht aus Katalog oder Norm stammt, steht hier als Annahme; ebenso Überhöhungen (Hub, Spalt).

## Prüfen

```sh
npm run test:schnellentlueftungsventil            # nur die Tests dieser Seite
npm run bau:schnellentlueftungsventil             # erzeugt Schnellentlueftungsventil/index.html neu
npm run pruef:schnellentlueftungsventil           # Geometrie in Ruhe und zerlegt
npm run pruef:browser:schnellentlueftungsventil   # Browserprüfung, Server auf Port 8311 nötig
npm run gate -- Schnellentlueftungsventil     # alle Tore auf einmal, eine Zeile je Tor
```

## Dateien

```
Schnellentlueftungsventil/
  tests/tools/build-schnellentlueftungsventil.mjs     Geometrie + vier Datentabellen
  tests/tools/legende-schnellentlueftungsventil.mjs   Legende
  tests/tools/pruefe-schnellentlueftungsventil.mjs    nur Bauteilspezifisches der Browserprüfung (das Gemeinsame: figur/tests/tools/pruefe-schnitt.mjs)
  tests/seite.test.mjs            Tests der gebauten Seite
figur/schnellentlueftungsventil.mjs                   Rechenmodell
figur/tests/schnellentlueftungsventil.test.mjs        Tests des Modells
```

## Noch zu tun (vor der Veröffentlichung)

- [ ] Quellenkarte: Schnittbild, Datenblatt, Schaltzeichen angesehen (references/schnittseite.md, Phase 0)
- [ ] Alle `TODO(schnellentlueftungsventil)` ersetzt: `grep -rn "TODO(schnellentlueftungsventil)" Schnellentlueftungsventil figur`
- [ ] Schaltzeichen des Bauteils in `figur/schaltzeichen.mjs` (Test dort)
- [ ] Kachel in `figur/kacheln.mjs` auf `fertig` mit `ordner: "Schnellentlueftungsventil"`, Übersicht neu bauen
- [ ] Wurzel-`README.md` und `CLAUDE.md` (Prüfkanon, Zahl der Browserprüfung) ergänzen
- [ ] `Schnellentlueftungsventil/.generiert.json` löschen (die Marke des Generators), `git add -f Schnellentlueftungsventil/index.html`
