import { useState, useEffect, useCallback } from 'react';
import Papa from 'papaparse';
import { SHEET_CSV_URL, REFETCH_INTERVAL } from '../config';
import { processRawData } from '../utils/processData';

export function useSheetData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(SHEET_CSV_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const csvText = await response.text();

      const parsed = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        transformHeader: (h) => h.trim(),
      });

      if (parsed.errors.length > 0) {
        console.warn('CSV parse warnings:', parsed.errors);
      }

      const processed = processRawData(parsed.data);
      setData(processed);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      console.error('Failed to fetch sheet data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    if (REFETCH_INTERVAL > 0) {
      const interval = setInterval(fetchData, REFETCH_INTERVAL);
      return () => clearInterval(interval);
    }
  }, [fetchData]);

  return { data, loading, error, lastUpdated, refetch: fetchData };
}
