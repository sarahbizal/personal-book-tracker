import { useEffect, useState } from "react";
import { fetchJson } from "../../api";
import type { SeriesSummary } from "../../types/book";

//The series my books are in. Loads each time isNeeded turns true, so an open form has the latest ones
export function useSeries(isNeeded: boolean) {
  const [series, setSeries] = useState<SeriesSummary[]>([]);

  useEffect(() => {
    if (!isNeeded) return;
    let ignore = false;

    const loadSeries = async () => {
      try {
        const data = await fetchJson<SeriesSummary[]>("/series");
        if (!ignore) {
          setSeries(data);
        }
      } catch {
        //They're only suggestions, so the form still works without them
      }
    };
    loadSeries();

    return () => {
      ignore = true;
    };
  }, [isNeeded]);

  return series;
}
