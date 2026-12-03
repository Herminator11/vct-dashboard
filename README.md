# VCT Dashboard

Ein Valorant Champions Tour Dashboard gebaut mit Next.js, Prisma und der vlrggapi.

## Voraussetzungen

- Node.js 18+
- Python 3.11+
- npm

## Installation & Start

### 1. Repository klonen
git clone https://github.com/Herminator11/vct-dashboard.git
cd vct-dashboard

### 2. vlrgg API starten (Terminal 1)
cd vlrggapi
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --port 8000

### 3. Frontend starten (Terminal 2)
cd frontend
npm install
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env.local
npx prisma generate
npx prisma migrate deploy
npm run dev

Wer die Datenbank früher mit `npx prisma db push` angelegt hat, führt vor `migrate deploy` einmal `npx prisma migrate resolve --applied 20260606085158_init_users_and_favorites` aus.

Beim allerersten Start lädt das Frontend die Teamliste aller VCT-2027-Events von vlr.gg. Das dauert einige Minuten; bis dahin zeigt die Teamseite „wird geladen“. Danach wird die Liste im Hintergrund alle 6 Stunden aufgefrischt.

## Tests
cd vlrggapi && pytest -q
cd frontend && npm test

## Technologien
- Next.js 16
- TypeScript
- Tailwind CSS
- Prisma + SQLite
- TanStack Query
- vlrggapi (lokaler Python-Scraper)
