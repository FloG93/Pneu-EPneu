// The legend of this component: the only place its texts live. The buttons, the explanation
// line during the take-apart run and the leader-line numbers all read these entries, and the
// page test counts them and the sentences. Every number comes from the model that moves the
// parts (figur/zeitverzoegerungsventil.mjs). The take-apart order is the one in the build script
// (outside first). What the catalogue gives (Festo VZ / VZO, catalogue 2025/01) is said as such;
// the inside is redrawn after the function diagram, because no section of the real valve is published.
import { ZV_VZ as M, ZV_VZO as MO } from "../../../figur/zeitverzoegerungsventil.mjs";
import { kommaZahl as komma } from "../../../figur/seite.mjs";

const ms = Math.round(M.schaltzeit * 1000);

// Entries with `bauart: { vzo: { name, satz } }` read differently in the off-delay build; the others are the same in both.
export const LEGENDE = [
  { nr: "01", piece: "nippel", name: "Stecknippel PK-3 mit Schlauchstücken (1, 2, 3, 12)",
    satz: "Unten am Plattenmodul sitzen vier Stecknippel für Kunststoffschlauch PK-3 (Katalog): 12 für das Signal, 1 für die Versorgung, 2 für den Ausgang und 3 für die Abluft. "
      + "Der Schlauch wird auf die Rippe des Nippels gesteckt; hier ist er nach wenigen Zentimetern abgeschnitten. "
      + "Die vier Nippel bilden eine Baugruppe und tragen eine Nummer: Beim Zerlegen fahren sie gemeinsam nach unten, und die 01 zeigt auf einen davon. "
      + "Die Form der Nippel ist nachgezeichnet, die Maße sind geschätzt." },
  { nr: "02", piece: "schutzkappe", name: "Schutzkappe der Drossel",
    satz: "Die Schutzkappe deckt oben den Kopf der Einstellschraube ab (Katalog: Teil [3], Gewinde M10x1). Sie hält Schmutz fern und verhindert, dass die Zeit versehentlich verstellt wird. "
      + "Zum Einstellen nimmt man sie ab; ihre Wandstärke ist in der Zeichnung angenommen." },
  { nr: "03", piece: "kappe6", name: "Verschlusskappe an Anschluss 6",
    satz: "Anschluss 6 führt direkt in den Speicher und ist ab Werk mit einer Verschlusskappe zu (Katalog: Teil [2]). "
      + "Nimmt man sie ab und hängt einen zusätzlichen Druckluftspeicher an, wächst das Volumen: Zehn Kubikzentimeter mehr verlängern die Verzögerung um etwa 5 Sekunden (Katalog)." },
  { nr: "04", piece: "drossel", name: "Einstellschraube mit Nadelspitze (Drossel)",
    satz: "Mit der Einstellschraube wird die Zeit gewählt: Ihre Nadelspitze steckt in einer kleinen Öffnung und lässt je nach Stellung mehr oder weniger Luft in den Speicher. "
      + `Ganz herausgedreht füllt sich der Speicher schnell, die Verzögerung beträgt etwa ${komma(M.verzMin)} Sekunden; ganz hineingedreht dauert es etwa ${komma(M.verzMax)} Sekunden (Katalog: 0,25 bis 5 Sekunden). `
      + "Die Nadel der Zeichnung ist nachgezeichnet, der Weg überhöht." },
  { nr: "05", piece: "kugel", name: "Rückschlagkugel (Umgehung der Drossel)",
    satz: "Parallel zur Drossel liegt ein Rückschlagventil, hier als Kugel gezeichnet (Katalog: Rückschlagventil im Schaltzeichen). Beim Füllen des Speichers sperrt es, die Luft muss durch die enge Drossel. "
      + `Fällt das Signal weg, hebt die Luft aus dem Speicher die Kugel ab und entweicht frei: Deshalb ist die Rückstellung mit ${Math.round(M.rueckMs)} Millisekunden (VZ) und ${Math.round(MO.rueckMs)} Millisekunden (VZO) so viel schneller als die eingestellte Zeit.` },
  { nr: "06", piece: "teller", name: "Sitzteller (einer, zwischen den Sitzen)",
    satz: "Das 3/2-Ventil ist ein Sitzventil: Ein Teller aus Dichtgummi sitzt auf dem Stößel und schließt mit seinen Flächen abwechselnd den Sitz zu Anschluss 1 und den Sitz zu Anschluss 3. "
      + "Im Ruhezustand (Sperr-Ruhestellung, VZ) liegt er am Sitz von 1: Die Versorgung ist gesperrt, und 2 ist über 3 entlüftet. Schaltet der Kolben, legt er sich an den Sitz von 3 und öffnet 1 nach 2. "
      + "Die Teller der Zeichnung sind nachgezeichnet, die Hübe überhöht.",
    bauart: { vzo: { name: "Zwei Sitzteller (außen an den Sitzen)",
      satz: "Beim VZO sitzen zwei Teller auf dem Stößel, jeder außerhalb seines Sitzes: Im Ruhezustand ist der Sitz von 1 offen und der Sitz von 3 vom rechten Teller zu, also läuft die Luft von 1 nach 2 (Durchfluss-Ruhestellung). "
        + "Schaltet der Kolben nach rechts, schließt der linke Teller den Sitz von 1, und der rechte gibt 3 frei: 2 wird entlüftet. "
        + "Gehäuse, Kolben, Feder und Zeitglied sind gleich; nur die Teller sitzen anders." } } },
  { nr: "07", piece: "kolben", name: "Steuerkolben mit Stößel",
    satz: `Der Steuerkolben links hängt am Speicher: Steigt dort der Druck über die Schaltschwelle (im Modell ${komma(M.schaltdruck)} bar Überdruck, angenommen), schiebt er den Stößel gegen die Feder nach rechts. `
      + `Er braucht dafür ${ms} Millisekunden (angenommen); in der Zeichnung ist sein Weg größer als im echten Ventil. Am rechten Ende des Stößels sitzt der Federteller.` },
  { nr: "08", piece: "feder", name: "Rückstellfeder",
    satz: "Die Feder rechts drückt den Stößel in die Ruhelage zurück, sobald der Druck im Speicher unter die Rückstellschwelle fällt (Katalog: Rückstellung durch eine mechanische Feder). "
      + "Sie wird beim Schalten zusammengedrückt; ihre Maße sind geschätzt." },
  { nr: "09", piece: "gehaeuse", name: "Gehäuse mit Speicherraum und Sitzen",
    satz: "Das Gehäuse (Zink-Druckguss, Katalog) enthält den Speicher, die Kanäle von 12 zur Drossel, die Kammern der Anschlüsse 1, 2 und 3 und die beiden Sitzwände. "
      + "Im Katalog ist es ein Plattenmodul mit Grundplatte und aufgesetztem Ventilkörper; hier ist beides als ein Block nachgezeichnet. "
      + "Ein Schnitt des echten Innenaufbaus ist nicht veröffentlicht; die Zeichnung folgt dem Funktionsschaltbild." },
];
