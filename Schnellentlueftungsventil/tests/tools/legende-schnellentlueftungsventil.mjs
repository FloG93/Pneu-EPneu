// The legend of this component: the only place its texts live. The buttons, the explanation
// line during the take-apart run and the leader-line numbers all read these entries, and the
// page test counts them and the sentences. Every number comes from the model that moves the
// parts (figur/schnellentlueftungsventil.mjs). The entries keep the numbers of the specification;
// the take-apart order is the one in the build script (outside first).
// What the catalogue gives (Festo SEU-1/4, data sheet 6753 and catalogue SE/SEU) is said as such;
// what is assumed or redrawn after the catalogue's section says so.
import { SEU_1_4 as M } from "../../../figur/schnellentlueftungsventil.mjs";
import { kommaZahl as komma } from "../../../figur/seite.mjs";

const ms = Math.round(M.schaltzeit * 1000);

export const LEGENDE = [
  { nr: "01", piece: "anschluss2", name: "Anschluss 2 links mit Verschraubung und Schlauch",
    satz: "Der Ausgang liegt am Gewindezapfen links: Auf ihm sitzt eine Steckverschraubung als aufgeschraubte Hülse, im Schlauchstück steckt die Leitung zum Verbraucher, zum Beispiel zum Zylinder. Aus dem Katalog stammt das Gewinde G1/4; dass der Zapfen der Ausgang ist und der Stutzen unten der Eingang, ist angenommen. In Wirklichkeit wird der Zapfen direkt in den Zylinder oder in einen Anschluss geschraubt, die Zeichnung zeigt stattdessen eine Verschraubung." },
  { nr: "02", piece: "anschluss1", name: "Anschluss 1 unten mit Verschraubung und Schlauch",
    satz: "Der Eingang sitzt am Stutzen unten, im Innengewinde G1/4 (Katalog) steckt eine Steckverschraubung mit dem Schlauchstück der Leitung vom Steuerventil. Hier liegt der Druck an, der die Manschette gegen die Düse oben drückt, solange er höher ist als der Druck am Ausgang 2. Fällt er darunter, ist dieser Eingang zu: Die Luft aus dem Zylinder muss nicht durch das Steuerventil zurück." },
  { nr: "03", piece: "haltering", name: "Haltering (Sprengring)",
    satz: "Der Haltering sitzt oben im Gehäuse und hält den Schalldämpfer in seiner Bohrung; vermutlich verhindert er, dass das poröse Teil bei Druckstößen herausgeblasen wird (angenommen, ohne Quelle). Er ist klein und fährt beim Zerlegen mit dem Schalldämpfer nach oben, hat aber seine eigene Nummer. Form und Lage sind dem Funktionsschnitt des Katalogs nachgezeichnet, die Maße angenommen." },
  { nr: "04", piece: "schalldaempfer", name: "Schalldämpfer",
    satz: `Durch den Schalldämpfer entweicht die Luft beim Entlüften ins Freie; er bremst den Luftstrahl und hält den Schalldruckpegel bei ${komma(95)} dB(A) (Katalog). Im Schnitt ist er kreuzschraffiert gezeichnet, weil er ein poröses Teil ist; Werkstoff und kegelige Form sind angenommen. Zwischen ihm und der Düse bleibt ein Spalt, durch den die Luft vom Düsenhals zur Unterseite des Schalldämpfers strömt.` },
  { nr: "05", piece: "oring", name: "O-Ring der Düse",
    satz: "Der O-Ring aus NBR liegt in der Ecke zwischen Gehäuse und Düsenrand und dichtet die Düse nach außen ab, damit die Abluft nur durch den Schalldämpfer geht. Er ist klein, fährt beim Zerlegen mit der Düse und behält seine eigene Nummer; im Schnitt sieht man ihn als zwei Kreise. Seine Maße sind angenommen." },
  { nr: "06", piece: "duese", name: "Entlüftungsdüse (Einsatz)",
    satz: "Die Düse ist ein trichterförmiger Einsatz mit dem Hals nach unten. Liegt die Manschette oben an ihm an, ist der Weg ins Freie zu; liegt sie unten, strömt die Luft vom Ausgang 2 durch den Hals und über den Schalldämpfer ins Freie. Form und Maße sind dem Funktionsschnitt nachgezeichnet, die Zahlen angenommen." },
  { nr: "07", piece: "manschette", name: "Manschette (NBR)",
    satz: `Die Manschette ist eine Dichtscheibe aus Gummi (NBR), in der Zeichnung schwarz, mit nach außen aufgeweiteten Lippen am Rand (nachgezeichnet nach dem Katalogschnitt, überhöht). Sie liegt lose in der Kammer und schaltet allein durch den Druckunterschied: Oben schließt sie die Düse, und die Luft strömt an ihren Lippen vorbei von 1 nach 2; unten schließt sie den Sitz des Eingangs 1, und die Luft aus 2 entweicht nach 3. Im Modell schaltet sie über ${komma(M.bandDp)} bar Druckunterschied in ${ms} ms um (angenommen), der Hub von ${M.hub} mm ist überhöht gezeichnet.` },
  { nr: "08", piece: "gehaeuse", name: "Gehäuse mit Sitzring",
    satz: `Das Gehäuse aus Zink-Druckguss (${komma(120)} g, Katalog) trägt den Gewindezapfen 2 mit dem Sechskant (Schlüsselweite 19 mm, als Zylinder vereinfacht), den Stutzen 1 unten und oben die Bohrung für Düse und Schalldämpfer. Der Sitzring im Gehäuse ist die Fläche, auf der die Manschette den Eingang 1 sperrt. Der Katalog nennt ${komma(M.qBel)} l/min beim Belüften und ${komma(M.qEnt)} l/min beim Entlüften als Normwerte (6 → 5 bar); die Innenmaße sind nachgezeichnet, nicht vermessen.` },
];
