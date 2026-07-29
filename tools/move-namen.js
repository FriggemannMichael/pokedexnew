/* Pflegt js/app/move-names-de.js.

   Die PokéAPI liefert names[de] nur bis Generation 7 vollständig. Dieses
   Werkzeug findet die Lücken und holt die offiziellen deutschen Namen aus
   der Sprachtabelle der jeweiligen Bulbapedia-Seite (MediaWiki-API).

     node tools/move-namen.js              # prüfen: welche Lücken sind offen?
     node tools/move-namen.js --schreiben  # Tabelle neu erzeugen

   Prüfen dauert einige Minuten – es sind rund 950 Abfragen an die PokéAPI. */

const fs = require("fs");
const path = require("path");

const ZIEL = path.join(__dirname, "..", "js", "app", "move-names-de.js");
const { MOVE_NAMEN_DE } = require(ZIEL);

const BULBA = "https://bulbapedia.bulbagarden.net/w/api.php";
const KOPF = { "User-Agent": "pokedex-portfolio (Namensabgleich, selten)" };

const holen = async (url, kopf) => (await fetch(url, { headers: kopf })).json();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Alle Moves der PokéAPI, die keinen deutschen Namen mitbringen. */
async function luecken() {
  const index = await holen("https://pokeapi.co/api/v2/move?limit=2000");
  const offen = [];
  for (let i = 0; i < index.results.length; i += 20) {
    const teil = index.results.slice(i, i + 20);
    const daten = await Promise.all(teil.map((m) => holen(m.url)));
    daten.forEach((d) => {
      const de = (d.names || []).find((n) => n.language?.name === "de");
      if (!de) offen.push({ name: d.name, gen: d.generation?.name || "?" });
    });
  }
  return offen;
}

const bulbaTitel = (slug) =>
  slug
    .split("-")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ") + " (move)";

/** Der deutsche Name aus der Sprachtabelle einer Bulbapedia-Seite. */
function ausWikitext(text) {
  const zeile = text.match(/^\|de=(.+)$/m);
  if (!zeile) return null;
  const tt = zeile[1].match(/\{\{tt\|([^|}]+)/);
  const wert = (tt ? tt[1] : zeile[1]).replace(/''.*$/, "").trim();
  return wert || null;
}

async function bulbaName(slug) {
  const url = `${BULBA}?action=parse&page=${encodeURIComponent(bulbaTitel(slug))}&prop=wikitext&format=json`;
  const daten = await holen(url, KOPF);
  const text = daten?.parse?.wikitext?.["*"];
  return text ? ausWikitext(text) : null;
}

function tabelleSchreiben(eintraege) {
  const kopf = fs.readFileSync(ZIEL, "utf8").split("const MOVE_NAMEN_DE")[0];
  const zeilen = eintraege
    .map((e) => `  ${JSON.stringify(e.slug)}: ${JSON.stringify(e.de)},`)
    .join("\n");
  const fuss =
    '\n\n/* Export für die Unit-Tests (node --test); im Browser ohne Wirkung. */\n' +
    'if (typeof module !== "undefined" && module.exports) {\n' +
    "  module.exports = { MOVE_NAMEN_DE };\n}\n";
  fs.writeFileSync(ZIEL, `${kopf}const MOVE_NAMEN_DE = {\n${zeilen}\n};${fuss}`);
}

(async () => {
  const offen = await luecken();
  const fehlend = offen.filter((m) => !MOVE_NAMEN_DE[m.name]);
  console.log(
    `PokéAPI ohne deutschen Namen: ${offen.length}` +
      `   davon in der Tabelle: ${offen.length - fehlend.length}`,
  );
  if (!fehlend.length) return console.log("Keine Lücke offen.");
  console.log("offen:", fehlend.map((m) => m.name).join(", "));
  if (!process.argv.includes("--schreiben")) return;

  const eintraege = [];
  for (const m of offen) {
    const de = MOVE_NAMEN_DE[m.name] || (await bulbaName(m.name));
    if (de) eintraege.push({ slug: m.name, de });
    else console.log(`  kein deutscher Name gefunden: ${m.name}`);
    await pause(300);
  }
  tabelleSchreiben(eintraege);
  console.log(`\n${eintraege.length} Namen nach ${path.relative(".", ZIEL)} geschrieben.`);
})();
