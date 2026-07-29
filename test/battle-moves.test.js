/* Die Move-Auswahl. Reine Funktionen – der Netzteil (moveDetails/movesLaden)
   bleibt aussen vor, der wird über tools/balance.js mitgeprüft. */

const { test } = require("node:test");
const assert = require("node:assert/strict");

/* Im Browser laedt index.html die Namenstabelle vor battle-moves.js; unter
   node muss sie vor dem require global stehen, sonst greift der Rueckfall. */
const { MOVE_NAMEN_DE } = require("../js/app/move-names-de.js");
globalThis.MOVE_NAMEN_DE = MOVE_NAMEN_DE;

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

/* Ab Generation 8 fehlt der deutsche Name in der PokeAPI ganz - genau dafuer
   gibt es move-names-de.js. Der Kampflog schrieb sonst "wave crash". */
test("moveAnzeige: springt fuer neue Attacken auf die Namenstabelle", () => {
  assert.equal(
    moveAnzeige({ name: "wave-crash", names: [] }),
    "Wellentackle",
  );
  assert.equal(moveAnzeige({ name: "ice-spinner", names: [] }), "Eiskreisel");
});

test("moveAnzeige: kennt weder PokeAPI noch Tabelle den Namen, bleibt Englisch", () => {
  assert.equal(moveAnzeige({ name: "double-edge", names: [] }), "double edge");
  assert.equal(moveAnzeige({ name: "tackle" }), "tackle");
});

test("die Namenstabelle deckt die Luecken der PokeAPI ab", () => {
  assert.ok(Object.keys(MOVE_NAMEN_DE).length >= 76);
  Object.entries(MOVE_NAMEN_DE).forEach(([slug, name]) => {
    assert.match(slug, /^[a-z0-9-]+$/, `${slug} ist kein PokeAPI-Slug`);
    assert.ok(name && !/[a-z]-[a-z]/.test(name), `${slug}: "${name}" sieht englisch aus`);
  });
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
