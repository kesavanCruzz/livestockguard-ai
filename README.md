# LivestockGuard AI — AI-Powered Livestock Health Monitoring & Anomaly Detection

**LivestockGuard AI** is a full-stack, production-ready IoT telemetry and health anomaly detection platform designed for modern precision agriculture. This system integrates real-time biosecurty streaming, automated veterinary checklists, and an ensemble machine learning classifier (Isolation Forest + clinical threshold rules) to monitor herd health and predict onset illnesses before visible symptoms propagate.

This project was built from scratch using **FastAPI (Python)**, **React + TypeScript + Tailwind CSS**, **PostgreSQL**, and **scikit-learn** as a final-year project submission.

---

## 1. Academic Report Abstract

### Problem Statement
Precision livestock farming requires continuous surveillance of animal biometrics to prevent outbreaks of contagious diseases (e.g., subclinical mastitis, bovine respiratory disease) and acute physiological complications (e.g., bloat, acidosis, heat stress). Manual inspections are labor-intensive, late-stage, and fail to scale. Automated biometric telemetry systems represent the future of agriculture, yet raw sensors lack contextual decision intelligence.

### Objectives
1. **Bio-telemetry Modeling:** Simulate continuous livestock biometric streams (heart rate, body temperature, activity index, rumination time, feeding frequency) with breed-specific normal walk variance.
2. **Hybrid Anomaly Classification:** Architect an ensemble classifier combining unsupervised outlier isolation with veterinary heuristic rule boosts.
3. **Event-Driven Telemetry:** Broadcaster-subscriber channels using WebSockets to push telemetry frames and live diagnostic warnings instantly.
4. **Operations Log & Reporting:** Provide incident-resolution workflows, clinical note logs, and dynamically generated CSV/PDF summaries.

---

## 2. System Architecture & Tech Stack

```
                                  +-----------------------+
                                  |   Simulated Sensors   |
                                  | (Biometric Generator) |
                                  +-----------+-----------+
                                              | HTTP POST
                                              v
                                  +-----------+-----------+
                                  |   FastAPI Ingestion   |
                                  +-----+-----------+-----+
                                        |           |
                   Write Raw Readings   |           | Run Ensemble ML Inference
                                        v           v
                                  +-----+-----+ +---+-----+
                                  |  Postgres | |   ML    |
                                  |  Database | | Engine  |
                                  +-----+-----+ +---+-----+
                                        |           |
                      Query Historical  |           | Broadcast updates
                                        v           v
                                  +-----+-----+ +---+-----+
                                  | REST APIs | | WebSocket|
                                  +-----+-----+ +---+-----+
                                        |           |
                             HTTP Pull  |           | JSON Push Stream
                                        v           v
                                  +-----+-----------+-----+
                                  |    React Frontend     |
                                  |   (Vite + Tailwind)   |
                                  +-----------------------+
```

### Technology Stack
* **Frontend:** React (v18), Vite, TypeScript, Tailwind CSS, Zustand, Recharts, Framer Motion, `@tanstack/react-query`
* **Backend:** FastAPI (Python), Uvicorn, WebSockets, SQLAlchemy, Alembic (SQLite local fallback, PostgreSQL production)
* **Machine Learning:** Scikit-learn (Isolation Forest), Pandas, NumPy, permutation-based feature importances
* **Reporting:** ReportLab (dynamic PDF generator), CSV stream buffers
* **Deployment:** Docker, Docker Compose

---

## 3. Database Schema

The database model is structured in a relational PostgreSQL schema:
1. **users:** User credentials, bcrypt-hashed passwords, and organization access roles (`admin` | `vet` | `viewer`).
2. **animals:** Livestock directory including breed metadata, age, weight, and current status (`healthy` | `suspect` | `sick`).
3. **sensor_readings:** Historical time-series of raw sensor biometrics, compiled anomaly scores, and outlier binary flags.
4. **alerts:** Diagnostic incidents mapping back to a sensor reading, featuring severities (`low` | `medium` | `high`), status states (`new` | `acknowledged` | `resolved`), vet assignment, and resolution reports.
5. **vet_notes:** Longitudinal clinical checkup logs submitted by veterinarians.
6. **system_config:** Key-value table for adjusting biological vital bounds.

---

## 4. Machine Learning & Ensemble Logic

### 1. Outlier Boundary Detection (Unsupervised)
An unsupervised **Isolation Forest** is trained on 1,500 normal points generated from breed baseline means and standard deviations. It engineers a 5-dimensional feature vector of current deviations relative to rolling averages:
* $\Delta Temp$: $T_{actual} - T_{breed\_mean}$
* $\Delta HR$: $HR_{actual} - HR_{breed\_mean}$
* $\Delta Activity\%$: $(Act_{actual} - Act_{rolling}) / Act_{rolling}$
* $\Delta Rumination\%$: $(Rum_{actual} - Rum_{rolling}) / Rum_{rolling}$
* $\Delta Feeding\%$: $(Feed_{actual} - Feed_{rolling}) / Feed_{rolling}$

### 2. Statistical Rule Overrides (Supervised Knowledge)
Configured bounds (System Settings) are checked against the reading. Violations trigger rule score boosts:
* $Temp > Temp_{max}$: +35 (Fever)
* $Temp < Temp_{min}$: +25 (Hypothermia)
* $Activity < Act_{min}$: +25 (Lethargy)
* $Rumination < Rum_{min}$: +30 (Digestive Bloat)

### 3. Ensemble Combined Output
The raw Isolation Forest prediction (sigmoid-normalized to 0–100) is combined with the rules-engine boosts:
$$\text{Anomaly Score} = \min(100.0, \text{Score}_{IF} + \text{Rule Boosts})$$
An anomaly is flagged if the score is $\ge 50.0$. High-severity alerts are raised if the score $\ge 75.0$.

---

## 5. Development & Local Run Instructions

### Option A: Local Dev Run (Without Docker)

#### 1. Setup Backend
1. Make sure you have python 3.10+ installed.
2. Initialize and activate a virtual environment:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate  # Windows
   source .venv/bin/activate  # macOS/Linux
   ```
3. Install dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
4. Run the API server (will auto-create and auto-seed a local SQLite database on first boot):
   ```bash
   uvicorn backend.app.main:app --reload
   ```

#### 2. Setup Frontend
1. Make sure you have Node.js (v18+) installed.
2. Navigate to frontend directory and install npm packages:
   ```bash
   cd frontend
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
4. Open your browser to `http://localhost:5173`.

---

### Option B: Unified Launch (With Docker)

To compile and launch the entire stack (PostgreSQL database, FastAPI API backend, Nginx frontend server) in a single command:

```bash
docker-compose up --build
```

* **Web UI URL:** `http://localhost` (Port 80)
* **FastAPI API URL:** `http://localhost:8000`
* **Swagger API Documentation:** `http://localhost:8000/docs`

---

## 6. Organization Roles & Credentials (Demo Logins)

The database is seeded on startup with three standard accounts for different user profiles:

| Account Profile | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Farm Admin** | `admin` | `admin123` | Full access, user role modification, slider configurations. |
| **Veterinarian** | `vet` | `vet123` | Notes entry, alert status changes, vet assignments. |
| **Viewer (Farm Hand)** | `viewer` | `viewer123` | Read-only access to dashboard and charts. |
