# Pokédex New

Pokédex New ist ein Pokédex mit **Team-Builder**, **Liga-Modus** und einem
**Kampfsystem**, das mit der Schadensformel der Spiele rechnet. Nutzer stellen
ein Team aus sechs Pokémon zusammen, treten gegen acht Arenen und den Champ an
und sammeln dabei Orden. Als Gegner können auch die Teams anderer Trainer
antreten.

Das Projekt besteht aus einem Vanilla-JS-Frontend und einem Django-REST-Backend.
Das Backend cached die [PokéAPI](https://pokeapi.co/), spricht die KI-Provider
an und speichert mit Konto Team, Favoriten, Presets, Orden und Kampfhistorie in
der Datenbank. Ohne Konto liegen dieselben Daten im `localStorage` des Browsers.

## Setup

Frontend und Backend laufen getrennt, also in zwei Terminals.

Frontend-Abhängigkeiten installieren und den Express-Server starten:

```bash
npm install
npm start
```

Das Frontend läuft dann auf `http://localhost:3000`.

Für das Backend eine virtuelle Umgebung anlegen und aktivieren:

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:

```bash
.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Abhängigkeiten installieren:

```bash
pip install -r requirements.txt
```

Migrationen anwenden:

```bash
.venv\Scripts\python.exe manage.py migrate
```

Einen Admin-Benutzer anlegen (optional, für den Django-Admin):

```bash
.venv\Scripts\python.exe manage.py createsuperuser
```

Den Entwicklungsserver starten:

```bash
.venv\Scripts\python.exe manage.py runserver
```

Das lokale Backend erreichst du unter `http://127.0.0.1:8000/`, die Swagger-UI
unter `http://127.0.0.1:8000/api/docs/` und den Django-Admin unter
`http://127.0.0.1:8000/admin/`.

Läuft das Backend nicht, fällt das Frontend auf einen kleinen
PokéAPI-Fallback zurück; die KI-Funktionen sind dann deaktiviert.

## Live-Demo

Eine laufende Instanz liegt unter **<https://pokedex.friggemann.eu>**. Dort
liefert nginx das Frontend aus, `/api/`, `/admin/` und `/static/` gehen an
gunicorn auf `127.0.0.1:8200`. Frontend und Backend teilen also einen Origin,
CORS ist im Betrieb nicht nötig.

## Screenshots

| Pokédex                                          | Team                                   |
| ------------------------------------------------ | -------------------------------------- |
| ![Pokédex](./assets/screenshots/dex-desktop.png) | ![Team](./assets/screenshots/team.png) |

| Liga                                   | Detailkarte                                           |
| -------------------------------------- | ----------------------------------------------------- |
| ![Liga](./assets/screenshots/liga.png) | ![Detailkarte](./assets/screenshots/detail-sheet.png) |

Auf dem Handy:

![Mobil](./assets/screenshots/mobile.png)

Die Bilder entstehen mit Playwright aus der laufenden App
(`npm run screenshots`, Backend muss laufen).

## Features

- **Pokédex** — Suche über den ganzen Dex (fehlende Treffer werden nachgeladen),
  Typ-Filter mit allen 18 Typen, Detailkarte mit Stats, Entwicklung und
  Attacken.
- **Team-Builder** — sechs Slots direkt aus dem Dex, Professor-Eich-Rat
  (optional per KI), Team-Presets speichern, laden und löschen.
- **Liga** — acht Arenen in fester Reihenfolge plus Champ, Orden pro Sieg. Der
  Spieler kämpft immer auf Level 50, die Liga wächst ihm von Level 25 bis 60
  entgegen.
- **Kampfsystem** — die klassische Schadensformel mit STAB, Typ-Effektivität,
  Volltreffern, Streuung und Statusstufen von -6 bis +6. Auto-Modus als
  Standard, Attacken auf Wunsch selbst wählen.
- **Trainer-Duelle** — die echten Teams anderer Nutzer als Gegner, dazu eine
  Rangliste.
- **Konto und Sync** — Token-Login; Team, Favoriten, Presets, Orden und Kämpfe
  liegen geräteübergreifend in der Datenbank.
- **KI-Funktionen** — Team-Analyse, Arena-Strategie, Arenaleiter-Sprüche und
  Kampfkommentare. Die Provider werden ausschließlich vom Backend angesprochen,
  API-Keys tauchen nie im Frontend auf.

Der vollständige Feature-Katalog steht in [FEATURES.md](./FEATURES.md), die
komplette Endpoint-Tabelle in [backend/README.md](./backend/README.md).

## Tech-Stack

- HTML5 und CSS3 für Layout, Karten, Modals und die Kampf-Oberfläche
- JavaScript ES6+ ohne Framework und ohne Build-Schritt
- Node.js mit Express 5 für die statische Auslieferung im lokalen Betrieb
- Django 6 und Django REST Framework mit Token-Authentifizierung
- SQLite lokal, Postgres im Betrieb (über `DATABASE_URL`)
- gunicorn und WhiteNoise für den Serverbetrieb
- drf-spectacular für Swagger-UI und OpenAPI-Schema
- ESLint und Prettier fürs Frontend, `node --test` und Djangos Test-Runner für
  die Tests
- Playwright für die Screenshots, Lighthouse für Messungen

## Konto und Authentifizierung

Ein Konto ist optional. Ohne Anmeldung funktioniert die App vollständig, die
Daten bleiben aber im `localStorage` des jeweiligen Browsers. Mit Konto wandern
Team, Favoriten, Presets, Orden und Kampfhistorie in die Datenbank und stehen
auf jedem Gerät bereit.

Registrierung und Login geben einen Token zurück, den authentifizierte
Anfragen im Header mitschicken:

```text
Authorization: Token <dein-token>
```

## Konfiguration

Die `.env` liegt im Projektwurzelverzeichnis und wird vom Django-Backend
gelesen ([backend/config/settings.py](./backend/config/settings.py)). Der
Express-Server nimmt daraus nur `PORT`. Die KI-Keys verlassen den Server nie.

```env
GROQ_API_KEY=your-groq-api-key
MISTRAL_API_KEY=your-mistral-api-key
GEMINI_API_KEY=your-gemini-api-key
OPENROUTER_API_KEY=your-openrouter-api-key
AI_PROVIDER=          # wer zuerst gefragt wird; leer = groq
PORT=3000
```

Antwortet der gewählte Provider nicht, nimmt das Backend den nächsten Anbieter
mit Key. Ein Key ist nur für die KI-Funktionen nötig — Pokédex, Team, Liga und
Kampf laufen ohne. Für den Serverbetrieb kommen `DJANGO_SECRET_KEY`,
`DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS` und
`DATABASE_URL` hinzu. Ohne sie greifen lokal DEBUG-Fallback und SQLite. Das
vollständige Beispiel steht in [.env.example](./.env.example).

## Projektstruktur

- `index.html` — Grundlayout und die feste Ladereihenfolge der Frontend-Skripte
- `js/app/` — Frontend-Logik als klassische Skripte mit gemeinsamem Scope
  (`grid.js`, `sheet.js`, `team.js`, `liga.js`, `battle*.js`, `auth.js`,
  `sync.js`, `eich.js`)
- `assets/css/design/` — Styles des abgenommenen Designs (Shell, Dex, Team,
  Sheet, Kampf, Intro, Footer)
- `assets/screenshots/` — die Bilder aus diesem README
- `server.js` — Express-Server für die statische Auslieferung
- `backend/config/` — Django-Projektkonfiguration
- `backend/api/` — Cache (`pokeapi.py`, `transform.py`), Auth (`auth_views.py`),
  Konto-Daten (`team_views.py`, `collection_views.py`, `preset_views.py`,
  `badge_views.py`, `battle_views.py`, `trainer_views.py`) und KI (`ai.py`,
  `ai_views.py`, `prompts.py`)
- `test/` — Frontend-Unit-Tests für `node --test`
- `tools/capture-screenshots.js` — Playwright-Skript für die Screenshots
- `deploy/` — nginx-vHost, systemd-Unit und die Deployment-Anleitung
- `docs/` — Architektur und Plan des Backends

## Tests und Checks

Frontend-Tests laufen mit Node:

```bash
npm test
```

Linter und Format-Prüfung:

```bash
npm run lint
npm run format:check
```

Backend-Tests und Djangos eigene Checks:

```bash
.venv\Scripts\python.exe manage.py test api
.venv\Scripts\python.exe manage.py check
```

Die Frontend-Tests decken bisher nur die Kampf-Logik ab. Das Backend hat eine
eigene Suite für Konten, Presets, Orden, Kämpfe, Trainer und Namen.

## Wie Cache und KI-Bremse arbeiten

Die PokéAPI-Antworten liegen sieben Tage im Django-Cache
(`POKEAPI_CACHE_TTL_DAYS`). `/api/pokemon/` holt Liste und alle 20 Detailseiten
parallel und liefert sie fertig aufbereitet — eine Anfrage statt 21.

Der KI-Proxy ist auf 30 Anfragen pro Minute und IP begrenzt
([backend/api/throttling.py](./backend/api/throttling.py)), damit eine einzelne
Seite das Guthaben eines API-Keys nicht leerlaufen lässt.

## Deployment

Der Live-Betrieb ist Schritt für Schritt in
[deploy/DEPLOY.md](./deploy/DEPLOY.md) dokumentiert: gunicorn als
systemd-Service, nginx als Reverse-Proxy mit Zertifikat, Postgres als Datenbank
und WhiteNoise für die Statik. Der Express-Server läuft dort nicht mit; nginx
liefert das Frontend direkt aus.

## Weitere Doku

- [FEATURES.md](./FEATURES.md) — vollständiger Feature-Katalog und
  Modul-Übersicht des Frontends
- [backend/README.md](./backend/README.md) — Backend-Setup und komplette
  Endpoint-Tabelle
- [docs/BACKEND.md](./docs/BACKEND.md) — Architektur und Meilensteine des
  Backends
- [deploy/DEPLOY.md](./deploy/DEPLOY.md) — Deployment auf einen eigenen Server
- [.env.example](./.env.example) — Beispielkonfiguration

## Repository-Hygiene

Die lokale Datenbank `backend/db.sqlite3` ist von Git ignoriert und gehört nicht
ins Repository. Ebenfalls nicht versioniert:

- `.env`
- `.venv/` und `node_modules/`
- `backend/db.sqlite3` samt `-wal`/`-shm`
- `backend/staticfiles/`
- Log-Dateien und lokale Editor-Einstellungen

## Lizenz

Zu Lernzwecken entstanden. Pokémon und die zugehörigen Marken gehören Nintendo,
Game Freak und The Pokémon Company. Die Pokémon-Daten stammen aus der PokéAPI.
