# MyCafeCloud SaaS

Vue 3 + Vite asosidagi SaaS boshqaruv paneli.

## Local

```bash
npm install
npm run dev
```

API bazasi `.env` orqali boshqariladi:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

## Docker

1. `.env.example` dan nusxa oling:

```bash
cp .env.example .env
```

2. Backend API manzilini kiriting:

```env
VITE_API_BASE_URL=http://host.docker.internal:8080/api
```

3. Konteynerni ishga tushiring:

```bash
docker compose up --build -d
```

Sahifa default holatda `http://localhost:4173` da ochiladi.
