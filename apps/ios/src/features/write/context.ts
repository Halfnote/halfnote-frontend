import type { SearchResult } from "@halfnote/data";
import { createContext } from "react";
import type { Draft } from "./draft";

export const WriteContext = createContext<{
  // Keyed by album id, so switching albums in the picker doesn't carry one album's draft to the next.
  drafts: Record<number, Draft>;
  setDrafts: (update: (ds: Record<number, Draft>) => Record<number, Draft>) => void;
  album: SearchResult | null;
  setAlbum: (album: SearchResult) => void;
}>(null!);
