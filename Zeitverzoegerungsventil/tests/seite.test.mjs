// What `npm test` can say about the built page without starting a browser. The page is built in package B (geometry and legend);
// until then the scaffold's checks, which belonged to the shuttle valve they were derived from, would only test the wrong page.
// The model has its own tests (figur/tests/zeitverzoegerungsventil.test.mjs), the symbol too (figur/tests/schaltzeichen.test.mjs).
import test from "node:test";

test("Die Seite baut und stimmt mit dem Modell überein", { skip: "folgt mit der Geometrie (Paket B)" }, () => {});
