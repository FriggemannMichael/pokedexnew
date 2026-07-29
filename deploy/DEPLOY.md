# Deployment — pokedex.friggemann.eu

Anleitung, um den Pokédex auf **Server 2** (`91.98.232.133`) live zu bringen.
Ziel: **https://pokedex.friggemann.eu/**, online spielbar, mit dauerhaften Konten.

## So ist es verdrahtet

```
Cloudflare ──▶ nginx (Server 2, TLS via Let's Encrypt)
                ├─ /                     → statisches Frontend aus /var/www/pokedex.friggemann.eu
                └─ /api  /admin  /static → proxy 127.0.0.1:8200  (gunicorn, systemd-Service "pokedex")
                                             gunicorn → Django (WhiteNoise für Admin-Statik)
                                                        Django → Host-Postgres 16 (DATABASE_URL)
```

Frontend und Backend liegen auf **derselben Origin**, deshalb ruft das Frontend
relativ `/api/...` – kein CORS nötig.

## Voraussetzungen (auf Server 2 schon vorhanden)

- nginx (liefert bereits die anderen friggemann.eu-Seiten aus)
- PostgreSQL 16 auf dem Host (`localhost:5432`)
- certbot (wie bei den übrigen Subdomains)
- DNS: `pokedex.friggemann.eu` zeigt schon über Cloudflare auf Server 2

Fehlt nur: `python3-venv` / `python3-pip` (falls nicht da: `apt install python3-venv python3-pip`).

Die folgenden Pfade sind Annahmen; passe sie an, wenn du woanders ablegst:
- Repo: `/opt/pokedex` · venv: `/opt/pokedex/.venv` · `.env`: `/opt/pokedex/.env`
- Frontend-Webroot: `/var/www/pokedex.friggemann.eu`

---

## Schritt für Schritt

### 0. Einloggen

```bash
ssh -i C:\Dev\hekate-tattoo\y root@91.98.232.133
```

### 1. Code holen

```bash
mkdir -p /opt/pokedex && cd /opt/pokedex
git clone https://github.com/FriggemannMichael/pokedexnew.git .
# (oder: git pull, wenn schon geklont)
```

### 2. Python-Umgebung

```bash
cd /opt/pokedex
python3 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r backend/requirements.txt
```

### 3. Postgres-Datenbank + Benutzer anlegen

```bash
sudo -u postgres psql <<'SQL'
CREATE DATABASE pokedex;
CREATE USER pokedex WITH PASSWORD 'HIER-EIN-STARKES-PASSWORT';
ALTER ROLE pokedex SET client_encoding TO 'utf8';
ALTER ROLE pokedex SET default_transaction_isolation TO 'read committed';
GRANT ALL PRIVILEGES ON DATABASE pokedex TO pokedex;
\c pokedex
GRANT ALL ON SCHEMA public TO pokedex;
SQL
```

### 4. Secrets in `/opt/pokedex/.env`

Neuen Secret Key erzeugen:

```bash
/opt/pokedex/.venv/bin/python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
```

`.env` anlegen (Vorlage: `.env.example`), mindestens:

```env
DJANGO_SECRET_KEY=<der eben erzeugte Key>
DJANGO_DEBUG=False
# localhost/127.0.0.1 mit drin, damit lokale Health-Checks (Schritt 7) 200 geben
DJANGO_ALLOWED_HOSTS=pokedex.friggemann.eu,localhost,127.0.0.1
DJANGO_CSRF_TRUSTED_ORIGINS=https://pokedex.friggemann.eu
DATABASE_URL=postgres://pokedex:HIER-EIN-STARKES-PASSWORT@localhost:5432/pokedex

# KI-Provider (mindestens einer, sonst sind nur die KI-Funktionen aus)
GROQ_API_KEY=...
AI_PROVIDER=
```

> Django liest diese `.env` selbst (python-dotenv). Sie liegt **eine Ebene über**
> `backend/`, also unter `/opt/pokedex/.env`. Niemals committen (steht in `.gitignore`).

### 5. Datenbank füllen + Statik sammeln

```bash
cd /opt/pokedex/backend
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py namen_laden        # deutsche Pokémon-Namen (dauert einige Minuten)
../.venv/bin/python manage.py collectstatic --noinput
../.venv/bin/python manage.py createsuperuser    # für /admin
```

### 6. Frontend in den Webroot kopieren

```bash
mkdir -p /var/www/pokedex.friggemann.eu
rsync -a --delete \
  /opt/pokedex/index.html \
  /opt/pokedex/js \
  /opt/pokedex/assets \
  /var/www/pokedex.friggemann.eu/
chown -R www-data:www-data /var/www/pokedex.friggemann.eu
```

### 7. gunicorn als systemd-Service

```bash
cp /opt/pokedex/deploy/pokedex.service /etc/systemd/system/pokedex.service
systemctl daemon-reload
systemctl enable --now pokedex
systemctl status pokedex        # sollte "active (running)" zeigen
```

Schneller Eigentest (Backend direkt, ohne nginx):

```bash
curl http://127.0.0.1:8200/api/health/     # -> {"status":"ok"}
```

### 8. nginx-vHost

```bash
cp /opt/pokedex/deploy/nginx-pokedex.friggemann.eu.conf \
   /etc/nginx/sites-available/pokedex.friggemann.eu
ln -sf /etc/nginx/sites-available/pokedex.friggemann.eu \
       /etc/nginx/sites-enabled/pokedex.friggemann.eu
```

> Falls dort noch der alte statische vHost aktiv ist: den alten Symlink in
> `sites-enabled/` entfernen, bevor du neu lädst.

Noch **nicht** neu laden – erst das Zertifikat (Schritt 9), sonst scheitert
`nginx -t` an der fehlenden `ssl_certificate`-Datei.

### 9. TLS-Zertifikat (Let's Encrypt)

> **Hinweis:** Auf Server 2 lief der Live-Deploy mit einem **wiederverwendeten**
> Zertifikat (`/etc/letsencrypt/live/join.friggemann.eu/…`), weil hinter
> Cloudflare bereits HTTPS terminiert. Dann entfällt dieser Schritt – im vHost
> einfach den vorhandenen Zertifikatspfad eintragen. Ein **eigenes** Zertifikat
> holst du so:

```bash
certbot --nginx -d pokedex.friggemann.eu
```

certbot holt das Zertifikat und trägt die Pfade in den vHost ein.

> **Cloudflare-Stolperfalle:** Steht die orange Wolke an, kann die HTTP-01-Challenge
> die Origin nicht erreichen. Dann in Cloudflare den DNS-Eintrag `pokedex` kurz auf
> **„DNS only"** (graue Wolke) stellen, `certbot` laufen lassen, danach wieder auf
> Proxy. Cloudflare-SSL-Modus: **Full (strict)**.

Zum Schluss:

```bash
nginx -t && systemctl reload nginx
```

---

## Fertig – Prüfen

```bash
curl -s https://pokedex.friggemann.eu/api/health/     # -> {"status":"ok"}
```

Im Browser https://pokedex.friggemann.eu/ öffnen:
- Startseite lädt, Pokédex zeigt echte (gecachte) Daten
- Registrieren → Anmelden funktioniert
- **Persistenz-Test:** Konto anlegen, dann `systemctl restart pokedex`, erneut
  anmelden → Team/Favoriten noch da (liegt in Postgres, nicht flüchtig)

## Später aktualisieren (Redeploy)

> **Vorher:** die `?v=`-Marke in `index.html` hochzählen (einmal für alle
> Dateien, z. B. `?v=20260729` → `?v=20260730`). Cloudflare cacht `.js` und
> `.css` sonst nach eigenem Standard weiter und liefert alte Dateien neben
> neuen aus — beim Umzug der Liga-Daten kam so das alte `battle-data.js`
> zusammen mit dem neuen `gym-leaders.js` an, beide deklarierten
> `GYM_LEADERS`, und der Kampf war live kaputt. `index.html` selbst cacht
> Cloudflare nicht (`cf-cache-status: DYNAMIC`), die neue Marke greift also
> sofort.

```bash
cd /opt/pokedex && git pull
.venv/bin/pip install -r backend/requirements.txt          # nur bei neuen Deps
cd backend
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py collectstatic --noinput
# Frontend erneut spiegeln:
rsync -a --delete /opt/pokedex/index.html /opt/pokedex/js /opt/pokedex/assets /var/www/pokedex.friggemann.eu/
systemctl restart pokedex
```

## Fehlersuche

- `journalctl -u pokedex -n 50 --no-pager` – Backend-Logs (gunicorn)
- `systemctl status pokedex` – läuft der Service?
- 502 im Browser → gunicorn läuft nicht / falscher Port; Schritt 7 prüfen
- 400 „Bad Request" → `DJANGO_ALLOWED_HOSTS` passt nicht zur Domain
- Statik im Admin fehlt → `collectstatic` vergessen (Schritt 5)

## Sicherheits-Einordnung (bewusste Abwägungen)

- **Login-Token im `localStorage`**: bewusst einfach gehalten (XSS-sensibel).
  Für ein Portfolio-Lernprojekt ok; kein Session-Cookie-Umbau geplant.
- **KI-Rate-Limit** 30 Anfragen/min pro IP (`backend/api/throttling.py`) verhindert,
  dass eine offene Seite das API-Guthaben leerläuft.
- **KI-Keys** liegen nur in der Server-`.env`, nie im Frontend.
- `DEBUG=False`, `SECRET_KEY` aus der Umgebung, `ALLOWED_HOSTS` gesetzt,
  Cookies `Secure` – Standard-Härtung für den Live-Betrieb.
