// ─── Google Sheet Configuration ───
// To get the CSV export URL:
// 1. Open your Google Sheet
// 2. File > Share > Publish to web
// 3. Select the sheet tab and "Comma-separated values (.csv)"
// 4. Click Publish and copy the URL
// 5. Paste it below
//
// The URL should look like:
// https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?gid=0&single=true&output=csv

export const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTpBhmgu9oXIgFfaG3_dWZG1WIo1FbxXjW46o3cmUr3n4xvwJasYNiAskHbCuKkEW3Li1aOwmMhITa7/pub?gid=2032582045&single=true&output=csv';

// How often to refetch data (in milliseconds). 0 = only on page load.
export const REFETCH_INTERVAL = 0;

// Project metadata
export const PROJECT = {
  name: 'IHG EXG2 — Guest Room Embodied Carbon',
  destination: 'Atlanta, Georgia, USA',
  standard: 'EN 15978',
  version: 'v2.0',
};
