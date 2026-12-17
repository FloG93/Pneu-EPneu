# Zeitverzögerungsventil

TODO(zeitverzoegerungsventil): Ein Satz, was die Figur zeigt, und die Quelle (Datenblatt, Schnittbild, Schaltzeichen) mit Teilenummer.

## Wie das Bauteil gebaut ist

TODO(zeitverzoegerungsventil): Die Baugruppen der Legende, Werkstoffe, Anschlüsse. Belegt, abgeleitet und angenommen getrennt nennen.

## Was die Figur zeigt

TODO(zeitverzoegerungsventil): Bedienung (Regler, Automatik, Zeitlupe, Zerlegen), die Farben (kräftiges Blau = unter Druck, blasses Blau = drucklos), das Schaltzeichen.

## Was die Figur nicht zeigt

TODO(zeitverzoegerungsventil): Jedes Maß, das nicht aus Katalog oder Norm stammt, steht hier als Annahme; ebenso Überhöhungen (Hub, Spalt).

## Prüfen

```sh
npm run test:zeitverzoegerungsventil            # nur die Tests dieser Seite
npm run bau:zeitverzoegerungsventil             # erzeugt Zeitverzoegerungsventil/index.html neu
npm run pruef:zeitverzoegerungsventil           # Geometrie in Ruhe und zerlegt
npm run pruef:browser:zeitverzoegerungsventil   # Browserprüfung, Server auf Port 8311 nötig
npm run gate -- Zeitverzoegerungsventil     # alle Tore auf einmal, eine Zeile je Tor
```

## Dateien

```
Zeitverzoegerungsventil/
  tests/tools/build-zeitverzoegerungsventil.mjs     Geometrie + vier Datentabellen
  tests/tools/legende-zeitverzoegerungsventil.mjs   Legende
  tests/tools/pruefe-zeitverzoegerungsventil.mjs    nur Bauteilspezifisches der Browserprüfung (das Gemeinsame: figur/tests/tools/pruefe-schnitt.mjs)
  tests/seite.test.mjs            Tests der gebauten Seite
figur/zeitverzoegerungsventil.mjs                   Rechenmodell
figur/tests/zeitverzoegerungsventil.test.mjs        Tests des Modells
```

## Noch zu tun (vor der Veröffentlichung)

- [ ] Quellenkarte: Schnittbild, Datenblatt, Schaltzeichen angesehen (references/schnittseite.md, Phase 0)
- [ ] Alle `TODO(zeitverzoegerungsventil)` ersetzt: `grep -rn "TODO(zeitverzoegerungsventil)" Zeitverzoegerungsventil figur`
- [ ] Schaltzeichen des Bauteils in `figur/schaltzeichen.mjs` (Test dort)
- [ ] Kachel in `figur/kacheln.mjs` auf `fertig` mit `ordner: "Zeitverzoegerungsventil"`, Übersicht neu bauen
- [ ] Wurzel-`README.md` und `CLAUDE.md` (Prüfkanon, Zahl der Browserprüfung) ergänzen
- [ ] `Zeitverzoegerungsventil/.generiert.json` löschen (die Marke des Generators), `git add -f Zeitverzoegerungsventil/index.html`
