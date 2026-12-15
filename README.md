# GenreSense — Frontend

Клиент сервиса **«Определение жанра текста по лексическим маркерам»**.

Backend: https://github.com/viktoriatyugova-15/genresense-backend

---

## Стек

**Web (`genresense-react`):** React 18 + TypeScript + Vite + PWA

**Нативное (`genresense-tauri-frontend`):** Tauri + Rust + WKWebView (тот же React-код)

---

## Структура

```text
genresense-frontend/
├── genresense-react/              # Web-версия
│   ├── public/                    # default.jpg, default.mp4
│   └── src/
│       ├── api/client.ts          # HTTP-клиент (IP бэкенда)
│       ├── components/            # Общие компоненты
│       └── pages/                 # GenreListPage, GenreDetailPage, FeedPage
│
└── genresense-tauri-frontend/     # Нативное приложение (только native-ai)
    ├── src/                       # Тот же React + TabBar.tsx
    └── src-tauri/                 # Rust-ядро + tauri.conf.json + Info.plist

## Запуск

### Web
```bash
cd genresense-react
npm install && npm run dev
# http://localhost:3001

### Нативное приложение
```bash
cd genresense-tauri-frontend
npm install && npm run tauri build
open src-tauri/target/release/bundle/macos/GenreSense.app
# Размер: ~12.61 MiB

## ⚠️ IP локальной сети

В `src/api/client.ts` бэкенд задан сетевым IP (не `localhost`):

```typescript
const BACKEND_IP = '192.168.68.109';  // из `ifconfig | grep "inet " | grep -v 127.0.0.1`
const BACKEND_URL = `http://${BACKEND_IP}:8000/api`;

## Что реализовано

### 1. Пагинация и фильтрация
- Слайдеры «От / До» по частоте маркеров (0.00–1.00)
- Кнопка 🔍 применяет фильтр (без спама запросами)
- Пагинация с кнопками «‹ ›» и «Страница N из M»
- Запрос: `GET /api/genres?min_freq=...&max_freq=...&page=...&limit=20`

### 2. Лента (reels)
- Полноэкранное видео (autoplay, loop, muted)
- Снизу: название, описание, `EN: short_desc_en`, частота/длина
- Справа: ♥ лайк (гостевой → alert), ℹ «Подробнее», ↓ «Ещё»
- Источник: `GET /api/feed` (Redis-лента на 100 ID)

### 3. CLIP-поиск (только `native-ai`)
- Загрузка фото → `POST /api/clip-search`
- Топ-5 карточек с score (♥ XX%), сортировка по убыванию
- Порог 0.05, TopK=5 (подбор: см. backend README)

### 4. TabBar
- Две вкладки: «⊞ Плитка» / «▤ Лента»
- Переключение без перезагрузки

### 5. Переход в «Подробнее»
- Клик на карточку → полное описание + кнопка «← Назад»

## Сетевое взаимодействие

### Порт приложения
Ephemeral (динамический), назначается ОС при запуске.

**Как найти:**
```bash
# Лог uvicorn
INFO:  192.168.68.109:59920 - "GET /api/genres?... HTTP/1.1" 200 OK
# 59920 = порт приложения, 8000 = бэкенд

# Wireshark (lo0)
sudo tcpdump -i lo0 -nn port 8000

# lsof (привязка к процессу)
pgrep -fl GenreSense
lsof -nP -p <PID> -i