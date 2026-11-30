# 🚇 SMART METRO AI

**AI-powered metro yo'lovchilarni monitoring va bashorat qilish platformasi**

Hackathon MVP — Toshkent Metro uchun sun'iy intellektga asoslangan stansiya monitoring tizimi.

> ⚠️ Bu hackathon prototipi. Haqiqiy metro infratuzilmasiga ulanmagan. Barcha bashoratlar TAJRIBAVIY.

---

## 📋 Modullar

| # | Modul | Tavsif |
|---|-------|--------|
| 1 | **Yo'lovchi aniqlash** | YOLO + ByteTrack orqali real-time odamlarni aniqlash va kuzatish |
| 2 | **Kirish/Chiqish sanash** | Virtual chiziq orqali yo'nalishli sanash, jitter himoyasi |
| 3 | **Eshik yaqinlashish** | Harakat tahlili — STATIONARY, MOVING_TOWARD_DOOR, NEAR_DOOR |
| 4 | **Tushish bashorati** | Qoidalarga asoslangan tajribaviy bashorat (EXPERIMENTAL) |
| 5 | **Stansiya monitori** | 5 vagonli to'liq ekran displey, rang kodlari |
| 6 | **Simulyatsiya** | Demo rejim — qo'lda kirish/chiqish/yaqinlashish |

---

## 🛠 Texnologiyalar

**Backend:**
- Python 3.12+ / FastAPI / WebSocket
- OpenCV + Ultralytics YOLO (yolo11n)
- ByteTrack (supervision kutubxonasi)
- Pydantic / SQLite / pytest

**Frontend:**
- React 19 + TypeScript + Vite
- Tailwind CSS
- WebSocket real-time yangilanish
- React Router

---

## 🚀 O'rnatish va ishga tushirish

### Statik kamera demosini Vercel'ga deploy qilish

**Root Directory** uchun `frontend`, **Framework Preset** uchun `Vite`,
**Build Command** uchun `npm run build` va **Output Directory** uchun `dist`
tanlang. `/camera` demo videolarni va oldindan hisoblangan YOLO natijalarini
`frontend/public/camera-demo` papkasidan yuklaydi. Environment Variables talab qilinmaydi.

Demo videolari o‘zgarsa, Python muhiti o‘rnatilgan holda loyiha ildizidan
`PYTHONPATH=backend:shared .venv/bin/python scripts/build_camera_demo.py` buyrug‘ini
ishga tushiring. Keyin `.venv/bin/python scripts/optimize_camera_videos.py` buyrug‘i
bilan videolarni siqing, MP4 fast-start tartibiga o‘tkazing va poster kadrlarini
yarating. Yangilangan demo fayllarini commit qiling.

### Frontend va backendni bitta servisga deploy qilish

Render'da **New → Web Service** orqali `main` branchini tanlang. **Language**
maydonida `Docker`ni tanlang, **Root Directory** maydonini bo‘sh qoldiring,
**Dockerfile Path** uchun `./Dockerfile` va **Health Check Path** uchun `/health`
kiriting. Docker React interfeysi, FastAPI, YOLO modeli va demo videolarni
bitta servisga joylaydi. Saytni Render bergan URL orqali oching. `/camera` statik
demoni ko‘rsatadi. FastAPI video oqimi `/api/video/feed` orqali mavjud.

### 1. Backend o'rnatish
```bash
cd ~/Desktop/hackthon_1
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### 2. Backend ishga tushirish (port 8000)
```bash
source .venv/bin/activate
PYTHONPATH=backend:shared uvicorn app.main:app --port 8000 --app-dir backend
```

### 3. Frontend o'rnatish
```bash
cd frontend
npm install
```

### 4. Frontend ishga tushirish (port 5181)
```bash
cd frontend
npx vite --port 5181
```

### 5. Brauzerda ochish
- **Boshqaruv paneli:** http://localhost:5181/
- **Stansiya monitori:** http://localhost:5181/station-display
- **Simulyatsiya:** http://localhost:5181/simulation

---

## 🎮 Demo stsenariysi

1. http://localhost:5181/simulation ochish
2. **"Boshlash"** tugmasini bosish — 5 vagonli poyezd yaratiladi
3. Vagonni tanlash (C1–C5)
4. **"Kirish +1/+5"** — yo'lovchi kiritish
5. **"Chiqish -1/-5"** — yo'lovchi chiqarish
6. **"Yaqinlashish +1/+3"** — eshikka yaqinlashish
7. http://localhost:5181/station-display — monitorni boshqa tabda ochish
8. Jonli yangilanishlarni kuzatish

---

## 📡 API Endpoints

| Method | Endpoint | Tavsif |
|--------|----------|--------|
| GET | `/health` | Server holati |
| POST | `/api/trains` | Poyezd yaratish |
| GET | `/api/trains` | Poyezdlar ro'yxati |
| PUT | `/api/trains/{id}` | Poyezd yangilash |
| POST | `/api/trains/{id}/carriages` | Vagon qo'shish |
| POST | `/api/cameras` | Kamera ro'yxatdan o'tkazish |
| POST | `/api/cameras/{id}/start` | Video pipeline boshlash |
| POST | `/api/cameras/{id}/stop` | Video pipeline to'xtatish |
| POST | `/api/simulation/start` | Simulyatsiya boshlash |
| POST | `/api/simulation/entry` | Kirish eventi |
| POST | `/api/simulation/exit` | Chiqish eventi |
| POST | `/api/simulation/approach` | Yaqinlashish eventi |
| POST | `/api/simulation/stop` | Simulyatsiya to'xtatish |
| GET | `/api/simulation/status` | Simulyatsiya holati |
| WS | `/ws` | WebSocket jonli yangilanish |

---

## 🏗 Arxitektura

```
Kamera / Video → Person Detection (YOLO) → Multi-Object Tracking (ByteTrack)
    → Line Crossing → Occupancy Count
    → Door Zone Analysis → Movement States
    → Alighting Prediction (rule-based)
    → FastAPI Backend → WebSocket
    → React Dashboard + Station Monitor
```

---

## 📁 Loyiha tuzilishi

```
hackthon_1/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Sozlamalar
│   │   ├── api/                 # REST + WebSocket routes
│   │   ├── cv/detector.py       # YOLO person detection
│   │   ├── cv/video_pipeline.py # Video processing
│   │   ├── tracking/tracker.py  # ByteTrack
│   │   ├── counting/line_counter.py  # Kirish/chiqish
│   │   ├── door/approach_detector.py # Eshik yaqinlashish
│   │   └── prediction/alighting.py   # Tushish bashorati
│   ├── tests/
│   └── requirements.txt
├── frontend/src/
│   ├── pages/           # Dashboard, StationDisplay, Simulation
│   ├── components/      # CarriageCard
│   ├── hooks/           # useWebSocket, useMetroData
│   └── types/           # TypeScript types
├── shared/schemas/      # Pydantic data contracts
├── CLAUDE.md
└── README.md
```

---

## ⚠️ Ma'lum cheklovlar

1. **Kamera test qilinmagan** — faqat simulyatsiya rejimida tasdiqlangan
2. **Bashoratlar tajribaviy** — haqiqiy aniqlik o'lchanmagan
3. **Bitta poyezd** — simulyatsiya bir vaqtda faqat bitta poyezdni qo'llab-quvvatlaydi
4. **Privacy** — yuz tanish yo'q, shaxsiy ma'lumot saqlanmaydi
5. **Metro bilan aloqasi yo'q** — haqiqiy Toshkent Metro tizimiga ulanmagan

---

## 🧪 Testlarni ishga tushirish

```bash
source .venv/bin/activate
PYTHONPATH=backend:shared python -m pytest backend/tests/ -v
```

---

## 👥 Jamoa

- **Claude (Opus)** — Menejer, Arxitektor, Reviewer
- **Codex (OpenAI)** — Backend developer
- **Inson** — Loyiha rahbari

---

*SMART METRO AI — Hackathon MVP v0.1*
