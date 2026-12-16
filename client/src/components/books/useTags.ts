import { useEffect, useState } from "react";
import { fetchJson } from "../../api";
import type { Tag } from "../../types/book";

//The tags my books use. Loads when isNeeded turns true, and again when reloadCount changes
export function useTags(isNeeded: boolean, reloadCount = 0) {
  const [tags, setTags] = useState<Tag[]>([]);

  useEffect(() => {
    if (!isNeeded) return;
    let ignore = false;

    const loadTags = async () => {
      try {
        const data = await fetchJson<Tag[]>("/tags");
        if (!ignore) {
          setTags(data);
        }
      } catch {
        //They only fill in a dropdown and suggestions, so everything else still works without them
      }
    };
    loadTags();

    return () => {
      ignore = true;
    };
  }, [isNeeded, reloadCount]);

  return tags;
}
