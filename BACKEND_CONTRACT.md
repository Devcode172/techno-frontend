# FEEDER-24 Backend & Model Integration Contract

This frontend is wired to call your Python backend (FastAPI / Flask) via Vite's `/api` proxy (configured in `vite.config.ts` to `http://localhost:8000`, or set `VITE_API_BASE_URL`).

When the backend is offline, the frontend automatically runs in **LDC Simulation Mode** so the UI, GSAP animations, replay cost engine, and CSV exports can be demonstrated immediately.

## Required Endpoints

### 1. `GET /api/health`
Returns `200 OK` when the model server is ready:
```json
{ "status": "ok", "models_loaded": true }
```

### 2. `POST /api/infer` (`multipart/form-data`)
Accepts uploaded test folder files (`files`: list of CSVs matching `data/test/` layout) and `cutoff` (float, e.g. `0.42`).

### 3. `POST /api/infer-path` (`application/json`)
Accepts a local folder path on the machine running the backend:
```json
{ "folder_path": "data/test", "cutoff": 0.42 }
```

## Response JSON Schema (`InferenceResponse`)
Both `/api/infer` and `/api/infer-path` must return:
```json
{
  "mode": "live-backend",
  "run_id": "RUN-001",
  "timestamp": "2026-11-28T14:00:00Z",
  "windows": [
    { "window_id": 1, "target_date": "2026-07-08", "is_ramadan": false, "is_holiday": false }
  ],
  "stations": ["GS-GULBERG", "GS-SHAHDARA", "GS-JOHAR", "GS-KOT-LAKHPAT", "GS-RAVI"],
  "feeders": [
    {
      "feeder_id": "LDC-F01",
      "grid_station": "GS-GULBERG",
      "category": "Residential",
      "critical": 1,
      "rated_capacity_mw": 8.4,
      "transformer_age_yrs": 12,
      "loss_band": "Medium",
      "priority_weight": 3.5,
      "commissioning_date": "2014-05-15"
    }
  ],
  "task_a": [
    {
      "row_id": "A_1_LDC-F01_B0_1",
      "window_id": 1,
      "target_date": "2026-07-08",
      "feeder_id": "LDC-F01",
      "grid_station": "GS-GULBERG",
      "block": 0,
      "complaints_24h": 2,
      "trip_prob": 0.2145,
      "trip_flag": 0
    }
  ],
  "task_b": [
    {
      "row_id": "B_1_LDC-F01_H00_1",
      "window_id": 1,
      "target_date": "2026-07-08",
      "feeder_id": "LDC-F01",
      "grid_station": "GS-GULBERG",
      "hour": 0,
      "demand_mw": 4.21,
      "shed": 0
    }
  ],
  "station_supply": [
    {
      "window_id": 1,
      "target_date": "2026-07-08",
      "grid_station": "GS-GULBERG",
      "hour": 0,
      "available_mw": 31.5,
      "temp_c": 32.4,
      "humidity_pct": 54
    }
  ],
  "metrics": {
    "task_a_roc_auc": 0.874,
    "task_a_f1": 0.712,
    "task_a_cutoff": 0.42,
    "task_b_rmse_mw": 0.418,
    "task_b_r2": 0.936,
    "inference_time_ms": 842,
    "model_size_mb": 14.6,
    "model_name": "LightGBM-Ensemble + MILP-Shedder"
  }
}
```
