# Backend-Plan (Django)

Diese Datei erklärt **einfach**, warum dieses Projekt ein Backend bekommt, wie
es aufgebaut ist und in welchen Schritten es entsteht. Sie ist bewusst für
Einsteiger geschrieben.

## Worum geht es?

Der Pokédex war bisher **reines Frontend**: Der Browser holt sich alle Daten
direkt von der öffentlichen [PokéAPI](https://pokeapi.co/). Das funktioniert,
hat aber Nachteile (viele wiederholte Anfragen, keine echten Nutzer-Accounts,
Daten liegen nur lokal im Browser).

Deshalb kommt ein **Django-Backend** dazu. Es sitzt zwischen Browser und
PokéAPI und übernimmt das Holen, Cachen und Speichern.

## Architektur (ganz einfach)

```
   Browser (Frontend, bleibt wie es ist)
        │   fragt JSON an  (HTTP)
        ▼
   Django-Backend  ───►  PokéAPI / KI-Provider
   • REST-API (Django REST Framework)   (nur das Backend
   • Datenbank (SQLite)                  redet nach außen)
   • API-Doku (Swagger unter /api/docs)
```

**Ein Satz pro Vorteil:**

- **Cachen:** Das Backend holt Daten einmal und liefert sie schnell aus →
  weniger Anfragen an die PokéAPI.
- **Speichern:** Team, Favoriten, Notizen, gespeicherte Teams, Orden und
  Battle-Historie landen in einer echten Datenbank statt nur im `localStorage`.
- **Doku:** Eine testbare API mit Swagger-Oberfläche – gut fürs Portfolio.

## Ordnerstruktur (Monorepo)

Frontend und Backend liegen im **gleichen Repo**:

```
pokedexnew/
├── (Frontend bleibt genau wo es ist)
├── backend/          ← das ganze Django lebt hier drin
│   ├── manage.py
│   ├── requirements.txt
│   └── config/       ← Django-Projekteinstellungen
│       └── ...
│   └── api/          ← unsere API-App (Endpoints)
└── docs/BACKEND.md   ← diese Datei
```

Das Frontend muss dafür **nicht** umgebaut werden.

## Tech-Stack (bewusst schlank gehalten)

| Baustein  | Wahl                           | Wofür                               |
| --------- | ------------------------------ | ----------------------------------- |
| Framework | Django + Django REST Framework | Web-Backend und REST-API            |
| Datenbank | SQLite (lokal)                 | Null-Setup zum Entwickeln           |
| API-Doku  | drf-spectacular (Swagger)      | API im Browser anschauen und testen |
| CORS      | django-cors-headers            | Frontend darf das Backend aufrufen  |

Login, PostgreSQL und Deployment kamen **später** – Schritt für Schritt, nicht
alles auf einmal. Inzwischen sind sie da: Login läuft über DRF-Token (nicht JWT),
Postgres kommt in Produktion über `DATABASE_URL`, lokal bleibt es bei SQLite.

## Die Phasen (Meilensteine auf GitHub)

| Meilenstein                   | Inhalt                                                 |
| ----------------------------- | ------------------------------------------------------ |
| **M1 – Backend-Gerüst**       | Django + DRF + Health-Endpoint + Swagger + diese Doku  |
| **M2 – Daten holen & cachen** | PokéAPI-Proxy + KI-Proxy von Node nach Django umziehen |
| **M3 – Login & Speichern**    | Accounts + Datenbank für Team/Favoriten/Notizen        |
| **M4 – Deployment**           | Env-Settings, Postgres, WhiteNoise, gunicorn + nginx   |

## Lokal starten (sobald M1 gebaut ist)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver
```

Dann im Browser:

- Health-Check: <http://127.0.0.1:8000/api/health/>
- API-Doku: <http://127.0.0.1:8000/api/docs/>

## Status

**M1 ist gebaut:** Django, Django REST Framework, Health-Endpoint,
Swagger/OpenAPI und CORS liegen unter `backend/`.

**M2 ist gebaut:** PokéAPI-Zugriff _und_ KI-Anfragen laufen jetzt komplett über
das Django-Backend.

Konkret hat sich dadurch geändert:

- Das Frontend spricht **nicht mehr direkt** mit der PokéAPI. Alle Zugriffe
  laufen über das Backend; `js/app/api.js` hält nur noch einen kleinen
  Fallback-Datensatz bereit, falls das Backend nicht läuft.
- Das **Nachladen der Detailseiten** ist ins Backend gewandert: Früher holte der
  Browser für die erste Seite 21 Ressourcen (1 Liste + 20 Details), heute
  genügt **eine** Anfrage an `/api/pokemon/`.
- Die **KI** ist von Node (`server.js`) nach Django gezogen, samt Rate-Limit
  (30 Anfragen pro Minute und IP). Inzwischen liegen dort auch die **Prompts**
  (`backend/api/prompts.py`): Das Frontend schickt nur noch Rohdaten an einen
  Endpoint je KI-Funktion (`backend/api/ai_views.py`) und bekommt fertigen Text
  bzw. fertiges JSON zurück. Fällt ein Anbieter aus, nimmt `backend/api/ai.py`
  automatisch den nächsten.
- Die alte Frontend-Transformationslogik (`createPokemonData`, Typ-Filter) ist
  entfallen – sie steckt jetzt in `backend/api/transform.py` und
  `backend/api/views.py`.

**Node ist damit fast weg:** `server.js` liefert nur noch die statischen Dateien
aus (Port 3000). Express-Zusatzpakete (`cors`, `dotenv`, `node-fetch`) sind
entfallen.

**M3 ist gebaut:** Token-Login (`/api/auth`), dazu Team, Favoriten, Notizen,
Presets, Orden und Kampfhistorie pro Konto in der Datenbank. Das Frontend gleicht
sie über `js/app/sync.js` ab; ohne Konto bleibt alles im `localStorage`. Details
dazu in [../backend/README.md](../backend/README.md).

**M4 ist gebaut:** Die Settings lesen ihre Werte aus der Umgebung
(`DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`,
`DJANGO_CSRF_TRUSTED_ORIGINS`), Postgres kommt über `DATABASE_URL`, die Statik
liefert WhiteNoise aus. Live läuft das Ganze unter
<https://pokedex.friggemann.eu> mit gunicorn hinter nginx – die Anleitung steht
in [../deploy/DEPLOY.md](../deploy/DEPLOY.md).

Docker und CI sind bewusst **nicht** Teil von M4 geblieben; deployt wird per
Anleitung auf einen eigenen Server.

## Beide Teile starten

```bash
# Terminal 1 – Backend (API, Cache, KI)
cd backend
.venv\Scripts\activate
python manage.py runserver        # http://127.0.0.1:8000

# Terminal 2 – Frontend
npm start                         # http://localhost:3000
```

Läuft das Backend nicht, fällt das Frontend automatisch auf die öffentliche
PokéAPI zurück. Die KI-Funktionen sind dann still deaktiviert.
