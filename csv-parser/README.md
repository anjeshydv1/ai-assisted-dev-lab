# Student Lifestyle & Technology Trends Dashboard

A responsive, interactive dashboard built directly around `Class survey.csv`. It uses vanilla JavaScript and Chart.js; no build step or npm dependencies are required. The charts load Chart.js from jsDelivr, so an internet connection is needed for the interactive visualizations.

## Run locally

From this directory, start the included PowerShell static server:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1
```

Open [http://localhost:4173](http://localhost:4173). Stop the server with `Ctrl+C`.

The dashboard fetches the CSV from this directory. Opening `index.html` directly with a `file://` URL is not supported because browsers block the CSV fetch.

## Features

- Dark and light themes, responsive sidebar navigation, and section links.
- Section and category/value filters that update metrics, charts, insights, the quality monitor, and data table.
- Ten interactive charts with tooltips and legends where useful.
- Search, sortable columns, pagination, and CSV export for the currently filtered/search-matched records.
- Correlation estimates and review flags for unusual, missing, or non-numeric entries.

The dashboard does not replace or rewrite source responses. Charts omit blanks where a field is needed and the explorer/export retain the original cell values. Music-platform counts are multi-select counts and may exceed the number of students.

## Source-data checks

- The CSV contains 103 responses and 16 columns.
- AI use is 80 “Yes”, 21 “Sometimes”, and 2 “No” (98.1% answered yes or sometimes).
- C and C++ have 35 and 34 exact-text responses respectively.
- IPL preference has 69 RCB, 18 CSK, 4 Mumbai Indians, 1 each for PBKS, Delhi Capitals, and KKR, plus 9 blanks. Thus there are 3 named “other team” responses, not 12.
- The 830-minute commute and unusual sleep/screen values are flagged but not corrected.
