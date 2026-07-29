/* Balance-Werkzeug: misst die Siegquote der Liga.

   Der Clou: hier läuft nicht etwa ein Nachbau der Kampflogik, sondern die
   echten App-Dateien. gym-leaders.js, battle-data.js, battle-moves.js und
   battle.js werden in einen VM-Context geladen; gestubbt sind nur DOM,
   Timer und Netz. Was hier gemessen wird, passiert also auch im Browser.

     node tools/balance.js                    # alle Arenen, drei Referenzteams
     node tools/balance.js --spiegel          # Fairness-Test: gleiche Teams
     node tools/balance.js --n 500            # mehr Durchläufe
     node tools/balance.js --team 6,9,3,143   # eigenes Team

   Die PokéAPI-Antworten landen in tools/.balance-cache.json (gitignored). */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const APP = path.join(__dirname, "..", "js", "app");
const CACHE_DATEI = path.join(__dirname, ".balance-cache.json");

/* ---- PokéAPI mit Plattencache (der erste Lauf dauert, danach ist es schnell) ---- */

const cache = fs.existsSync(CACHE_DATEI)
  ? JSON.parse(fs.readFileSync(CACHE_DATEI, "utf8"))
  : {};
let neuGeholt = 0;

function cacheSchluessel(urlOderPfad) {
  return String(urlOderPfad)
    .replace(/^https?:\/\/pokeapi\.co\/api\/v2\//, "")
    .replace(/^\//, "")
    .replace(/\/$/, "");
}

async function pokeapi(urlOderPfad) {
  const key = cacheSchluessel(urlOderPfad);
  if (cache[key]) return cache[key];
  const res = await fetch(`https://pokeapi.co/api/v2/${key}`);
  if (!res.ok) throw new Error(`${key}: ${res.status}`);
  cache[key] = await res.json();
  neuGeholt++;
  return cache[key];
}

const cacheSichern = () =>
  fs.writeFileSync(CACHE_DATEI, JSON.stringify(cache), "utf8");

/* ---- Die App in einen VM-Context laden ---- */

/** Ein Dummy-Element, das jeden DOM-Zugriff klaglos schluckt. */
function dummyElement() {
  const el = {
    textContent: "",
    innerHTML: "",
    hidden: false,
    dataset: {},
    style: { setProperty() {} },
    setAttribute() {},
    removeAttribute() {},
    querySelectorAll: () => [],
    append() {},
    before() {},
  };
  return el;
}

function appContext() {
  const ctx = vm.createContext({
    console,
    fetch,
    Math,
    JSON,
    Date,
    Promise,
    // pause() baut auf setTimeout - sofort ausführen, sonst dauert ein Lauf Stunden
    setTimeout: (fn) => (fn(), 0),
    clearTimeout: () => {},
    $: dummyElement,
    NAME_DE: new Map(),
    TYPE_DE: {},
    TYPE_HEX: {},
    BACKEND: "",
    team: [],
    orden: new Set(),
    toast() {},
    escHtml: (s) => s,
    sprite: () => "",
    historieEintragen() {},
    ordenVerleihen() {},
    kampfRendern() {},
    kampfSheetOeffnen() {},
    kampfSheetFarbe() {},
  });
  // Funktionsdeklarationen landen von selbst auf globalThis, const-Bindungen
  // nicht. Die angehängte Zeile läuft im selben lexikalischen Scope und reicht
  // die durch, die das Werkzeug braucht.
  const durchreichen = ["GYM_LEADERS", "GYM_ORDER", "kampf"];
  const brueckeQuelle =
    `\n;globalThis.__app = globalThis.__app || {};` +
    durchreichen
      .map((n) => `if (typeof ${n} !== "undefined") __app.${n} = ${n};`)
      .join("");
  for (const datei of [
    "move-names-de.js",
    "gym-leaders.js",
    "battle-data.js",
    "battle-moves.js",
    "battle.js",
  ]) {
    const quelle = fs.readFileSync(path.join(APP, datei), "utf8");
    vm.runInContext(quelle + brueckeQuelle, ctx, { filename: datei });
  }
  // echte PokéAPI statt Backend-Proxy; kein Netz für die KI-Sprüche
  ctx.pokeapiHolen = pokeapi;
  ctx.leaderSpruch = () => {};
  ctx.autoPlanen = () => {};
  return ctx;
}

/* ---- Einen Kampf durchspielen ---- */

async function einKampf(ctx, gegnerDef, spielerTeam) {
  ctx.team = spielerTeam;
  const kampf = ctx.__app.kampf;
  await ctx.kampfBeginnen(gegnerDef);
  let schutz = 0;
  while (!kampf.vorbei && schutz++ < 2000)
    await ctx.rundeSpielen(ctx.autoMoveIndex());
  return {
    sieg: kampf.sieg,
    runden: kampf.zuege,
    uebrig: kampf.spieler.length - kampf.spielerIndex,
  };
}

async function quote(ctx, gegnerDef, spielerTeam, n) {
  let siege = 0;
  let runden = 0;
  let uebrig = 0;
  for (let i = 0; i < n; i++) {
    const r = await einKampf(ctx, { ...gegnerDef }, spielerTeam);
    if (r.sieg) siege++;
    runden += r.runden;
    uebrig += r.uebrig;
  }
  return { quote: siege / n, runden: runden / n, uebrig: uebrig / n };
}

/* ---- Ausgabe ---- */

/* Gegen ein einzelnes Team zu kalibrieren führt in die Irre: dann misst man
   Typ-Matchups statt Schwierigkeit. Darum je Stufe mehrere Teams mit ganz
   unterschiedlichem Typprofil - kalibriert wird auf den Mittelwert, die
   Streuung dazwischen ist der Spielraum für gute Teamwahl. */
const REFERENZ = {
  stark: [
    [6, 9, 3, 143, 142, 65], // Kanto-Klassiker
    [130, 59, 94, 131, 125, 128], // Garados, Arkani, Gengar, Lapras, Elektek, Tauros
    [149, 34, 31, 112, 91, 68], // Dragoran, Nidoking, Nidoqueen, Rizeros, Austos, Machomei
  ],
  mittel: [
    [5, 8, 2, 20, 102, 76], // halb entwickelt, gemischt
    [22, 44, 47, 61, 82, 105], // Ibitak, Duflor, Parasek, Quaputzi, Magneton, Knogga
  ],
  schwach: [
    [19, 16, 10, 13, 41, 129], // Route-1-Fänge
  ],
};

const alsTeam = (ids) => ids.map((id) => ({ id }));
const prozent = (x) => `${String(Math.round(x * 100)).padStart(3)} %`;

/** Eine Arena gegen alle Teams einer Stufe. */
async function stufeGegenArena(ctx, leader, teams, n) {
  const werte = [];
  let runden = 0;
  for (const ids of teams) {
    const r = await quote(ctx, { ...leader, arena: true }, alsTeam(ids), n);
    werte.push(r.quote);
    runden += r.runden;
  }
  const schnitt = werte.reduce((a, b) => a + b, 0) / werte.length;
  return { schnitt, werte, runden: runden / teams.length };
}

async function ligaLauf(ctx, n) {
  for (const [stufe, teams] of Object.entries(REFERENZ)) {
    console.log(`\nSpieler-Teams: ${stufe} (${teams.length})`);
    for (const key of ctx.__app.GYM_ORDER) {
      const leader = ctx.__app.GYM_LEADERS[key];
      const r = await stufeGegenArena(ctx, { ...leader, key }, teams, n);
      const einzeln = r.werte.map((w) => prozent(w).trim()).join(" / ");
      console.log(
        `  ${leader.name.padEnd(11)} Lv${String(leader.level).padStart(2)}` +
          ` klug ${leader.klugheit.toFixed(2)}   ø ${prozent(r.schnitt)}` +
          `   [${einzeln}]   ø ${r.runden.toFixed(1)} Runden`,
      );
    }
  }
}

/* Spiegelkampf: identische Teams, identisches Level. Alles weit weg von
   50 % wäre ein eingebauter Vorteil für eine der beiden Seiten. */
async function spiegelLauf(ctx, n) {
  console.log("\nSpiegelkampf (identische Teams, Lv 50, fair wären 50 %)");
  for (const [stufe, teams] of Object.entries(REFERENZ)) {
    for (const [i, ids] of teams.entries()) {
      const def = {
        name: "Spiegel",
        type: "normal",
        level: 50,
        klugheit: 1,
        pokemon: ids,
      };
      const r = await quote(ctx, def, alsTeam(ids), n);
      console.log(
        `  ${stufe.padEnd(8)} #${i + 1}   ${prozent(r.quote)}   ø ${r.runden.toFixed(1)} Runden`,
      );
    }
  }
}

/* Kennlinie: wie reagiert eine Arena auf ihr Level? Damit lässt sich die
   Liga auf eine Zielkurve einstellen, statt Levels zu raten. */
async function sweepLauf(ctx, n) {
  const stufen = [44, 48, 52, 56, 60, 64, 68];
  console.log(
    `\nSiegquote je Arena-Level (starke Teams, ${n} Kämpfe je Punkt)`,
  );
  console.log(
    `  ${"".padEnd(11)} ${stufen.map((l) => `Lv${l}`.padStart(5)).join(" ")}`,
  );
  for (const key of ctx.__app.GYM_ORDER) {
    const leader = ctx.__app.GYM_LEADERS[key];
    const zeile = [];
    for (const level of stufen) {
      const r = await stufeGegenArena(
        ctx,
        { ...leader, key, level },
        REFERENZ.stark,
        n,
      );
      zeile.push(prozent(r.schnitt).padStart(5));
    }
    console.log(`  ${leader.name.padEnd(11)} ${zeile.join(" ")}`);
  }
}

/* Dasselbe für die Klugheit – bei festem Level 54, damit sich die beiden
   Hebel nicht vermischen. */
async function klugLauf(ctx, n) {
  const stufen = [0, 0.25, 0.5, 0.75, 1];
  console.log(
    `\nSiegquote je Klugheit, alle Arenen auf Lv 54 (${n} Kämpfe je Punkt)`,
  );
  console.log(
    `  ${"".padEnd(11)} ${stufen.map((k) => k.toFixed(2).padStart(6)).join(" ")}`,
  );
  for (const key of ctx.__app.GYM_ORDER) {
    const leader = ctx.__app.GYM_LEADERS[key];
    const zeile = [];
    for (const klugheit of stufen) {
      const r = await stufeGegenArena(
        ctx,
        { ...leader, key, level: 54, klugheit },
        REFERENZ.stark,
        n,
      );
      zeile.push(prozent(r.schnitt).padStart(6));
    }
    console.log(`  ${leader.name.padEnd(11)} ${zeile.join(" ")}`);
  }
}

/* Die Zielkurve: was ein gutes Team an der jeweiligen Station schaffen soll.
   Arena 1 ist ein Aufwärmen, der Champ eine echte Hürde. */
const ZIELKURVE = {
  rocko: 0.95,
  misty: 0.9,
  majorbob: 0.85,
  erika: 0.8,
  koga: 0.72,
  sabrina: 0.64,
  pyro: 0.56,
  giovanni: 0.48,
  champ: 0.4,
};

/* Sucht das Level, das die Zielquote trifft. Die Siegquote fällt monoton mit
   dem Level, also genügt eine binäre Suche über den Levelbereich. */
async function vorsprungSuchen(ctx, leader, ziel, n) {
  let unten = 0;
  let oben = 10;
  let letzte = 0;
  while (oben - unten > 1) {
    const mitte = Math.round((unten + oben) / 2);
    const r = await stufeGegenArena(
      ctx,
      { ...leader, vorsprung: mitte },
      REFERENZ.stark,
      n,
    );
    letzte = r.schnitt;
    if (r.schnitt > ziel) unten = mitte;
    else oben = mitte;
  }
  return { vorsprung: oben, quote: letzte };
}

async function tuneLauf(ctx, n) {
  console.log(
    `\nLevel-Vorschlag je Arena (Zielkurve, ${n} Kämpfe je Sondierung)`,
  );
  for (const key of ctx.__app.GYM_ORDER) {
    const leader = ctx.__app.GYM_LEADERS[key];
    const ziel = ZIELKURVE[key];
    const r = await vorsprungSuchen(ctx, { ...leader, key }, ziel, n);
    console.log(
      `  ${leader.name.padEnd(11)} Ziel ${prozent(ziel)}` +
        `  →  Vorsprung +${r.vorsprung}   (aktuell +${leader.vorsprung ?? 0})`,
    );
  }
}

function argWert(name, standard) {
  const i = process.argv.indexOf(name);
  return i === -1 ? standard : process.argv[i + 1];
}

/* Als Modul geladen stellt das Werkzeug seine Bausteine bereit - damit lassen
   sich einzelne Fragen (welches Team traegt den Champ?) gezielt durchmessen,
   ohne die Datei anzufassen. */
if (require.main !== module) {
  module.exports = {
    appContext,
    quote,
    stufeGegenArena,
    alsTeam,
    REFERENZ,
    prozent,
  };
  return;
}

(async () => {
  const n = Number(argWert("--n", 200));
  const eigenes = argWert("--team", null);
  if (eigenes) {
    for (const k of Object.keys(REFERENZ)) delete REFERENZ[k];
    REFERENZ["eigenes"] = [eigenes.split(",").map(Number)];
  }
  const ctx = appContext();
  console.log(
    `Kampf-Simulation über die echten App-Dateien · ${n} Kämpfe je Paarung`,
  );
  if (process.argv.includes("--spiegel")) await spiegelLauf(ctx, n);
  else if (process.argv.includes("--sweep")) await sweepLauf(ctx, n);
  else if (process.argv.includes("--klug")) await klugLauf(ctx, n);
  else if (process.argv.includes("--tune")) await tuneLauf(ctx, n);
  else await ligaLauf(ctx, n);
  cacheSichern();
  if (neuGeholt)
    console.log(`\n(${neuGeholt} PokéAPI-Antworten neu geholt und gecacht)`);
})();
