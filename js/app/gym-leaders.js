/* Die Kanto-Liga: acht Arenen in fester Reihenfolge, dann der Champ.
   Jedes Team ist typecht (gegen die PokéAPI geprüft), hat sechs Pokémon
   und endet mit dem Ass. Reine Daten, keine Logik.

   Zwei Stellschrauben bestimmen, wie schwer eine Station ist:

   `level`     – gilt für BEIDE Seiten: das Team des Spielers tritt auf dem
                 Level der Station an (siehe kampfBeginnen). Das Level ist
                 damit Dramaturgie, kein Schwierigkeitsregler – ein Vorsprung
                 entschied früher den ganzen Kampf, statt des Teams.
   `klugheit`  – wie oft der Leiter die wirksamste Attacke wählt (0…1).
                 Rocko würfelt noch viel, der Champ spielt fast perfekt.
   `vorsprung` – wie viele Level der Leiter ÜBER dem Spieler antritt. Das ist
                 der eigentliche Feinregler: ein typreines Arenateam verliert
                 auf Augenhöhe gegen ein gutes Balance-Team praktisch immer,
                 darum bekommen die späten Stationen einen kleinen Vorsprung.
                 Ein Level ist rund 10 Prozentpunkte Siegquote wert.

   Beide Werte sind nicht geraten, sondern gegen die Kampf-Simulation
   eingestellt (tools/balance.js) – Zielkurve rund 90 % → 40 % Siegquote. */
const GYM_LEADERS = {
  rocko: {
    name: "Rocko",
    titel: "Arenaleiter",
    type: "rock",
    level: 25,
    klugheit: 0.35,
    vorsprung: 5,
    style: "hart und unnachgiebig",
    // Kleinstein, Georok, Onix, Rihorn, Geowaz, Aerodactyl
    pokemon: [74, 75, 95, 111, 76, 142],
  },
  misty: {
    name: "Misty",
    titel: "Arenaleiterin",
    type: "water",
    level: 30,
    klugheit: 0.4,
    vorsprung: 3,
    style: "temperamentvoll und direkt",
    // Goldini, Enton, Seeper, Krabby, Sterndu, Starmie
    pokemon: [118, 54, 116, 98, 120, 121],
  },
  majorbob: {
    name: "Major Bob",
    titel: "Arenaleiter",
    type: "electric",
    level: 34,
    klugheit: 0.45,
    vorsprung: 4,
    style: "laut und aggressiv",
    // Voltobal, Magnetilo, Pikachu, Magneton, Lektrobal, Raichu
    pokemon: [100, 81, 25, 82, 101, 26],
  },
  erika: {
    name: "Erika",
    titel: "Arenaleiterin",
    type: "grass",
    level: 38,
    klugheit: 0.5,
    vorsprung: 7,
    style: "ruhig und präzise",
    // Duflor, Ultrigaria, Tangela, Sarzenia, Giflor, Bisaflor
    pokemon: [44, 70, 114, 71, 45, 3],
  },
  koga: {
    name: "Koga",
    titel: "Arenaleiter",
    type: "poison",
    level: 42,
    klugheit: 0.6,
    vorsprung: 7,
    style: "listig und distanziert",
    // Bibor, Golbat, Smogmog, Sleimok, Nidoqueen, Nidoking
    pokemon: [15, 42, 110, 89, 31, 34],
  },
  sabrina: {
    name: "Sabrina",
    titel: "Arenaleiterin",
    type: "psychic",
    level: 46,
    klugheit: 0.7,
    vorsprung: 3,
    style: "kalt und kontrolliert",
    // Traumato, Abra, Pantimos, Owei, Hypno, Kadabra
    pokemon: [96, 63, 122, 102, 97, 64],
  },
  pyro: {
    name: "Pyro",
    titel: "Arenaleiter",
    type: "fire",
    level: 50,
    klugheit: 0.75,
    vorsprung: 8,
    style: "dramatisch und stolz",
    // Glutexo, Vulnona, Gallopa, Magmar, Arkani, Glurak
    pokemon: [5, 38, 78, 126, 59, 6],
  },
  giovanni: {
    name: "Giovanni",
    titel: "Arenaleiter",
    type: "ground",
    level: 55,
    klugheit: 0.85,
    vorsprung: 12,
    style: "dominant und einschüchternd",
    // Sandamer, Knogga, Nidoqueen, Geowaz, Nidoking, Rizeros
    pokemon: [28, 105, 31, 76, 34, 112],
  },
  champ: {
    name: "Blau",
    titel: "Champ",
    type: "dragon",
    level: 60,
    klugheit: 0.85,
    vorsprung: 5,
    finale: true,
    style: "arrogant und brillant",
    // Tauboss, Rizeros, Arkani, Kokowei, Turtok, Dragoran
    pokemon: [18, 112, 59, 103, 9, 149],
  },
};

/* Die Liga-Reihenfolge: eine Arena schaltet die nächste frei. */
const GYM_ORDER = Object.keys(GYM_LEADERS);

/* Export für die Unit-Tests (node --test); im Browser ohne Wirkung. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { GYM_LEADERS, GYM_ORDER };
}
