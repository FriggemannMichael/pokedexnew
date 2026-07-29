/* Die Liga-Daten. Level und Klugheit sind gegen tools/balance.js kalibriert –
   diese Tests halten nur die Leitplanken fest, damit eine spätere Änderung
   nicht unbemerkt die Kurve zerlegt. */

const { test } = require("node:test");
const assert = require("node:assert/strict");

const { GYM_LEADERS, GYM_ORDER } = require("../js/app/gym-leaders.js");

test("Liga: neun Stationen, jede mit sechs Pokemon, der Champ zuletzt", () => {
  assert.equal(GYM_ORDER.length, 9);
  assert.equal(GYM_ORDER[GYM_ORDER.length - 1], "champ");
  assert.ok(GYM_LEADERS.champ.finale);
  GYM_ORDER.forEach((key) => {
    assert.equal(GYM_LEADERS[key].pokemon.length, 6);
  });
});

test("Liga: jede Station hat Level und Klugheit", () => {
  GYM_ORDER.forEach((key) => {
    const leader = GYM_LEADERS[key];
    assert.ok(leader.level > 0, `${key} ohne Level`);
    assert.ok(
      leader.klugheit >= 0 && leader.klugheit <= 1,
      `${key}: Klugheit muss zwischen 0 und 1 liegen`,
    );
  });
});

/* Seit der Umstellung auf Level-Parität tritt der Spieler auf dem Level der
   Station an. Das Level ist damit Dramaturgie und darf frei steigen – den
   Kampf entscheidet es nicht mehr. */
test("Liga: Level steigen und bleiben in der kalibrierten Spanne", () => {
  const levels = GYM_ORDER.map((key) => GYM_LEADERS[key].level);
  levels.forEach((lv) => {
    assert.ok(lv >= 20 && lv <= 70, `Level ${lv} liegt ausserhalb der Spanne`);
  });
  levels.forEach((lv, i) => {
    if (i > 0) assert.ok(lv >= levels[i - 1], "Level duerfen nicht fallen");
  });
});

/* Der Vorsprung ist der Feinregler der Kalibrierung (ein Level ≈ 10–17
   Prozentpunkte Siegquote). Er ist bewusst nicht monoton – Sabrina ist durch
   ihren Typ von Haus aus hart, Giovannis Boden-Team von Haus aus weich. */
test("Liga: der Vorsprung bleibt im kalibrierten Rahmen", () => {
  GYM_ORDER.forEach((key) => {
    const v = GYM_LEADERS[key].vorsprung;
    assert.equal(typeof v, "number", `${key} ohne Vorsprung`);
    assert.ok(v >= 0 && v <= 15, `${key}: Vorsprung ${v} ist ausserhalb`);
  });
  assert.equal(GYM_LEADERS.rocko.vorsprung, 5, "Arena 1 ist mitkalibriert");
});

test("Liga: die Klugheit steigt zum Champ hin", () => {
  const werte = GYM_ORDER.map((key) => GYM_LEADERS[key].klugheit);
  werte.forEach((k, i) => {
    if (i > 0) assert.ok(k >= werte[i - 1], "Klugheit darf nicht fallen");
  });
  assert.ok(GYM_LEADERS.rocko.klugheit < GYM_LEADERS.champ.klugheit);
});
