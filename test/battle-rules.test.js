/* Die Zug- und Attackenregeln: wer zuerst zieht und womit.
   Hier saßen die Fehler, die dafür sorgten, dass praktisch jeder Kampf
   gewonnen wurde – darum haben sie eigene Tests. */

const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  kampfbereit,
  moveWirkung,
  besterMoveIndex,
  gegnerMoveIndex,
  zuerstAmZug,
} = require("../js/app/battle-data.js");

const kaempfer = (name, speed, typen = ["normal"]) =>
  kampfbereit({ name, types: typen, stats: { speed } });

const attacke = (type, power, extra = {}) => ({
  type,
  power,
  accuracy: 100,
  priority: 0,
  ...extra,
});

/* ---- moveWirkung / besterMoveIndex ---- */

test("moveWirkung: Typvorteil und Genauigkeit gehen ein", () => {
  const feuer = attacke("fire", 100);
  assert.equal(moveWirkung(feuer, ["grass"]), 200); // 2x
  assert.equal(moveWirkung(feuer, ["water"]), 50); // 0.5x
  assert.equal(moveWirkung(attacke("fire", 100, { accuracy: 50 }), []), 50);
});

test("moveWirkung: Attacke ohne Wirkung bringt null", () => {
  assert.equal(moveWirkung(attacke("electric", 120), ["ground"]), 0);
});

test("besterMoveIndex: waehlt den Typvorteil statt der rohen Staerke", () => {
  const moves = [attacke("normal", 100), attacke("water", 60)];
  assert.equal(besterMoveIndex(moves, ["fire"]), 1); // 120 schlaegt 100
});

test("besterMoveIndex: leere Moveliste bleibt harmlos", () => {
  assert.equal(besterMoveIndex([], ["fire"]), 0);
  assert.equal(besterMoveIndex(undefined, ["fire"]), 0);
});

/* ---- gegnerMoveIndex ----
   Vorher zog der Gegner rein zufaellig und lief dabei in Immunitaeten. */

test("gegnerMoveIndex: mit voller Klugheit immer die beste Attacke", () => {
  const moves = [attacke("normal", 40), attacke("water", 90)];
  for (let i = 0; i < 50; i++)
    assert.equal(gegnerMoveIndex(moves, ["fire"], 1), 1);
});

test("gegnerMoveIndex: waehlt nie eine Attacke ohne jede Wirkung", () => {
  const moves = [attacke("electric", 120), attacke("normal", 40)];
  for (let i = 0; i < 200; i++)
    assert.equal(gegnerMoveIndex(moves, ["ground"], 0), 1);
});

test("gegnerMoveIndex: wirkt gar nichts, wird trotzdem etwas gewaehlt", () => {
  const moves = [attacke("normal", 40), attacke("fighting", 60)];
  const i = gegnerMoveIndex(moves, ["ghost"], 0);
  assert.ok(i === 0 || i === 1);
});

test("gegnerMoveIndex: geringe Klugheit streut ueber mehrere Attacken", () => {
  const moves = [
    attacke("water", 90),
    attacke("water", 40),
    attacke("water", 10),
  ];
  const gesehen = new Set();
  for (let i = 0; i < 300; i++)
    gesehen.add(gegnerMoveIndex(moves, ["fire"], 0));
  assert.ok(
    gesehen.size > 1,
    "duemmerer Gegner darf nicht immer gleich ziehen",
  );
});

/* ---- zuerstAmZug ----
   Der Kern des alten Problems: Gleichstand ging immer an den Spieler. */

test("zuerstAmZug: Prioritaet schlaegt Initiative", () => {
  const langsam = kaempfer("Spieler", 10);
  const schnell = kaempfer("Gegner", 200);
  const vorrang = attacke("normal", 40, { priority: 1 });
  assert.equal(
    zuerstAmZug(langsam, vorrang, schnell, attacke("normal", 40)),
    true,
  );
});

test("zuerstAmZug: sonst entscheidet die Initiative", () => {
  const schnell = kaempfer("Spieler", 120);
  const langsam = kaempfer("Gegner", 60);
  const m = attacke("normal", 40);
  assert.equal(zuerstAmZug(schnell, m, langsam, m), true);
  assert.equal(zuerstAmZug(langsam, m, schnell, m), false);
});

test("zuerstAmZug: bei Gleichstand entscheidet der Zufall, nicht der Spieler", () => {
  const a = kaempfer("Spieler", 90);
  const b = kaempfer("Gegner", 90);
  const m = attacke("normal", 40);
  let spielerZuerst = 0;
  const n = 2000;
  for (let i = 0; i < n; i++) if (zuerstAmZug(a, m, b, m)) spielerZuerst++;
  const anteil = spielerZuerst / n;
  assert.ok(
    anteil > 0.42 && anteil < 0.58,
    `Gleichstand muss ~50/50 sein, war ${(anteil * 100).toFixed(1)} %`,
  );
});
