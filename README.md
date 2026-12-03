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
npx prisma db push
npm run dev

## Technologien
- Next.js 16
- TypeScript
- Tailwind CSS
- Prisma + SQLite
- TanStack Query
- vlrggapi (lokaler Python-Scraper)
