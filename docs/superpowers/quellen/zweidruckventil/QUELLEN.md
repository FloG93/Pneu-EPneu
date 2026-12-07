# Quellen des Zweidruckventils

| Datei | Herkunft | Lizenz / Hinweis |
|---|---|---|
| `datenblatt-zk-seite3.png` | Festo Katalog „Logikelement ZK" 2024/08, S. 3 (Allgemeine technische Daten, Schaltzeichen) | Auszug zur Dokumentation der Quellen, Rechte bei Festo SE & Co. KG |
| `masse-zk-1-8-b.png` | derselbe Katalog, S. 5 (Abmessungen ZK-1/8-B) | wie oben |
| `schaltzeichen.png` | Ausschnitt aus S. 3 bei 330 dpi (Schaltzeichen ZK-1/8-B) | wie oben |
| `schnittmodell-bosch.jpg` | Wikimedia Commons `File:ZweidruckventilFoto.jpg` (Schnittmodell eines Zweidruckventils von Bosch, Autor Tueftli, 2009), auf 1000 px verkleinert | gemeinfrei (`PD-user-de`) |

Das Festo-Datenblatt 6680 (ZK-1/8-B, UND-Glied) wurde mit `pdftotext` gelesen; die Werte stehen in der Spec.
Wirkungsweise nach de.wikipedia „Zweidruckventil" und Festo Didactic (Kolben, höherer Druck sperrt den eigenen Eingang).

Nachtrag: `datenblatt-6680.txt` ist der mit `pdftotext -layout` gewonnene Text des Festo-Datenblatts 6680 (ZK-1/8-B, Stand 08.10.26). Er belegt auch Dichtungswerkstoff NBR, Masse 45 g und Gehäusewerkstoff. Den Bezugsdruckabfall von 1 bar („6 → 5 bar“) nennt das Datenblatt nicht ausdrücklich; er ist wie bei den anderen Seiten der Sammlung die Normbedingung und steht in der Spec als Annahme.
