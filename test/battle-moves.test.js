/* Die Move-Auswahl. Reine Funktionen – der Netzteil (moveDetails/movesLaden)
   bleibt aussen vor, der wird über tools/balance.js mitgeprüft. */

const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  moveAnzeige,
  moveWert,
  besteMoves,
  standardMoves,
} = require("../js/app/battle-moves.js");

/* ---- Anzeigename ---- */

test("moveAnzeige: nimmt den deutschen Namen aus der PokeAPI-Antwort", () => {
  const move = {
    name: "air-slash",
    names: [
      { language: { name: "en" }, name: "Air Slash" },
      { language: { name: "de" }, name: "Luftschnitt" },
    ],
  };
  assert.equal(moveAnzeige(move), "Luftschnitt");
});

test("moveAnzeige: ohne deutschen Namen bleibt der englische lesbar", () => {
  assert.equal(moveAnzeige({ name: "double-edge", names: [] }), "double edge");
  assert.equal(moveAnzeige({ name: "tackle" }), "tackle");
});

/* ---- Bewertung und Auswahl ---- */

const move = (name, type, power, extra = {}) => ({
  name,
  type,
  power,
  accuracy: 100,
  priority: 0,
  damageClass: "physical",
  critRate: 0,
  ...extra,
});

test("moveWert: STAB und Treffsicherheit zaehlen", () => {
  const stats = { attack: 100, specialAttack: 50 };
  const mitStab = moveWert(move("a", "fire", 80), ["fire"], stats);
  const ohneStab = moveWert(move("b", "water", 80), ["fire"], stats);
  assert.ok(mitStab > ohneStab);
});

test("besteMoves: liefert hoechstens vier Attacken", () => {
  const stats = { attack: 100, specialAttack: 50 };
  const moves = ["a", "b", "c", "d", "e", "f"].map((n, i) =>
    move(n, "normal", 40 + i * 10),
  );
  assert.equal(besteMoves(moves, ["normal"], stats).length, 4);
});

test("besteMoves: mischt Typen, statt viermal dasselbe zu nehmen", () => {
  const stats = { attack: 100, specialAttack: 50 };
  const moves = [
    move("a", "normal", 100),
    move("b", "normal", 95),
    move("c", "normal", 90),
    move("d", "fire", 60),
    move("e", "water", 55),
  ];
  const typen = new Set(
    besteMoves(moves, ["normal"], stats).map((m) => m.type),
  );
  assert.ok(typen.size > 1, "Auswahl darf nicht typrein sein");
});

test("standardMoves: Rueckfallebene hat immer mindestens eine Attacke", () => {
  assert.ok(standardMoves(["fire"]).length >= 1);
  assert.ok(standardMoves(["ghost"]).length >= 1);
  assert.ok(standardMoves([]).length >= 1);
});

test("standardMoves: die Rueckfall-Attacken sind auf Deutsch benannt", () => {
  assert.equal(standardMoves(["fire"])[0].anzeige, "Glut");
});
