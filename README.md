# AI Ocean Intelligence

A full-stack AI-powered ocean monitoring platform combining underwater object detection, coral reef classification, coral reef damage detection, and Indian Ocean water-quality prediction into a unified web application.

## Architecture

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React, Leaflet / React Leaflet
- **Backend:** FastAPI, Uvicorn, Pydantic v2, SQLAlchemy, PyMySQL, MySQL 8
- **AI / ML Modules:**
  - **Module 1 (Underwater Object Detection):** YOLOv8n (`ultralytics`) trained on **TrashCAN 1.0 (`material_version`)** (16 marine organism, ROV, and debris classes)
  - **Module 2 (Coral Reef Classification):** MobileNetV3-Small (`torchvision`) trained on **NOAA-ESD-CORAL-Bleaching v1** (`CORAL`, `CORAL_BL`)
  - **Module 3 (Coral Reef Damage Detection):** MobileNetV3-Small (`torchvision`) image-level classifier trained on **Reef Support (`bleaching` + `images`)** (`HEALTHY`, `BLEACHED`, `UNHEALTHY`, `NON_CORAL`)
  - **Module 4 (Water Quality Prediction):** 4 separate `RandomForestRegressor` models (`scikit-learn`) trained with cruise-grouped validation (`GroupShuffleSplit` on `G2cruise`) on **GLODAPv2.2023 Indian Ocean** data

## Setup & Installation (Windows 11)

### 1. Python Environment
```powershell
cd d:\ocean
pip install -r backend\requirements.txt
```

### 2. MySQL Database
Ensure MySQL is running on `127.0.0.1:3306`, configure `backend\.env` (see `backend\.env.example`), and initialize `database\schema.sql`.

### 3. Train AI Models (if not already trained)
```powershell
python -m backend.ml.water_quality.model_training
python -m backend.ml.coral_classification.train
python -m backend.ml.coral_damage.train
python -m backend.ml.object_detection.train
```

### 4. Start Backend API
```powershell
cd d:\ocean
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

### 5. Start Frontend Dashboard
```powershell
cd d:\ocean\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Testing
- **Backend (Pytest):**
  ```powershell
  cd d:\ocean
  pytest backend\tests\test_api.py -v
  ```
- **Frontend (Vitest):**
  ```powershell
  cd d:\ocean\frontend
  npm test
  ```
