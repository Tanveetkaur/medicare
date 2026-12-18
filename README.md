# MedCare BI — Medical Care & Patient Financial Aid Platform

An integrated **Power BI Project (`.pbip`)** and **Interactive Web Portal** built for doctors, ward administrators, and medical social workers to track patient recovery (**Relieved** vs. **Serious in Bed**), treatment costs & pending balances (`₹` INR), family income sources, repayment adjustment strategies, and prioritized financial aid.

---

## Table of Contents

1. [System Architecture](#system-architecture)
2. [End-to-End Clinical & Financial Workflow](#end-to-end-clinical--financial-workflow)
3. [Patient Status & Financial Aid Decision Flow](#patient-status--financial-aid-decision-flow)
4. [Power BI Semantic Model & DAX Measures](#power-bi-semantic-model--dax-measures)
5. [Project Structure](#project-structure)
6. [Quick Start](#quick-start)
7. [Deploy to Google Cloud Run](#deploy-to-google-cloud-run)

---

## System Architecture

```mermaid
flowchart LR
    subgraph Data["Shared Data Layer (INR ₹)"]
        CSV["data/patients.csv<br/>(36 Patients · 30 Fields)"]
        LS["Browser localStorage<br/>(Live Edits & Admissions)"]
    end

    subgraph Web["Interactive Web Portal (web/)"]
        UI["index.html + styles.css<br/>(5 Report Tabs & Slicers)"]
        DATA["data.js<br/>(CSV Parser & INR Formatter)"]
        CHARTS["charts.js<br/>(Interactive SVG Visuals)"]
        APP["app.js<br/>(Cross-Filtering, CRUD, Print)"]
    end

    subgraph PBI["Power BI Project (powerbi/)"]
        PBIP["MedicalCareDashboard.pbip"]
        MODEL["SemanticModel/model.bim<br/>(Power Query M + 15 DAX Measures)"]
        REPORT["Report/report.json<br/>(3 Interactive Pages)"]
    end

    CSV -->|"Initial Load / Import CSV"| DATA
    DATA <--> LS
    DATA --> APP
    CHARTS --> APP
    APP --> UI
    APP -->|"Export CSV (Power BI Sync)"| CSV
    CSV -->|"CsvFilePath Parameter"| MODEL
    MODEL --> PBIP
    REPORT --> PBIP
```

---

## End-to-End Clinical & Financial Workflow

```mermaid
sequenceDiagram
    actor Doctor as Medical / Ward Staff
    actor Worker as Medical Social Worker
    participant Web as MedCare Web Portal
    participant CSV as data/patients.csv
    participant PBI as Power BI Desktop (.pbip)

    Doctor->>Web: Admit patient / update ClinicalStatus & Severity (1-10)
    Doctor->>Web: Review "Serious in Bed" & ICU Watchlist
    Worker->>Web: Enter Treatment Required (₹), Paid (₹), Insurance (₹)
    Worker->>Web: Record FamilyIncomeSource, MonthlyIncome & AdjustmentPlan
    Web-->>Worker: Auto-compute PendingAmountINR & Months-of-Income Burden
    Worker->>Web: Prioritize FinancialHelpPriority (Urgent / High / Moderate)
    Doctor->>Web: Mark recovered patient as "Relieved" (Discharged)
    Worker->>CSV: Click "Export CSV (Power BI)" & save to data/patients.csv
    CSV->>PBI: Click "Refresh" in Power BI Desktop
    PBI-->>Doctor: Updated 3-page Executive & Hospital Reports
```

---

## Patient Status & Financial Aid Decision Flow

```mermaid
flowchart TD
    A["Patient Admitted / Evaluated"] --> B{"Clinical & Bed Status?"}
    B -->|"Recovered & Discharged"| C["Status: Relieved<br/>(IsRelieved = Yes)"]
    B -->|"General Ward Recovering"| D["Status: Stable - Admitted"]
    B -->|"Bedridden / ICU Ventilator"| E["Status: Serious in Bed / Critical - ICU<br/>(IsSeriousInBed = Yes)"]

    C --> F{"PendingAmountINR > 0?"}
    D --> F
    E --> F

    F -->|"No (Balance = ₹0)"| G["FinancialStatus: Fully Paid<br/>NeedsFinancialHelp = No"]
    F -->|"Yes (Balance Due)"| H["Evaluate Family Income &<br/>Adjustment Plan"]

    H --> I{"Adjustment Feasibility?"}
    I -->|"Self-Manageable"| J["Priority: None / EMI Self-Funded"]
    I -->|"Needs EMI / Partial Support"| K["Priority: Moderate or High<br/>Hospital Installments / Partial Aid"]
    I -->|"Cannot Adjust Independently"| L["Priority: Urgent<br/>NGO / CSR / Relief Fund Intervention"]
```

---

## Power BI Semantic Model & DAX Measures

The Power BI semantic model (`Patients` table) ingests `data/patients.csv` via the parameterized Power Query M parameter `CsvFilePath` and exposes 3 report pages:

1. **Clinical & Bed Overview** — Total Patients, Relieved Patients, Serious in Bed Patients, Recovery Rate %, Clinical Donut, Disease Stacked Bar, Serious Watchlist Table.
2. **Treatment Cost & Pending** — Total Required (`₹`), Total Paid (`₹`), Total Pending (`₹`), Insurance Covered (`₹`), Paid vs. Pending by Disease, Pending by Financial Status, Billing Ledger.
3. **Family Income & Financial Aid** — Patients Needing Help, Urgent Cases, Recommended Aid (`₹`), Avg Monthly Family Income (`₹`), Pending Burden by Income Source, Adjustment Feasibility Matrix, Aid Priority Queue.

```mermaid
classDiagram
    class Patients {
        +string PatientID
        +string PatientName
        +string PrimaryDiagnosis
        +string AttendingDoctor
        +string WardBed
        +string ClinicalStatus
        +int SeverityScore
        +string IsRelieved
        +string IsSeriousInBed
        +int TotalRequiredINR
        +int AmountPaidINR
        +int InsuranceCoveredINR
        +int PendingAmountINR
        +string FinancialStatus
        +string FamilyIncomeSource
        +int MonthlyFamilyIncomeINR
        +string AdjustmentPlan
        +string AdjustmentFeasibility
        +string NeedsFinancialHelp
        +string FinancialHelpPriority
        +int RecommendedAidINR
        +Total Patients()
        +Relieved Patients()
        +Recovery Rate %()
        +Serious In Bed Patients()
        +Total Treatment Required (INR)()
        +Total Pending Amount (INR)()
        +Total Recommended Aid (INR)()
    }
```

---

## Project Structure

```text
medical-care-dashboard/
├── README.md                                  # Architecture, diagrams & workflows
├── .gitignore                                 # OS / editor / temporary ignores
├── start-website.ps1                          # Local PowerShell HTTP server (port 8080)
├── data/
│   └── patients.csv                           # Shared 36-patient clinical & financial dataset
├── web/
│   ├── index.html                             # Main 5-tab portal UI & modals
│   ├── styles.css                             # Clinical dashboard & print stylesheet
│   ├── data.js                                # Embedded CSV fallback, parser & INR formatting
│   ├── charts.js                              # Interactive SVG Donut, Stacked & Grouped charts
│   └── app.js                                 # Slicers, cross-filtering, CRUD & CSV sync
└── powerbi/
    ├── MedicalCareDashboard.pbip              # Power BI Project entry point
    ├── DAX_Measures.dax                       # Standalone DAX measure library
    ├── POWERBI_SETUP_GUIDE.md                 # Power BI Desktop setup & refresh guide
    ├── MedicalCareDashboard.SemanticModel/
    │   ├── .platform
    │   ├── definition.pbism
    │   └── model.bim                          # Typed schema, Power Query M & DAX measures
    └── MedicalCareDashboard.Report/
        ├── .platform
        ├── definition.pbir
        └── report.json                        # 3-page visual report layout
```

---

## Quick Start

### Option A — Web Portal (Zero Dependencies)
1. Double-click `web/index.html` to open directly in Chrome or Microsoft Edge, **or**
2. Run the included local server from PowerShell:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\start-website.ps1
   ```
   Then open `http://localhost:8080/`.

### Option B — Power BI Desktop
1. Open `powerbi/MedicalCareDashboard.pbip` in **Power BI Desktop**.
2. If you moved the repository folder, update **Home → Transform data → Edit parameters → `CsvFilePath`** to point to your `data/patients.csv`.
3. Click **Refresh** to sync any updates exported from the web portal.

---

## Deploy to Google Cloud Run

The repository includes `Dockerfile`, `nginx.conf.template`, and `.dockerignore` configured to listen on Cloud Run's dynamic `$PORT` (`8080` default).

```mermaid
flowchart LR
    GH["GitHub Repo<br/>Tanveetkaur/medicare"] -->|"Cloud Build (Dockerfile)"| IMG["Container Image<br/>(nginx:1.27-alpine + web/)"]
    IMG -->|"Deploy on $PORT"| CR["Google Cloud Run Service<br/>(HTTPS Public URL)"]
```

### Method 1 — Deploy Directly from GitHub (No Local CLI Needed)
1. Open **Google Cloud Console → Cloud Run → Create Service** (or **Deploy Container**).
2. Choose **Continuously deploy from a repository (source or function)** and click **Set up with Cloud Build**.
3. Connect **GitHub** and select **`Tanveetkaur/medicare`** (branch `^main$`, build type **Dockerfile**, source location `/Dockerfile`).
4. Set **Authentication** to **Allow unauthenticated invocations** (or require IAM if internal-only), and click **Create**.

### Method 2 — Deploy via `gcloud` CLI
```powershell
gcloud auth login
gcloud config set project YOUR_GCP_PROJECT_ID
gcloud run deploy medicare-portal --source . --region asia-south1 --allow-unauthenticated
```
