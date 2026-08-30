# Hybrid Resilient Communication System - Setup & Execution Guide

This guide provides complete step-by-step instructions for setting up and running the project locally in **VS Code** (Windows, Linux, or macOS).

---

## 1. Prerequisites
Ensure you have the following installed on your workstation:
1. **Python 3.10+**: [python.org](https://www.python.org/downloads/) (Make sure to check *"Add Python to PATH"* during Windows installation).
2. **Node.js 18+ & npm**: [nodejs.org](https://nodejs.org/).
3. **Visual Studio Code**: [code.visualstudio.com](https://code.visualstudio.com/).
4. **VS Code Extensions Recommended**:
   - Python (Microsoft)
   - Tailwind CSS IntelliSense
   - ESLint / TypeScript

---

## 2. Windows Step-by-Step Setup (VS Code)

### Step 1: Open Project in VS Code
1. Open VS Code.
2. Click **File > Open Folder...** and select the `hybrid_resilient_communication` directory.
3. Open a new terminal inside VS Code (**Ctrl + `** or **Terminal > New Terminal**).

### Step 2: Create and Activate Python Virtual Environment
In the PowerShell / Command Prompt terminal:
```powershell
# Create virtual environment
python -m venv venv

# Activate virtual environment on Windows PowerShell:
venv\Scripts\Activate.ps1

# (If running Command Prompt instead):
# venv\Scripts\activate.bat
```

### Step 3: Install Backend Dependencies
```powershell
pip install -r backend/requirements.txt
```

### Step 4: Install Frontend Dependencies
```powershell
npm install
```

### Step 5: Run the Full-Stack Web Application
Run the integrated full-stack server (serving API + WebSockets + React Command UI on Port 3000):
```powershell
npm run dev
```
Open your browser and navigate to:
👉 **`http://localhost:3000`**

Login with default demo credentials:
- **Username**: `admin`
- **Password**: `admin123`
(Or `operator` / `operator123`)

---

## 3. Running the Python Standalone CLI Simulator
You can test the autonomous routing engine and failure resilience directly in your terminal:
```powershell
python simulator.py
```

Expected CLI demonstration output:
```
========================================================================
       HYBRID RESILIENT COMMUNICATION SYSTEM - CLI SIMULATOR
========================================================================
[1] INITIALIZING NETWORK TOPOLOGY...
  > Node-01  : Sector North Scout       [ONLINE] (Battery: 94%, Conn: WIFI)
  > Node-02  : Ridge Relay Node         [ONLINE] (Battery: 88%, Conn: LORA_MESH)
  > Gateway-01 : Base Relay Gateway Alpha [ONLINE] (Backhaul: FIBER_ETHERNET)

[2] EVALUATING BEST ROUTE...
  Best Route Selected: Node-01 -> Gateway-01 -> Command Server
  Route Score        : 95.8/100

[3] SIMULATING FAILURE...
ALERT: Primary network unavailable.
Recalculating adaptive route...
  New Route Selected: Node-01 -> Node-02 -> Gateway-01 -> Command Server (Score: 84.2/100)

[4] SIMULATING TOTAL OUTAGE...
Gateway-01 status: OFFLINE
No route available! Message status: [QUEUED] (Stored in local flash queue)

[5] RECOVERY & STORE-AND-FORWARD DRAIN...
Gateway restored.
Forwarding queued messages...
Message delivered.
```

---

## 4. Running Automated Pytest Suites
To run all unit tests for routing algorithms, encryption, Store-and-Forward queues, and API validation:
```powershell
pytest
```
Or for verbose test logs:
```powershell
pytest -v -s
```

---

## 5. Docker Deployment
You can also launch the entire containerized stack with a single command:
```bash
docker compose up --build
```
This boots up the backend and frontend services cleanly.
