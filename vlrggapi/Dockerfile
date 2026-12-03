FROM python:3.11-slim

WORKDIR /vlrggapi

COPY requirements.txt .
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc build-essential curl \
    && pip install --no-cache-dir -r requirements.txt \
    && apt-get purge -y --auto-remove gcc build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY . .

# Im Container auf allen Interfaces lauschen; der Port wird in compose nur lokal veröffentlicht
ENV HOST=0.0.0.0

CMD ["python", "main.py"]
HEALTHCHECK --interval=5s --timeout=3s CMD curl --fail http://127.0.0.1:3001/health || exit 1
