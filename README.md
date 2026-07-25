# Pokédex New

![Pokémon](https://img.shields.io/badge/Pok%C3%A9mon-Pok%C3%A9dex-ffcb05?style=for-the-badge&logo=pokemon&logoColor=2a75bb)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-f7df1e?style=for-the-badge&logo=javascript&logoColor=111)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=fff)
![Django](https://img.shields.io/badge/Django-REST%20Framework-092e20?style=for-the-badge&logo=django&logoColor=fff)

**Full-Stack-Pokédex mit Team-Builder, Liga-Modus, echtem Kampfsystem und serverseitiger KI.** Vanilla-JS-Frontend, Django-REST-Backend.

![Pokédex Desktop](./assets/screenshots/dex-desktop.png)

---

Der Browser bekommt seine Pokémon-Daten nicht direkt von der [PokéAPI](https://pokeapi.co/), sondern über ein Django-Backend, das die Antworten cached, die KI-Anfragen bündelt und mit Konto Team, Favoriten, Presets, Orden und Kampfhistorie in einer echten Datenbank hält. Ohne Konto läuft alles genauso, nur bleiben die Daten lokal im `localStorage`.

Zwei Details, auf die ich stolz bin: das Kampfsystem rechnet mit einer **echten Schadensformel** (STAB, Typ-Effektivität, Volltreffer, Statusstufen), und die **KI-Keys tauchen nie im Frontend auf** – jeder Provider wird ausschließlich vom Backend angesprochen.

## Was das Projekt kann

- **Pokédex** – Suche über den ganzen Dex, Typ-Filter mit allen 18 Typen, Detailkarte mit Stats, Entwicklung und Attacken
- **Team-Builder** – sechs Slots direkt aus dem Dex, Professor-Eich-Rat (optional per KI), Team-Presets speichern/laden/löschen
- **Liga** – acht Arenen in fester Reihenfolge plus Champ, Orden sammeln, steigende Level
- **Kampfsystem** – Arena-Kämpfe mit echter Schadensformel; Auto-Modus als Standard oder Attacken selbst wählen
- **Trainer-Duelle** – echte Teams anderer Nutzer als Gegner, plus Rangliste
- **Konto & Sync** – Token-Login; Team, Favoriten, Presets, Orden und Kämpfe geräteübergreifend in der Datenbank

Die vollständige Feature-Liste steht in [FEATURES.md](./FEATURES.md).

## Screenshots

| Detailkarte | Team |
| --- | --- |
| ![Detailkarte](./assets/screenshots/detail-sheet.png) | ![Team](./assets/screenshots/team.png) |

| Liga | Mobile |
| --- | --- |
| ![Liga](./assets/screenshots/liga.png) | ![Mobile](./assets/screenshots/mobile.png) |

Die Screenshots entstehen mit Playwright aus der laufenden App (`npm run screenshots`, Backend muss laufen).

## Architektur

Frontend und Backend laufen getrennt. Der Express-Server liefert nur die statischen Dateien aus; alle Daten holt der Browser per REST vom Django-Backend, das als **Cache**, **KI-Proxy** und **Konto-Speicher** dient.

```mermaid
flowchart LR
  B[Browser<br/>Vanilla-JS-Frontend] -->|statische Dateien| E[Express · :3000]
  B -->|REST / JSON| D[Django + DRF · :8000]
  D -->|Cache 7 Tage| P[(PokéAPI)]
  D -->|Prompt + Key| AI[KI-Provider<br/>Groq · Mistral · Gemini · OpenRouter]
  D --> DB[(SQLite<br/>Konten · Team · Kämpfe)]
```

Der Endpoint `/api/pokemon/` nimmt dem Browser Arbeit ab: Er holt Liste **und** alle 20 Detailseiten parallel und liefert sie fertig aufbereitet – eine Anfrage statt 21.

## API-Überblick

Ein Auszug der Kern-Endpoints – die vollständige Tabelle steht in [backend/README.md](./backend/README.md):

```text
GET  /api/pokemon/?offset=0&limit=20     # eine Seite fertiger Pokémon (aus dem Cache)
GET  /api/pokemon/by-type/{typ}/         # gefiltert auf einen Typ
GET  /api/pokemon/names/                 # deutsche Namen für die Suche
POST /api/auth/login                     # Token-Login
POST /api/ai/team-advice                 # Professor Eichs Rat (KI im Backend)
GET  /api/team                           # Team des angemeldeten Nutzers
```

## Tech-Stack

| Technologie | Verwendung |
| --- | --- |
| HTML5 / CSS3 | Struktur, responsives Layout, Karten-, Modal- und Battle-UI |
| JavaScript ES6+ | Frontend-Logik (`js/app/*`, klassische Skripte mit gemeinsamem Scope) |
| Node.js / Express | Statische Auslieferung des Frontends |
| Django + DRF | Backend: PokéAPI-Cache, Token-Auth, Konto-Daten, KI-Proxy |
| SQLite | Lokale Datenbank für Konten und Nutzerdaten |
| PokéAPI | Pokémon-Daten, Typen, Stats und Sprites (über den Backend-Cache) |
| Groq / Mistral / Gemini / OpenRouter | Optionale KI-Provider für Analyse und Strategie |

## Schnellstart

Frontend und Backend laufen in zwei Terminals.

```bash
# Frontend (Terminal 1)
npm install
npm start                     # http://localhost:3000
```

```powershell
# Backend (Terminal 2, einmalig einrichten)
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver    # http://127.0.0.1:8000
```

Läuft das Backend nicht, fällt das Frontend auf einen kleinen PokéAPI-Fallback zurück; die KI-Funktionen sind dann still deaktiviert.

## Konfiguration

Die KI-Konfiguration gehört komplett dem Backend. `backend/config/settings.py` liest die `.env` aus dem Projektwurzelverzeichnis; nur dort werden die Keys benutzt. Der Express-Server liest daraus ausschließlich `PORT`.

```env
GROQ_API_KEY=your-groq-api-key
MISTRAL_API_KEY=your-mistral-api-key
GEMINI_API_KEY=your-gemini-api-key
OPENROUTER_API_KEY=your-openrouter-api-key
AI_PROVIDER=          # wer zuerst gefragt wird; leer = groq
PORT=3000
```

Mindestens ein Key ist nur nötig, wenn KI-Funktionen genutzt werden sollen. Pokédex, Team und Kampf laufen ohne KI-Key. Vollständiges Beispiel: [.env.example](./.env.example).

## Projektstruktur

| Bereich | Zweck |
| --- | --- |
| `index.html` | Grundlayout und feste Ladereihenfolge der Frontend-Skripte |
| `js/app/*` | Frontend-Logik: klassische Skripte mit gemeinsamem globalem Scope |
| `server.js` | Express-Server für die statische Auslieferung |
| `assets/css/design/*` | Styles des abgenommenen Designs (Shell, Dex, Team, Sheet, Kampf, Intro, Footer) |
| `backend/` | Django-Backend: PokéAPI-Cache, Auth, Konto-Daten, KI-Endpoints |
| `test/*` | Frontend-Unit-Tests (`node --test`) |
| `tools/capture-screenshots.js` | Playwright-Skript für die README-Screenshots |

## Dokumentation

- [FEATURES.md](./FEATURES.md) – vollständiger Feature-Katalog inklusive Modul-Übersicht des Frontends
- [backend/README.md](./backend/README.md) – Backend-Setup, komplette Endpoint-Tabelle und wie Cache, KI und Auth funktionieren
- [.env.example](./.env.example) – Beispielkonfiguration (KI-Keys fürs Backend, Port des Frontend-Servers)

## Status & Roadmap

Lern- und Portfolioprojekt. Das Backend ist in Meilensteinen entstanden: **M1** (Gerüst), **M2** (PokéAPI- und KI-Proxy) und **M3** (Login, Konto-Daten, Sync) sind fertig. Als Nächstes steht **M4 – DevSecOps** an: env-basierte Settings, Deployment und CI.

Bekannte Einschränkungen:

- Notizen sind im Backend-Datenmodell vorhanden, im Frontend aber noch nicht als UI ausgebaut.
- Die Frontend-Tests decken bisher nur die Kampf-Logik ab; das Backend hat eine eigene Suite (`python manage.py test api`).
- Das Backend läuft lokal mit SQLite und Entwickler-Settings; die Deployment-Härtung ist Teil von M4.

## Lizenz

Zu Lernzwecken entstanden. Pokémon und zugehörige Marken gehören Nintendo, Game Freak und The Pokémon Company. Die Pokémon-Daten stammen aus der PokéAPI.
