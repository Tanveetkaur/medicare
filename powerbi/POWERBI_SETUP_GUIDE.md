# Power BI Desktop Setup & Usage Guide

This folder contains a **Power BI Project (`.pbip`)** ready for **Power BI Desktop** along with the full DAX measure library and CSV dataset.

## Folder Contents

- `MedicalCareDashboard.pbip` — Main Power BI Project file (open this in Power BI Desktop).
- `MedicalCareDashboard.SemanticModel/` — Semantic model (`model.bim`) with typed columns, Power Query M ingestion, and 15 pre-built DAX measures.
- `MedicalCareDashboard.Report/` — 3-page Power BI report definition:
  1. **Clinical & Bed Overview** (Relieved vs. Serious in Bed, ICU alerts, Disease & Doctor breakdown)
  2. **Treatment Cost & Pending** (Required ₹, Paid ₹, Insurance ₹, Pending ₹, Financial Status)
  3. **Family Income & Financial Aid** (Income sources, Adjustment plans, Urgent financial help queue)
- `DAX_Measures.dax` — Complete copy-paste DAX reference for all clinical and financial KPIs.
- `../data/patients.csv` — Shared 36-patient dataset (also editable/exportable from the companion website).

## How to Open in Power BI Desktop

1. Install/open **Power BI Desktop** (March 2024 or newer recommended for full `.pbip` support).
2. Enable **Power BI Project (.pbip) save option** if prompted under `File > Options and settings > Options > Preview features`.
3. Double-click **`MedicalCareDashboard.pbip`** (or open via `File > Open report`).
4. Click **Refresh** on the Home ribbon to load `data/patients.csv`.

## Updating the CSV Path (If You Move This Folder)

The Semantic Model uses a Power Query parameter named `CsvFilePath`:
1. In Power BI Desktop, go to **Home > Transform data > Edit parameters**.
2. Update `CsvFilePath` to the new full path of `patients.csv` (for example, an exported CSV from the companion web portal).
3. Click **OK** and **Apply changes**.

## Connecting Live Data from the Companion Website

Any patients you add or update in the companion website (`web/index.html`) can be exported via **Export CSV** and saved over `data/patients.csv`. Clicking **Refresh** in Power BI Desktop updates every visual and DAX measure automatically.
