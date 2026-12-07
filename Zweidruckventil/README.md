# Zweidruckventil

TODO(zweidruckventil): Ein Satz, was die Figur zeigt, und die Quelle (Datenblatt, Schnittbild, Schaltzeichen) mit Teilenummer.

## Wie das Bauteil gebaut ist

TODO(zweidruckventil): Die Baugruppen der Legende, Werkstoffe, Anschlüsse. Belegt, abgeleitet und angenommen getrennt nennen.

## Was die Figur zeigt

TODO(zweidruckventil): Bedienung (Regler, Automatik, Zeitlupe, Zerlegen), die Farben (kräftiges Blau = unter Druck, blasses Blau = drucklos), das Schaltzeichen.

## Was die Figur nicht zeigt

TODO(zweidruckventil): Jedes Maß, das nicht aus Katalog oder Norm stammt, steht hier als Annahme; ebenso Überhöhungen (Hub, Spalt).

## Prüfen

```sh
npm run test:zweidruckventil            # nur die Tests dieser Seite
npm run bau:zweidruckventil             # erzeugt Zweidruckventil/index.html neu
npm run pruef:zweidruckventil           # Geometrie in Ruhe und zerlegt
npm run pruef:browser:zweidruckventil   # Browserprüfung, Server auf Port 8311 nötig
npm run gate -- Zweidruckventil     # alle Tore auf einmal, eine Zeile je Tor
```

## Dateien

```
Zweidruckventil/
  tests/tools/build-zweidruckventil.mjs     Geometrie + vier Datentabellen
  tests/tools/legende-zweidruckventil.mjs   Legende
  tests/tools/pruefe-zweidruckventil.mjs    nur Bauteilspezifisches der Browserprüfung (das Gemeinsame: figur/tests/tools/pruefe-schnitt.mjs)
  tests/seite.test.mjs            Tests der gebauten Seite
figur/zweidruckventil.mjs                   Rechenmodell
figur/tests/zweidruckventil.test.mjs        Tests des Modells
```

## Noch zu tun (vor der Veröffentlichung)

- [ ] Quellenkarte: Schnittbild, Datenblatt, Schaltzeichen angesehen (references/schnittseite.md, Phase 0)
- [ ] Alle `TODO(zweidruckventil)` ersetzt: `grep -rn "TODO(zweidruckventil)" Zweidruckventil figur`
- [ ] Schaltzeichen des Bauteils in `figur/schaltzeichen.mjs` (Test dort)
- [ ] Kachel in `figur/kacheln.mjs` auf `fertig` mit `ordner: "Zweidruckventil"`, Übersicht neu bauen
- [ ] Wurzel-`README.md` und `CLAUDE.md` (Prüfkanon, Zahl der Browserprüfung) ergänzen
- [ ] `Zweidruckventil/.generiert.json` löschen (die Marke des Generators), `git add -f Zweidruckventil/index.html`
