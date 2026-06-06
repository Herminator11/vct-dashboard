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
python main.py
# Läuft auf http://127.0.0.1:8000

### 3. Frontend starten (Terminal 2)
cd frontend
npm install
npx prisma generate
npx prisma db push
npm run dev
# Läuft auf http://localhost:3000

## Technologien
- Next.js 16
- TypeScript
- Tailwind CSS
- Prisma + SQLite
- TanStack Query
- vlrggapi (lokaler Python-Scraper)
