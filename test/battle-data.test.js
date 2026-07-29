const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  TYPE_CHART,
  effektivitaet,
  kampfStats,
  kampfWerteAufLevel,
  kampfbereit,
  kampfwert,
  schadenBerechnen,
} = require("../js/app/battle-data.js");

test("Typen-Tabelle kennt alle 18 Typen", () => {
  assert.equal(Object.keys(TYPE_CHART).length, 18);
});

test("Effektivitaet: Einzeltyp-Schwaeche verdoppelt", () => {
  assert.equal(effektivitaet("fire", ["grass"]), 2);
  assert.equal(effektivitaet("water", ["fire"]), 2);
});

test("Effektivitaet: Dualtyp stapelt (4x)", () => {
  assert.equal(effektivitaet("grass", ["water", "ground"]), 4);
});

test("Effektivitaet: Immunitaet schlaegt Schwaeche (0x)", () => {
  assert.equal(effektivitaet("electric", ["ground"]), 0);
  assert.equal(effektivitaet("electric", ["water", "ground"]), 0);
  assert.equal(effektivitaet("electric", ["ground", "water"]), 0);
});

test("Effektivitaet: Resistenz halbiert", () => {
  assert.equal(effektivitaet("fire", ["water"]), 0.5);
});

test("Effektivitaet: unbekannter Move-Typ ist neutral", () => {
  assert.equal(effektivitaet("shadow", ["grass"]), 1);
});

test("kampfStats: fehlende Werte bekommen ein Sicherheitsnetz", () => {
  const stats = kampfStats(undefined);
  assert.equal(stats.hp, 100);
  assert.equal(stats.attack, 50);
});

test("kampfStats: API-Namen werden auf Kampf-Namen gemappt", () => {
  const stats = kampfStats({
    stats: [
      { stat: { name: "special-attack" }, base_stat: 123 },
      { stat: { name: "hp" }, base_stat: 45 },
    ],
  });
  assert.equal(stats.specialAttack, 123);
  assert.equal(stats.hp, 45);
});

test("kampfbereit: frischer Zustand ohne Statusstufen", () => {
  const f = kampfbereit({ name: "Pikachu" });
  assert.equal(f.level, 50);
  assert.equal(f.flinched, false);
  assert.deepEqual(f.statStages, {
    attack: 0,
    defense: 0,
    specialAttack: 0,
    specialDefense: 0,
    speed: 0,
  });
});

test("kampfwert: Statusstufen wirken und sind auf -6..+6 begrenzt", () => {
  const basis = { stats: { attack: 100 }, statStages: { attack: 0 } };
  assert.equal(kampfwert(basis, "attack"), 100);
  assert.equal(
    kampfwert({ ...basis, statStages: { attack: 6 } }, "attack"),
    400,
  );
  assert.equal(
    kampfwert({ ...basis, statStages: { attack: -6 } }, "attack"),
    25,
  );
  assert.equal(
    kampfwert({ ...basis, statStages: { attack: 99 } }, "attack"),
    400,
  );
});

test("schadenBerechnen: Status-Moves machen keinen Schaden", () => {
  const a = kampfbereit({ name: "A", types: ["normal"], stats: {} });
  const b = kampfbereit({ name: "B", types: ["normal"], stats: {} });
  const res = schadenBerechnen(a, b, { damageClass: "status" });
  assert.deepEqual(res, { damage: 0, effectiveness: 1, isCritical: false });
});

test("schadenBerechnen: Immunitaet bedeutet 0 Schaden", () => {
  const a = kampfbereit({ name: "A", types: ["electric"], stats: {} });
  const b = kampfbereit({ name: "B", types: ["ground"], stats: {} });
  const res = schadenBerechnen(a, b, {
    damageClass: "special",
    type: "electric",
    power: 90,
  });
  assert.equal(res.damage, 0);
  assert.equal(res.effectiveness, 0);
});

test("schadenBerechnen: normaler Treffer macht mindestens 1 Schaden", () => {
  const a = kampfbereit({
    name: "A",
    types: ["fire"],
    stats: { attack: 100 },
  });
  const b = kampfbereit({
    name: "B",
    types: ["grass"],
    stats: { defense: 80 },
  });
  const res = schadenBerechnen(a, b, {
    damageClass: "physical",
    type: "fire",
    power: 80,
  });
  assert.ok(res.damage >= 1);
  assert.equal(res.effectiveness, 2);
  assert.equal(typeof res.isCritical, "boolean");
});

/* ---- Werte auf Level bringen ---- */

test("kampfWerteAufLevel: KP haben ihre eigene Formel, Werte die andere", () => {
  const werte = kampfWerteAufLevel({ hp: 45, attack: 49 }, 50);
  assert.equal(werte.hp, 105); // 2*45*50/100 + 50 + 10
  assert.equal(werte.attack, 54); // 2*49*50/100 + 5
});

test("kampfWerteAufLevel: hoeheres Level bedeutet hoehere Werte", () => {
  const klein = kampfWerteAufLevel({ hp: 60, attack: 80 }, 40);
  const gross = kampfWerteAufLevel({ hp: 60, attack: 80 }, 60);
  assert.ok(gross.hp > klein.hp);
  assert.ok(gross.attack > klein.attack);
});

/* Der Grund fuer die ganze Umstellung: mit den nackten Basiswerten fiel fast
   jedes Pokemon nach einem Treffer. Auf Level 50 muss es mehrere aushalten. */
test("Level-KP halten mehrere Treffer aus", () => {
  const angreifer = kampfbereit({
    name: "A",
    types: ["normal"],
    level: 50,
    stats: kampfWerteAufLevel({ attack: 100 }, 50),
  });
  const ziel = kampfbereit({
    name: "B",
    types: ["normal"],
    level: 50,
    stats: kampfWerteAufLevel({ hp: 80, defense: 80 }, 50),
  });
  const kp = kampfWerteAufLevel({ hp: 80 }, 50).hp;
  const treffer = schadenBerechnen(angreifer, ziel, {
    damageClass: "physical",
    type: "normal",
    power: 80,
  });
  assert.ok(treffer.damage * 2 < kp, `Treffer ${treffer.damage} vs ${kp} KP`);
});
