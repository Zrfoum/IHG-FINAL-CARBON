# IHG Embodied Carbon Dashboard

React dashboard that fetches live data from a published Google Sheet and displays embodied carbon (A3 Manufacturing + A4 Distribution) analysis per guest room.

## Setup

### 1. Configure the Google Sheet URL

Edit `src/config.js` and replace the `SHEET_CSV_URL` with your published Google Sheet CSV URL:

```
File > Share > Publish to web > Select sheet > CSV > Publish
```

### 2. Install and run locally

```bash
npm install
npm run dev
```

### 3. Deploy to Netlify

Push to GitHub, then in Netlify:
- Connect the repo
- Build command: `npm run build`
- Publish directory: `dist`
- Deploy

The `netlify.toml` is already configured.

## How it works

1. **Fetch**: `useSheetData` hook fetches the published Google Sheet as CSV using PapaParse
2. **Process**: `processData.js` aggregates facility-level rows into category/vendor/product structure with best/baseline scenarios
3. **Render**: React components display the dashboard with scenario toggle, hero cards, and expandable category details

## Updating data

Just update the Google Sheet. The dashboard fetches fresh data on every page load. No rebuild or redeploy needed.

## Stack

- Vite + React 18
- PapaParse (CSV parsing)
- Vanilla CSS (no framework)
- Netlify (hosting)
