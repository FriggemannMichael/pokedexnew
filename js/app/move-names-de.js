/* Deutsche Attackennamen, die die PokéAPI nicht kennt.

   names[de] ist dort nur bis Generation 7 vollständig. Für die 76 Attacken
   aus "Legenden: Arceus" und "Karmesin/Purpur" fehlt der Eintrag ganz
   (Stand Juli 2026) – im deutschen Kampflog stand dann "wave crash" statt
   "Wellentackle".

   Die Namen sind nicht übersetzt, sondern die offiziellen deutschen
   Spielnamen. Quelle ist die Sprachtabelle der jeweiligen Attacke in der
   Bulbapedia; tools/move-namen.js holt sie und prüft die Tabelle nach.
   Was hier fehlt, zeigt weiter den englischen Namen. */
const MOVE_NAMEN_DE = {
  // Generation VIII – Legenden: Arceus
  "dire-claw": "Unheilsklauen",
  "psyshield-bash": "Barrierenstoß",
  "power-shift": "Kraftwechsel",
  "stone-axe": "Felsaxt",
  "springtide-storm": "Frühlingsorkan",
  "mystical-power": "Mythenkraft",
  "raging-fury": "Flammenwut",
  "wave-crash": "Wellentackle",
  "chloroblast": "Chlorostrahl",
  "mountain-gale": "Frostfallwind",
  "victory-dance": "Siegestanz",
  "headlong-rush": "Schmetterramme",
  "barb-barrage": "Giftstachelregen",
  "esper-wing": "Auraschwingen",
  "bitter-malice": "Niedertracht",
  "shelter": "Refugium",
  "triple-arrows": "Drillingspfeile",
  "infernal-parade": "Phantomparade",
  "ceaseless-edge": "Klingenschwall",
  "bleakwind-storm": "Polarorkan",
  "wildbolt-storm": "Donnerorkan",
  "sandsear-storm": "Wüstenorkan",
  "lunar-blessing": "Lunargebet",
  "take-heart": "Mutschub",

  // Generation IX – Karmesin und Purpur
  "tera-blast": "Tera-Ausbruch",
  "silk-trap": "Fadenfalle",
  "axe-kick": "Fersenkick",
  "last-respects": "Letzte Ehre",
  "lumina-crash": "Lichteinschlag",
  "order-up": "Auftischen",
  "jet-punch": "Düsenhieb",
  "spicy-extract": "Chili-Essenz",
  "spin-out": "Reifendrehung",
  "population-bomb": "Mäuseplage",
  "ice-spinner": "Eiskreisel",
  "glaive-rush": "Großklingenstoß",
  "revival-blessing": "Vitalsegen",
  "salt-cure": "Pökelsalz",
  "triple-dive": "Tauchtriade",
  "mortal-spin": "Letalwirbler",
  "doodle": "Abpausen",
  "fillet-away": "Abspaltung",
  "kowtow-cleave": "Kniefallspalter",
  "flower-trick": "Blumentrick",
  "torch-song": "Loderlied",
  "aqua-step": "Wogentanz",
  "raging-bull": "Rasender Stier",
  "make-it-rain": "Goldrausch",
  "ruination": "Verderben",
  "collision-course": "Kollisionskurs",
  "electro-drift": "Blitztour",
  "shed-tail": "Schwanzabwurf",
  "chilly-reception": "Eisige Stimmung",
  "tidy-up": "Aufräumen",
  "snowscape": "Schneelandschaft",
  "pounce": "Anspringen",
  "trailblaze": "Wegbereiter",
  "chilling-water": "Kalte Dusche",
  "hyper-drill": "Hyperbohrer",
  "twin-beam": "Doppelstrahl",
  "rage-fist": "Zornesfaust",
  "armor-cannon": "Rüstungskanone",
  "bitter-blade": "Reueschwert",
  "double-shock": "Zweifachladung",
  "gigaton-hammer": "Riesenhammer",
  "comeuppance": "Vendetta",
  "aqua-cutter": "Aquaschnitt",
  "blazing-torque": "Hitzeturbo",
  "wicked-torque": "Finsterturbo",
  "noxious-torque": "Toxiturbo",
  "combat-torque": "Raufturbo",
  "magical-torque": "Zauberturbo",
  "blood-moon": "Blutmond",
  "matcha-gotcha": "Quirlschuss",
  "syrup-bomb": "Sirupbombe",
  "ivy-cudgel": "Rankenkeule",
};

/* Export für die Unit-Tests (node --test); im Browser ohne Wirkung. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { MOVE_NAMEN_DE };
}
