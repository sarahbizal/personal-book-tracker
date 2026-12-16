import { useEffect, useState } from "react";
import { fetchJson } from "../../api";
import type { Tag } from "../../types/book";

//Loads each time the form opens, so it includes tags from the last save
export function useTagSuggestions(isFormOpen: boolean) {
  const [suggestions, setSuggestions] = useState<Tag[]>([]);

  useEffect(() => {
    if (!isFormOpen) return;
    let ignore = false;

    const loadTags = async () => {
      try {
        const data = await fetchJson<Tag[]>("/tags");
        if (!ignore) {
          setSuggestions(data);
        }
      } catch {
        //They're only suggestions, so the form still works without them
      }
    };
    loadTags();

    return () => {
      ignore = true;
    };
  }, [isFormOpen]);

  return suggestions;
}
