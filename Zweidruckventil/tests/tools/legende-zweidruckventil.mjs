// The legend of this component: the only place its texts live. The buttons, the explanation
// line during the take-apart run and the leader-line numbers all read these entries, and the
// page test counts them and the sentences. Every number comes from the model that moves the
// parts (figur/zweidruckventil.mjs). The entries keep the numbers of the specification; the
// take-apart order is the one in the build script (outside first).
// What the catalogue gives (Festo ZK-1/8-B, data sheet 6680 and catalogue page 5) is said as such;
// what is assumed or redrawn from the Bosch cutaway model says so.
import { ZK_1_8 as M } from "../../../figur/zweidruckventil.mjs";
import { kommaZahl as komma } from "../../../figur/seite.mjs";

const ms = Math.round(M.schaltzeit * 1000);

export const LEGENDE = [
  { nr: "01", piece: "anschluss2", name: "Anschluss A oben mit Verschraubung und Schlauch",
    satz: "Der Ausgang A liegt oben in der Mitte: eine Steckverschraubung mit einem kurzen Schlauchstück, hier nach wenigen Millimetern abgeschnitten. Von hier geht die Luft weiter zum Verbraucher, zum Beispiel zum Steuerkolben eines Ventils. Das Gewinde G1/8 ist Katalogwert, die Verschraubung ist verkleinert nachgezeichnet (angenommen)." },
  { nr: "02", piece: "anschlussX", name: "Anschluss X links mit Verschraubung und Schlauch",
    satz: "Der Eingang X sitzt am linken Ende der durchgehenden Bohrung; die Verschraubung steckt im Gewinde G1/8 des Blocks, daran die Signalleitung von einem Taster oder Ventil. Im Schaltzeichen des Katalogs tragen beide Eingänge die Ziffer 1; das Ventil ist links und rechts gleich gebaut." },
  { nr: "03", piece: "anschlussY", name: "Anschluss Y rechts mit Verschraubung und Schlauch",
    satz: "Der Eingang Y am rechten Ende ist das Spiegelbild von X, auch er hat das Gewinde G1/8. Welcher Eingang zuerst Druck bekommt, ist dem Ventil gleich; wichtig ist nur, welcher Druck der höhere ist und welcher zuletzt kommt." },
  { nr: "04", piece: "dichtungX", name: "Dichtring am Kopf X",
    satz: "Der schwarze Dichtring (NBR laut Datenblatt) sitzt in einer Nut auf der Innenseite des linken Kopfes und legt sich auf das Ende des Halses: Dann ist der Eingang X zu. Er ist klein und fährt beim Zerlegen mit dem Kolben, hat aber seine eigene Nummer." },
  { nr: "05", piece: "dichtungY", name: "Dichtring am Kopf Y",
    satz: "Der gleiche Ring sitzt auf der Innenseite des rechten Kopfes und dichtet auf dem anderen Halsende. Immer liegt einer der beiden Ringe am Hals, der andere ist um den Hub abgehoben; im Schnitt sieht man ihn als zwei Kreise." },
  { nr: "06", piece: "kolben", name: "Hantelkolben",
    satz: `Der Hantelkolben hat einen Schaft und zwei Köpfe, die außerhalb des Halses sitzen: Der höhere Druck presst seinen eigenen Kopf aufs Halsende und sperrt so diesen Eingang, der Kolben wandert und hebt den anderen Kopf ab. Im Modell wechselt er ab ${komma(M.schaltdruck)} bar Druckunterschied und braucht ${ms} ms von Sitz zu Sitz (beides angenommen); die ${M.hub} mm Hub sind überhöht. Messing und Einbau sind dem Schnittmodell von Bosch nachgezeichnet, für das Festo-Ventil nicht belegt.` },
  { nr: "07", piece: "gehaeuse", name: "Gehäuse mit Hals und Befestigungsbohrungen",
    satz: `Das Gehäuse (Aluminium, eloxiert, laut Datenblatt) ist ein Block von 40 × 16 × 32 mm mit durchgehender Bohrung; in der Mitte ragt der Hals nach innen, und der Ausgang A zweigt dort nach oben ab. Zwei Bohrungen quer durch den Block dienen der Befestigung. Der Katalog nennt ${M.qn} l/min bei 1 bar Druckabfall; die Innenmaße sind nachgezeichnet, nicht vermessen.` },
];
